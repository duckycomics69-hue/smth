class UIController {
  constructor(){
    this.game=new GameEngine();window.game=this.game;this.canvas=new TableCanvas(document.getElementById('scene'));this.qteId=0;
    this.roundUpgradeCatalog={
      frame:{name:'Reinforced Frame',description:'+1 maximum HP at the next round end',cost:300,rebirth:0},
      fieldKit:{name:'Field Kit',description:'Restore 3 HP at the next round end',cost:200,rebirth:0},
      cache:{name:'Syndicate Cache',description:'Gain $150 at the next round end',cost:200,rebirth:0},
      tuning:{name:'Saw Tuning',description:'Add 1 Saw level at the next round end',cost:250,rebirth:1},
      barrel:{name:'First Blood Barrel',description:'+1 damage to your next live hit on the dealer',cost:350,rebirth:1},
      guard:{name:'Blacksteel Guard',description:'Block the next live hit you take',cost:350,rebirth:1},
      xray:{name:'X-Ray Card',description:'Reveal the first shell of your next chamber',cost:250,rebirth:2},
      silencer:{name:'Deadeye Silencer',description:'The dealer cannot dodge your next live shot',cost:400,rebirth:2},
      reflex:{name:'Reflex Tonic',description:'Make your next dodge check more forgiving',cost:300,rebirth:3},
      bounty:{name:'House Cut',description:'Add $50 to your next round-clear payout',cost:250,rebirth:0}
    };
    this.expandRoundUpgradeCatalog();
    this.skillTree=[
      {name:'COMBAT',nodes:[{key:'hp',name:'Vital Frame',description:'+1 starting max HP per rank',max:5},{key:'damage',name:'Heavy Hand',description:'+1 damage on live hits per rank',max:3,requires:{hp:1}},{key:'precision',name:'Deadeye',description:'Reduce dealer dodge chance by 5% per rank',max:3,requires:{damage:1}}]},
      {name:'SURVIVAL',nodes:[{key:'qte',name:'Reflex Training',description:'Gain more time on dodge checks',max:5},{key:'armor',name:'Composure',description:'Reduce timeout damage after rank 1',max:3,requires:{qte:1}},{key:'counter',name:'Close-Call Bounty',description:'Earn +$10 per rank when you dodge',max:3,requires:{armor:1}}]},
      {name:'SYNDICATE',nodes:[{key:'cash',name:'House Edge',description:'+10% cash from payouts per rank',max:5},{key:'bonus',name:'Blood Money',description:'+10% round-clear payout per rank',max:5,requires:{cash:1}},{key:'reserve',name:'Second Wind',description:'Heal +1 extra HP per rank after a round',max:3,requires:{bonus:1}}]}
    ];
    sound.setVolume(this.game.data.settings.volume);sound.muted=!!this.game.data.settings.muted;this.bind();this.refresh()
  }
  expandRoundUpgradeCatalog(){
    const families=[
      {key:'frame',name:'Reinforced Frame',effect:'maxHp'},
      {key:'fieldKit',name:'Field Kit',effect:'heal'},
      {key:'cache',name:'Syndicate Cache',effect:'cash'},
      {key:'tuning',name:'Saw Tuning',effect:'saw'},
      {key:'barrel',name:'First Blood Barrel',effect:'damage'},
      {key:'guard',name:'Blacksteel Guard',effect:'guard'},
      {key:'xray',name:'X-Ray Card',effect:'xray'},
      {key:'silencer',name:'Deadeye Silencer',effect:'silencer'},
      {key:'reflex',name:'Reflex Tonic',effect:'reflex'},
      {key:'bounty',name:'House Cut',effect:'bounty'}
    ];
    const rebirthByFamily={frame:0,fieldKit:0,cache:0,tuning:1,barrel:1,guard:1,xray:2,silencer:2,reflex:3,bounty:0},roman=['I','II','III'];
    const describe=(effect,value)=>({
      maxHp:`gain ${value} maximum HP`,
      heal:`restore ${value} HP`,
      cash:`gain $${value}`,
      saw:`gain ${value} Saw level${value===1?'':'s'}`,
      damage:`add ${value} damage to your next live hit`,
      guard:`block ${value} incoming live hit${value===1?'':'s'}`,
      xray:`reveal the next ${value} shell${value===1?'':'s'}`,
      silencer:`prevent dealer dodges for ${value} live shot${value===1?'':'s'}`,
      reflex:`gain ${value} dodge bonus${value===1?'':'es'}`,
      bounty:`add $${value} to your next round-clear payout`
    })[effect];
    const effectValue=(effect,rank)=>effect==='cash'?75*rank:effect==='bounty'?50*rank:rank;
    const buckets=families.map(()=>[]);
    for(let first=0;first<families.length;first++){
      for(let second=first+1;second<families.length;second++){
        let variant=0;
        for(let firstRank=1;firstRank<=3;firstRank++){
          for(let secondRank=1;secondRank<=3;secondRank++){
            const pair={
              effects:[
                {effect:families[first].effect,value:effectValue(families[first].effect,firstRank)},
                {effect:families[second].effect,value:effectValue(families[second].effect,secondRank)}
              ],
              first,second,firstRank,secondRank
            };
            buckets[variant++%2===0?first:second].push(pair)
          }
        }
      }
    }
    for(let familyIndex=0;familyIndex<families.length;familyIndex++){
      const family=families[familyIndex];
      for(let tier=1;tier<=29;tier++){
        const key=`${family.key}_${String(tier).padStart(2,'0')}`,pair=buckets[familyIndex][tier-1],firstFamily=families[pair.first],secondFamily=families[pair.second],effects=pair.effects;
        const effectRebirth=Math.max(rebirthByFamily[firstFamily.key],rebirthByFamily[secondFamily.key]),globalIndex=familyIndex*29+tier-1;
        this.roundUpgradeCatalog[key]={
          name:`${firstFamily.name} ${roman[pair.firstRank-1]} / ${secondFamily.name} ${roman[pair.secondRank-1]}`,
          description:`Next round: ${describe(effects[0].effect,effects[0].value)}; ${describe(effects[1].effect,effects[1].value)}.`,
          cost:150+Math.floor(globalIndex/18)*20,
          rebirth:Math.max(effectRebirth,Math.min(3,Math.floor(globalIndex/97))),
          effects
        }
      }
    }
    for(const family of families){
      const base=this.roundUpgradeCatalog[family.key],value=family.effect==='heal'?3:family.effect==='cash'?150:family.effect==='bounty'?50:1;
      base.effect=family.effect;base.value=value
    }
  }
  bind(){
    document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>this.menuAction(b.dataset.action));
    document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===this.game.data.mode);b.onclick=()=>{document.querySelectorAll('[data-mode]').forEach(x=>x.classList.remove('active'));b.classList.add('active');this.game.data.mode=b.dataset.mode;this.game.persist();}});
    document.getElementById('pickupGun').onclick=()=>this.game.pickGun();document.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>this.game.fire(b.dataset.target));
    document.getElementById('modalClose').onclick=()=>document.getElementById('modal').classList.add('hidden');
    document.getElementById('muteButton').textContent=this.game.data.settings.muted?'SOUND OFF':'SOUND ON';
    document.getElementById('muteButton').onclick=e=>{const muted=sound.toggle();this.game.data.settings.muted=muted;this.game.persist();e.currentTarget.textContent=muted?'SOUND OFF':'SOUND ON'};
    document.getElementById('retryRun').onclick=()=>{document.getElementById('endScreen').classList.add('hidden');this.game.startRun()};
    document.getElementById('safeRun').onclick=()=>{document.getElementById('endScreen').classList.add('hidden');this.openSafeRoom()};
    document.getElementById('menuRun').onclick=()=>this.showMenu();
    document.getElementById('pauseButton').onclick=()=>this.pauseGame();
    document.getElementById('resumeButton').onclick=()=>this.resumeGame();
    document.getElementById('quitMatchButton').onclick=()=>this.showMenu();
    document.getElementById('qteRunExit').onclick=()=>this.stopEndlessPractice();
  }
  showMenu(){this.clearEndlessPractice();this.game.clearScheduledTasks();this.game.paused=false;this.game.turnVersion++;this.game.cuffedPlayer=false;this.game.predictionActive=false;this.cancelActiveQTE?.();this.closePrediction();document.getElementById('pauseOverlay').classList.add('hidden');document.getElementById('menu').classList.add('active');document.getElementById('turnPanel').classList.add('hidden');document.getElementById('endScreen').classList.add('hidden');document.getElementById('endScreen').classList.remove('active');document.getElementById('actionCallout').classList.add('hidden');this.game.phase='MENU';this.refresh()}
  showGame(){document.getElementById('menu').classList.remove('active');document.getElementById('endScreen').classList.add('hidden');document.getElementById('endScreen').classList.remove('active');document.getElementById('turnPanel').classList.remove('hidden');this.refresh()}
  pauseGame(){if(this.game.phase==='MENU'||this.game.phase==='END'||this.game.paused)return;this.game.pause();document.getElementById('pauseOverlay').classList.remove('hidden');document.getElementById('resumeButton').focus()}
  resumeGame(){if(!this.game.paused)return;document.getElementById('pauseOverlay').classList.add('hidden');this.game.resume();document.getElementById('pauseButton').focus()}
  pickDodgeType(){const types=['Timing Ring','Key Sequence','Dead Center','Color Matcher','Kahoot Blitz'];return types[Math.floor(Math.random()*types.length)]}
  showPrediction(){
    this.closePrediction();
    const turn=this.game.turnVersion,speed=this.game.data.settings.qteSpeed*1.1;
    return this.openQTE(this.pickDodgeType(),false,speed,(success,reason)=>{
      if(turn!==this.game.turnVersion)return;
      if(reason==='timeout')this.game.resolveAiPrediction(false,turn);
      else this.game.triggerAiPrediction();
    },{fake:true})
  }
  closePrediction(){
    if(!this.fakeQTEActive)return;
    this.cancelActiveQTE?.();
    clearTimeout(this.qteHideTimer);
    const qte=document.getElementById('qte');
    qte.classList.remove('fake-check');
    qte.classList.add('hidden');
    document.getElementById('qteFakeCountdown').classList.add('hidden');
    this.fakeQTEActive=false;
  }
  refresh(){
    const g=this.game;this.hideItemTooltip();document.getElementById('playerHp').textContent=(g.playerHp??g.playerMax??6)+'/'+(g.playerMax??6);document.getElementById('aiHp').textContent=(g.aiHp??g.aiMax??6)+'/'+(g.aiMax??6);document.getElementById('aiItemCount').textContent=(g.aiItems?.length||0)+'/6 GEAR';document.getElementById('cuffStatus').classList.toggle('hidden',!g.cuffedPlayer);document.getElementById('pauseButton').classList.toggle('hidden',g.phase==='MENU'||g.phase==='END');document.getElementById('roundLabel').textContent=g.phase==='MENU'?'BLACK CHAMBER':'ROUND '+g.round+'  •  STAGE '+g.stage();const shells=g.remainingShells?.()||{live:0,blank:0};document.getElementById('chamberLabel').textContent=shells.live+' LIVE  •  '+shells.blank+' BLANK';document.getElementById('cashLabel').textContent='$'+g.data.cash;document.getElementById('rtLabel').textContent=g.data.rt;
    document.getElementById('phaseLabel').textContent=g.phase.replaceAll('_',' ');const tray=document.getElementById('itemTray');tray.innerHTML='';(g.playerItems||[]).forEach(name=>{
      const b=document.createElement('button'),level=g.data.itemLevels[name]||1,cooldown=g.itemCooldowns?.[name]||0,sawLoaded=name==='Saw'&&g.saw>0&&level<10,item=window.ITEM_CATALOG?.[name],description=item?.description||'Use during your turn to activate this item.';
      b.className='item'+(cooldown?' cooldown':'')+(sawLoaded?' loaded':'');b.disabled=sawLoaded;b.innerHTML='<b>'+name+'</b><span>LV. '+level+(sawLoaded?' · LOADED':cooldown?' · CD '+cooldown:'')+'</span>';b.setAttribute('aria-disabled',String(cooldown>0||sawLoaded));b.setAttribute('aria-label',`${name}, level ${level}.${sawLoaded?' Already loaded for this shot.':''}${cooldown?' Cooldown: '+cooldown+' player turns remaining.':''} ${description}${item?.detail?' '+item.detail:''}`);b.setAttribute('aria-describedby','itemTooltip');
      b.onmouseenter=()=>this.showItemTooltip(name,b,level);b.onmouseleave=()=>this.hideItemTooltip();b.onfocus=()=>this.showItemTooltip(name,b,level);b.onblur=()=>this.hideItemTooltip();b.onclick=()=>{if(!(g.itemCooldowns?.[name]>0))g.useItem(name)};tray.appendChild(b)
    });
    const choose=g.phase==='PLAYER_ITEMS_AND_GUN_CHOICE'&&!g.gunPicked;document.getElementById('pickupGun').classList.toggle('hidden',!choose);document.getElementById('targetControls').classList.toggle('hidden',g.phase!=='PLAYER_FIRING_ANIMATION');
    this.canvas.setState({phase:g.phase,aim:g.pendingTarget||'table',aiAction:g.aiAction,aiGun:g.aiGun,sawed:g.saw>0,shells:g.shells,ejected:g.ejected,recoil:g.phase==='PLAYER_FIRING_ANIMATION'?.3:0,shake:g.data.settings.screenShake&&!g.data.settings.reduceMotion&&g.phase==='QTE_OR_RESOLUTION'?4:0,reduceMotion:g.data.settings.reduceMotion,aiName:g.aiName||'The House',aiPassive:g.aiPassive,aiLevel:g.round,aiDodgeChance:Math.round((g.opponentDodgeChance?.()||.03)*100),skin:g.data.skin})
  }
  animateScene(action){if(this.game.data.settings.reduceMotion)return;this.canvas.animateAction(action)}
  setCuffed(cuffed){document.getElementById('cuffStatus').classList.toggle('hidden',!cuffed)}
  showItemTooltip(name,button,level){
    const tooltip=document.getElementById('itemTooltip'),item=window.ITEM_CATALOG?.[name],description=item?.description||'Use during your turn to activate this item.',cooldown=this.game.itemCooldowns?.[name]||0;
    const heading=document.createElement('b'),body=document.createElement('span');
    heading.textContent=name+' · LV. '+level;body.textContent=description;tooltip.replaceChildren(heading,body);
    if(item?.detail){const detail=document.createElement('small');detail.textContent=item.detail;tooltip.appendChild(detail)}
    if(cooldown){const status=document.createElement('small');status.textContent='Cooldown: '+cooldown+' player turn'+(cooldown===1?'':'s')+' remaining';tooltip.appendChild(status)}
    const rect=button.getBoundingClientRect(),width=Math.min(280,window.innerWidth-24),half=width/2;
    tooltip.style.width=width+'px';tooltip.style.left=Math.max(half+12,Math.min(window.innerWidth-half-12,rect.left+rect.width/2))+'px';tooltip.style.top=Math.max(14,rect.top-8)+'px';
    tooltip.classList.remove('hidden');button.setAttribute('aria-describedby','itemTooltip');button.setAttribute('aria-label',`${name}, level ${level}.${cooldown?' Cooldown: '+cooldown+' player turns remaining.':''} ${description}${item?.detail?' '+item.detail:''}`)
  }
  hideItemTooltip(){document.getElementById('itemTooltip').classList.add('hidden')}
  showCuffs(){if(this.game.data.settings.reduceMotion)return;const effect=document.getElementById('cuffEffect');clearTimeout(this.cuffEffectTimer);effect.classList.remove('hidden','active');void effect.offsetWidth;effect.classList.add('active');this.cuffEffectTimer=setTimeout(()=>{effect.classList.remove('active');effect.classList.add('hidden')},1200)}
  showAiItem(name){const symbols={Saw:'✂',Cuffs:'⛓',Beer:'▰'},effect=document.getElementById('aiItemEffect');document.getElementById('aiItemIcon').textContent=symbols[name]||'◆';document.getElementById('aiItemLabel').textContent='DEALER USED '+name.toUpperCase();clearTimeout(this.aiItemEffectTimer);effect.classList.remove('hidden','active');void effect.offsetWidth;effect.classList.add('active');this.aiItemEffectTimer=setTimeout(()=>{effect.classList.remove('active');effect.classList.add('hidden')},1400)}
  revealChamberShells(shells){const result=document.getElementById('lensResult');result.textContent=shells.length?`NEXT ${shells.length}: `+shells.map((live,index)=>`${index+1} ${live?'LIVE':'BLANK'}`).join(' · '):'CHAMBER EMPTY';this.callout('X-RAY • '+result.textContent);if(this.game.data.settings.reduceMotion)return;const overlay=document.getElementById('lensFlash');clearTimeout(this.lensHideTimer);overlay.classList.remove('hidden','active');void overlay.offsetWidth;overlay.classList.add('active');this.lensHideTimer=setTimeout(()=>{overlay.classList.remove('active');overlay.classList.add('hidden')},1100)}
  revealLens(live){const overlay=document.getElementById('lensFlash'),result=document.getElementById('lensResult');result.textContent=live===undefined?'CHAMBER EMPTY':live?'NEXT SHELL: LIVE':'NEXT SHELL: BLANK';this.callout('LENS • '+result.textContent);if(this.game.data.settings.reduceMotion)return;clearTimeout(this.lensHideTimer);overlay.classList.remove('hidden','active');void overlay.offsetWidth;overlay.classList.add('active');this.lensHideTimer=setTimeout(()=>{overlay.classList.remove('active');overlay.classList.add('hidden')},1100)}
  animateResult(result){if(this.game.data.settings.reduceMotion)return;this.canvas.animateResult(result);document.body.classList.remove('scene-hit','scene-dodge');document.body.classList.add(result==='dodge'?'scene-dodge':'scene-hit');clearTimeout(this.resultAnimationTimer);this.resultAnimationTimer=setTimeout(()=>document.body.classList.remove('scene-hit','scene-dodge'),420)}
  callout(text){const el=document.getElementById('actionCallout');el.textContent=text;el.classList.remove('hidden');clearTimeout(this.calloutTimer);this.calloutTimer=setTimeout(()=>el.classList.add('hidden'),2200)}
  chamberBanner(size,live,blank){document.getElementById('chamberLabel').textContent=live+' LIVE  •  '+blank+' BLANK';this.callout(size+' SHELLS LOADED  •  '+live+' LIVE  •  '+blank+' BLANK')}
  menuAction(action){if(action==='play'){this.game.startRun();return}if(action==='safe'){this.openSafeRoom();return}if(action==='rebirth'){this.openRebirth();return}if(action==='practice'){this.openPractice();return}if(action==='stats'){this.openStats();return}if(action==='skill'){this.openSkill();return}if(action==='settings'){this.openSettings();return}}
  openModal(html){document.getElementById('modalBody').innerHTML=html;document.getElementById('modal').classList.remove('hidden')}
  openSettings(){const settings=this.game.data.settings;this.openModal(`<h2>Settings</h2><p class="eyebrow">TABLE PREFERENCES</p><div class="settings-list"><label class="setting-row"><span><b>Master volume</b><small>Game sound level</small></span><input id="volumeSetting" type="range" min="0" max="1" step=".05" value="${settings.volume}"><strong id="volumeValue">${Math.round(settings.volume*100)}%</strong></label><label class="setting-row"><span><b>QTE speed</b><small>Challenge timer speed</small></span><input id="qteSpeedSetting" type="range" min=".65" max="1.5" step=".05" value="${settings.qteSpeed}"><strong id="qteSpeedValue">${settings.qteSpeed.toFixed(2)}×</strong></label><label class="setting-row"><span><b>Screen shake</b><small>Impact feedback</small></span><input id="shakeSetting" type="checkbox" ${settings.screenShake?'checked':''}></label><label class="setting-row"><span><b>Reduce motion</b><small>Limit animated movement and flashes</small></span><input id="motionSetting" type="checkbox" ${settings.reduceMotion?'checked':''}></label><label class="setting-row"><span><b>Mute audio</b><small>Silence sound effects</small></span><input id="muteSetting" type="checkbox" ${settings.muted?'checked':''}></label></div>`);const volume=document.getElementById('volumeSetting'),qteSpeed=document.getElementById('qteSpeedSetting');volume.oninput=()=>{settings.volume=Number(volume.value);sound.setVolume(settings.volume);document.getElementById('volumeValue').textContent=Math.round(settings.volume*100)+'%';this.game.persist()};qteSpeed.oninput=()=>{settings.qteSpeed=Number(qteSpeed.value);document.getElementById('qteSpeedValue').textContent=settings.qteSpeed.toFixed(2)+'×';this.game.persist()};document.getElementById('shakeSetting').onchange=e=>{settings.screenShake=e.target.checked;this.game.persist();this.refresh()};document.getElementById('motionSetting').onchange=e=>{settings.reduceMotion=e.target.checked;this.game.persist();this.refresh()};document.getElementById('muteSetting').onchange=e=>{settings.muted=e.target.checked;sound.muted=settings.muted;if(sound.master)sound.master.gain.value=settings.muted?0:settings.volume;document.getElementById('muteButton').textContent=settings.muted?'SOUND OFF':'SOUND ON';this.game.persist()}}
  openStats(){const s=this.game.data.stats,shots=s.shotsFired||0,accuracy=shots?Math.round((s.shotsHit||0)/shots*100):0;const rows=[['RUNS PLAYED',s.runs||0],['RUNS WON',s.wins||0],['ROUNDS WON',s.roundsWon||0],['DEATHS',s.deaths||0],['BEST ROUND',s.bestRound||0],['SHOTS FIRED',shots],['SHOT ACCURACY',accuracy+'%'],['DODGES',s.shotsDodged||0],['ITEMS USED',s.itemsUsed||0],['TOTAL EARNED','$'+(s.totalCashEarned||0)],['CASH ON HAND','$'+this.game.data.cash],['REBIRTHS',this.game.data.rebirthCount||0]];this.openModal('<h2>Career Record</h2><p class="eyebrow">YOUR TABLE HISTORY</p><div class="stats-grid">'+rows.map(([label,value])=>`<div class="stat-card"><span>${label}</span><b>${value}</b></div>`).join('')+'</div>')}
  openSkill(){const g=this.game;let html='<h2>Skill Tree</h2><p class="eyebrow">FOLLOW EACH BRANCH · PREREQUISITES UNLOCK THE NEXT NODE</p><div class="skill-tree"><div class="skill-root">SYNDICATE<br><small>FOUNDATION</small></div><div class="skill-branches">';for(const branch of this.skillTree){html+=`<div class="skill-branch"><h3>${branch.name}</h3>`;branch.nodes.forEach((node,index)=>{const level=g.data.skill[node.key]||0,cost=100+level*150,unlocked=!node.requires||Object.entries(node.requires).every(([key,rank])=>(g.data.skill[key]||0)>=rank),maxed=level>=node.max;html+=`${index?'<div class="skill-connector"></div>':''}<button class="skill-node ${level?'owned':''} ${!unlocked?'locked':''}" ${!unlocked||g.data.cash<cost||maxed?'disabled':''} onclick="ui.buySkill('${node.key}')"><small>${unlocked?'RANK '+level:'LOCKED · REQUIRES '+Object.entries(node.requires||{}).map(([key,rank])=>`${key.toUpperCase()} ${rank}`).join(', ')}</small><b>${node.name}</b><span>${node.description}</span><em>${maxed?'MAX RANK':unlocked?'Next rank · $'+cost:'Prerequisite needed'}</em></button>`});html+='</div>'}html+='</div></div>';this.openModal(html)}
  openShop(section='equipment'){
    const g=this.game,rebirths=g.data.rebirthCount||0;
    let html='<h2>Black Market</h2><div class="segmented shop-tabs"><button '+(section==='equipment'?'class="active"':'')+' onclick="ui.openShop(\'equipment\')">Equipment</button><button '+(section==='round'?'class="active"':'')+' onclick="ui.openShop(\'round\')">Round Upgrades</button><button '+(section==='badges'?'class="active"':'')+' onclick="ui.openShop(\'badges\')">Badges</button><button '+(section==='skins'?'class="active"':'')+' onclick="ui.openShop(\'skins\')">Shotgun Skins</button><button onclick="ui.openRebirth()">Rebirth</button></div>';
    if(section==='equipment'){
      html+='<div class="shop-grid">';
      for(const name of ['Saw','Lens','Cuffs','Beer','Rack','Injector','LoadedDie','SmokeBomb','BloodPact','LaserSight','Jammer','ChronoCoin']){
        const level=g.data.itemLevels[name]||1,owned=g.data.ownedItems.includes(name),cost=100+level*75,required=window.ITEM_CATALOG[name]?.rebirth||0,unlocked=required<=rebirths,status=unlocked?(owned?'Owned':'Available'):'REBIRTH '+required+' REQUIRED';
        html+=`<div class="shop-item"><b>${name}</b><p>LV. ${level} · ${status}</p><p class="item-description">${window.ITEM_CATALOG[name]?.description||''}</p><small>${window.ITEM_CATALOG[name]?.detail||''}</small><button ${!unlocked||g.data.cash<cost?'disabled':''} onclick="ui.buyItem('${name}',${cost})">${!unlocked?'Requires Rebirth '+required:owned?'Upgrade':'Unlock'} · $${cost}</button></div>`
      }
      html+='</div>'
    }
    if(section==='round'){
      const discovered=new Set((g.data.roundUpgradeUnlocked||[]).filter(key=>typeof key==='string')),baseKeys=['frame','fieldKit','cache','tuning','barrel','guard','xray','silencer','reflex','bounty'],visible=Object.entries(this.roundUpgradeCatalog).filter(([key])=>baseKeys.includes(key)||discovered.has(key)),unknown=Object.keys(this.roundUpgradeCatalog).length-visible.length,eligibleUnknown=Object.entries(this.roundUpgradeCatalog).filter(([key,upgrade])=>!baseKeys.includes(key)&&!discovered.has(key)&&(upgrade.rebirth||0)<=rebirths).length;
      html+=`<p class="item-description">Buy an upgrade once to add it to your round-clear reward choices. The catalog contains ${Object.keys(this.roundUpgradeCatalog).length} distinct upgrades; ${visible.length} blueprints are known and ${unknown} remain undiscovered.</p><div class="upgrade-intel"><b>SEALED SUPPLY INTEL</b><span>Pay $250 to uncover three random upgrade blueprints. Each blueprint can then be stocked below.</span><button ${eligibleUnknown===0||g.data.cash<250?'disabled':''} onclick="ui.revealRoundUpgradeIntel()">OPEN INTEL CACHE · $250</button></div><div class="shop-grid">`;
      for(const [key,upgrade] of visible){
        const stock=g.data.roundUpgradeStock?.[key]||0,required=upgrade.rebirth||0,unlocked=required<=rebirths;
        html+=`<div class="shop-item"><b>${upgrade.name}</b><p class="item-description">${upgrade.description}</p><small class="unlock-status">${unlocked?'AVAILABLE':'REBIRTH '+required+' REQUIRED'}</small><p>IN STOCK: ${stock}</p><button ${!unlocked||g.data.cash<upgrade.cost?'disabled':''} onclick="ui.buyRoundUpgrade('${key}')">${unlocked?'Buy':'Locked'} · $${upgrade.cost}</button></div>`
      }
      html+='</div>'
    }
    if(section==='badges'){
      html+='<div class="shop-grid">';
      for(const [name,info] of Object.entries(window.BADGE_CATALOG||{})){
        const owned=g.data.ownedBadges.includes(name),cost=name.startsWith('Lucky')?150:350,required=info.rebirth||0,unlocked=required<=rebirths;
        html+=`<div class="shop-item"><b>${name.replace(/([A-Z])/g,' $1').trim()}</b><p class="item-description">${info.description}</p><small class="unlock-status">${unlocked?'AVAILABLE':'REBIRTH '+required+' REQUIRED'}</small><button ${owned||!unlocked||g.data.cash<cost?'disabled':''} onclick="ui.buyBadge('${name}',${cost})">${owned?'Owned':unlocked?'Buy · $'+cost:'Locked'}</button></div>`
      }
      html+='</div>'
    }
    if(section==='skins'){
      html+='<div class="shop-grid">';
      for(const skin of window.SKIN_CATALOG||[]){
        const owned=g.data.ownedSkins.includes(skin),required=window.SKIN_REBIRTH_REQUIREMENTS?.[skin]||0,unlocked=required<=rebirths;
        html+=`<div class="shop-item"><b>${skin}</b><p>${owned?'Owned':'Shotgun Skin'}</p><small class="unlock-status">${unlocked?'AVAILABLE':'REBIRTH '+required+' REQUIRED'}</small><button ${owned||!unlocked||g.data.cash<250?'disabled':''} onclick="ui.buySkin('${skin}')">${owned?'Owned':unlocked?'Buy · $250':'Locked'}</button></div>`
      }
      html+='</div>'
    }
    this.openModal(html)
  }
  revealRoundUpgradeIntel(){
    const g=this.game,known=new Set((g.data.roundUpgradeUnlocked||[]).filter(key=>typeof key==='string')),base=new Set(['frame','fieldKit','cache','tuning','barrel','guard','xray','silencer','reflex','bounty']),unknown=Object.entries(this.roundUpgradeCatalog).filter(([key,upgrade])=>!base.has(key)&&!known.has(key)&&(upgrade.rebirth||0)<=(g.data.rebirthCount||0));
    if(!unknown.length){this.callout('NO ELIGIBLE BLUEPRINTS LEFT TO DISCOVER');return}
    if(g.data.cash<250){this.callout('NOT ENOUGH CASH');return}
    g.data.cash-=250;
    for(let i=0;i<3&&unknown.length;i++){const index=Math.floor(Math.random()*unknown.length),[entry]=unknown.splice(index,1);known.add(entry[0])}
    g.data.roundUpgradeUnlocked=[...known];g.persist();this.openShop('round');this.refresh();this.callout('INTEL CACHE OPENED • NEW BLUEPRINTS DISCOVERED')
  }
  buyRoundUpgrade(key){const g=this.game,upgrade=this.roundUpgradeCatalog[key],base=new Set(['frame','fieldKit','cache','tuning','barrel','guard','xray','silencer','reflex','bounty']);if(!upgrade||(!base.has(key)&&!(g.data.roundUpgradeUnlocked||[]).includes(key)))return;if((upgrade.rebirth||0)>(g.data.rebirthCount||0)){this.callout('REQUIRES REBIRTH '+upgrade.rebirth);return}if(g.data.cash<upgrade.cost){this.callout('NOT ENOUGH CASH');return}g.data.roundUpgradeStock=g.data.roundUpgradeStock||{};g.data.cash-=upgrade.cost;g.data.roundUpgradeStock[key]=(g.data.roundUpgradeStock[key]||0)+1;g.persist();this.openShop('round');this.refresh()}
  buyItem(name,cost){const g=this.game,item=window.ITEM_CATALOG[name];if(!item)return;if(item.rebirth>(g.data.rebirthCount||0)){this.callout('REQUIRES REBIRTH '+item.rebirth);return}if(g.data.cash<cost){this.callout('NOT ENOUGH CASH');return}if(!g.data.ownedItems.includes(name))g.data.ownedItems.push(name);g.data.itemLevels[name]=(g.data.itemLevels[name]||1)+1;g.data.cash-=cost;g.persist();this.openShop()}
  buyBadge(name,cost){const g=this.game,badge=window.BADGE_CATALOG[name];if(!badge||g.data.ownedBadges.includes(name))return;if((badge.rebirth||0)>(g.data.rebirthCount||0)){this.callout('REQUIRES REBIRTH '+badge.rebirth);return}if(g.data.cash<cost){this.callout('NOT ENOUGH CASH');return}g.data.cash-=cost;g.data.ownedBadges.push(name);g.persist();this.openShop('badges')}
  buySkin(name){const g=this.game,required=window.SKIN_REBIRTH_REQUIREMENTS?.[name];if(required===undefined||!window.SKIN_CATALOG.includes(name)||g.data.ownedSkins.includes(name))return;if(required>(g.data.rebirthCount||0)){this.callout('REQUIRES REBIRTH '+required);return}if(g.data.cash<250){this.callout('NOT ENOUGH CASH');return}g.data.cash-=250;g.data.ownedSkins.push(name);g.persist();this.openShop('skins')}
  buySkill(k){const node=this.skillTree.flatMap(branch=>branch.nodes).find(item=>item.key===k),level=this.game.data.skill[k]||0,cost=100+level*150,unlocked=node&&(!node.requires||Object.entries(node.requires).every(([key,rank])=>(this.game.data.skill[key]||0)>=rank));if(!node||!unlocked||level>=node.max||this.game.data.cash<cost)return;this.game.data.cash-=cost;this.game.data.skill[k]=level+1;this.game.persist();this.openSkill()}
  openSafeRoom(){
    const g=this.game,rebirths=g.data.rebirthCount||0,badges=(g.data.ownedBadges||[]).filter(name=>(window.BADGE_CATALOG[name]?.rebirth||0)<=rebirths),skins=(g.data.ownedSkins||[]).filter(name=>(window.SKIN_REBIRTH_REQUIREMENTS?.[name]||0)<=rebirths);
    const activeBadge=badges.includes(g.data.activeBadge)?g.data.activeBadge:badges[0]||'',activeSkin=skins.includes(g.data.skin)?g.data.skin:skins[0]||'';
    const badgeOptions=badges.map(name=>`<option value="${name}" ${name===activeBadge?'selected':''}>${name}</option>`).join(''),skinOptions=skins.map(name=>`<option value="${name}" ${name===activeSkin?'selected':''}>${name}</option>`).join('');
    this.openModal('<h2>Safe Room Terminal</h2><div class="segmented safe-room-tabs"><button class="active">Equipment</button><button onclick="ui.openShop()">Shop</button><button onclick="ui.openSkill()">Skill Tree</button><button onclick="ui.openPractice()">QTE Practice</button><button onclick="ui.openRebirth()">Rebirth</button></div><div style="margin-top:16px" class="stats-grid"><div class="shop-item"><b>Active Badge</b><p>'+activeBadge+'</p><select id="badgeSelect">'+badgeOptions+'</select></div><div class="shop-item"><b>Shotgun Skin</b><p>'+activeSkin+'</p><select id="skinSelect">'+skinOptions+'</select></div><div class="shop-item"><b>Rebirth Progress</b><p>LEVEL '+rebirths+' · CASH ×'+g.cashMultiplier().toFixed(2)+'</p><p class="item-description">Next requirement: highest round '+g.rebirthRequirements().bestRound+'</p><button onclick="ui.openRebirth()">REBIRTH BOARD</button></div></div><div style="margin-top:12px"><button class="action primary" onclick="ui.saveEquipment()">SAVE EQUIPMENT</button></div>')
  }
  saveEquipment(){const badge=document.getElementById('badgeSelect'),skin=document.getElementById('skinSelect'),rebirths=this.game.data.rebirthCount||0;if(badge&&(window.BADGE_CATALOG[badge.value]?.rebirth||0)<=rebirths)this.game.data.activeBadge=badge.value;if(skin&&((window.SKIN_REBIRTH_REQUIREMENTS?.[skin.value]||0)<=rebirths))this.game.data.skin=skin.value;this.game.persist();this.callout('EQUIPMENT SAVED')}
  openRebirth(){
    const g=this.game,req=g.rebirthRequirements(),cash=g.data.cash||0,best=g.data.stats.bestRound||0,currentMultiplier=g.cashMultiplier(),nextMultiplier=1+req.level*.15,canRebirth=g.canRebirth();
    this.openModal(`<h2>Rebirth Board</h2><p class="eyebrow">PRESTIGE · PERMANENT CASH BOOSTS</p><div class="rebirth-stats"><div><span>CURRENT LEVEL</span><strong>${g.data.rebirthCount||0}</strong></div><div><span>CASH MULTIPLIER</span><strong>×${currentMultiplier.toFixed(2)}</strong></div><div><span>BEST ROUND</span><strong>${best}</strong></div></div><div class="rebirth-requirements"><b>NEXT REBIRTH · LEVEL ${req.level}</b><span>Cash: $${cash.toLocaleString()} / $${req.cash.toLocaleString()}</span><span>Highest round: ${best} / ${req.bestRound}</span><small>Rebirth resets cash to $0 but keeps your best round, gear, badges, and skins.</small></div><p class="item-description">Complete both requirements to gain another +15% cash multiplier. Next multiplier: ×${nextMultiplier.toFixed(2)}.</p><div class="rebirth-actions"><button class="action primary" ${canRebirth?'':'disabled'} onclick="ui.rebirth()">REBIRTH · LEVEL ${req.level}</button><button class="action" onclick="ui.openShop()">BLACK MARKET</button></div>`)
  }
  rebirth(){const req=this.game.rebirthRequirements();if(!this.game.rebirth()){this.callout(`REBIRTH ${req.level} NEEDS $${req.cash} AND BEST ROUND ${req.bestRound}`);this.openRebirth();return}this.openRebirth();this.callout('REBIRTH '+req.level+' COMPLETE • CASH MULTIPLIER ×'+this.game.cashMultiplier().toFixed(2))}
  openPractice(){
    const speedSetting=this.game.data.settings.qteSpeed;
    this.openModal('<h2>QTE Practice</h2><p class="eyebrow">PRACTICE THE DODGE WINDOW</p><div class="slider-row"><label>Speed <b id="speedValue">'+speedSetting.toFixed(2)+'×</b></label><input id="speed" type="range" min="65" max="150" value="'+Math.round(speedSetting*100)+'"></div><div class="practice-grid" id="practiceGrid"></div><div class="practice-actions"><button id="endlessQTE" class="primary">ENDLESS GAUNTLET</button><small>Selected checks repeat until ×. The gauntlet adds harder checks and decoys.</small></div>');
    const speed=document.getElementById('speed'),value=document.getElementById('speedValue');speed.oninput=()=>value.textContent=(speed.value/100).toFixed(2)+'×';
    const grid=document.getElementById('practiceGrid');['Timing Ring','Key Sequence','Dead Center','Color Matcher','Kahoot Blitz','Random Mix'].forEach(type=>{const b=document.createElement('button');b.textContent=type;b.onclick=()=>this.startPractice(type,speed.value/100);grid.appendChild(b)});
    document.getElementById('endlessQTE').onclick=()=>this.startEndlessPractice(speed.value/100)
  }
  startPractice(type,speed){
    document.getElementById('modal').classList.add('hidden');
    this.practiceRun={baseSpeed:speed,streak:0,timer:null,type:type==='Random Mix'?null:type,mode:'single'};
    document.getElementById('qteRunExit').classList.remove('hidden');
    this.runPracticeStep();
    document.getElementById('qteRunExit').focus()
  }
  startEndlessPractice(speed){
    document.getElementById('modal').classList.add('hidden');
    this.practiceRun={baseSpeed:speed,streak:0,timer:null,type:null,mode:'gauntlet'};
    document.getElementById('qteRunExit').classList.remove('hidden');
    this.runPracticeStep();
    document.getElementById('qteRunExit').focus()
  }
  runPracticeStep(){
    const run=this.practiceRun;if(!run)return;
    const speed=run.baseSpeed*(run.mode==='gauntlet'?1+Math.min(run.streak*.045,1.25):1),fake=run.mode==='gauntlet'&&Math.random()<Math.min(.35,.1+run.streak*.015),type=run.type||this.pickDodgeType();
    this.openQTE(type,true,speed,(success,reason)=>{
      if(this.practiceRun!==run)return;
      const cleared=fake?reason==='timeout':success,qte=document.getElementById('qte'),result=document.getElementById('qteResult'),hint=document.getElementById('qteHint');
      qte.classList.remove('fake-check','practice-success','practice-fail');
      document.getElementById('qteFakeCountdown').classList.add('hidden');
      if(cleared){
        run.streak++;qte.classList.add('practice-success');result.textContent=fake?'GOOD READ • STREAK '+run.streak:'CLEAN • STREAK '+run.streak;hint.textContent=run.mode==='gauntlet'?'STREAK '+run.streak:'REPEAT UNTIL ×';
      }else{
        run.streak=0;qte.classList.add('practice-fail');result.textContent=run.mode==='gauntlet'?'STREAK RESET • RESTARTING':'MISSED • TRY AGAIN';hint.textContent=run.mode==='gauntlet'?'STREAK 0':'REPEAT UNTIL ×';
      }
      run.timer=setTimeout(()=>{if(this.practiceRun===run){qte.classList.remove('practice-success','practice-fail');this.runPracticeStep()}},cleared?320:550)
    },{fake});
    document.getElementById('qteHint').textContent='STREAK '+run.streak
  }
  clearEndlessPractice(){if(this.practiceRun?.timer)clearTimeout(this.practiceRun.timer);this.practiceRun=null;document.getElementById('qteRunExit').classList.add('hidden')}
  stopEndlessPractice(){
    this.clearEndlessPractice();
    this.cancelActiveQTE?.();
    this.closePrediction();
    const qte=document.getElementById('qte');
    qte.classList.remove('fake-check','practice-success','practice-fail');qte.classList.add('hidden');
    document.getElementById('qteFakeCountdown').classList.add('hidden');
    this.openPractice()
  }
  openQTE(title,practice=false,speed=1,callback=null,options={}){
    speed*=1.35;const fake=options.fake===true,el=document.getElementById('qte'),content=document.getElementById('qteContent'),fakeCountdown=document.getElementById('qteFakeCountdown');
    el.classList.remove('hidden');el.classList.toggle('fake-check',fake);el.onclick=null;this.fakeQTEActive=fake;
    fakeCountdown.classList.toggle('hidden',!fake);document.getElementById('qteTitle').textContent=title;document.getElementById('qteHint').textContent=practice?'PRACTICE':'DODGE';
    let start=performance.now(),duration=2200/speed,resolved=false,attempted=false,keyHandler=null,ringCenter=0,ringHalfWidth=14,ringRiskWidth=18,ringTurns=1.5,ringDirection=1,deadCenterPosition=elapsed=>50+44*Math.sin(elapsed/duration*Math.PI*4);
    const rules=document.getElementById('qteRules'),result=document.getElementById('qteResult');result.textContent='';clearTimeout(this.qteHideTimer);
    rules.textContent=title==='Timing Ring'||title==='Dead Center'?'GOLD = SAFE DODGE  ·  GRAY = 75% DODGE / 25% HIT  ·  OUTSIDE = HIT  ·  NO ATTEMPT = DOUBLE DAMAGE':'Correct input = dodge  ·  Wrong input = hit  ·  No attempt before timeout = double damage';
    const finish=(success,reason='wrong')=>{
      if(resolved)return;
      resolved=true;clearInterval(tick);if(keyHandler)window.removeEventListener('keydown',keyHandler);el.onclick=null;this.cancelActiveQTE=null;
      if(success&&!fake&&!practice){el.classList.add('hidden');result.textContent='';callback?.(success,reason);return}
      result.textContent=fake?(reason==='timeout'?'CHECK EXPIRED':success?'CHECK COMPLETE':'CHECK MISSED'):practice?(success?'CLEAN DODGE':'MISS'):reason==='timeout'?'TIME RAN OUT • DOUBLE DAMAGE':reason==='risk'?'GRAY ZONE • HIT':'MISSED • HIT';
      this.qteHideTimer=setTimeout(()=>el.classList.add('hidden'),650);
      if(practice&&!callback)this.callout(success?'CLEAN DODGE':'MISS • '+(reason==='timeout'?'TIMEOUT':'TRY AGAIN'));else callback?.(success,reason)
    };
    if(title==='Timing Ring'){
      duration=(fake?1750:2300)/speed;ringCenter=Math.random()*360;ringHalfWidth=10+Math.random()*9+(fake?7:0);ringRiskWidth=15+Math.random()*8;ringTurns=1.2+Math.random()*1.1;ringDirection=Math.random()<.5?-1:1;
      content.innerHTML='<div class="ring"><i class="ring-zone"></i><i class="ring-needle" id="ringNeedle"></i><span class="ring-center">STOP</span></div>';
      const zone=content.querySelector('.ring-zone'),begin=((ringCenter-ringHalfWidth-ringRiskWidth)%360+360)%360;
      zone.style.background=`conic-gradient(from ${begin}deg, var(--risk) 0deg ${ringRiskWidth}deg, var(--safe) ${ringRiskWidth}deg ${ringRiskWidth+ringHalfWidth*2}deg, var(--risk) ${ringRiskWidth+ringHalfWidth*2}deg ${ringRiskWidth*2+ringHalfWidth*2}deg, transparent ${ringRiskWidth*2+ringHalfWidth*2}deg 360deg)`;
      el.onclick=e=>{if(!e.target.closest('.ring'))return;const elapsed=performance.now()-start,angle=(ringDirection*elapsed/duration*360*ringTurns)%360,distance=Math.abs(((angle-ringCenter+540)%360)-180);if(distance<=ringHalfWidth)finish(true);else if(distance<=ringHalfWidth+ringRiskWidth)finish(Math.random()<.75,'risk');else finish(false,'wrong')}
    }else if(title==='Key Sequence'){
      duration=(fake?2200:3000)/speed;const keys=['W','A','S','D'],seq=Array.from({length:(fake?2:3)+Math.floor(Math.random()*2)},()=>keys[Math.floor(Math.random()*keys.length)]);
      content.innerHTML='<div class="sequence">'+seq.join('  ')+'</div>';let idx=0;
      keyHandler=e=>{if(e.repeat||this.game.paused||e.target.closest('#qteRunExit'))return;attempted=true;if(e.key.toUpperCase()===seq[idx]){idx++;if(idx===seq.length)finish(true)}else finish(false,'wrong')};window.addEventListener('keydown',keyHandler)
    }else if(title==='Dead Center'){
      duration=(fake?2400:3600)/speed;const cycles=1.25+Math.random()*.5,offset=Math.random()<.5?Math.PI/2:-Math.PI/2;deadCenterPosition=elapsed=>50+44*Math.sin(elapsed/duration*Math.PI*2*cycles+offset);
      content.innerHTML='<div class="dead-center-lane"><i class="dead-center-risk"></i><i class="dead-center-target"></i><i class="dead-center-marker" id="deadCenterMarker"></i></div><p class="sequence">STOP THE MARKER IN THE GOLD</p>';
      el.onclick=e=>{if(!e.target.closest('.dead-center-lane'))return;const distance=Math.abs(deadCenterPosition(performance.now()-start)-50),safeWindow=fake?16:12,riskWindow=17;if(distance<=safeWindow)finish(true);else if(distance<=riskWindow)finish(Math.random()<.75,'risk');else finish(false,'wrong')}
    }else if(title==='Color Matcher'){
      duration=(fake?1700:2200)/speed;const colors=['#c9352b','#66aee8','#d6ad58','#70a66c'],names=['RED','BLUE','GOLD','GREEN'],idx=Math.floor(Math.random()*4);
      content.innerHTML='<p class="sequence">HIT '+names[idx]+'</p><div class="color-grid"></div>';const grid=content.querySelector('.color-grid');
      colors.forEach((color,i)=>{const b=document.createElement('button');b.style.background=color;b.onclick=e=>{e.stopPropagation();finish(i===idx)};grid.appendChild(b)})
    }else{
      duration=(fake?2400:4000)/speed;const questions=[['2 + 2','4'],['7 - 3','4'],['5 + 5','10'],['9 - 1','8']];const [prompt,answer]=questions[Math.floor(Math.random()*questions.length)];
      content.innerHTML='<p class="sequence">'+prompt+'</p><div class="trivia-grid"></div>';const grid=content.querySelector('.trivia-grid');
      ['4','8','10','6'].forEach(value=>{const b=document.createElement('button');b.textContent=value;b.onclick=e=>{e.stopPropagation();finish(value===answer)};grid.appendChild(b)})
    }
    const tick=setInterval(()=>{
      if(this.game.paused){start=performance.now();return}
      const elapsed=performance.now()-start,remain=Math.max(0,duration-elapsed),wholeSeconds=Math.floor(remain/1000),milliseconds=Math.floor(remain%1000);
      document.getElementById('qteTimer').textContent=(remain/1000).toFixed(2);
      if(fake)fakeCountdown.textContent='00:'+String(wholeSeconds).padStart(2,'0')+'.'+String(milliseconds).padStart(3,'0');
      if(title==='Timing Ring'){const needle=document.getElementById('ringNeedle'),angle=(ringDirection*elapsed/duration*360*ringTurns)%360;if(needle)needle.style.transform='rotate('+angle+'deg)'}
      if(title==='Dead Center'){const marker=document.getElementById('deadCenterMarker');if(marker)marker.style.left=deadCenterPosition(elapsed)+'%'}
      if(remain<=0)finish(false,attempted?'wrong':'timeout')
    },30);
    this.cancelActiveQTE=()=>{if(resolved)return;resolved=true;clearInterval(tick);if(keyHandler)window.removeEventListener('keydown',keyHandler);el.onclick=null;el.classList.add('hidden');this.cancelActiveQTE=null};
    return duration
  }
  startDodgeQTE(callback,skillLv=0){const speed=this.game.data.settings.qteSpeed*Math.max(.82,1.0-skillLv*.06);return this.openQTE(this.pickDodgeType(),false,speed,callback)}
  showRoundReward(clearedRound){const g=this.game;let choices='<button onclick="ui.pickRoundReward(\'heal\')"><b>Field Dressing</b><span>Restore 2 HP</span></button><button onclick="ui.pickRoundReward(\'hp\')"><b>Iron Heart</b><span>+1 maximum HP</span></button><button onclick="ui.pickRoundReward(\'cash\')"><b>Syndicate Cache</b><span>+$75 cash</span></button><button onclick="ui.pickRoundReward(\'saw\')"><b>Tuned Saw</b><span>Saw upgrades by 1 level</span></button>';for(const [key,upgrade] of Object.entries(this.roundUpgradeCatalog)){const count=g.data.roundUpgradeStock?.[key]||0;if(count&&(upgrade.rebirth||0)<=(g.data.rebirthCount||0))choices+=`<button onclick="ui.pickRoundReward('stock:${key}')"><b>${upgrade.name} · x${count}</b><span>${upgrade.description}</span></button>`}this.openModal('<h2>Choose a Reward</h2><p class="eyebrow">ROUND '+clearedRound+' CLEAR</p><div class="reward-grid">'+choices+'</div>')}
  pickRoundReward(reward){document.getElementById('modal').classList.add('hidden');if(reward.startsWith('stock:')){const key=reward.slice(6),g=this.game,upgrade=this.roundUpgradeCatalog[key];if(!upgrade||!(g.data.roundUpgradeStock?.[key]>0))return;if((upgrade.rebirth||0)>(g.data.rebirthCount||0)){this.callout('REQUIRES REBIRTH '+upgrade.rebirth);this.showRoundReward(g.round);return}g.data.roundUpgradeStock[key]--;this.game.advanceRound({roundUpgrade:key})}else this.game.advanceRound(reward)}
  showEnd(win,receipt){const el=document.getElementById('endScreen');el.classList.remove('hidden');el.classList.add('active');document.getElementById('pauseButton').classList.add('hidden');document.getElementById('pauseOverlay').classList.add('hidden');document.getElementById('turnPanel').classList.add('hidden');document.getElementById('endKicker').textContent=win?'RUN COMPLETE':'MATCH LOST';document.getElementById('endTitle').textContent=win?'VICTORY':'DEATH';const box=document.getElementById('receipt');box.innerHTML=(receipt||[]).map(r=>'<div class="receipt-row"><span>'+r.label+'</span><strong>'+ (r.value<0?'−':'+')+'$'+Math.abs(r.value)+'</strong></div>').join('')+'<div class="receipt-row"><span>CASH ON HAND</span><strong>$'+this.game.data.cash+'</strong></div>'}
}
window.ui=new UIController();

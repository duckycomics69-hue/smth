class GameEngine {
  constructor(){
    this.saveKey='black-chamber-save-v1';
    this.defaults={cash:0,rt:0,rebirthCount:0,mode:'standard',ownedItems:['Saw','Lens','Cuffs','Beer','Rack'],selectedItems:['Saw','Lens','Cuffs','Beer'],itemLevels:{Saw:1,Lens:1,Cuffs:1,Beer:1,Rack:1},ownedBadges:['LuckyBrass','TinShield'],activeBadge:'LuckyBrass',ownedSkins:['Rust Iron'],skin:'Rust Iron',roundUpgradeStock:{},settings:{volume:.6,qteSpeed:1,reduceMotion:false,screenShake:true,muted:false},stats:{runs:0,wins:0,roundsWon:0,deaths:0,bestRound:0,shotsDodged:0,shotsFired:0,shotsHit:0,totalCashEarned:0,itemsUsed:0},skill:{hp:0,cash:0,qte:0,bonus:0,damage:0,precision:0,armor:0,counter:0,reserve:0}};
    this.data=this.load();
    this.phase='MENU';this.round=1;this.loadSize=0;this.shells=[];this.saw=0;this.aiGun=false;this.ejected=[];this.receipt=[];this.qteOpen=false;this.qteResolutionTimer=null;this.gunPicked=false;this.pendingTarget=null;this.lock=false;this.aiItems=[];this.aiCuffed=0;this.aiSaw=0;this.aiAction='WAITING';this.aiRead=null;this.aiHasLensIntel=false;this.cuffedPlayer=false;this.turnVersion=0;this.paused=false;this.scheduledTasks=new Set();this.predictionActive=false;this.predictionUsedForChamber=false;this.pendingAiTarget=null;this.itemCooldowns={};this.nextShotBonus=0;this.blockNextHit=false;this.blockHits=0;this.revealNextShell=false;this.revealNextCount=0;this.suppressNextDodge=false;this.suppressDodgeShots=0;this.nextDodgeBonus=0;this.roundClearBonus=0;this.aiHealingUsedThisRound=false;this.aiTurnPending=false;
  }
  load(){try{const saved=JSON.parse(localStorage.getItem(this.saveKey)||'{}');return {...this.defaults,...saved,settings:{...this.defaults.settings,...saved.settings},stats:{...this.defaults.stats,...saved.stats},skill:{...this.defaults.skill,...saved.skill}}}catch(e){return JSON.parse(JSON.stringify(this.defaults))}}
  persist(){localStorage.setItem(this.saveKey,JSON.stringify(this.data))}
  schedule(callback,delay){const task={callback,remaining:delay,started:0,handle:null,arm:null};task.arm=()=>{task.started=performance.now();task.handle=setTimeout(()=>{task.handle=null;this.scheduledTasks.delete(task);if(!this.paused)task.callback()},task.remaining)};this.scheduledTasks.add(task);if(!this.paused)task.arm();return task}
  clearScheduledTask(task){if(!task)return;if(task.handle!==null)clearTimeout(task.handle);this.scheduledTasks.delete(task)}
  pause(){if(this.paused)return;this.paused=true;const now=performance.now();for(const task of this.scheduledTasks){if(task.handle!==null){clearTimeout(task.handle);task.handle=null;task.remaining=Math.max(0,task.remaining-(now-task.started))}}}
  resume(){if(!this.paused)return;this.paused=false;for(const task of this.scheduledTasks)if(task.handle===null)task.arm()}
  clearScheduledTasks(){for(const task of this.scheduledTasks)if(task.handle!==null)clearTimeout(task.handle);this.scheduledTasks.clear();this.qteResolutionTimer=null;this.qteOpen=false}
  beginPlayerTurn(){this.aiTurnPending=false;for(const [name,turns] of Object.entries(this.itemCooldowns)){if(turns<=1)delete this.itemCooldowns[name];else this.itemCooldowns[name]=turns-1}this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false}
  cashMultiplier(){return 1+(this.data.rebirthCount||0)*.15}
  rebirthRequirements(){const level=(this.data.rebirthCount||0)+1;return{level,cash:500*level,bestRound:10*level}}
  canRebirth(){const req=this.rebirthRequirements();return(this.data.stats.bestRound||0)>=req.bestRound&&this.data.cash>=req.cash}
  rebirth(){if(!this.canRebirth())return false;this.data.rebirthCount=this.rebirthRequirements().level;this.data.rt=(this.data.rt||0)+1;this.data.cash=0;this.persist();return true}
  addCash(n,label){const bonus=label==='Round Clear'?1+(this.data.skill.bonus||0)*.1:1;n=Math.max(0,Math.round(n*(this.mode==='hardcore'?2:1)*this.cashMultiplier()*(1+this.data.skill.cash*.1)*bonus));this.data.cash+=n;this.data.stats.totalCashEarned=(this.data.stats.totalCashEarned||0)+n;this.receipt.push({label,value:n});this.persist()}
  normalizeRebirthEquipment(){const rebirths=this.data.rebirthCount||0,badges=(this.data.ownedBadges||[]).filter(name=>(window.BADGE_CATALOG?.[name]?.rebirth||0)<=rebirths),skins=(this.data.ownedSkins||[]).filter(name=>(window.SKIN_REBIRTH_REQUIREMENTS?.[name]||0)<=rebirths);if(!badges.includes(this.data.activeBadge))this.data.activeBadge=badges[0]||'LuckyBrass';if(!skins.includes(this.data.skin))this.data.skin=skins[0]||'Rust Iron'}
  loseCash(n,label){n=Math.max(0,Math.round(n*(1+(this.round-1)*.1)));const lost=Math.min(this.data.cash,n);this.data.cash-=lost;this.receipt.push({label,value:-lost});this.persist()}
  remainingShells(){return this.shells.reduce((counts,live)=>{counts[live?'live':'blank']++;return counts},{live:0,blank:0})}
  addRoundItems(inventory,pool,amount=2){const count=Math.min(amount,Math.max(0,6-inventory.length)),choices=(pool||[]).filter(name=>(window.ITEM_CATALOG?.[name]?.rebirth||0)<=(this.data.rebirthCount||0));const eligible=choices.length?choices:['Beer'];for(let i=0;i<count;i++)inventory.push(eligible[Math.floor(Math.random()*eligible.length)]);return count}
  ejectShell(live,x,y){const now=Date.now();this.ejected=this.ejected.filter(shell=>now-shell.createdAt<900);this.ejected.push({live,x,y,createdAt:now,vx:(Math.random()-.5)*.11,vy:-.12-Math.random()*.06})}
  chooseOpponent(){const archetypes=(window.AI_ARCHETYPES||[]).filter(opponent=>(opponent.minRound||1)<=this.round),eligible=archetypes.length?archetypes:[{name:'The Rookie',passive:'Unsteady aim; no special tricks.',dodge:.01}];this.aiProfile=eligible[Math.floor(Math.random()*eligible.length)];this.aiName=this.aiProfile.name;this.aiPassive=this.aiProfile.passive;this.aiRead=null;this.aiSkill=Math.min(.85,.05+(this.round-1)*.045)}
  opponentDodgeChance(){return Math.max(.03,Math.min(.3,(this.aiProfile?.dodge||0)+Math.min(.18,Math.max(0,this.round-1)*.012)))}
  chooseAiTarget(live){
    const knownTarget=this.aiRead===null?null:this.aiRead?'player':'self',knowledgeChance=Math.min(1,this.aiSkill+(this.aiProfile?.readsShell ? .25 : 0));
    if(knownTarget&&Math.random()<knowledgeChance)return knownTarget;
    const counts=this.remainingShells();
    if(this.shells.length===1&&Math.random()<knowledgeChance)return live?'player':'self';
    const preferred=counts.blank>counts.live?'self':'player';
    if(this.aiProfile?.riskTolerance&&Math.random()<this.aiProfile.riskTolerance)return 'self';
    if(Math.random()<Math.min(.85,.08+(this.round-1)*.035))return preferred;
    return Math.random()<.5?'self':'player';
  }
  startRun(){
    this.normalizeRebirthEquipment();this.clearScheduledTasks();this.paused=false;this.turnVersion++;this.round=1;this.data.stats.runs++;this.receipt=[];this.mode=this.data.mode;this.chooseOpponent();this.aiItems=['Saw','Cuffs','Beer'];this.aiSaw=0;this.aiBonusTurn=false;this.predictionUsedForChamber=false;this.predictionActive=false;this.pendingAiTarget=null;this.aiHasLensIntel=false;this.itemCooldowns={};this.nextShotBonus=0;this.blockNextHit=false;this.blockHits=0;this.revealNextShell=false;this.revealNextCount=0;this.suppressNextDodge=false;this.suppressDodgeShots=0;this.nextDodgeBonus=0;this.roundClearBonus=0;this.aiHealingUsedThisRound=false;this.aiTurnPending=false;this.data.stats.bestRound=Math.max(this.data.stats.bestRound||0,1);
    this.playerMax=6+this.data.skill.hp;this.playerHp=this.mode==='hardcore'?this.playerMax:this.playerMax;
    this.aiMax=4+Math.floor((this.round-1)*.8)+(this.aiProfile.hp||0);this.aiHp=this.aiMax;this.aiDodge=this.opponentDodgeChance();this.playerSaws=0;this.playerItems=[...(this.data.selectedItems||[])].filter(name=>(window.ITEM_CATALOG?.[name]?.rebirth||0)<=(this.data.rebirthCount||0)).slice(0,6);this.ejected=[];this.tinUsed=false;
    this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;this.cuffedPlayer=false;this.aiCuffed=0;this.lock=false;this.loadChamber();this.beginPlayerTurn();this.persist();window.ui?.showGame()
  }
  stage(){return Math.min(3,Math.ceil(this.round/7))}
  multiplier(){const s=this.stage();return s===1?1:s===2?1.25:1.5+(s-3)*.25}
  loadChamber(){const extra=Math.floor((this.round-1)/4);const size=Math.min(8,4+extra);const count=Math.floor(Math.random()*(size-2))+2;let live=Math.max(1,Math.min(size-1,count));let blank=size-live;const pool=[];for(let i=0;i<live;i++)pool.push(true);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}for(let i=0;i<blank;i++)pool.push(false);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()* (i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}this.shells=pool;this.loadSize=size;this.currentLiveCount=live;this.currentBlankCount=blank;this.predictionUsedForChamber=false;this.pendingAiTarget=null;this.aiHasLensIntel=false;const playerItemsAdded=this.addRoundItems(this.playerItems||[],this.data.ownedItems||this.data.selectedItems),aiItemsAdded=this.addRoundItems(this.aiItems,['Saw','Cuffs','Beer']);this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;this.aiAction='CHAMBER LOADED';window.ui?.chamberBanner(size,live,blank);if(playerItemsAdded||aiItemsAdded)window.ui?.callout(`NEW CHAMBER • YOU +${playerItemsAdded} / AI +${aiItemsAdded} ITEMS`);if(this.revealNextShell||this.revealNextCount){const revealCount=Math.max(1,this.revealNextCount||1);this.revealNextShell=false;this.revealNextCount=0;window.ui?.revealChamberShells(this.shells.slice(0,revealCount))}window.ui?.refresh();return{playerItemsAdded,aiItemsAdded}}
  pickGun(){if(this.lock||this.phase!=='PLAYER_ITEMS_AND_GUN_CHOICE'||this.gunPicked)return;this.gunPicked=true;this.phase='PLAYER_FIRING_ANIMATION';sound?.clack();window.ui?.refresh()}
  useItem(name){if(this.lock||this.phase!=='PLAYER_ITEMS_AND_GUN_CHOICE'||this.gunPicked||(this.itemCooldowns[name]||0)>0)return;const i=this.playerItems.indexOf(name);if(i<0)return;const requiredRebirth=window.ITEM_CATALOG?.[name]?.rebirth||0;if(requiredRebirth>(this.data.rebirthCount||0)){window.ui?.callout('REQUIRES REBIRTH '+requiredRebirth);return}const level=this.data.itemLevels[name]||1;if(name==='Saw'&&this.saw>0&&level<10){window.ui?.callout('SAW ALREADY LOADED');return}let reloadAfterItem=false;this.lock=true;this.aiAction=name.toUpperCase()+' LV.'+level;window.ui?.callout('YOU USED '+name+' LV.'+level);
    this.data.stats.itemsUsed=(this.data.stats.itemsUsed||0)+1;
    if(name==='Saw')this.saw+=1;
    if(name==='Lens'){this.aiHasLensIntel=this.shells.length>0;window.ui?.revealLens(this.shells[0])}
    if(name==='Cuffs'){if(this.aiCuffed===0){this.aiCuffed=level>=10?2:1;window.ui?.animateScene('ai-cuffed')}if(this.playerItems.filter(item=>item==='Cuffs').length>1)this.itemCooldowns.Cuffs=3}
    if(name==='Beer'){this.playerHp=Math.min(this.playerMax,this.playerHp+(level>=20?2:1));if(level>=5)this.addCash(15,'Chug Bonus')}
    if(name==='Rack'&&this.shells.length){const shell=this.shells.shift();this.ejectShell(shell,innerWidth*.62,innerHeight*.66);sound?.clack();if(shell&&level>=20){this.aiHp-=1;this.addCash(60,'Hot Eject')}if(!shell&&level>=5)this.bonusTurn=true;reloadAfterItem=!this.shells.length}
    if(name==='LoadedDie'&&this.shells.length){if(level>=20){this.shells[0]=confirm('Rigged Table: choose LIVE?')}else if(level>=10)this.shells=this.shells.map(v=>!v);else this.shells[0]=confirm('Bias this shell LIVE?')}
    if(name==='SmokeBomb')this.smoke=level>=5?2:1;
    this.playerItems.splice(i,1);if(reloadAfterItem){this.loadChamber();window.ui?.callout('RACKED THE LAST SHELL • NEW CHAMBER READY')}this.persist();window.ui?.refresh();if(this.aiHp<=0){this.endRound();return}this.schedule(()=>{this.lock=false;window.ui?.refresh()},350)
  }
  fire(target){
    if(this.lock||this.phase!=='PLAYER_FIRING_ANIMATION'||!this.gunPicked)return;
    if(!this.shells.length){this.lock=false;this.loadChamber();this.beginPlayerTurn();window.ui?.callout('CHAMBER EMPTY • RELOADED WITHOUT A SHOT');window.ui?.refresh();return}
    this.lock=true;this.phase='PLAYER_FIRING_ANIMATION';this.gunPicked=true;this.pendingTarget=target;this.data.stats.shotsFired=(this.data.stats.shotsFired||0)+1;const live=!!this.shells.shift();this.ejectShell(live,innerWidth*.5,innerHeight*.68);this.persist();window.ui?.refresh();
    this.schedule(()=>this.resolvePlayerShot(live,target),700)
  }
  resolvePlayerShot(live,target){
    if(target==='ai'){
      let dodge=live?this.opponentDodgeChance()+(this.smoke?-.4:0)-(this.data.skill.precision||0)*.05:0;if(this.aiCuffed>0)dodge=0;dodge=Math.max(.03,Math.min(.3,dodge));let evade=live&&Math.random()<dodge;if(this.data.activeBadge==='DeadeyeCrest'||(live&&(this.suppressNextDodge||this.suppressDodgeShots>0)))evade=false;if(live&&this.suppressNextDodge)this.suppressNextDodge=false;if(live&&this.suppressDodgeShots>0)this.suppressDodgeShots--;
      if(evade){this.aiAction='EVADED';window.ui?.callout('DEALER EVADED');this.saw=0;this.loseCash(15,'Missed / Evaded Shot');window.ui?.animateScene('ai-dodge')}
      else if(live){this.data.stats.shotsHit=(this.data.stats.shotsHit||0)+1;let damage=1+this.saw+(this.saw&&this.data.itemLevels.Saw>=20&&this.aiHp<=this.aiMax/2?1:0)+(this.data.skill.damage||0)+this.nextShotBonus;this.nextShotBonus=0;if(this.playerItems.includes('LaserSight')||this.data.selectedItems.includes('LaserSight'))damage+=1;if(live&&this.saw&&this.data.activeBadge==='LuckyBrass')damage+=1;this.aiHp=Math.max(0,this.aiHp-damage);this.addCash(25*this.multiplier(),'Live Hit');if(this.saw){this.saw=0;sound?.impact()}window.ui?.callout('LIVE HIT  •  '+damage+' DAMAGE');window.ui?.animateScene('ai-hit')}
      else{sound?.click();window.ui?.callout('BLUE BLANK')}
    }else{
      if(live){this.playerHp=Math.max(0,this.playerHp-(1+this.saw));sound?.boom();this.loseCash(25*this.multiplier(),'Live Hit Taken');window.ui?.callout('LIVE  •  YOU WERE HIT');window.ui?.animateScene('player-hit')}
      else{sound?.click();this.addCash(20*this.multiplier(),'Self-Blank Shot');window.ui?.callout('BLANK  •  BONUS TURN')}
      this.saw=0
    }
    this.saw=0;    this.phase='QTE_OR_RESOLUTION';window.ui?.animateResult(live?'hit':'blank');window.ui?.refresh();this.schedule(()=>this.afterPlayerShot(live,target),350)
  }
  afterPlayerShot(live,target){
    this.lock=false;if(this.phase==='MENU'||this.phase==='END')return;if(this.aiHp<=0||this.playerHp<=0){this.endRound();return}
    if(target==='self'&&!live){if(this.shells.length===0)this.loadChamber();this.beginPlayerTurn();this.bonusTurn=false;window.ui?.refresh();return}
    if(this.shells.length===0){this.loadChamber();this.phase='AI_TURN_START';window.ui?.refresh();this.schedule(()=>this.aiTurn(),300);return}
    this.phase='AI_TURN_START';window.ui?.refresh();this.aiTurn()
  }
  aiTurn(){
    if(this.phase!=='AI_TURN_START'||this.aiTurnPending)return;this.aiTurnPending=true;
    const turn=this.turnVersion;
    if(this.aiCuffed>0){this.aiCuffed--;this.aiAction='CUFFED • SKIPPED';window.ui?.callout('DEALER CUFFED');window.ui?.animateScene('ai-cuffed');this.schedule(()=>{if(turn!==this.turnVersion)return;this.beginPlayerTurn();window.ui?.refresh()},250);return}
    this.phase='AI_TURN_START';this.aiGun=true;
    const counts=this.remainingShells(),live=!!this.shells[0],knowsShell=!!this.aiProfile?.readsShell||this.aiHasLensIntel||counts.blank===0||this.shells.length===1;
    this.aiRead=knowsShell?this.shells[0]:null;
    const target=this.chooseAiTarget(live);this.pendingAiTarget=target;this.aiAction=target==='player'?'POINTS AT YOU':'AIMS AT THEMSELVES';window.ui?.refresh();
    const predicts=knowsShell&&live&&target==='player'&&!this.cuffedPlayer&&Math.random()<Math.min(.25,.05+Math.max(0,this.round-1)*.02);
    if(predicts){this.aiAction='POINTS AT YOU';window.ui?.refresh()}
    this.schedule(()=>{if(turn!==this.turnVersion)return;if(predicts){this.pendingAiTarget=target;this.predictionUsedForChamber=true;this.predictionActive=true;const duration=window.ui?.showPrediction()||1200;this.predictionTimer=this.schedule(()=>this.resolveAiPrediction(false,turn),duration)}else this.aiFire(turn)},predicts?350+Math.random()*450:300)
  }
  triggerAiPrediction(){if(!this.predictionActive)return;window.ui?.animateScene('player-dodge');window.ui?.animateScene('ai-dodge');this.resolveAiPrediction(true,this.turnVersion)}
  resolveAiPrediction(triggered,turn){if(!this.predictionActive||turn!==this.turnVersion)return;this.predictionActive=false;this.clearScheduledTask(this.predictionTimer);this.predictionTimer=null;window.ui?.closePrediction();if(triggered){this.playerHp=Math.max(0,this.playerHp-1);window.ui?.callout('AI PREDICTED YOU • DECOY COST 1 HP');window.ui?.refresh();if(this.playerHp<=0){this.endRound();return}}else window.ui?.callout('DECOY IGNORED • REAL DODGE NEXT');this.phase='AI_TURN_START';this.aiTurnPending=true;this.aiGun=true;window.ui?.refresh();this.schedule(()=>{if(turn!==this.turnVersion||this.phase==='MENU'||this.phase==='END')return;this.phase='AI_TURN_START';this.aiFire(turn,true)},150)}
  useAiItem(live,target,skipCuffs=false){
    let item=null;
    if(this.round>=4&&!this.aiHealingUsedThisRound&&this.aiHp<=this.aiMax-2&&this.aiItems.includes('Beer')&&Math.random()<.1+this.aiSkill*.4){item='Beer';this.aiHp=Math.min(this.aiMax,this.aiHp+1);this.aiHealingUsedThisRound=true}
    else if(this.round>=5&&live&&target==='player'&&!this.cuffedPlayer&&!skipCuffs&&this.aiItems.includes('Cuffs')&&Math.random()<.05+this.aiSkill*.35){item='Cuffs';this.cuffedPlayer=true;window.ui?.setCuffed(true);window.ui?.showCuffs()}
    else if(this.round>=3&&live&&target==='player'&&!this.aiSaw&&this.aiItems.includes('Saw')&&Math.random()<.1+this.aiSkill*.65){item='Saw';this.aiSaw=1}
    if(item){this.aiItems.splice(this.aiItems.indexOf(item),1);window.ui?.callout('DEALER USES '+item+' • '+this.aiItems.length+'/6 GEAR');window.ui?.showAiItem(item)}
    return item
  }
  aiFire(turn=this.turnVersion,predictionFollowup=false){
    if(turn!==this.turnVersion||this.phase==='MENU'||this.phase==='END')return;if(predictionFollowup&&this.predictionActive)return;if(this.phase!=='AI_TURN_START'){if(!this.aiTurnPending&&!predictionFollowup)return;this.phase='AI_TURN_START'}this.aiTurnPending=false;if(this.shells.length===0){this.loadChamber();this.phase='AI_TURN_START';window.ui?.refresh();this.schedule(()=>{if(turn===this.turnVersion)this.aiTurn()},300);return}this.phase='AI_FIRING';this.aiGun=true;this.gunPicked=true;const live=!!this.shells[0];const target=this.pendingAiTarget||this.chooseAiTarget(live);this.pendingAiTarget=null;const item=this.useAiItem(live,target,predictionFollowup);this.shells.shift();this.aiRead=null;this.ejectShell(live,innerWidth*.5,innerHeight*.66);this.aiAction=(item?'USES '+item.toUpperCase()+' • ':'')+(live?target==='self'?'LIVE • GAMBLING ON SELF':'LIVE • AIMING AT YOU':target==='self'?'BLANK • TAKING AN EXTRA TURN':'BLANK • AIMING AT YOU');window.ui?.refresh();sound?.clack();
    this.aiAction='SHOT FIRED • WAIT FOR IT';window.ui?.refresh();
    const outcomeDelay=live&&target==='player'&&!predictionFollowup?300+Math.random()*500:250;
    this.schedule(()=>{if(turn!==this.turnVersion)return;if(live&&target==='player'&&!this.cuffedPlayer)this.startIncomingDodge(live,target,turn);else this.resolveAiShot(live,false,target,turn)},outcomeDelay)
  }
  startIncomingDodge(live,target='player',turn=this.turnVersion){
    this.phase='QTE_OR_RESOLUTION';this.qteOpen=true;const qteLevel=this.data.skill.qte+(this.nextDodgeBonus||0);this.nextDodgeBonus=0;const duration=window.ui?.startDodgeQTE((success,reason)=>{if(turn===this.turnVersion&&this.qteOpen)this.resolveAiShot(live,success,target,turn,reason)},qteLevel);if(!Number.isFinite(duration)||duration<=0){this.resolveAiShot(live,false,target,turn,'timeout');return}this.qteResolutionTimer=this.schedule(()=>{this.qteResolutionTimer=null;if(turn!==this.turnVersion||!this.qteOpen||this.phase==='MENU'||this.phase==='END')return;window.ui?.cancelActiveQTE?.();this.resolveAiShot(live,false,target,turn,'timeout')},duration+500)
  }
  resolveAiShot(live,dodged=false,target='player',turn=this.turnVersion,missReason='wrong'){
    if(turn!==this.turnVersion)return;this.clearScheduledTask(this.qteResolutionTimer);this.qteResolutionTimer=null;this.qteOpen=false;this.gunPicked=false;this.aiGun=false;
    if(live&&target==='player')window.ui?.animateScene(dodged?'player-dodge':'player-hit');
    if(live&&target==='self'){this.aiHp=Math.max(0,this.aiHp-(1+(this.aiProfile?.damage||0)+(this.aiProfile?.corneredDamage&&this.aiHp<=this.aiMax/2?this.aiProfile.corneredDamage:0)+this.aiSaw));this.aiSaw=0;sound?.impact();window.ui?.callout('DEALER HIT THEMSELVES');window.ui?.animateScene('ai-hit')}
    else if(live&&!dodged){let dmg=1+(this.aiProfile?.damage||0)+(this.aiProfile?.corneredDamage&&this.aiHp<=this.aiMax/2?this.aiProfile.corneredDamage:0)+this.aiSaw;this.aiSaw=0;if(missReason==='timeout')dmg*=Math.max(1,2-Math.floor((this.data.skill.armor||0)/2));if(this.blockNextHit||this.blockHits>0){this.blockNextHit=false;if(this.blockHits>0)this.blockHits--;window.ui?.callout('ARMOR PLATE • HIT BLOCKED');dmg=0}else if(this.data.activeBadge==='TinShield'&&!this.tinUsed){this.tinUsed=true;window.ui?.callout('TIN SHIELD • BLOCKED');dmg=0}else{sound?.impact();this.loseCash(25*this.multiplier(),'Getting Shot');}this.playerHp=Math.max(0,this.playerHp-dmg);window.ui?.callout(dmg?(this.cuffedPlayer?'CUFFED • '+dmg+' DAMAGE':missReason==='timeout'?'TIME RAN OUT • '+dmg+' DAMAGE':'DODGE MISSED • '+dmg+' DAMAGE'):'BLOCKED')}
    else if(live){this.aiSaw=0;this.data.stats.shotsDodged=(this.data.stats.shotsDodged||0)+1;this.addCash((15+(this.data.skill.counter||0)*10)*this.multiplier(),'Close Call Dodge');sound?.chime();window.ui?.callout('CLOSE CALL • EVADED');window.ui?.animateScene('ai-dodge')}
    else{sound?.click();if(target==='self'){this.aiBonusTurn=true;window.ui?.callout('DEALER FOUND A BLANK • EXTRA TURN')}else window.ui?.callout('AI FIRED A BLANK')}
    if(live&&target==='player'){this.cuffedPlayer=false;window.ui?.setCuffed(false)}
    this.phase='ROUND_CHECK';this.persist();window.ui?.animateResult(dodged?'dodge':'hit');window.ui?.refresh();if(this.playerHp<=0||this.aiHp<=0){this.endRound();return}this.schedule(()=>{if(turn!==this.turnVersion||this.phase==='MENU'||this.phase==='END')return;if(!this.shells.length){const dealerKeepsTurn=this.aiBonusTurn;this.aiBonusTurn=false;this.loadChamber();if(dealerKeepsTurn){this.phase='AI_TURN_START';window.ui?.refresh();this.schedule(()=>{if(turn===this.turnVersion)this.aiTurn()},250)}else{this.beginPlayerTurn();window.ui?.refresh()}}else if(this.aiBonusTurn){this.aiBonusTurn=false;this.phase='AI_TURN_START';window.ui?.refresh();this.aiTurn()}else{this.beginPlayerTurn();this.aiAction='WAITING';window.ui?.refresh()}},300)
  }
  endRound(){
    if(this.phase==='END')return;this.clearScheduledTask(this.qteResolutionTimer);this.qteResolutionTimer=null;this.qteOpen=false;this.phase='END';this.lock=true;const dealerDefeated=this.aiHp<=0,cuffsRefreshed=dealerDefeated&&(this.itemCooldowns.Cuffs||0)>0;if(dealerDefeated)delete this.itemCooldowns.Cuffs;if(cuffsRefreshed)window.ui?.callout('DEALER DOWN • CUFFS COOLDOWN CLEARED');const win=dealerDefeated&&this.playerHp>0;if(win){this.addCash(60*this.round+(this.roundClearBonus||0),'Round Clear');this.roundClearBonus=0;this.data.stats.roundsWon=(this.data.stats.roundsWon||0)+1;this.data.stats.bestRound=Math.max(this.data.stats.bestRound,this.round);if(this.round>=20&&this.mode!=='endless'){this.addCash(200,'Run Victory Jackpot');this.data.stats.wins++;window.ui?.showEnd(true,this.receipt)}else{this.roundRewardPending=true;window.ui?.showRoundReward(this.round)}}else{this.data.stats.deaths++;this.data.stats.bestRound=Math.max(this.data.stats.bestRound,this.round);window.ui?.showEnd(false,this.receipt)}this.persist()
  }
  advanceRound(reward){
    if(reward&&typeof reward==='object'&&reward.roundUpgrade){
      const upgrade=window.ui?.roundUpgradeCatalog[reward.roundUpgrade];
      if(!upgrade)return;
      const effects=upgrade.effects||[{effect:upgrade.effect,value:upgrade.value||1}];
      for(const effect of effects){
        const value=effect.value||1;
        if(effect.effect==='maxHp'){this.playerMax+=value;this.playerHp=Math.min(this.playerMax,this.playerHp+value)}
        if(effect.effect==='heal')this.playerHp=Math.min(this.playerMax,this.playerHp+value);
        if(effect.effect==='cash')this.addCash(value,upgrade.name);
        if(effect.effect==='saw')this.data.itemLevels.Saw=(this.data.itemLevels.Saw||1)+value;
        if(effect.effect==='damage')this.nextShotBonus=(this.nextShotBonus||0)+value;
        if(effect.effect==='guard')this.blockHits=(this.blockHits||0)+value;
        if(effect.effect==='xray')this.revealNextCount=(this.revealNextCount||0)+value;
        if(effect.effect==='silencer')this.suppressDodgeShots=(this.suppressDodgeShots||0)+value;
        if(effect.effect==='reflex')this.nextDodgeBonus=(this.nextDodgeBonus||0)+value;
        if(effect.effect==='bounty')this.roundClearBonus=(this.roundClearBonus||0)+value;
      }
    }
    if(reward==='hp')this.playerMax++;
    if(reward==='heal')this.playerHp=Math.min(this.playerMax+1,this.playerHp+2);
    if(reward==='heal3')this.playerHp=Math.min(this.playerMax,this.playerHp+3);
    if(reward==='cash'||reward==='cash150'){const amount=reward==='cash'?75:150;this.data.cash+=amount;this.data.stats.totalCashEarned=(this.data.stats.totalCashEarned||0)+amount}
    if(reward==='saw')this.data.itemLevels.Saw=(this.data.itemLevels.Saw||1)+1;
    if(reward==='barrel')this.nextShotBonus=(this.nextShotBonus||0)+1;
    if(reward==='guard')this.blockNextHit=true;
    if(reward==='xray')this.revealNextShell=true;
    if(reward==='silencer')this.suppressNextDodge=true;
    if(reward==='reflex')this.nextDodgeBonus=(this.nextDodgeBonus||0)+1;
    this.round++;this.turnVersion++;this.chooseOpponent();
    this.aiBonusTurn=false;
    this.aiSaw=0;this.aiCuffed=0;this.cuffedPlayer=false;
    if(this.mode!=='hardcore')this.playerHp=Math.min(this.playerMax,this.playerHp+1+(this.data.skill.reserve||0));
    this.aiMax=4+Math.floor((this.round-1)*.8)+(this.aiProfile.hp||0);this.aiHp=this.aiMax;this.aiDodge=this.opponentDodgeChance();this.aiHealingUsedThisRound=false;
    this.data.stats.bestRound=Math.max(this.data.stats.bestRound,this.round);
    this.receipt=[];this.roundRewardPending=false;this.lock=false;
    this.persist();const chamberItems=this.loadChamber();this.beginPlayerTurn();window.ui?.showGame();window.ui?.refresh();window.ui?.callout(`ROUND ${this.round} • YOU +${chamberItems.playerItemsAdded} / AI +${chamberItems.aiItemsAdded} ITEMS`)
  }
}
window.GameEngine=GameEngine;

class GameEngine {
  constructor(){
    this.saveKey='black-chamber-save-v1';
    this.defaults={cash:0,rt:0,rebirthCount:0,mode:'standard',ownedItems:['Saw','Lens','Cuffs','Beer','Rack'],selectedItems:['Saw','Lens','Cuffs','Beer'],itemLevels:{Saw:1,Lens:1,Cuffs:1,Beer:1,Rack:1},ownedBadges:['LuckyBrass','TinShield'],activeBadge:'LuckyBrass',ownedSkins:['Rust Iron'],skin:'Rust Iron',roundUpgradeStock:{},stats:{runs:0,wins:0,deaths:0,bestRound:0,shotsDodged:0},skill:{hp:0,cash:0,qte:0,bonus:0}};
    this.data=this.load();
    this.phase='MENU';this.round=1;this.loadSize=0;this.shells=[];this.saw=0;this.aiGun=false;this.ejected=[];this.receipt=[];this.qteOpen=false;this.gunPicked=false;this.pendingTarget=null;this.lock=false;this.aiItems=['Saw','Cuffs','Beer'];this.aiCuffed=0;this.aiAction='WAITING';this.cuffedPlayer=false;this.turnVersion=0;
  }
  load(){try{return {...this.defaults,...JSON.parse(localStorage.getItem(this.saveKey)||'{}'),stats:{...this.defaults.stats,...JSON.parse(localStorage.getItem(this.saveKey)||'{}').stats},skill:{...this.defaults.skill,...JSON.parse(localStorage.getItem(this.saveKey)||'{}').skill}}}catch(e){return JSON.parse(JSON.stringify(this.defaults))}}
  persist(){localStorage.setItem(this.saveKey,JSON.stringify(this.data))}
  addCash(n,label){n=Math.max(0,Math.round(n*(this.mode==='hardcore'?2:1)*(1+this.data.rebirthCount*.15)*(1+this.data.skill.cash*.1)));this.data.cash+=n;this.receipt.push({label,value:n});this.persist()}
  loseCash(n,label){n=Math.max(0,Math.round(n*(1+(this.round-1)*.1)));const lost=Math.min(this.data.cash,n);this.data.cash-=lost;this.receipt.push({label,value:-lost});this.persist()}
  remainingShells(){return this.shells.reduce((counts,live)=>{counts[live?'live':'blank']++;return counts},{live:0,blank:0})}
  ejectShell(live,x,y){const now=Date.now();this.ejected=this.ejected.filter(shell=>now-shell.createdAt<900);this.ejected.push({live,x,y,createdAt:now})}
  chooseOpponent(){const archetypes=window.AI_ARCHETYPES||[];this.aiProfile=archetypes[Math.floor(Math.random()*archetypes.length)]||{name:'The House',passive:'Balanced aim and health.',dodge:.05};this.aiName=this.aiProfile.name;this.aiPassive=this.aiProfile.passive;this.aiRead=null}
  startRun(){
    this.turnVersion++;this.round=1;this.data.stats.runs++;this.receipt=[];this.mode=this.data.mode;this.chooseOpponent();this.aiItems=['Saw','Cuffs','Beer'];
    this.playerMax=6+this.data.skill.hp;this.playerHp=this.mode==='hardcore'?this.playerMax:this.playerMax;
    this.aiMax=6+Math.floor((this.round-1)*1.2)+(this.aiProfile.hp||0);this.aiHp=this.aiMax;this.aiDodge=this.aiProfile.dodge||0;this.playerSaws=0;this.playerItems=this.mode==='hardcore'?[]:[...this.data.selectedItems];this.ejected=[];this.tinUsed=false;
    this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;this.cuffedPlayer=false;this.aiCuffed=0;this.lock=false;this.loadChamber();this.persist();window.ui?.showGame()
  }
  stage(){return Math.min(3,Math.ceil(this.round/7))}
  multiplier(){const s=this.stage();return s===1?1:s===2?1.25:1.5+(s-3)*.25}
  loadChamber(){const extra=Math.floor((this.round-1)/4);const size=Math.min(8,4+extra);const count=Math.floor(Math.random()*(size-2))+2;let live=Math.max(1,Math.min(size-1,count));let blank=size-live;const pool=[];for(let i=0;i<live;i++)pool.push(true);for(let i=0;i<blank;i++)pool.push(false);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}this.shells=pool;this.loadSize=size;this.currentLiveCount=live;this.currentBlankCount=blank;if(this.aiProfile?.heal)this.aiHp=Math.min(this.aiMax,this.aiHp+this.aiProfile.heal);this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;this.aiAction='CHAMBER LOADED';window.ui?.chamberBanner(size,live,blank);window.ui?.refresh()}
  pickGun(){if(this.lock||this.phase!=='PLAYER_ITEMS_AND_GUN_CHOICE'||this.gunPicked)return;this.gunPicked=true;this.phase='PLAYER_FIRING_ANIMATION';sound?.clack();window.ui?.refresh()}
  useItem(name){if(this.lock||this.phase!=='PLAYER_ITEMS_AND_GUN_CHOICE'||this.gunPicked)return;const i=this.playerItems.indexOf(name);if(i<0)return;const level=this.data.itemLevels[name]||1;this.lock=true;this.aiAction=name.toUpperCase()+' LV.'+level;window.ui?.callout('YOU USED '+name+' LV.'+level);
    if(name==='Saw')this.saw=1;
    if(name==='Lens')window.ui?.callout('CHAMBER: '+(this.shells[0]?'LIVE':'BLANK'));
    if(name==='Cuffs'&&this.aiCuffed===0)this.aiCuffed=level>=10?2:1;
    if(name==='Beer'){this.playerHp=Math.min(this.playerMax,this.playerHp+(level>=20?2:1));if(level>=5)this.addCash(15,'Chug Bonus')}
    if(name==='Rack'&&this.shells.length){const shell=this.shells.shift();this.ejectShell(shell,innerWidth*.62,innerHeight*.66);sound?.clack();if(shell&&level>=20){this.aiHp-=1;this.addCash(60,'Hot Eject')}if(!shell&&level>=5)this.bonusTurn=true}
    if(name==='LoadedDie'&&this.shells.length){if(level>=10)this.shells=this.shells.map(v=>!v);else if(level>=20&&confirm('Rigged Table: choose LIVE?'))this.shells[0]=true;else this.shells[0]=confirm('Bias this shell LIVE?')}
    if(name==='SmokeBomb')this.smoke=level>=5?2:1;
    this.playerItems.splice(i,1);setTimeout(()=>{this.lock=false;window.ui?.refresh()},350)
  }
  fire(target){
    if(this.lock||this.phase!=='PLAYER_FIRING_ANIMATION'||!this.gunPicked)return;
    this.lock=true;this.phase='PLAYER_FIRING_ANIMATION';this.gunPicked=true;this.pendingTarget=target;const live=!!this.shells.shift();this.ejectShell(live,innerWidth*.5,innerHeight*.68);window.ui?.refresh();
    setTimeout(()=>this.resolvePlayerShot(live,target),700)
  }
  resolvePlayerShot(live,target){
    if(target==='ai'){
      let dodge=live?this.aiDodge+(this.stage()-1)*.05+(this.smoke?-.4:0):0;if(this.aiCuffed>0)dodge=Math.min(dodge,.05);dodge=Math.max(.05,Math.min(.35,dodge));let evade=live&&Math.random()<dodge;if(this.data.activeBadge==='DeadeyeCrest')evade=false;
      if(evade){this.aiAction='EVADED';window.ui?.callout('DEALER EVADED');this.saw=0;this.loseCash(15,'Missed / Evaded Shot');}
      else if(live){let damage=1+this.saw+(this.saw&&this.data.itemLevels.Saw>=20&&this.aiHp<=this.aiMax/2?1:0);if(this.playerItems.includes('LaserSight')||this.data.selectedItems.includes('LaserSight'))damage+=1;if(live&&this.saw&&this.data.activeBadge==='LuckyBrass')damage+=1;this.aiHp=Math.max(0,this.aiHp-damage);this.addCash(25*this.multiplier(),'Live Hit');if(this.saw){this.saw=0;sound?.impact()}window.ui?.callout('LIVE HIT  •  '+damage+' DAMAGE')}
      else{sound?.click();window.ui?.callout('BLUE BLANK')}
    }else{
      if(live){this.playerHp=Math.max(0,this.playerHp-(1+this.saw));sound?.boom();this.loseCash(25*this.multiplier(),'Live Hit Taken');window.ui?.callout('LIVE  •  YOU WERE HIT')}
      else{sound?.click();this.addCash(20*this.multiplier(),'Self-Blank Shot');window.ui?.callout('BLANK  •  BONUS TURN')}
      this.saw=0
    }
    this.phase='QTE_OR_RESOLUTION';setTimeout(()=>this.afterPlayerShot(live,target),650)
  }
  afterPlayerShot(live,target){
    this.lock=false;if(this.phase==='MENU'||this.phase==='END')return;if(this.aiHp<=0||this.playerHp<=0){this.endRound();return}if(this.shells.length===0){this.loadChamber();this.phase='AI_TURN_START';window.ui?.refresh();setTimeout(()=>this.aiTurn(),700);return}
    if(target==='self'&&!live){this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;this.bonusTurn=false;window.ui?.refresh();return}
    this.aiTurn()
  }
  aiTurn(){
    if(this.phase==='MENU'||this.phase==='END')return;
    const turn=this.turnVersion;
    if(this.aiCuffed>0){this.aiCuffed--;this.aiAction='CUFFED • SKIPPED';window.ui?.callout('DEALER CUFFED');setTimeout(()=>{if(turn!==this.turnVersion)return;if(this.aiCuffed>0){this.phase='AI_TURN_START'}this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;window.ui?.refresh()},900);return}
    this.phase='AI_TURN_START';this.aiGun=true;this.aiAction=this.aiProfile?.damage?'AGGRESSIVE AIM • +1 LIVE DAMAGE':'PICKS UP SHOTGUN';
    this.aiRead=this.aiProfile?.readsShell?this.shells[0]:null;window.ui?.refresh();setTimeout(()=>{if(turn===this.turnVersion)this.aiFire(turn)},900)
  }
  aiFire(turn=this.turnVersion){
    if(turn!==this.turnVersion||this.phase==='MENU'||this.phase==='END')return;if(this.shells.length===0){this.loadChamber();this.phase='AI_TURN_START';window.ui?.refresh();setTimeout(()=>{if(turn===this.turnVersion)this.aiTurn()},700);return}this.phase='AI_FIRING';this.aiGun=true;this.gunPicked=true;const live=!!this.shells.shift();const target=this.aiRead!==null?(live?'player':'self'):'player';this.aiRead=null;this.ejectShell(live,innerWidth*.5,innerHeight*.66);this.aiAction=live?'LIVE • AIMING AT YOU':target==='self'?'BLANK • AIMING AT SELF':'BLANK • AIMING AT YOU';window.ui?.refresh();sound?.clack();
    setTimeout(()=>{if(turn!==this.turnVersion)return;if(live&&target==='player'&&!this.cuffedPlayer)this.startIncomingDodge(live,target,turn);else this.resolveAiShot(live,false,target,turn)},650)
  }
  startIncomingDodge(live,target='player',turn=this.turnVersion){
    this.phase='QTE_OR_RESOLUTION';this.qteOpen=true;window.ui?.startDodgeQTE(success=>{if(turn===this.turnVersion)this.resolveAiShot(live,success,target,turn)},this.data.skill.qte)
  }
  resolveAiShot(live,dodged=false,target='player',turn=this.turnVersion){
    if(turn!==this.turnVersion)return;this.qteOpen=false;this.gunPicked=false;this.aiGun=false;
    if(live&&target==='self'){this.aiHp=Math.max(0,this.aiHp-(1+(this.aiProfile?.damage||0)));sound?.impact();window.ui?.callout('DEALER HIT THEMSELVES')}
    else if(live&&!dodged){let dmg=1+(this.aiProfile?.damage||0);if(this.data.activeBadge==='TinShield'&&!this.tinUsed){this.tinUsed=true;window.ui?.callout('TIN SHIELD • BLOCKED');dmg=0}else{sound?.impact();this.loseCash(25*this.multiplier(),'Getting Shot');}this.playerHp=Math.max(0,this.playerHp-dmg);window.ui?.callout(dmg?'LIVE HIT':'BLOCKED')}
    else if(live){this.addCash(15*this.multiplier(),'Close Call Dodge');sound?.chime();window.ui?.callout('CLOSE CALL  •  DODGED')}
    else{sound?.click();if(target==='self'){this.aiBonusTurn=true;window.ui?.callout('DEALER FOUND A BLANK • EXTRA TURN')}else window.ui?.callout('AI FIRED A BLANK')}
    this.phase='ROUND_CHECK';setTimeout(()=>{if(turn!==this.turnVersion||this.phase==='MENU'||this.phase==='END')return;if(this.playerHp<=0||this.aiHp<=0){this.endRound();return}if(!this.shells.length){this.aiBonusTurn=false;this.loadChamber()}else if(this.aiBonusTurn){this.aiBonusTurn=false;this.phase='AI_TURN_START';window.ui?.refresh();this.aiTurn()}else{this.phase='PLAYER_ITEMS_AND_GUN_CHOICE';this.gunPicked=false;this.aiAction='WAITING';window.ui?.refresh()}},750)
  }
  endRound(){
    if(this.phase==='END')return;this.phase='END';this.lock=true;let win=this.aiHp<=0&&this.playerHp>0;if(win){this.addCash(60*this.round,'Round Clear');this.data.stats.wins++;this.data.stats.bestRound=Math.max(this.data.stats.bestRound,this.round);if(this.round>=20&&this.mode!=='endless'){this.addCash(200,'Run Victory Jackpot');this.data.stats.wins++;window.ui?.showEnd(true,this.receipt)}else{this.roundRewardPending=true;window.ui?.showRoundReward(this.round)}}else{this.data.stats.deaths++;this.data.stats.bestRound=Math.max(this.data.stats.bestRound,this.round);window.ui?.showEnd(false,this.receipt)}this.persist()
  }
  advanceRound(reward){
    if(reward==='hp')this.playerMax++;
    if(reward==='heal')this.playerHp=Math.min(this.playerMax+1,this.playerHp+2);
    if(reward==='heal3')this.playerHp=Math.min(this.playerMax,this.playerHp+3);
    if(reward==='cash')this.data.cash+=75;
    if(reward==='cash150')this.data.cash+=150;
    if(reward==='saw')this.data.itemLevels.Saw=(this.data.itemLevels.Saw||1)+1;
    this.round++;this.turnVersion++;this.chooseOpponent();
    if(this.mode!=='hardcore')this.playerHp=Math.min(this.playerMax,this.playerHp+1);
    this.aiMax=6+Math.floor((this.round-1)*1.35)+(this.aiProfile.hp||0);this.aiHp=this.aiMax;this.aiDodge=this.aiProfile.dodge||0;this.aiItems=['Saw','Cuffs','Beer'];
    this.data.stats.bestRound=Math.max(this.data.stats.bestRound,this.round);
    this.receipt=[];this.roundRewardPending=false;this.lock=false;
    this.persist();this.loadChamber();window.ui?.showGame();window.ui?.refresh();
  }
}
window.GameEngine=GameEngine;

window.ITEM_CATALOG={
 Saw:{level:1,rebirth:0,description:'Adds +1 damage to the next Live shot.',detail:'Lv.5: 50% dodge pierce · Lv.10: stacked Saw use · Lv.20: execution damage'},
 Lens:{level:1,rebirth:0,description:'Reveal the next chambered shell.',detail:'Lv.5: Live glint · Lv.10: next Live position · Lv.20: full chamber'},
 Cuffs:{level:1,rebirth:0,description:'Skip the dealer’s next turn.',detail:'Lv.5: item discard · Lv.10: 2 turns · Lv.20: item lockout'},
 Injector:{level:1,rebirth:0,description:'Steal one item from the dealer.',detail:'Lv.5: open-box draw · Lv.10: retain chance · Lv.20: cash + bonus turn'},
 Rack:{level:1,rebirth:0,description:'Eject and reveal the current shell without firing.',detail:'Lv.5: bonus turn on Blank · Lv.10: Live returns · Lv.20: splash damage'},
 Beer:{level:1,rebirth:0,description:'Restore 1 HP, up to your maximum.',detail:'Lv.5: +$15 · Lv.10: overheal · Lv.20: +2 HP and bonus turn'},
 LoadedDie:{level:1,rebirth:1,description:'Bias or reveal the current shell.',detail:'Lv.5: reveal state · Lv.10: flip chamber · Lv.20: choose state + $75'},
 SmokeBomb:{level:1,rebirth:1,description:'Suppress dealer dodge and widen QTE timing.',detail:'Lv.5: 2-turn haze · Lv.10: dealer misfire chance · Lv.20: one free dodge'},
 BloodPact:{level:1,rebirth:2,description:'Spend 1 HP to draw power and extra cash.',detail:'Lv.5: next-hit damage · Lv.10: heal on hit · Lv.20: heal and cash'},
 LaserSight:{level:1,rebirth:2,description:'Reduces dealer dodge and boosts hit cash.',detail:'Lv.5: reveal shot · Lv.10: wider dodge · Lv.20: bonus damage'},
 Jammer:{level:1,rebirth:3,description:'Lock dealer items for 1–2 turns.',detail:'Lv.5: destroy item · Lv.10: jam Live shot · Lv.20: full volley blackout'},
 ChronoCoin:{level:1,rebirth:3,description:'Rewind a fatal or self-Live turn.',detail:'Lv.5: bonus turn · Lv.10: once-per-run heavy rewind · Lv.20: two rewinds'}
};
window.BADGE_CATALOG={
 LuckyBrass:{rebirth:0,description:'Lucky rounds deal +1 damage while the Saw is active.'},BountyStamp:{rebirth:0,description:'Live hits award an extra $10 bounty.'},
 ChamberLedger:{rebirth:0,description:'Shell counts and round payouts are revealed clearly.'},SalvagePass:{rebirth:1,description:'Items remain for 1 extra use each round.'},Meth:{rebirth:1,description:'Slows incoming dodge timing by 50%.'},TinShield:{rebirth:0,description:'+1 max HP and block 1 self-Live hit per match.'},
 PhantomReflex:{rebirth:1,description:'Rebirth dodge perk: gain a larger opening on incoming Live shots.'},BloodBaron:{rebirth:2,description:'Every Live hit restores 1 HP.'},SyndicateVIP:{rebirth:2,description:'Round-clear rewards are increased by 25%.'},
 DeadeyeCrest:{rebirth:3,description:'AI cannot evade your Live shots.'},GoldenChamber:{rebirth:3,description:'Blank and Live shell payouts receive a 50% boost.'}
};
window.BADGES=Object.fromEntries(Object.entries(window.BADGE_CATALOG).map(([k,v])=>[k,v.description===undefined?k:k]));
window.SKIN_CATALOG=['Rust Iron','Matte Obsidian','Crimson Lacquer','Gilded Barrel','Neon Syndicate','Ivory Vice','Void Chrome','Copper Jack'];
window.SKIN_REBIRTH_REQUIREMENTS={'Rust Iron':0,'Matte Obsidian':0,'Crimson Lacquer':1,'Gilded Barrel':1,'Neon Syndicate':2,'Ivory Vice':2,'Void Chrome':3,'Copper Jack':3};
window.AI_ARCHETYPES=[
 {name:'The Rookie',passive:'Unsteady aim; no special tricks.',dodge:.01,minRound:1},
 {name:'The House',passive:'Balanced aim and health.',dodge:.025,minRound:2},
 {name:'The Gambler',passive:'Takes risks when the chamber looks safe.',dodge:.035,riskTolerance:.08,minRound:4},
 {name:'The Trickster',passive:'Quick hands and sharper reflexes.',dodge:.07,minRound:5},
 {name:'The Broker',passive:'Reads the chamber and keeps blank turns.',dodge:.075,readsShell:true,minRound:7},
 {name:'The Syndicate',passive:'Live shots deal +1 damage.',dodge:.075,damage:1,minRound:9},
 {name:'The Enforcer',passive:'Hits harder after taking heavy damage.',dodge:.06,corneredDamage:1,minRound:11},
 {name:'The Warden',passive:'Starts each round with +2 HP.',dodge:.08,hp:2,minRound:13},
 {name:'The Phantom',passive:'Harder to hit; evasion rises with each round.',dodge:.12,minRound:15},
 {name:'The Saint',passive:'Reads the chamber and rarely wastes a shot.',dodge:.1,readsShell:true,minRound:18}
];

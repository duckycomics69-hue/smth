class TableCanvas {
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.w=0;this.h=0;this.mouse={x:0,y:0};this.t=0;this.aim='table';this.recoil=0;this.shake=0;this.gunHeld=false;this.aiAction='WAITING';this.aiFlinch=0;this.skin='Rust Iron';this.shells=[];this.ejected=[];this.resize=()=>this.fit();window.addEventListener('resize',this.resize);this.canvas.addEventListener('mousemove',e=>{const r=this.canvas.getBoundingCanvasRect?.()});window.addEventListener('mousemove',e=>{this.mouse.x=e.clientX;this.mouse.y=e.clientY});this.fit();this.loop=()=>this.draw();requestAnimationFrame(this.loop)}
  fit(){const d=window.devicePixelRatio||1;this.w=innerWidth;this.h=innerHeight;this.canvas.width=this.w*d;this.canvas.height=this.h*d;this.canvas.style.width=this.w+'px';this.canvas.style.height=this.h+'px';this.ctx.setTransform(d,0,0,d,0,0)}
  setState(s){this.phase=s.phase||'MENU';this.gunHeld=s.phase==='PLAYER_FIRING_ANIMATION'||s.phase==='AI_FIRING';this.aiGun=!!s.aiGun;this.aiName=s.aiName||this.aiName||'The House';this.aiPassive=s.aiPassive||'';this.skin=s.skin||this.skin;this.aim=s.aim||'table';this.aiAction=s.aiAction||'WAITING';this.aiFlinch=s.aiFlinch||0;this.shake=s.shake||0;this.recoil=s.recoil||0;this.shells=s.shells||[];this.ejected=s.ejected||[]}
  draw(){this.t+=.016;const c=this.ctx;c.save();if(this.shake>0){c.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake)}this.background(c);this.table(c);if(this.phase!=='MENU')this.opponent(c);this.gun(c);this.ejects(c);c.restore();requestAnimationFrame(this.loop)}
  background(c){const g=c.createLinearGradient(0,0,0,this.h);g.addColorStop(0,'#26292a');g.addColorStop(.55,'#141617');g.addColorStop(1,'#090a0a');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);c.fillStyle='rgba(238,234,224,.025)';for(let y=90;y<this.h*.62;y+=62)c.fillRect(0,y,this.w,1);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(0,this.h*.56,this.w,this.h*.44)}
  table(c){const y=this.h*.64;c.fillStyle='#3a2920';c.beginPath();c.moveTo(-30,y+55);c.lineTo(this.w+30,y+55);c.lineTo(this.w+100,this.h+40);c.lineTo(-100,this.h+40);c.closePath();c.fill();c.fillStyle='#211713';c.fillRect(0,y+55,this.w,12);c.strokeStyle='rgba(238,234,224,.08)';c.strokeRect(this.w*.04,y+18,this.w*.92,64);for(let i=0;i<6;i++){const x=this.w*.16+i*this.w*.14;c.fillStyle='#1b1d1e';c.beginPath();c.arc(x,y+50,26,0,Math.PI*2);c.fill();c.strokeStyle='rgba(238,234,224,.12)';c.stroke();}}
  opponent(c){
    const themes={
      'The House':{coat:'#252728',hat:'#111314',accent:'#b22f29',skin:'#75604c'},
      'The Broker':{coat:'#29343a',hat:'#171e23',accent:'#b99758',skin:'#92725c'},
      'The Syndicate':{coat:'#402326',hat:'#211518',accent:'#d04b3d',skin:'#76533f'},
      'The Warden':{coat:'#28333c',hat:'#18212a',accent:'#91a2a3',skin:'#806753'},
      'The Phantom':{coat:'#302c3a',hat:'#18151f',accent:'#9180c1',skin:'#6d5b55'},
      'The Saint':{coat:'#47413a',hat:'#2c2823',accent:'#d4bd87',skin:'#947d67'}
    };
    const theme=themes[this.aiName]||themes['The House'],cx=this.w*.5,cy=this.h*.29+(this.aiFlinch?3:0),look=(this.mouse.x-this.w/2)*.012;
    c.save();c.translate(cx,cy);c.translate(look,0);
    c.fillStyle=theme.coat;c.beginPath();c.moveTo(-95,85);c.quadraticCurveTo(-70,170,-150,300);c.lineTo(150,300);c.quadraticCurveTo(70,170,95,85);c.fill();
    c.fillStyle=theme.skin;c.beginPath();c.arc(0,-5,49,0,Math.PI*2);c.fill();
    c.fillStyle=theme.hat;c.beginPath();c.arc(0,-25,53,Math.PI,Math.PI*2);c.lineTo(48,-8);c.lineTo(-48,-8);c.fill();
    c.fillStyle='#d9c5a2';c.fillRect(-24,0,48,25);c.fillStyle=theme.hat;c.fillRect(-27,-48,54,7);
    c.fillStyle=theme.accent;c.beginPath();c.moveTo(-8,28);c.lineTo(8,28);c.lineTo(13,78);c.lineTo(0,91);c.lineTo(-13,78);c.closePath();c.fill();
    c.fillStyle='#080909';c.beginPath();c.arc(-16,-8,4,0,Math.PI*2);c.arc(16,-8,4,0,Math.PI*2);c.fill();
    c.strokeStyle='#080909';c.lineWidth=3;c.beginPath();c.moveTo(-18,25);c.lineTo(18,25);c.stroke();
    c.fillStyle='rgba(238,234,224,.78)';c.font='700 9px Trebuchet MS';c.textAlign='center';c.fillText((this.aiName||'THE HOUSE').toUpperCase(),0,-78);
    c.fillStyle='rgba(238,234,224,.58)';c.font='8px Trebuchet MS';c.fillText(this.aiPassive,0,-64);
    if(this.aiGun){c.save();c.translate(-68,220);c.rotate(-.72);c.fillStyle='#25282a';c.fillRect(-8,-82,16,110);c.fillStyle='#151718';c.fillRect(-4,-150,8,72);c.restore()}
    c.restore();
  }
  gun(c){if(this.aiGun)return;const tableY=this.h*.73,cx=this.w*.5+(this.aim==='ai'?10:this.aim==='self'?-110:0),py=this.h+(this.gunHeld? -this.h*.24:-this.h*.03)-this.recoil*28;c.save();c.translate(cx,py);c.rotate(this.aim==='ai'?-.11:this.aim==='self'?-1.15:-.02);c.fillStyle=this.skin==='Gilded Barrel'?'#b99b4d':this.skin==='Crimson Lacquer'?'#7e2521':this.skin==='Neon Syndicate'?'#4e9b9b':this.skin==='Matte Obsidian'?'#27292a':'#4a4b48';c.fillRect(-18,-80,36,150);c.fillStyle='#151718';c.fillRect(-12,-190,24,115);c.fillStyle='#0b0c0c';c.fillRect(-8,-220,16,32);c.fillStyle='#111';c.beginPath();c.moveTo(-54,-42);c.lineTo(54,-42);c.lineTo(34,74);c.lineTo(-34,74);c.closePath();c.fill();c.restore();}
  ejects(c){const now=Date.now();this.ejected=this.ejected.filter(e=>now-(e.createdAt||now)<900);this.ejected.forEach((e,i)=>{const age=now-(e.createdAt||now);const radius=(e.r||8)+Math.sin(this.t*8+i)*1.5;c.globalAlpha=1-age/900;c.fillStyle=e.live?'#c9352b':'#66aee8';c.beginPath();c.arc(e.x||this.w*.62+i*20,e.y||this.h*.66,radius,0,Math.PI*2);c.fill();c.fillStyle='rgba(238,234,224,.7)';c.fillRect((e.x||this.w*.62+i*20)-5,(e.y||this.h*.66)-5,10,3);c.globalAlpha=1})}
}
window.TableCanvas=TableCanvas;

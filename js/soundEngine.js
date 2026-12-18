class SoundEngine {
  constructor(){this.ctx=null;this.master=null;this.muted=false;this.volume=.6}
  init(){if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=this.muted?0:this.volume;this.master.connect(this.ctx.destination)}if(this.ctx.state==='suspended')this.ctx.resume()}
  setVolume(value){this.volume=Math.max(0,Math.min(1,Number(value)||0));if(this.master)this.master.gain.value=this.muted?0:this.volume}
  tone(freq,duration=0.08,type='square',gain=0.05,slide=0){this.init();if(this.muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),t+duration);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g).connect(this.master);o.start(t);o.stop(t+duration)}
  noise(duration=.12,gain=.08){this.init();if(this.muted)return;const n=Math.floor(this.ctx.sampleRate*duration),b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);const s=this.ctx.createBufferSource(),g=this.ctx.createGain(),f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;g.gain.value=gain;s.buffer=b;s.connect(f).connect(g).connect(this.master);s.start()}
  clack(){this.tone(180,.055,'square',.06,-80);this.tone(90,.08,'triangle',.04,-30)}
  click(){this.tone(420,.035,'square',.025,-180)}
  boom(){this.noise(.22,.16);this.tone(48,.38,'triangle',.16,-20)}
  impact(){this.noise(.16,.12);this.tone(58,.28,'sine',.12,-15)}
  chime(){this.tone(880,.12,'sine',.05,400);setTimeout(()=>this.tone(1200,.16,'sine',.04,200),80)}
  buzzer(){this.tone(110,.24,'sawtooth',.06,-30)}
  box(){this.tone(220,.08,'square',.05,-70);setTimeout(()=>this.tone(560,.04,'square',.025),100)}
  toggle(){this.muted=!this.muted;if(this.master)this.master.gain.value=this.muted?0:this.volume;return this.muted}
}
window.sound=new SoundEngine();

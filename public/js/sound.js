// All sound is generated here with WebAudio: no audio files. Off until the visitor asks for it.
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
export const AU={ctx:null,on:false,m:null,cb:[]};
function init(){if(AU.ctx)return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;const C=new AC();AU.ctx=C;AU.m=C.createGain();AU.m.gain.value=0;AU.m.connect(C.destination);
 const nb=C.createBuffer(2,C.sampleRate*2,C.sampleRate);for(let c=0;c<2;c++){const d=nb.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const bed=(type,f,q)=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(AU.m);s.start();return g};
 AU.wind=bed('lowpass',380,.8);AU.rain=bed('highpass',2400,.4);AU.hail=bed('bandpass',5200,2.2);
 // crickets: a 4.3 kHz tone pulsed ~27 times a second, in short chirps
 const cr=C.createBuffer(1,C.sampleRate*3,C.sampleRate),d=cr.getChannelData(0);for(let i=0;i<d.length;i++){const t=i/C.sampleRate,ch=(t%.75)<.34?1:0;d[i]=Math.sin(t*4300*6.283)*Math.pow(Math.max(0,Math.sin(t*27*6.283)),3)*ch*.5+Math.sin(t*3710*6.283)*Math.pow(Math.max(0,Math.sin(t*19*6.283+1)),4)*((t%1.5)<.6?1:0)*.3}
 const cs=C.createBufferSource();cs.buffer=cr;cs.loop=true;AU.cr=C.createGain();AU.cr.gain.value=0;cs.connect(AU.cr).connect(AU.m);cs.start();
 AU.th=[1,2,3].map(s=>thunderBuf(C,s));return true}
function thunderBuf(C,seed){const sr=C.sampleRate,len=Math.floor(sr*5.5),b=C.createBuffer(2,len,sr);let s=seed*7919;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
 for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let a1=0,a2=0;const ph=rnd()*6;
  for(let i=0;i<len;i++){const tt=i/sr;let x=0;
   if(tt<.006)x+=(tt<.003?1:-1)*.85;
   if(tt<.18&&rnd()<.3)x+=(rnd()*2-1)*(1-tt/.18)*.9;
   const k=Math.min(.45,.012+.32*Math.exp(-tt*2.2));a1+=k*((rnd()*2-1)-a1);a2+=k*(a1-a2);
   const env=Math.min(1,tt/.06)*Math.exp(-tt*.75)*(.55+.45*Math.abs(Math.sin(tt*1.9+ph+ch)*Math.sin(tt*.63+seed)));
   x+=a2*env*3.4;d[i]=Math.max(-1,Math.min(1,x*.75))}}
 return b}
export function thunder(delay,vol){if(!AU.on)return;const C=AU.ctx,s=C.createBufferSource(),g=C.createGain();s.buffer=AU.th[(Math.random()*3)|0];g.gain.value=vol;s.connect(g).connect(AU.m);s.start(C.currentTime+delay)}
export function bell(){if(!AU.on)return;const C=AU.ctx,t0=C.currentTime;[392,493.88,587.33,783.99].forEach((f,i)=>{const o=C.createOscillator(),m=C.createOscillator(),mg=C.createGain(),g=C.createGain(),st=t0+i*.07;o.frequency.value=f;m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*2,st);mg.gain.exponentialRampToValueAtTime(1,st+2.5);m.connect(mg).connect(o.frequency);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.12,st+.01);g.gain.exponentialRampToValueAtTime(.0005,st+3);o.connect(g).connect(AU.m);o.start(st);m.start(st);o.stop(st+3.2);m.stop(st+3.2)})}
export function whoosh(){if(!AU.on)return;const C=AU.ctx,t0=C.currentTime,s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();const b=C.createBuffer(1,C.sampleRate*.8,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;s.buffer=b;f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(300,t0);f.frequency.exponentialRampToValueAtTime(3000,t0+.5);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.25,t0+.25);g.gain.linearRampToValueAtTime(0,t0+.7);s.connect(f).connect(g).connect(AU.m);s.start(t0)}

export function tone(f=660,v=.05,l=.12){if(!AU.on)return;const C=AU.ctx,t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0004,t+l);o.connect(g).connect(AU.m);o.start(t);o.stop(t+l+.02)}
export function setSound(on){if(on&&!init())return;AU.on=on;store.set('fp_snd',on?'1':'0');if(AU.ctx){if(on)AU.ctx.resume();AU.m.gain.setTargetAtTime(on?.9:0,AU.ctx.currentTime,.3)}AU.cb.forEach(f=>f(on))}
export function ambience(E,scene){if(!AU.on)return;const t=AU.ctx.currentTime,q=scene==='console'?0:1;AU.wind.gain.setTargetAtTime((.05+.26*E.storm)*q,t,.4);AU.rain.gain.setTargetAtTime(.32*Math.max(0,E.storm-.55)*2*E.night*q,t,.4);AU.hail.gain.setTargetAtTime(.2*E.hail*q,t,.3);AU.cr.gain.setTargetAtTime(.035*Math.max(0,E.night-E.hail)*(1-Math.max(0,E.storm-.6)*2)*q,t,.5)}
document.addEventListener('visibilitychange',()=>{if(AU.ctx&&AU.on)document.hidden?AU.ctx.suspend():AU.ctx.resume()});

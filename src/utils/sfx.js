// Small synthesised sound set for the practice table. No audio files, nothing plays until the first tap.
const KEY='kan-sound';
let ctx,out,muted=false;
try{muted=localStorage.getItem(KEY)==='off';}catch{/* storage blocked: sound stays on for this visit */}

export const isMuted=()=>muted;
export function setMuted(next) {
  muted=next;
  try{localStorage.setItem(KEY,next?'off':'on');}catch{/* not remembered, still applied */}
}

function audio() {
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)return null;
  if(!ctx){ctx=new Ctx();out=ctx.createGain();out.gain.value=2.2;out.connect(ctx.destination);}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx;
}
function note(ac,{at=0,freq,to=freq,length=.12,type='sine',volume=.12}) {
  const t=ac.currentTime+at,osc=ac.createOscillator(),gain=ac.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(to,t+length);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(gain).connect(out);osc.start(t);osc.stop(t+length+.02);
}
// Filtered noise is what makes a card sound like paper instead of a beep.
function paper(ac,{at=0,length=.07,volume=.22,freq=2600}) {
  const t=ac.currentTime+at,size=Math.ceil(ac.sampleRate*length),buffer=ac.createBuffer(1,size,ac.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/size,2.4);
  const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
  source.buffer=buffer;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.8;gain.gain.value=volume;
  source.connect(filter).connect(gain).connect(out);source.start(t);
}
const SOUNDS={
  pick:ac=>paper(ac,{length:.04,volume:.14,freq:3400}),
  place:ac=>{paper(ac,{length:.06,volume:.24,freq:1900});note(ac,{freq:190,to:120,length:.06,volume:.07});},
  deal:ac=>{for(let i=0;i<13;i++)paper(ac,{at:i*.036,length:.05,volume:.13,freq:2300+i*70});},
  flip:ac=>{for(let i=0;i<5;i++)paper(ac,{at:.12+i*.045,length:.07,volume:.16,freq:2100});},
  point:ac=>{note(ac,{freq:880,length:.12,volume:.08,type:'triangle'});note(ac,{at:.07,freq:1318,length:.16,volume:.07,type:'triangle'});},
  lose:ac=>{note(ac,{freq:330,to:311,length:.2,volume:.09,type:'triangle'});note(ac,{at:.18,freq:262,to:233,length:.34,volume:.09,type:'triangle'});},
  // Pentatonic run on a ranat-like wooden tone.
  win:ac=>[523,587,659,784,880,1047].forEach((freq,i)=>note(ac,{at:i*.075,freq,length:.26,volume:.1,type:'triangle'})),
  derby:ac=>{[523,659,784,880,1047,1319,1568].forEach((freq,i)=>note(ac,{at:i*.07,freq,length:.3,volume:.11,type:'triangle'}));note(ac,{at:.56,freq:92,length:1.5,volume:.2});note(ac,{at:.56,freq:1047,length:1.1,volume:.08,type:'triangle'});}
};
export function playSfx(name) {
  if(muted||typeof window==='undefined')return;
  try{const ac=audio();if(ac)SOUNDS[name]?.(ac);}catch{/* sound is optional */}
}

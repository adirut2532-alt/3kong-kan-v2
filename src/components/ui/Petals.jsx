import React from 'react';
import '../../styles/celebrate.css';

// Marigold petals: what falls at a Thai celebration instead of confetti. Decorative only.
const PETALS=Array.from({length:26},(_,i)=>({
  '--x':`${(i*37+11)%100}%`,'--delay':`${((i*53)%90)/100}s`,'--fall':`${2.4+((i*29)%14)/10}s`,
  '--drift':`${((i*47)%80)-40}px`,'--turn':`${200+((i*71)%400)}deg`,'--size':`${9+((i*13)%9)}px`,'--tone':['#ffb52e','#f58a1f','#ffd15c','#ee6f1a'][i%4]
}));
export default function Petals() {
  return <div className="petals" aria-hidden="true">{PETALS.map((style,i)=><i key={i} style={style}/>)}</div>;
}

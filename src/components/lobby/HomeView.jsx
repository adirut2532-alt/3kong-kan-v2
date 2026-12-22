import React, { useState, lazy, Suspense } from 'react';
import { ArrowRight, Users, Bot, HelpCircle } from 'lucide-react';
import { Brand, GameButton, Sheet } from '../ui/GameUI.jsx';
const RulesGuide = lazy(() => import('../game/RulesGuide.jsx'));
export default function HomeView({ onStart, onPractice }) {
  const [help, setHelp] = useState(false);
  return <main className="raft-scene raft-scene--home">
    <div className="raft-scene__art" aria-hidden="true"/>
    <header className="raft-topline"><GameButton variant="secondary" className="home-help" onClick={()=>setHelp(true)}><HelpCircle size={18}/><span>วิธีเล่น</span></GameButton></header>
    <div className="raft-title"><Brand/><p>วงไพ่ริมแคว รอคุณอยู่</p></div>
    <div className="raft-hand" aria-hidden="true">{[['A','♠'],['A','♥'],['A','♦']].map(([rank,suit],i)=><div className={`raft-card ${i?'is-red':''}`} key={suit}><b>{rank}<small>{suit}</small></b><span>{suit}</span></div>)}</div>
    <section className="raft-scene__actions" aria-label="เริ่มเล่น">
      <GameButton className="home-practice" onClick={onPractice}><Bot size={24}/><span>เล่นกับ AI <small>เริ่มได้เลย ไม่ต้องสมัคร</small></span><ArrowRight size={22}/></GameButton>
      <GameButton variant="secondary" onClick={onStart}><Users size={22}/><span>เล่นกับเพื่อน</span><ArrowRight size={20}/></GameButton>
    </section>
    {help && <Sheet title="จัดไพ่ 3 กอง" onClose={()=>setHelp(false)}><Suspense fallback={<p className="muted">กำลังเปิดกติกา…</p>}><RulesGuide/></Suspense><GameButton onClick={()=>{setHelp(false);onPractice();}}>เล่นกับ AI</GameButton></Sheet>}
  </main>;
}

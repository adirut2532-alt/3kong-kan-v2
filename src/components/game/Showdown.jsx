import React,{useEffect,useRef,useState} from 'react';
import {RotateCcw,ChevronRight,X,Swords} from 'lucide-react';
import {handsByPlayerName} from '../../utils/roomSnapshot.js';
import {useEvent} from '../../hooks/useEvent.js';
import {PILES,handLabel,scoreBreakdown,showOrder,signed,tone} from '../../utils/scoreBreakdown.js';
import {Avatar,GameButton} from '../ui/GameUI.jsx';
import {lineFor,moodOf} from '../../utils/rivals.js';
import Petals from '../ui/Petals.jsx';
import '../../styles/showdown.css';

function Cards({cards,revealed}) {
  return <div className={`showdown-cards ${revealed?'is-open':''}`} aria-label={revealed?cards.map(c=>`${c.rank}${c.suit}`).join(' '):'ไพ่คว่ำ'}>
    {cards.map((c,i)=><div className="showdown-card" key={`${c.rank}${c.suit}`} style={{'--card-i':i}} aria-hidden="true"><div className="showdown-card__turn"><div className="showdown-card__back"/><div className={`showdown-card__face ${c.suit==='♥'||c.suit==='♦'?'is-red':''}`}><b>{c.rank}</b><small>{c.suit}</small><span>{c.suit}</span></div></div></div>)}
  </div>;
}

const KEYS=PILES.map(([key])=>key);
const NAMES=PILES.map(([,label])=>label);
const multiplierName=legs=>{
  const boosted=legs.filter(l=>l.sweep);
  return boosted.every(l=>l.derby)?'ดาร์บี้':boosted.some(l=>l.derby)?'ทะลุ/ดาร์บี้':'ทะลุ';
};

function SummaryLine({row}) {
  if(row.fouled)return <div className="showdown-parts"><span className="negative">ไพ่ฟาวล์</span></div>;
  return <div className="showdown-parts">
    {KEYS.map((key,i)=><span key={key} className={tone(row.piles[key])}>{NAMES[i]} {signed(row.piles[key])}</span>)}
    {row.multiplied!==0&&<span className={`is-multiplier ${tone(row.multiplied)}`}>{multiplierName(row.legs)} {signed(row.multiplied)}</span>}
    {row.foulPoints!==0&&<span className={tone(row.foulPoints)}>คนฟาวล์จ่าย {signed(row.foulPoints)}</span>}
  </div>;
}

function Reveal({rows,hands,focusName,round,onSfx,onClose}) {
  const ref=useRef(null);
  const [rowIndex,setRowIndex]=useState(0);
  const [revealed,setRevealed]=useState(false);
  const [settled,setSettled]=useState(false);
  const [replay,setReplay]=useState(0);
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const summary=rowIndex===3;
  const pile=KEYS[Math.min(rowIndex,2)];
  const derby=rows.find(r=>r.isDarby);
  const me=rows.find(r=>r.player.name===focusName);
  const swept=me?.legs.filter(l=>l.sweep&&l.total>0)||[];
  const shout=derby?{word:'ดาร์บี้',who:`${derby.player.name} ชนะทุกกองทุกขา`}:swept.length?{word:'ทะลุ',who:`คุณกินเรียบ ${swept.map(l=>l.opponent.name).join(' กับ ')}`}:null;
  const celebrate=summary&&me&&(derby?derby===me:me.total>0);
  const sfx=useEvent(name=>onSfx?.(name));
  const myPile=me?.piles[pile]||0;
  useEffect(()=>{
    const previous=document.activeElement;
    const dialog=ref.current;dialog.showModal();
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReduced(media.matches);
    media.addEventListener('change',update);
    return ()=>{dialog.close();media.removeEventListener('change',update);if(previous?.isConnected)previous.focus();};
  },[]);
  useEffect(()=>{
    if(summary)return;
    setRevealed(reduced);setSettled(reduced);
    if(reduced)return;
    sfx('flip');
    const open=setTimeout(()=>setRevealed(true),200);
    const result=setTimeout(()=>{setSettled(true);if(myPile>0)sfx('point');},950);
    return ()=>{clearTimeout(open);clearTimeout(result);};
  },[rowIndex,replay,reduced,summary,sfx,myPile]);
  const ending=derby&&derby===me?'derby':me&&me.total>0?'win':me&&me.total<0?'lose':'';
  useEffect(()=>{if(summary&&ending)sfx(ending);},[summary,ending,sfx]);
  const goTo=index=>{setRevealed(false);setSettled(false);setRowIndex(index);};
  const restart=()=>{goTo(0);setReplay(n=>n+1);};
  return <dialog ref={ref} className="showdown-dialog" aria-label="เปิดไพ่เทียบกัน" onCancel={onClose}>
    <header className="showdown-header"><h2>{summary?'สรุปทั้งโต๊ะ':`เปิดกอง${NAMES[rowIndex]}`}</h2><GameButton variant="icon" aria-label="ปิดการเทียบไพ่" onClick={onClose}><X size={22}/></GameButton></header>
    <div className="showdown-progress" aria-hidden="true">{NAMES.map((name,i)=><span key={name} className={rowIndex>=i?'is-current':''}/>)}</div>
    <div className="showdown-stage showdown-four-stage">
      <div className={`showdown-all-players ${summary?'is-summary':''}`} style={{'--seats':rows.length}}>{rows.map(row=>{
        const {player}=row;
        // Points build up pile by pile; multipliers and foul payments land on the summary.
        const opened=summary?3:rowIndex+(settled?1:0);
        const soFar=summary?row.total:KEYS.slice(0,opened).reduce((sum,key)=>sum+row.piles[key],0);
        const here=row.piles[pile];
        const line=lineFor(player,row.total,round);
        return <section key={player.id||player.name} className={`showdown-seat ${settled&&!summary&&here>0?'is-winner':''}`} aria-label={player.name}>
          <div className="showdown-person"><Avatar value={player.avatar} mood={summary?moodOf(row.total):settled?moodOf(row.fouled?-1:here):'calm'}/><strong>{player.name}{summary&&line&&<small>{line}</small>}</strong>
            <div className={`showdown-total ${tone(soFar)}`}><b>{signed(soFar)}</b><small>{summary?'รวมรอบนี้':'สะสม'}</small></div></div>
          {summary?<SummaryLine row={row}/>:<div className="showdown-play"><Cards cards={showOrder(hands[player.name]?.[pile]||[])} revealed={revealed}/>
            <div className={`showdown-verdict ${settled?'is-shown':''}`} aria-live="polite">{settled&&<><span>{row.fouled?'ฟาวล์':handLabel(hands[player.name]?.[pile]||[])}</span>{!row.fouled&&<b className={tone(here)}>{signed(here)}</b>}</>}</div></div>}
        </section>;
      })}</div>
      {summary&&derby&&<p className="showdown-announcement">{derby.player.name} ได้ดาร์บี้ ชนะทุกกองทุกขา</p>}
    </div>
    {celebrate&&<Petals/>}
    {summary&&shout&&<div className="shout" aria-hidden="true"><b>{shout.word}</b><span>{shout.who}</span></div>}
    <footer className="showdown-controls">{summary?<><GameButton variant="secondary" onClick={restart}><RotateCcw size={18}/> เปิดไพ่ซ้ำ</GameButton><GameButton onClick={onClose}>ดูผลของฉัน</GameButton></>:<><GameButton variant="secondary" onClick={()=>setRowIndex(3)}>ข้ามไปสรุป</GameButton><GameButton onClick={()=>goTo(Math.min(3,rowIndex+1))}>{rowIndex===2?'สรุปทั้งโต๊ะ':`เปิดกอง${NAMES[rowIndex+1]}`} <ChevronRight size={18}/></GameButton></>}</footer>
  </dialog>;
}

export default function Showdown({players,hands,focusName,round=0,onSfx}) {
  // Snapshot of completed hands; animations never write back to game state.
  const [snapshot]=useState(()=>{
    const mapped=handsByPlayerName(players,hands);
    const rows=players.length>1?scoreBreakdown(players,mapped):[];
    // The viewer's own hand comes first.
    return {hands:mapped,rows:[...rows].sort((a,b)=>(b.player.name===focusName)-(a.player.name===focusName))};
  });
  const [open,setOpen]=useState(true);
  if(!snapshot.rows.length)return null;
  return <><GameButton className="showdown-replay" variant="secondary" onClick={()=>setOpen(true)}><Swords size={19}/> เปิดไพ่ดูอีกครั้ง</GameButton>{open&&<Reveal {...snapshot} focusName={focusName} round={round} onSfx={onSfx} onClose={()=>setOpen(false)}/>}</>;
}

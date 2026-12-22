import React,{useState} from 'react';
import AnimatedScore from './AnimatedScore.jsx';
import {Avatar} from '../ui/GameUI.jsx';
import {handLabel,scoreBreakdown,signed,tone} from '../../utils/scoreBreakdown.js';
import {handsByPlayerName} from '../../utils/roomSnapshot.js';
import {lineFor,moodOf} from '../../utils/rivals.js';
import Petals from '../ui/Petals.jsx';
import '../../styles/round-result.css';


function MiniCards({cards}) {
  return <span className="mini-cards">{[...cards].sort((a,b)=>b.val-a.val).map(c=><i key={c.rank+c.suit} className={c.suit==='♥'||c.suit==='♦'?'is-red':''}>{c.rank}<small>{c.suit}</small></i>)}</span>;
}

function legNote(leg) {
  if(leg.foul)return leg.total===0?'ฟาวล์ทั้งคู่':leg.opponentFouled?'อีกฝ่ายฟาวล์':'คุณฟาวล์';
  if(leg.derby)return `ดาร์บี้ ${signed(leg.base)} ×${leg.multiplier}`;
  if(leg.sweep)return `ทะลุ ${signed(leg.base)} ×${leg.multiplier}`;
  const won=leg.rows.filter(r=>r.winner>0).length;
  return `ชนะ ${won} จาก 3 กอง`;
}

export default function RoundResult({players,hands,focusName,round=0}) {
  const [told]=useState(()=>scoreBreakdown(players,handsByPlayerName(players,hands)));
  const me=told.find(p=>p.player.name===focusName);
  if(!me)return null;
  const ranking=[...told].sort((a,b)=>b.total-a.total);
  const headline=me.fouled?'ไพ่ฟาวล์':me.isDarby?'ดาร์บี้! ชนะทุกกองทุกขา':me.total>0?'รอบนี้คุณได้แต้ม':me.total<0?'รอบนี้คุณเสียแต้ม':'รอบนี้เสมอตัว';
  // The rival with the most to say: whoever moved the most points this round.
  const loudest=[...told].filter(p=>p!==me).sort((a,b)=>Math.abs(b.total)-Math.abs(a.total))[0];
  const line=lineFor(loudest.player,loudest.total,round);
  return <section className="round-result" aria-label="ผลรอบนี้">
    {me.total>0&&<Petals/>}
    <div className={`round-hero round-hero--${tone(me.total)}`}><Avatar value={me.player.avatar} size="large" mood={moodOf(me.total)}/><span>{headline}</span><b><AnimatedScore value={me.total} unit=""/></b></div>
    {line&&<p className="round-quip"><Avatar value={loudest.player.avatar} mood={moodOf(loudest.total)}/><span><small>{loudest.player.name}</small>{line}</span></p>}
    <ol className="round-ranking">{ranking.map(p=><li key={p.player.id||p.player.name} className={p===me?'is-me':''}><Avatar value={p.player.avatar} mood={moodOf(p.total)}/><span>{p===me?'คุณ':p.player.name}</span><b className={tone(p.total)}>{signed(p.total)}</b></li>)}</ol>
    <h2>แต้มมาจากไหน</h2>
    {me.legs.map(leg=><details className="round-leg" key={leg.opponent.id||leg.opponent.name}>
      <summary>
        <Avatar value={leg.opponent.avatar} mood={moodOf(-leg.total)}/>
        <span className="round-leg__who"><strong>{leg.opponent.name}</strong><small>{legNote(leg)}</small></span>
        <b className={tone(leg.total)}>{signed(leg.total)}</b>
        {!leg.foul&&<span className="round-leg__piles">{leg.rows.map(r=><span key={r.key} className={tone(r.pts)}>{r.label} <b>{signed(r.pts)}</b></span>)}</span>}
      </summary>
      {leg.rows.map(r=><div className="round-leg__row" key={r.key}>
        <span className="round-leg__label">กอง{r.label}<b className={tone(r.pts)}>{r.winner>0?'ชนะ':r.winner<0?'แพ้':'เสมอ'}</b></span>
        <span className={r.winner>0?'is-winner':''}><MiniCards cards={r.myCards}/><small>คุณ · {handLabel(r.myCards)}</small></span>
        <span className={r.winner<0?'is-winner':''}><MiniCards cards={r.theirCards}/><small>{leg.opponent.name} · {handLabel(r.theirCards)}</small></span>
      </div>)}
    </details>)}
  </section>;
}

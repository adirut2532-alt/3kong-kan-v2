import React, { useState, useRef, useEffect } from 'react';
import { validArr, calcScores, SUIT_RANK } from '../utils/ruleEngine.js';
import ArrangementBoard from './game/ArrangementBoard.jsx';
import Showdown from './game/Showdown.jsx';
import {tidyPiles} from '../utils/scoreBreakdown.js';
import RoundResult from './game/RoundResult.jsx';
import RulesGuide from './game/RulesGuide.jsx';
import FoulConfirmation from './game/FoulConfirmation.jsx';
import {aiArrange} from '../utils/aiEngine.js';
import TableSurface from './game/TableSurface.jsx';
import '../styles/practice-gameplay.css';
import GameHeader from './game/GameHeader.jsx';
import {Avatar, GameButton, Sheet} from './ui/GameUI.jsx';
import {RIVALS} from '../utils/rivals.js';
import {isMuted, playSfx, setMuted} from '../utils/sfx.js';

const BOTS = RIVALS;

// Practice progress lives in this browser only; it never touches a member's real balance.
const SAVE_KEY = 'kan-practice-v1';
const FRESH = { chips:1000, bots:{ bot1:1000, bot2:1000, bot3:1000 }, rounds:0, wins:0, best:0 };
function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    const numbers = saved && [saved.chips, saved.rounds, saved.wins, saved.best, ...BOTS.map(b => saved.bots?.[b.id])];
    return numbers?.every(Number.isFinite) ? saved : FRESH;
  } catch { return FRESH; }
}
function saveProgress(progress) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode: keep playing without saving */ }
}

function makeDeck() {
  const d = [];
  const suits = ['♠','♥','♦','♣'];
  const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
  const valMap = {}; ranks.forEach((r, i) => valMap[r] = i + 2);
  for (const s of suits) for (const r of ranks) d.push({ suit: s, rank: r, val: valMap[r] });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function botArrange(cards) {
  return {...aiArrange(cards),done:true,foul:false};
}

export default function PracticeRoom({ player, onExit }) {
  const [phase, setPhase] = useState('menu');
  const [hand, setHand] = useState({ front:[], mid:[], back:[], unplaced:[], done:false, foul:false });
  const [selectedCard, setSelectedCard] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [botHands, setBotHands] = useState({});
  const [scores, setScores] = useState(null);
  const [progress, setProgress] = useState(loadProgress);
  const { chips: myChips, bots: botChips } = progress;
  const [showRules, setShowRules] = useState(false);
  const [soundOn, setSoundOn] = useState(() => !isMuted());
  const handRef = useRef(hand);
  const ghostRef = useRef(null);
  const ghostNumRef = useRef(null);
  const ghostSuitRef = useRef(null);
  const MAX = { front:3, mid:5, back:5 };

  useEffect(() => { handRef.current = hand; }, [hand]);

  function toggleSound() {
    setMuted(soundOn);
    setSoundOn(!soundOn);
    if (!soundOn) playSfx('point');
  }

  function autoArrange() {
    const allCards = [...hand.front, ...hand.mid, ...hand.back, ...hand.unplaced];
    if (allCards.length !== 13) return;
    setUndoStack(u => [...u.slice(-19), { front:[...hand.front], mid:[...hand.mid], back:[...hand.back], unplaced:[...hand.unplaced] }]);
    const result = botArrange(allCards);
    playSfx('flip');
    setHand(tidyPiles({ front:result.front, mid:result.mid, back:result.back, unplaced:[], done:false, foul:result.foul||false }));
  }

  function startPractice() {
    const deck = makeDeck();
    const myCards = deck.slice(0, 13).sort((a,b) => a.val - b.val || (SUIT_RANK[a.suit]||0) - (SUIT_RANK[b.suit]||0));
    const bh = {};
    BOTS.forEach((bot, i) => {
      bh[bot.name] = botArrange(deck.slice((i+1)*13, (i+2)*13));
    });
    setBotHands(bh);
    setHand({ front:[], mid:[], back:[], unplaced:myCards, done:false, foul:false });
    setSelectedCard(null);
    setUndoStack([]);
    setScores(null);
    setPhase('playing');
    playSfx('deal');
  }

  function resetChips() {
    setProgress(FRESH);
    saveProgress(FRESH);
  }

  function autoFillInto(h) {
    const empty = ['front','mid','back'].filter(r => h[r].length === 0);
    const partial = ['front','mid','back'].filter(r => h[r].length > 0 && h[r].length < MAX[r]);
    if (empty.length === 1 && partial.length === 0) {
      const r = empty[0];
      if (h.unplaced.length === MAX[r]) { h[r] = [...h.unplaced]; h.unplaced = []; }
    }
  }

  function dropCard(fromZone, fromIdx, toZone, toIdx) {
    setHand(prev => {
      const h = { front:[...prev.front], mid:[...prev.mid], back:[...prev.back], unplaced:[...prev.unplaced], done:prev.done, foul:prev.foul };
      const fromArr = h[fromZone]; const toArr = h[toZone];
      const card = fromArr[fromIdx]; if (!card) return prev;

      if (fromZone === toZone) {
        // Same zone reorder
        if (toIdx !== undefined && toIdx !== fromIdx && toIdx < fromArr.length) {
          const tmp = fromArr[toIdx];
          fromArr[toIdx] = card;
          fromArr[fromIdx] = tmp;
        }
        return h;
      }

      // Different zones
      if (toIdx !== undefined && toIdx < toArr.length) {
        // Drop onto a specific card → swap them
        const targetCard = toArr[toIdx];
        fromArr[fromIdx] = targetCard;
        toArr[toIdx] = card;
      } else if (toZone !== 'unplaced' && toArr.length >= MAX[toZone]) {
        // Zone full, no specific target → swap with last
        const d = toArr.pop();
        fromArr.splice(fromIdx, 1, d);
        toArr.push(card);
      } else {
        // Zone has space → just move
        fromArr.splice(fromIdx, 1);
        toArr.push(card);
      }
      autoFillInto(h);
      return tidyPiles(h);
    });
  }

  function moveCardTo(targetZone) {
    if (!selectedCard) return;
    let src=null, srcIdx=-1;
    for (const k of ['front','mid','back','unplaced']) {
      const i = hand[k].indexOf(selectedCard);
      if (i >= 0) { src=k; srcIdx=i; break; }
    }
    if (!src || src === targetZone) { setSelectedCard(null); return; }
    setUndoStack(u => [...u.slice(-19), { front:[...hand.front], mid:[...hand.mid], back:[...hand.back], unplaced:[...hand.unplaced] }]);
    dropCard(src, srcIdx, targetZone);
    playSfx('place');
    setSelectedCard(null);
  }

  function handleCardTap(card, zone, idx) {
    if (hand.done) return;
    if (selectedCard && selectedCard !== card) {
      let prevZone=null, prevIdx=-1;
      for (const k of ['front','mid','back','unplaced']) {
        const pi = hand[k].indexOf(selectedCard);
        if (pi >= 0) { prevZone=k; prevIdx=pi; break; }
      }
      if (prevZone) {
        setUndoStack(u => [...u.slice(-19), { front:[...hand.front], mid:[...hand.mid], back:[...hand.back], unplaced:[...hand.unplaced] }]);
        setHand(prev => {
          const h = { front:[...prev.front], mid:[...prev.mid], back:[...prev.back], unplaced:[...prev.unplaced], done:prev.done, foul:prev.foul };
          const a = h[prevZone]; const b = h[zone];
          if (prevZone === zone) { const tmp = a[prevIdx]; a[prevIdx] = a[idx]; a[idx] = tmp; }
          else { const tmp = b[idx]; b[idx] = a[prevIdx]; a[prevIdx] = tmp; }
          return prevZone === zone ? h : tidyPiles(h);
        });
      }
      playSfx('place');
      setSelectedCard(null);
    } else {
      playSfx('pick');
      setSelectedCard(selectedCard === card ? null : card);
    }
  }

  function handleUndo() {
    if (!undoStack.length) return;
    const prev = undoStack[undoStack.length - 1];
    setHand(h => ({ ...h, front:prev.front, mid:prev.mid, back:prev.back, unplaced:prev.unplaced }));
    setUndoStack(u => u.slice(0,-1));
  }

  function handleReset() {
    setUndoStack(u => [...u.slice(-19), { front:[...hand.front], mid:[...hand.mid], back:[...hand.back], unplaced:[...hand.unplaced] }]);
    setHand(h => ({ front:[], mid:[], back:[], unplaced:[...h.front,...h.mid,...h.back,...h.unplaced], done:false, foul:false }));
  }

  function handleSwapMidBack() {
    setUndoStack(u => [...u.slice(-19), { front:[...hand.front], mid:[...hand.mid], back:[...hand.back], unplaced:[...hand.unplaced] }]);
    setHand(h => ({ ...h, mid:[...h.back], back:[...h.mid] }));
    playSfx('place');
  }

  const [confirmFoul, setConfirmFoul] = useState(false);
  function handleSubmit(foulConfirmed = false) {
    if (hand.front.length !== 3 || hand.mid.length !== 5 || hand.back.length !== 5) return;
    const isFoul = !validArr(hand.front, hand.mid, hand.back);
    if (isFoul && foulConfirmed !== true) { setConfirmFoul(true); return; }
    setConfirmFoul(false);

    const allHands = { [player.name]: { front:hand.front, mid:hand.mid, back:hand.back, foul:isFoul, done:true }, ...botHands };
    const allPlayers = [{ name:player.name, avatar:player.avatar||'🦊', id:'me' }, ...BOTS];
    const sc = calcScores(allPlayers, allHands);
    setScores(sc);

    const pointsOf = name => sc.find(s => s.name === name)?.roundScore || 0;
    const mine = pointsOf(player.name);
    const next = {
      chips: progress.chips + mine,
      bots: Object.fromEntries(BOTS.map(b => [b.id, progress.bots[b.id] + pointsOf(b.name)])),
      rounds: progress.rounds + 1,
      wins: progress.wins + (mine > 0 ? 1 : 0),
      best: Math.max(progress.best, mine)
    };
    setProgress(next);
    saveProgress(next);
    setHand(h => ({...h, done:true}));
    setPhase('results');
  }

  function onCardPointerDown(e, card, zone, idx) {
    if (hand.done) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    const isRed = card.suit === '♥' || card.suit === '♦';
    el.style.opacity = '0.3';
    const g = ghostRef.current;
    if (g) {
      g.className = `poker-card ${isRed ? 'red-card' : 'black-card'}`;
      if (ghostNumRef.current) ghostNumRef.current.textContent = card.rank;
      if (ghostSuitRef.current) ghostSuitRef.current.textContent = card.suit;
      g.style.display = 'flex';
      g.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -55%) scale(1.1) rotate(5deg)`;
    }
    let moved = false;
    // A finger always wobbles a little; below 8px it is still a tap.
    const startX = e.clientX, startY = e.clientY;
    let lastZoneEl = null;
    function clearHover() { if (lastZoneEl) { lastZoneEl.style.outline = ''; lastZoneEl.style.background = ''; lastZoneEl = null; } }
    function onMove(ev) {
      ev.preventDefault();
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 8) return;
      moved = true;
      if (g) g.style.transform = `translate(${ev.clientX}px, ${ev.clientY}px) translate(-50%, -55%) scale(1.1) rotate(5deg)`;
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const dz = under ? under.closest('[data-zone]') : null;
      if (lastZoneEl && lastZoneEl !== dz) { lastZoneEl.style.outline = ''; lastZoneEl.style.background = ''; }
      if (dz) { dz.style.outline = '2px solid #40e880'; dz.style.background = 'rgba(64,232,128,0.13)'; lastZoneEl = dz; }
    }
    function onUp(ev) {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      if (g) g.style.opacity = '0';
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      if (g) { g.style.opacity = ''; g.style.display = 'none'; }
      clearHover();
      el.style.opacity = '';
      if (ev.type === 'pointercancel') return;
      if (!moved) {
        handleCardTap(card, zone, idx);
        return;
      }

      // Detect target card or zone
      const targetCard = under ? under.closest('[data-card-zone]') : null;
      const dzEl = under ? under.closest('[data-zone]') : null;

      let toZone, toIdx;
      if (targetCard) {
        toZone = targetCard.dataset.cardZone;
        toIdx = parseInt(targetCard.dataset.cardIdx, 10);
      } else if (dzEl) {
        toZone = dzEl.dataset.zone;
        toIdx = undefined;
      }

      if (!toZone) return;
      if (toZone === zone && toIdx === idx) return; // same card, do nothing

      const cur = handRef.current;
      setUndoStack(prev => [...prev.slice(-19), { front:[...cur.front], mid:[...cur.mid], back:[...cur.back], unplaced:[...cur.unplaced] }]);
      dropCard(zone, idx, toZone, toIdx);
      playSfx('place');
    }
    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  function renderCard(c, i, zone) {
    const isRed = c.suit === '♥' || c.suit === '♦';
    return (
      <div key={zone+i} data-card-zone={zone} data-card-idx={i}
        className={`poker-card ${selectedCard===c?'glow-bonus':''} ${isRed?'red-card':'black-card'}`}
        onPointerDown={(e) => onCardPointerDown(e, c, zone, i)}
        style={{ touchAction:'none', userSelect:'none', cursor:'grab' }}>
        <span className="card-num" style={{ fontSize:'20px', fontWeight:900, lineHeight:1 }}>{c.rank}</span>
        <span className="card-suit" style={{ fontSize:'26px', lineHeight:1 }}>{c.suit}</span>
      </div>
    );
  }

  const tableSeats = BOTS.map((bot,i)=>({player:{...bot,chips:botChips[bot.id]},pos:['felt-pos-top','felt-pos-left','felt-pos-right'][i]}));
  const self = {...player,chips:myChips};
  if (phase === 'menu') return <main className="raft-scene raft-scene--menu">
    <div className="raft-scene__art" aria-hidden="true"/>
    <GameHeader title="วงซ้อมบนแพ" subtitle="เล่นกับ AI 3 คน ใช้ชิปฝึก" onBack={onExit} soundOn={soundOn} onSound={toggleSound}/>
    <ul className="raft-plates" aria-label="คู่แข่ง">{[BOTS[1],BOTS[0],BOTS[2]].map(bot=><li key={bot.id}><strong>{bot.name}</strong><span className="chip-count">{botChips[bot.id].toLocaleString('th-TH')}</span></li>)}</ul>
    <section className="raft-scene__actions" aria-label="เริ่มเล่น">
      <p className="raft-me"><Avatar value={self.avatar}/><span>ชิปฝึกของคุณ<b className="chip-count">{myChips.toLocaleString('th-TH')}</b></span>{progress.rounds>0&&<small>เล่นแล้ว {progress.rounds} รอบ ได้แต้ม {progress.wins} รอบ<button className="text-button" onClick={resetChips}>เริ่มนับใหม่</button></small>}</p>
      <GameButton onClick={startPractice}>แจกไพ่</GameButton>
      <GameButton variant="secondary" onClick={()=>setShowRules(true)}>กติกาและแต้ม</GameButton>
    </section>
    {showRules&&<Sheet title="กติกาและแต้ม" onClose={()=>setShowRules(false)}><RulesGuide/></Sheet>}
  </main>;
  if (phase === 'playing') return <main className="game-session practice-gameplay">
    {confirmFoul && <FoulConfirmation onCancel={()=>setConfirmFoul(false)} onConfirm={()=>handleSubmit(true)}/>}
    <GameHeader title="ห้องซ้อม" subtitle={`ชิปฝึก ${myChips.toLocaleString('th-TH')}`} onBack={()=>setPhase('menu')} soundOn={soundOn} onSound={toggleSound}/>
    <div ref={ghostRef} className="poker-card" style={{position:'fixed',left:0,top:0,display:'none',pointerEvents:'none',zIndex:9999,opacity:.95,willChange:'transform',transition:'none'}}><span ref={ghostNumRef} className="card-num"/><span ref={ghostSuitRef} className="card-suit"/></div>
    <div className="game-play-layout"><TableSurface seats={tableSeats} self={self} hands={botHands} compact status="กำลังจัดไพ่"/><ArrangementBoard hand={hand} selectedCard={selectedCard} renderCard={renderCard} moveCardTo={moveCardTo} onUndo={handleUndo} onReset={handleReset} onSwap={handleSwapMidBack} onAuto={autoArrange} onSubmit={handleSubmit} undoCount={undoStack.length}/></div>
  </main>;

  // ── RESULTS SCREEN ──
  const allHands = {...botHands,[player.name]:{...hand,foul:!validArr(hand.front,hand.mid,hand.back)}};
  return <main className="game-session practice-results">
    <GameHeader title="ผลรอบนี้" subtitle={`ชิปฝึก ${myChips.toLocaleString('th-TH')}`} onBack={()=>setPhase('menu')} soundOn={soundOn} onSound={toggleSound}/>
    <div className="practice-results__scroll">
      <RoundResult players={scores||[]} hands={allHands} focusName={player.name} round={progress.rounds}/>
      <Showdown players={scores||[]} hands={allHands} focusName={player.name} round={progress.rounds} onSfx={playSfx}/>
      <button className="text-button" onClick={()=>setShowRules(true)}>ดูตารางแต้มและกติกา</button>
    </div>
    <div className="practice-results__next"><GameButton onClick={startPractice}>เล่นรอบต่อไป</GameButton></div>
    {showRules&&<Sheet title="กติกาและแต้ม" onClose={()=>setShowRules(false)}><RulesGuide/></Sheet>}
  </main>;
}

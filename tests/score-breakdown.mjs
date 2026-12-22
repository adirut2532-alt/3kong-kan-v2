import assert from 'node:assert/strict';
import {calcScores,makeDeck,validArr} from '../src/utils/ruleEngine.js';
import {smartArrange} from '../src/utils/smartArrange.js';
import {foulPenalty,foulReason,pointTable,scoreBreakdown,showOrder,tidyPiles} from '../src/utils/scoreBreakdown.js';

const players=Array.from({length:4},(_,i)=>({id:`p${i}`,name:`ผู้เล่น ${i}`,avatar:'🦊'}));
let seed=20261222,sweeps=0,derbies=0,fouls=0;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const deal=()=>{const d=makeDeck();for(let i=51;i>0;i--){const j=Math.floor(random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;};
const explain=(count,hands)=>{
  const active=players.slice(0,count),engine=calcScores(active,hands),told=scoreBreakdown(active,hands);
  told.forEach((p,i)=>{
    const legs=p.legs.reduce((sum,l)=>sum+l.total,0);
    assert.equal(legs,engine[i].roundScore,'legs add up to the engine total');
    assert.equal(p.total,engine[i].roundScore);
    assert.equal(p.piles.front+p.piles.mid+p.piles.back+p.multiplied+p.foulPoints,p.total,'pile totals + multipliers + fouls add up');
    assert.equal(p.legs.length,count-1);
    for(const l of p.legs){if(l.sweep)sweeps++;if(l.derby)derbies++;if(l.foul)fouls++;}
  });
};
for(let n=0;n<400;n++) {
  const deck=deal();
  // Weak random piles make sweeps and Derby common enough to be exercised.
  const hands=Object.fromEntries(players.map((p,i)=>{
    const cards=deck.slice(i*13,i*13+13);
    const h=n%3?smartArrange(cards):{front:cards.slice(0,3),mid:cards.slice(3,8),back:cards.slice(8)};
    return [p.name,{...h,foul:!validArr(h.front,h.mid,h.back)}];
  }));
  for(const count of [2,3,4])explain(count,hands);
}
assert.ok(sweeps&&derbies&&fouls,'fixtures must cover sweep, Derby and foul');

// The reason shown to the player must agree with the engine's own verdict.
for(let n=0;n<3000;n++) {
  const c=deal(),h={front:c.slice(0,3),mid:c.slice(3,8),back:c.slice(8,13)};
  assert.equal(foulReason(h)===null,validArr(h.front,h.mid,h.back));
}
assert.equal(foulReason({front:[],mid:[],back:[]}),null);

// The practice detail panel used to call two full houses a draw.
const card=t=>({rank:t.slice(0,-1),suit:t.slice(-1),val:{A:14,K:13,Q:12,J:11}[t.slice(0,-1)]||Number(t.slice(0,-1))});
const hand=(f,m,b)=>({front:f.split(' ').map(card),mid:m.split(' ').map(card),back:b.split(' ').map(card),foul:false});
const mine=scoreBreakdown(players.slice(0,2),{
  [players[0].name]:hand('3♣ 3♥ 3♠','5♣ 5♦ 5♠ Q♣ Q♥','9♦ 9♥ A♣ A♦ A♠'),
  [players[1].name]:hand('7♥ 7♠ Q♦','6♦ 4♥ 6♠ 4♣ 6♣','10♦ 10♠ 10♥ 10♣ 2♠')
})[0].legs[0];
assert.deepEqual(mine.rows.map(r=>[r.winner,r.pts]),[[1,5],[-1,-2],[-1,-6]]);
assert.equal(mine.total,-3);

// Reveal order: made hand first, biggest on the left, input untouched.
for(const [dealt,shown] of [['3♣ 6♦ A♥ A♣ A♦','A♣ A♥ A♦ 6♦ 3♣'],['3♠ K♥ 3♦ 6♥ 3♥','3♠ 3♥ 3♦ K♥ 6♥'],['2♦ 4♠ 4♦ A♠ 4♥','4♠ 4♥ 4♦ A♠ 2♦'],['9♥ 9♠ 8♦ 8♣ 2♥','9♠ 9♥ 8♦ 8♣ 2♥'],['7♥ Q♣ Q♥','Q♣ Q♥ 7♥'],['5♦ 9♦ 6♦ 8♦ 7♦','9♦ 8♦ 7♦ 6♦ 5♦']]) {
  const cards=dealt.split(' ').map(card),before=JSON.stringify(cards);
  const got=showOrder(cards).map(c=>c.rank+c.suit),want=shown.split(' ');
  assert.deepEqual(got.map(t=>t.slice(0,-1)),want.map(t=>t.slice(0,-1)));assert.equal(JSON.stringify(cards),before);
}

// Full piles are laid out pair-first; a pile still being filled keeps the player's order.
const laid=tidyPiles({front:'9♦ K♦ K♥'.split(' ').map(card),mid:'3♣ A♥ 3♦'.split(' ').map(card),back:'2♠ 8♠ 2♥ 8♥ K♣'.split(' ').map(card),unplaced:[],done:false});
assert.deepEqual([laid.front,laid.mid,laid.back].map(p=>p.map(c=>c.rank).join(' ')),['K K 9','3 A 3','8 8 2 2 K']);

const table=pointTable();
assert.ok(table.every(r=>[r.front,r.mid,r.back].some(Boolean)));
assert.equal(foulPenalty(),6);
// Owner's pay table (confirmed 2026-12-22): a special hand replaces the pile's 1 point.
assert.deepEqual(Object.fromEntries(table.map(r=>[r.name,[r.front,r.mid,r.back]])),{
  'ไพ่ทั่วไป':[1,1,1],'คู่ A':[2,1,1],'ตอง':[5,1,1],'ตอง A':[8,1,1],
  'ฟูลเฮ้าส์':[null,2,1],'ฟูลเฮ้าส์ A':[null,4,2],'สี่ตัว':[null,12,6],'สี่ตัว A':[null,16,8],
  'สตรีทฟลัช':[null,14,7],'ฟลัชหลวง':[null,16,8]
});
// His worked example: straight flush back + plain middle + AA front, 10 points a leg; sweep 20, Derby 40.
const derbyHands=Object.fromEntries([
  hand('A♠ A♥ 9♦','Q♠ Q♥ J♦ J♣ 4♥','9♣ 8♣ 7♣ 6♣ 5♣'),hand('K♠ K♥ 3♦','8♠ 8♥ 7♦ 6♥ 2♠','10♠ 10♥ 10♦ 4♠ 2♥'),
  hand('5♠ 5♥ 3♠','9♠ 9♥ 7♥ 6♠ 2♦','J♠ J♥ 8♦ 4♦ 3♥'),hand('6♦ 7♠ 10♣','2♣ 3♣ 4♣ 5♦ K♦','K♣ Q♦ Q♣ A♦ A♣')
].map((h,i)=>[players[i].name,h]));
const champion=scoreBreakdown(players,derbyHands)[0];
assert.ok(champion.isDarby);assert.deepEqual(champion.legs.map(l=>[l.base,l.total]),[[10,40],[10,40],[10,40]]);
assert.equal(scoreBreakdown(players.slice(0,2),derbyHands)[0].total,20);
console.log(`Score breakdown: 1,200 tables match the engine (${sweeps} sweep, ${derbies} Derby, ${fouls} foul legs); 3,000 foul reasons agree`);

import assert from 'node:assert/strict';
import {calcScores,cmpH,evalHand,makeDeck,validArr} from '../src/utils/ruleEngine.js';
import {smartArrange,strengthOf} from '../src/utils/smartArrange.js';
let seed=20261223;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const shuffled=()=>{const d=makeDeck();for(let i=51;i>0;i--){const j=Math.floor(random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;};
// The search compares piles by one number; it must never disagree with the engine.
for(let i=0;i<20000;i++){const d=shuffled(),n=i%3?5:3,a=d.slice(0,n),b=d.slice(n,n*2);assert.equal(Math.sign(strengthOf(a)-strengthOf(b)),cmpH(a,b));}
// Plain play: strongest back, then strongest middle. Same cards, same table, one seat swapped.
const pick=(cards,k,at=0,chosen=[])=>{if(chosen.length===k)return [chosen];const out=[];for(let i=at;i<=cards.length-(k-chosen.length);i++)out.push(...pick(cards,k,i+1,[...chosen,cards[i]]));return out;};
const top=list=>list.map(c=>({c,e:evalHand(c)})).reduce((a,b)=>b.e.rank>a.e.rank||(b.e.rank===a.e.rank&&b.e.key>a.e.key)?b:a).c;
const plain=cards=>{const back=top(pick(cards,5)),rest=cards.filter(c=>!back.includes(c)),mid=top(pick(rest,5));return {front:rest.filter(c=>!mid.includes(c)),mid,back};};
const players=[0,1,2,3].map(i=>({id:`p${i}`,name:`p${i}`}));
let gain=0,seats=0;
for(let g=0;g<150;g++) {
  const d=shuffled(),deals=players.map((_,i)=>d.slice(i*13,i*13+13)),smart=deals.map(c=>smartArrange(c)),basic=deals.map(plain);
  smart.forEach((h,i)=>{assert.ok(validArr(h.front,h.mid,h.back));assert.equal(new Set([...h.front,...h.mid,...h.back]).size,13);assert.ok(deals[i].every(c=>[...h.front,...h.mid,...h.back].includes(c)));});
  for(let s=0;s<4;s++) {
    const score=mine=>calcScores(players,Object.fromEntries(players.map((p,i)=>[p.name,i===s?mine:basic[i]])))[s].roundScore;
    gain+=score(smart[s])-score(basic[s]);seats++;
  }
}
assert.ok(gain/seats>3,`expected a clear edge over plain play, got ${(gain/seats).toFixed(2)}`);
console.log(`Trained rivals: ${(gain/seats).toFixed(1)} points a round better than plain play on identical cards; 0 fouls`);

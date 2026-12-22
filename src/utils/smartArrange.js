import {evalHand,bonus,validArr} from './ruleEngine.js';
import {RIVAL_HANDS} from './rivalHands.js';

// The arranger picks the split that earns the most points on average against a library of
// well-arranged hands (scripts/train-rivals.mjs builds it by self-play). It only ever sees the
// caller's thirteen cards: no peeking at other players.
const ROWS=['front','mid','back'];
const SUITS='♠♥♦♣',RANKS=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const encodeHand=h=>[...h.front,...h.mid,...h.back].map(c=>LETTERS[SUITS.indexOf(c.suit)*13+c.val-2]).join('');
const decode=letter=>{const i=LETTERS.indexOf(letter);return {suit:SUITS[Math.floor(i/13)],rank:RANKS[i%13],val:i%13+2};};

// One number per pile that orders exactly like cmpH: category, then ranks, then suit.
export function strengthOf(cards,e=evalHand(cards)) {
  const order=cards.length===5&&e.rank===4?Math.floor(e.key/1e10):e.key;
  return (e.rank*1e10+order)*8+e.suit;
}
const pointsOf=(cards,row,e)=>(row==='front'?e.rank>=2:e.rank>=6)?bonus(cards,row).pts||1:1;
const popcount=n=>{n-=(n>>>1)&0x55555555;n=(n&0x33333333)+((n>>>2)&0x33333333);return Math.imul((n+(n>>>4))&0x0f0f0f0f,0x01010101)>>>24;};

export function buildLibrary(hands) {
  const n=hands.length,words=Math.ceil(n/32),rows=[];
  const base=new Float64Array(n);
  for(let r=0;r<3;r++) {
    const strength=new Float64Array(n),points=new Float64Array(n);
    hands.forEach((h,i)=>{const cards=h[ROWS[r]],e=evalHand(cards);strength[i]=strengthOf(cards,e);points[i]=pointsOf(cards,ROWS[r],e);base[i]+=points[i];});
    const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>strength[a]-strength[b]);
    // below[k]: bitset of the k weakest hands; lostPoints[k]: what those stronger than position k-1 collect.
    const below=new Int32Array((n+1)*words),lost=new Float64Array(n+1),sorted=new Float64Array(n);
    order.forEach((hand,k)=>{below.copyWithin((k+1)*words,k*words,(k+1)*words);below[(k+1)*words+(hand>>5)]|=1<<(hand&31);sorted[k]=strength[hand];});
    for(let k=n-1;k>=0;k--)lost[k]=lost[k+1]+points[order[k]];
    rows.push({sorted,below,lost,strength});
  }
  // How often each library hand sweeps another one: that is what turns its sweep into a Derby.
  const swept=new Float64Array(n);
  for(let i=0;i<n;i++) {
    let wins=0;for(let j=0;j<n;j++)if(rows.every(row=>row.strength[i]>row.strength[j]))wins++;
    swept[i]=base[i]*(1+2*(wins/n)**2);
  }
  return {n,words,rows,swept};
}
const lowerBound=(sorted,x)=>{let a=0,b=sorted.length;while(a<b){const m=(a+b)>>1;if(sorted[m]<x)a=m+1;else b=m;}return a;};
let library=null;
const trained=()=>library||=buildLibrary(RIVAL_HANDS.match(/.{13}/g).map(code=>{const c=[...code].map(decode);return {front:c.slice(0,3),mid:c.slice(3,8),back:c.slice(8)};}));

export function smartArrange(cards,opponents=trained()) {
  if(cards.length!==13||new Set(cards.map(c=>c.rank+c.suit)).size!==13)throw new Error('ต้องใช้ไพ่ไม่ซ้ำกันครบ 13 ใบ');
  const {n,words,rows,swept}=opponents,groups=new Map(),fives=[];
  function collect(start,left,mask,chosen) {
    if(!left) {
      const e=evalHand(chosen),strength=strengthOf(chosen,e),three=chosen.length===3;
      // Piles are compared across sizes for legality: a front trip counts as trips, a front pair as a pair.
      const g={cards:chosen,mask,key:e.key,rank:three?(e.rank===5?3:e.rank===2?1:0):e.rank};
      for(const r of three?[0]:[1,2]) {
        const {sorted,lost}=rows[r],points=pointsOf(chosen,ROWS[r],e),win=lowerBound(sorted,strength);
        let above=win;while(above<n&&sorted[above]===strength)above++;
        g[r]={points,win:win*words,above:above*words,value:win*points-lost[above]};
      }
      groups.set(mask,g);if(!three)fives.push(g);return;
    }
    for(let i=start;i<=13-left;i++)collect(i+1,left-1,mask|(1<<i),[...chosen,cards[i]]);
  }
  for(const size of [3,5])collect(0,size,0,[]);
  const [F,M,B]=rows.map(row=>row.below);
  const weaker=(low,high)=>low.rank<high.rank||(low.rank===high.rank&&low.key<high.key);
  let best=null,bestValue=-Infinity;
  // Promising backs first, so the bounds below discard most of the 72,072 splits early.
  fives.sort((a,b)=>b[2].value-a[2].value);
  for(const back of fives) {
    const rest=8191^back.mask,spare=[];
    for(let i=0;i<13;i++)if(rest&(1<<i))spare.push(i);
    const b=back[2];
    for(let x=0;x<6;x++)for(let y=x+1;y<7;y++)for(let z=y+1;z<8;z++) {
      const front=groups.get((1<<spare[x])|(1<<spare[y])|(1<<spare[z])),mid=groups.get(rest^front.mask);
      if(weaker(mid,front)||weaker(back,mid))continue;
      const f=front[0],m=mid[1],base=f.points+m.points+b.points,additive=f.value+m.value+b.value;
      const withSweeps=wins=>additive+wins*base*(1+2*(wins/n)**2);
      // A sweep needs all three piles, so it can never happen more often than the weakest pile wins.
      if(withSweeps(Math.min(f.win,m.win,b.win)/words)<=bestValue)continue;
      let wins=0;
      for(let w=0;w<words;w++)wins+=popcount(F[f.win+w]&M[m.win+w]&B[b.win+w]);
      let value=withSweeps(wins);
      if(value<=bestValue)continue;
      for(let w=0;w<words;w++) {
        // Hands above ours in every pile sweep us.
        let bits=~(F[f.above+w]|M[m.above+w]|B[b.above+w]);
        if(w===words-1&&n&31)bits&=(1<<(n&31))-1;
        while(bits){value-=swept[w*32+31-Math.clz32(bits&-bits)];bits&=bits-1;}
      }
      if(value>bestValue){bestValue=value;best={front:front.cards,mid:mid.cards,back:back.cards};}
    }
  }
  if(!best||!validArr(best.front,best.mid,best.back))throw new Error('ไม่พบการจัดไพ่ที่ถูกกติกา');
  return best;
}

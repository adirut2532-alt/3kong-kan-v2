import {SUIT_RANK,bonus,calcScores,cmpH,evalHand,validArr} from './ruleEngine.js';

// Explains a finished round. The engine stays the only source of points: every total here comes from
// calcScores, and tests/score-breakdown.mjs checks that the explained legs add up to it.
export const PILES=[['front','หน้า'],['mid','กลาง'],['back','หลัง']];
export const signed=n=>`${n>0?'+':n<0?'−':''}${Math.abs(n).toLocaleString('th-TH')}`;
export const tone=n=>n>0?'positive':n<0?'negative':'neutral';
const EMPTY={front:[],mid:[],back:[],foul:false};
export const handOf=(hands,player)=>hands[player.name]||hands[player.id]||EMPTY;
const isAcesOver=(cards,name)=>cards.filter(c=>c.val===14).length===({'คู่':2,'ตอง':3,'ฟูลเฮ้าส์':3,'สี่ตัว':4}[name]||9);

// Reading order at the reveal: the made hand first, biggest on the left (AAA 6 3, 99 88 2).
export function showOrder(cards) {
  const count=v=>cards.filter(c=>c.val===v).length;
  return [...cards].sort((a,b)=>count(b.val)-count(a.val)||b.val-a.val||SUIT_RANK[b.suit]-SUIT_RANK[a.suit]);
}

// Once a pile is full, lay it out the same way it will be shown: pair or set on the left.
export function tidyPiles(hand) {
  const tidy=(pile,size)=>pile.length===size?showOrder(pile):pile;
  return {...hand,front:tidy(hand.front,3),mid:tidy(hand.mid,5),back:tidy(hand.back,5)};
}

export function handLabel(cards) {
  const {name}=evalHand(cards);
  return name?`${name}${isAcesOver(cards,name)?' A':''}`:'';
}

export function scoreBreakdown(players,hands) {
  const totals=calcScores(players,hands);
  const pairs=[];
  for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++) {
    const a=handOf(hands,players[i]),b=handOf(hands,players[j]);
    if(a.foul||b.foul) {
      // A fouled hand pays every clean opponent; read the amount from the engine instead of repeating it.
      const pair=[players[i],players[j]];
      const total=calcScores(pair,hands)[0].roundScore;
      pairs.push({i,j,foul:true,rows:[],base:0,multiplier:1,total});
      continue;
    }
    const rows=PILES.map(([key,label])=>{
      const winner=cmpH(a[key],b[key]);
      const pts=winner>0?bonus(a[key],key).pts||1:winner<0?-(bonus(b[key],key).pts||1):0;
      return {key,label,winner,pts,aCards:a[key],bCards:b[key]};
    });
    const base=rows.reduce((sum,r)=>sum+r.pts,0);
    const sweep=rows.every(r=>r.winner>0)||rows.every(r=>r.winner<0);
    const derby=sweep&&(totals[i].isDarby||totals[j].isDarby);
    const multiplier=derby?4:sweep?2:1;
    pairs.push({i,j,foul:false,rows,base,sweep,derby,multiplier,total:base*multiplier});
  }
  return players.map((player,index)=>{
    const legs=pairs.filter(p=>p.i===index||p.j===index).map(p=>{
      const mine=p.i===index,sign=mine?1:-1,opponent=players[mine?p.j:p.i];
      // `+0` keeps a drawn pile from turning into -0.
      const flip=n=>n*sign+0;
      return {
        opponent,foul:p.foul,sweep:Boolean(p.sweep),derby:Boolean(p.derby),multiplier:p.multiplier,
        base:flip(p.base),total:flip(p.total),
        opponentFouled:Boolean(handOf(hands,opponent).foul),
        rows:p.rows.map(r=>({key:r.key,label:r.label,winner:flip(r.winner),pts:flip(r.pts),myCards:mine?r.aCards:r.bCards,theirCards:mine?r.bCards:r.aCards}))
      };
    });
    const piles=Object.fromEntries(PILES.map(([key])=>[key,legs.reduce((sum,l)=>sum+(l.rows.find(r=>r.key===key)?.pts||0),0)]));
    return {
      player,legs,piles,total:totals[index].roundScore,isDarby:totals[index].isDarby,
      fouled:Boolean(handOf(hands,player).foul),
      multiplied:legs.reduce((sum,l)=>sum+(l.foul?0:l.total-l.base),0),
      foulPoints:legs.reduce((sum,l)=>sum+(l.foul?l.total:0),0)
    };
  });
}

// Why the current arrangement is a foul, in the player's words. validArr remains the judge.
export function foulReason(hand) {
  const {front,mid,back}=hand;
  if(mid.length===5&&back.length===5) {
    const m=evalHand(mid),b=evalHand(back);
    if(b.rank<m.rank||(b.rank===m.rank&&b.key<m.key))return {piles:['mid','back'],text:'กองกลางใหญ่กว่ากองหลัง แตะ “กลาง / หลัง” เพื่อสลับ',swap:true};
  }
  if(front.length===3&&mid.length===5&&back.length===5&&!validArr(front,mid,back))return {piles:['front','mid'],text:'กองหน้าใหญ่กว่ากองกลาง ย้ายไพ่ใหญ่ลงกองล่าง',swap:false};
  return null;
}

const S='♠',H='♥',D='♦',C='♣';
const make=list=>list.map(([rank,suit])=>({rank:String(rank),suit,val:{A:14,K:13,Q:12,J:11}[rank]||rank}));
const SAMPLES=[
  ['ไพ่ทั่วไป',make([[9,S],[7,H],[4,D]]),make([[9,S],[7,H],[4,D],[3,C],[2,S]])],
  ['คู่ A',make([['A',S],['A',H],[4,D]]),make([['A',S],['A',H],[4,D],[3,C],[2,S]])],
  ['ตอง',make([[8,S],[8,H],[8,D]]),make([[8,S],[8,H],[8,D],[3,C],[2,S]])],
  ['ตอง A',make([['A',S],['A',H],['A',D]]),make([['A',S],['A',H],['A',D],[3,C],[2,S]])],
  ['ฟูลเฮ้าส์',null,make([[8,S],[8,H],[8,D],[3,C],[3,S]])],
  ['ฟูลเฮ้าส์ A',null,make([['A',S],['A',H],['A',D],[3,C],[3,S]])],
  ['สี่ตัว',null,make([[8,S],[8,H],[8,D],[8,C],[3,S]])],
  ['สี่ตัว A',null,make([['A',S],['A',H],['A',D],['A',C],[3,S]])],
  ['สตรีทฟลัช',null,make([[9,S],[8,S],[7,S],[6,S],[5,S]])],
  ['ฟลัชหลวง',null,make([['A',S],['K',S],['Q',S],['J',S],[10,S]])]
];
// The rules sheet asks the engine, so what players read is always what the table pays.
export function pointTable() {
  const pts=(cards,row)=>cards?bonus(cards,row).pts||1:null;
  return SAMPLES.map(([name,three,five])=>({name,front:pts(three,'front'),mid:pts(five,'mid'),back:pts(five,'back')}));
}
export function foulPenalty() {
  const clean={front:SAMPLES[0][1],mid:SAMPLES[0][2],back:SAMPLES[0][2],foul:false};
  const players=[{id:'a',name:'a'},{id:'b',name:'b'}];
  return Math.abs(calcScores(players,{a:{...clean,foul:true},b:clean})[0].roundScore);
}

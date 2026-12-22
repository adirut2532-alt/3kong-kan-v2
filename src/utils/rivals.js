// The three AI opponents. Ids stay bot1–bot3 so saved practice chips keep working.
export const RIVALS=[
  {id:'bot1',name:'ป้าศรี',avatar:'rival:auntie',happy:['ขอบใจจ้า เก็บเรียบ','ป้าเล่นมาก่อนหนูเกิดอีก'],upset:['โอ๊ย เจ็บใจ ขอแก้มืออีกตา','ไพ่ป้าไม่เดินเลยวันนี้']},
  {id:'bot2',name:'ลุงศักดิ์',avatar:'rival:uncle',happy:['ของมันเก๋า ใครจะสู้','ตานี้ลุงขอนะ'],upset:['ลุงว่าลุงจัดดีแล้วนะ','พักกินน้ำก่อน ตาหน้าเอาใหม่']},
  {id:'bot3',name:'พี่ชัย',avatar:'rival:dude',happy:['หมู ๆ เลยครับ','เบา ๆ นะ เดี๋ยวร้องไห้'],upset:['เดี๋ยว ๆ ขออีกตา','เมื่อกี้ยังไม่ทันตั้งใจ']}
];
export const moodOf=points=>points>0?'happy':points<0?'upset':'calm';
export function lineFor(player,points,round=0) {
  const lines=RIVALS.find(r=>r.avatar===player.avatar)?.[moodOf(points)];
  return lines?lines[Math.abs(round)%lines.length]:'';
}

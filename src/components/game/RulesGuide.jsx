import React from 'react';
import {foulPenalty,pointTable} from '../../utils/scoreBreakdown.js';
import '../../styles/round-result.css';

const rows=pointTable();
const plain=Object.fromEntries(rows.map(r=>[r.name,r]));
// "ตอง A" only earns its own line when it pays differently from an ordinary "ตอง".
const shown=rows.filter(r=>{const base=r.name.endsWith(' A')&&plain[r.name.slice(0,-2)];return !base||['front','mid','back'].some(k=>r[k]!==base[k]);});
const penalty=foulPenalty();

export default function RulesGuide() {
  return <div className="rules-guide">
    <h3>จัดไพ่</h3>
    <p>แบ่งไพ่ 13 ใบเป็น กองหน้า 3 ใบ กองกลาง 5 ใบ กองหลัง 5 ใบ โดย <b>กองหลังต้องใหญ่สุด กองหน้าเล็กสุด</b> ถ้าสลับกันถือว่าฟาวล์</p>
    <p className="rules-guide__order">ไฮการ์ด ‹ คู่ ‹ สองคู่ ‹ ตอง ‹ สตรีท ‹ ฟลัช ‹ ฟูลเฮ้าส์ ‹ สี่ตัว ‹ สตรีทฟลัช ‹ ฟลัชหลวง</p>
    <h3>แต้มที่ได้เมื่อชนะกองนั้น</h3>
    <table><thead><tr><th scope="col">ไพ่</th><th scope="col">หน้า</th><th scope="col">กลาง</th><th scope="col">หลัง</th></tr></thead>
      <tbody>{shown.map(r=><tr key={r.name}><th scope="row">{r.name}</th>{['front','mid','back'].map(k=><td key={k} className={r[k]>1?'is-bonus':''}>{r[k]??'–'}</td>)}</tr>)}</tbody></table>
    <p className="muted">แต้มพิเศษใช้แทนแต้มกอง ไม่บวกเพิ่ม</p>
    <h3>ตัวคูณ</h3>
    <p><b>ทะลุ</b> ชนะครบ 3 กองกับคนไหน แต้มคู่นั้น ×2</p>
    <p><b>ดาร์บี้</b> โต๊ะ 4 คน ทะลุครบทั้ง 3 คน แต้มคูณ 2 อีกครั้ง</p>
    <p><b>ฟาวล์</b> จ่ายคนที่ไม่ฟาวล์คนละ {penalty} แต้ม</p>
  </div>;
}

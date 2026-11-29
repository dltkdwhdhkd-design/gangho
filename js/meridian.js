// 경맥 개방, 관문 특전과 환맥. 저장에는 맥마다 열린 혈의 개수를 기록한다.
import { G, toast, Sound } from './core.js';
import { RANKS } from './data.js';
const H=(name,fx)=>({name,fx});
const original = [
  { id: 'lung', name: '수태음폐경', what: '체력', pts: [H('중부', { hp: 3 }), H('척택', { hp: 3 }), H('소상', { hp: 4 })], foundation: { hp: 4, def: 1 } },
  { id: 'li', name: '수양명대장경', what: '공격', pts: [H('상양', { atk: 2 }), H('곡지', { atk: 3 }), H('영향', { atk: 3 })], foundation: { atk: 3, crit: 1 } },
  { id: 'st', name: '족양명위경', what: '방어', pts: [H('승읍', { def: 1 }), H('족삼리', { def: 2 }), H('여태', { def: 2 })], foundation: { def: 2, hp: 3 } },
  { id: 'sp', name: '족태음비경', what: '내력 회복', pts: [H('은백', { regen: 6 }), H('삼음교', { regen: 6 }), H('대포', { regen: 8 })], foundation: { regen: 8, mp: 4 } },
  { id: 'ht', name: '수소음심경', what: '치명', pts: [H('극천', { crit: 1 }), H('신문', { crit: 1 }), H('소충', { crit: 2 })], foundation: { crit: 2, skill: 3 } },
  { id: 'si', name: '수태양소장경', what: '신법', pts: [H('소택', { spd: 2 }), H('양곡', { spd: 2 }), H('청궁', { spd: 3 })], foundation: { spd: 3, cd: -2 } },
  { id: 'bl', name: '족태양방광경', what: '쿨타임', pts: [H('정명', { cd: -2 }), H('위중', { cd: -2 }), H('지음', { cd: -3 })], foundation: { cd: -3, regen: 5 } },
  { id: 'ki', name: '족소음신경', what: '내력', pts: [H('용천', { mp: 4 }), H('태계', { mp: 4 }), H('수부', { mp: 6 })], foundation: { mp: 6, hp: 2 } },
];
const extensions = [
  [H('열결',{hp:2}),H('태연',{def:1})], [H('합곡',{atk:1}),H('수삼리',{crit:1})],
  [H('내정',{def:1}),H('해계',{hp:2})], [H('혈해',{mp:2}),H('음릉천',{regen:4})],
  [H('소해',{crit:1}),H('통리',{skill:2})], [H('후계',{spd:2}),H('지정',{dashCd:-.03})],
  [H('곤륜',{regen:3}),H('승산',{cd:-1})], [H('복류',{mp:2}),H('조해',{hp:2})],
];
export const MERIDIANS = [
  ...original.map((m,i)=>({...m,pts:[...m.pts,...extensions[i]]})),
  {id:'pc',name:'수궐음심포경',what:'튕겨내기',pts:[H('천지',{mp:2}),H('곡택',{def:1}),H('내관',{parry:.01}),H('대릉',{mp:2}),H('노궁',{parry:.01})]},
  {id:'sj',name:'수소양삼초경',what:'평타 내력',pts:[H('관충',{mp:2}),H('중저',{basic:1}),H('양지',{mpHit:.3}),H('외관',{regen:3}),H('지구',{mpHit:.4})]},
  {id:'gb',name:'족소양담경',what:'자세 무너뜨리기',pts:[H('동자료',{atk:1}),H('풍지',{poiseDmg:3}),H('환도',{hp:2}),H('양릉천',{poiseDmg:4}),H('구허',{skill:2})]},
  {id:'lv',name:'족궐음간경',what:'회피',pts:[H('대돈',{spd:1}),H('행간',{hp:2}),H('태충',{dashCd:-.03}),H('곡천',{spd:2}),H('기문',{dashInv:.02})]},
];
export const VESSELS = [
  {id:'ren',name:'임맥',what:'내력 회복',pts:[H('회음',{mp:5}),H('기해',{regen:8}),H('단중',{mp:5}),H('승장',{regen:8})],done:{mp:8,hp:4},perk:'내력이 30% 미만일 때 자연 회복 두 배',effect:{lowMpRegen:1}},
  {id:'du',name:'독맥',what:'배수진',pts:[H('장강',{atk:3}),H('명문',{hp:4}),H('대추',{atk:3}),H('백회',{crit:2})],done:{atk:4,def:3},perk:'체력이 30% 미만일 때 주는 피해 +10%',effect:{lastStand:10}},
  {id:'chong',name:'충맥',what:'평타 연계',pts:[H('기충',{basic:2}),H('횡골',{mp:3}),H('대혁',{atk:2})],perk:'평타 적중 시 내력 추가 회복 +2',effect:{mpHit:2}},
  {id:'dai',name:'대맥',what:'막기',pts:[H('대맥',{def:1}),H('오추',{hp:3}),H('유도(維道)',{def:2})],perk:'정면 막기와 튕겨내기에 성공하면 내력 +5',effect:{guardMp:5}},
  {id:'yinqiao',name:'음교맥',what:'튕겨내기',pts:[H('교신',{mp:3}),H('연곡',{regen:4}),H('정명 관문',{def:1})],perk:'튕겨내기 판정 시간 +0.04초',effect:{parry:.04}},
  {id:'yangqiao',name:'양교맥',what:'회피',pts:[H('신맥',{spd:2}),H('복삼',{hp:3}),H('부양',{spd:2})],perk:'회피 재사용 시간 −0.12초',effect:{dashCd:-.12}},
  {id:'yinwei',name:'음유맥',what:'회복',pts:[H('축빈',{hp:2}),H('부사',{regen:4}),H('염천',{mp:3})],perk:'금창약 회복량 +20%',effect:{potion:20}},
  {id:'yangwei',name:'양유맥',what:'자세 공격',pts:[H('금문',{atk:1}),H('양교',{def:1}),H('뇌공',{poiseDmg:4})],perk:'자세 피해 +20%',effect:{poiseDmg:20}},
];
export const TATONG = {name:'임독양맥 타통',fx:{skill:10,cd:-5,hp:5,mp:5}};
export const channels=[...MERIDIANS,...VESSELS];
const pointCosts=[1,1,2,2,3], vesselCosts=[2,3,4];
export function cost(m,i) {
  if (m.id==='ren' || m.id==='du') return 2;
  return (VESSELS.includes(m)?vesselCosts:pointCosts)[i];
}
export const opened=(s,m)=>Math.min(m.pts.length,Math.max(0,Math.floor(s.mer?.[m.id]) || 0));
export const full=(s,m)=>opened(s,m)===m.pts.length;
// The third point keeps the old completion bonus and gate credit on existing saves.
export const rooted=(s,m)=>m.foundation ? opened(s,m)>=3 : full(s,m);
export const vesselsOpen=s=>MERIDIANS.filter(m=>rooted(s,m)).length>=4;
export const joined=s=>full(s,VESSELS[0]) && full(s,VESSELS[1]);
export function canOpen(s,m) {
  if (full(s,m) || (VESSELS.includes(m) && !vesselsOpen(s))) return false;
  return (s.ins || 0)>=cost(m,opened(s,m));
}
export const availableCount=s=>s.ins>0?channels.filter(m=>canOpen(s,m)).length:0;
export function open(s,m) {
  if (!canOpen(s,m)) return false;
  const i=opened(s,m);
  s.ins-=cost(m,i); (s.mer ||= {})[m.id]=i+1;
  Sound.sfx('power1');
  toast(m.pts[i].name+'혈 개방'+(full(s,m) && m.perk?' · '+m.perk:''),3);
  return true;
}
export function fxOf(s) {
  const b={},add=fx=>{for(const [k,v] of Object.entries(fx)) b[k]=(b[k] || 0)+v;};
  for (const m of channels) {
    const n=opened(s,m);
    for(let i=0;i<n;i++) add(m.pts[i].fx);
    if(m.foundation && n>=3) add(m.foundation);
    if(full(s,m)) {if(m.done)add(m.done);if(m.effect)add(m.effect);}
  }
  if(joined(s)) add(TATONG.fx);
  return b;
}
export const spent=s=>channels.reduce((sum,m)=>sum+m.pts.slice(0,opened(s,m)).reduce((n,_,i)=>n+cost(m,i),0),0);
export const resetPrice=s=>100*Math.max(1,RANKS.filter(([level])=>s.lv>=level).length);
export function reset(s) {
  const refund=spent(s),price=resetPrice(s);
  if(!refund || s.silver<price) return false;
  s.silver-=price;s.ins=(s.ins || 0)+refund;s.mer={};
  Sound.sfx('power1');toast('환맥 완료 · 깨달음 '+refund+' 회수',3);
  return true;
}
// 깨달음 얻기
export function gain(n, why) { const S = G.S; if (!S || !n) return; S.ins = (S.ins || 0) + n; toast(`깨달음 +${n}${why ? ` (${why})` : ''} · 메뉴의 경맥에서 혈을 뚫을 수 있다`, 3); }
export function bossDown(id) { const S = G.S; if (!S || !id) return; S.bossWon ||= {}; if (S.bossWon[id]) return; S.bossWon[id] = 1; gain(1, '강적을 꺾었다'); }
// 옛 저장: 경지 세 단계마다 1점을 미리 쳐 준다
export function fillIns(S) { if (S.ins == null) { S.ins = Math.floor((S.lv || 1) / 3); S.mer = S.mer || {}; } }

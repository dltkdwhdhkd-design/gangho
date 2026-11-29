// 경지마다 후반에 새 수를 보탠다. 공략에 쓰는 동작은 실제 상대의 MOVES와 같은 항목이다.
import { SKILLS, WEAPONS } from './data.js';
import { MOVES } from './foes.js';
import { LV, NAME, playerRealm } from './realm.js';
import { channels, opened } from './meridian.js';

const forms=[
  null,
  {name:'첫 발자국',move:'lunge',hp:315,atk:11,hint:'그림자가 앞으로 내지르면 옆으로 비켜라. 무기 끝이 멎은 뒤가 반격할 틈이다.'},
  {name:'겹친 칼끝',move:'double',hp:560,atk:17,hint:'첫 타를 막아도 한 번 더 벤다. 두 번째 칼끝이 지난 뒤 파고들어라.'},
  {name:'원의 바깥',move:'spin',hp:940,atk:27,hint:'회전격은 막기를 뚫는다. 붉은 원 밖에서 기다렸다가 안으로 돌아오라.'},
  {name:'부채의 틈',move:'fan5',hp:1500,atk:36,hint:'다섯 갈래 기탄이 퍼진다. 거리를 벌릴수록 기탄 사이의 틈이 넓어진다.'},
  {name:'사라진 발소리',move:'blink',hp:2150,atk:47,hint:'모습을 감추면 등 뒤에 나타난다. 돌아서 막거나 옆으로 빠져라.'},
  {name:'울리는 땅',move:'quake',hp:2920,atk:64,hint:'진각은 발밑에 잠깐 머문 뒤 터진다. 원을 벗어나고 폭발이 끝나면 들어가라.'},
  {name:'마지막 한 수',move:'flurry',hp:3800,atk:86,hint:'난격은 네 번 이어진다. 첫 수를 튕기거나 마지막 타격까지 거리를 지켜라.'},
];
const opening={검:'slash',도:'heavy',창:'lunge',권:'punch'};
export const nextTrial=s=>Math.min(playerRealm(s)+1,forms.length-1);
export const readyForTrial=s=>playerRealm(s)<forms.length-1 && s.lv>=LV[playerRealm(s)+1];
export function trialPlan(s,step) {
  if (!Number.isInteger(step) || step<1 || step>nextTrial(s)) return null;
  const form=forms[step],weapon=WEAPONS[s.weapon],first=opening[weapon.type];
  const copied=s.slots.find(id=>s.skills.includes(id) && SKILLS[id] && MOVES[id] &&
    (SKILLS[id].w==='무관' || SKILLS[id].w===weapon.type) &&
    !MOVES[id].steps.some(p=>p.spawn) &&
    MOVES[id].steps.some(p=>p.hit || p.proj || p.rush || p.zone || p.moonstrike));
  const count=channels.reduce((sum,ch)=>sum+opened(s,ch),0);
  return {
    step,form,name:NAME[step],level:LV[step],count,copied,weapon,
    promotion:readyForTrial(s) && step===nextTrial(s),foeHpMul:(100-count)/100,
    foe:{name:NAME[step]+'의 그림자',spr:'chars/'+s.look,mirrorWeapon:s.weapon,
      wpn:weapon.spr,hp:form.hp,atk:form.atk,def:1+step*2,spd:57+step*2,
      realm:step,elite:1,exp:0,silver:0,pause:1.35,poise:36+step*14,
      moves:[first,copied || 'quick'],
      phases:[{hp:.55,add:[form.move],say:form.name,pause:1.1}]},
  };
}
export function recordTrialWin(s,step,hits) {
  const best=(s.shadowBest ??= {});
  if (best[step]!=null && best[step]<=hits) return false;
  best[step]=hits;return true;
}
export function promote(s,step) {
  if (!readyForTrial(s) || step!==nextTrial(s)) return false;
  s.realmStep=step;s.ins=(s.ins || 0)+4;
  s.notes.push(NAME[step]+' 돌파 · '+forms[step].name+' 수련에서 자기 그림자를 이겼다.');
  return true;
}

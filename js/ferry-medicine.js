// 청하진 약짐 사건. 기존 상자 개봉 여부와 사건 수습 여부는 따로 저장한다.
import { choice, say } from './dialog.js';
import { HEARTS } from './data.js';

export const caseTitle='청하진의 젖은 약짐';
const knot='reed_weaver', herbalist='herb_runner', guard='night_watch';
const outcome={
  water:{heart:'swift',person:herbalist,record:'담 너머에서 마른 약재를 건져 강 건너 진료를 이어 갔다.'},
  road:{heart:'iron_shirt',person:guard,record:'호위 비무를 통과해 약재를 육로로 보냈다. 야경꾼들이 첫 호송에 동행했다.'},
};
export function caseHint(s) {
  const q=s.ferryMedicine;
  if (!q || q.stage==='closed') return '';
  if (q.stage==='ask') {
    if (!q.herb && !q.seal) return '약방 앞 초빈과 동쪽 길목 진강에게 약짐의 내력을 묻기';
    if (!q.herb) return '약방 앞 초빈에게 젖은 약봉지를 보여 주기';
    if (!q.seal) return '동쪽 길목 진강에게 붉은 끈의 내력을 묻기';
    return '나루 서쪽 삿갓장이 죽란과 운송 방법 정하기';
  }
  if (q.stage==='water' && s.crossings?.['cheongha:yard']) return '서남쪽 담 안에서 약상자를 다시 살펴 마른 약짐 건지기';
  if (q.stage==='water') return '청하진 서남쪽 낮은 담의 발자국에서 경공으로 넘어 약상자 조사하기';
  if (q.stage==='road') return '동쪽 길목의 진강에게 호위 비무 청하기';
  if (q.stage==='deliver') return '나루 서쪽의 죽란에게 돌아가 약짐 인계하기';
  if (q.stage==='after') return q.route==='water'?'다음 날부터 약방 앞 초빈에게 강 건너 소식 듣기':'다음 날부터 동쪽 길목 진강에게 첫 호송 소식 듣기';
  return '';
}
export function caseAction(s,id) {
  const q=s.ferryMedicine;
  if (!q) return id===knot?'젖은 약짐 · 부탁 듣기':'';
  if (q.stage==='ask') {
    if(id===herbalist && !q.herb) return '젖은 약봉지를 살핀다';
    if(id===guard && !q.seal) return '붉은 끈의 주인을 묻는다';
    if(id===knot && q.seal && q.herb) return '물길과 육로 중 고른다';
  }
  if(q.stage==='road' && id===guard) return '약짐 호위 비무';
  if(q.stage==='deliver' && id===knot) return '약짐을 인계한다';
  if(q.stage==='after' && id===outcome[q.route].person && s.day>q.day) return '강 건너에서 온 답장';
  return '';
}
export const canRecoverMedicine=(s,key)=>key==='cheongha:yard' && s.ferryMedicine?.stage==='water' && !!s.crossings?.[key];
export function recoverMedicine(s,key) {
  if (!canRecoverMedicine(s,key)) return false;
  s.ferryMedicine.stage='deliver';
  return true;
}
export async function playCase(s,id,duel) {
  if(!caseAction(s,id)) return;
  const q=s.ferryMedicine;
  if(!q) {
    await say(null,'죽란이 젖은 삿갓을 펼쳤다. 챙 안쪽에 약봉지 하나가 붉은 끈으로 매여 있었다. “약상자가 떠내려올 때 손에 걸린 게 이것뿐이야. 오늘 강 건너로 약을 보내기로 했는데.”');
    const answer=await choice('약봉지를 가져다 알아볼까?', ['약방과 길목을 돌아본다','지금은 갈 길이 있다']);
    if(answer===0) s.ferryMedicine={stage:'ask',herb:false,seal:false};
    return;
  }
  if(q.stage==='ask' && id===herbalist) {
    await say(null,'초빈은 종이를 펴지도 않고 끈을 잘랐다. 속껍질이 아직 희었다. “위쪽 꾸러미는 살릴 수 있어요. 물이 빠지면 서남쪽 담 안으로 밀려들 거예요. 바깥에 발 디딜 자국이 남았을 테고요.”');
    q.herb=true;return;
  }
  if(q.stage==='ask' && id===guard) {
    await say(null,'진강이 붉은 끈 끝의 두 매듭을 짚었다. “내가 감아 보낸 짐이오. 물길도 있지만 동문 창고에 마른 약이 한 짐 더 있소. 육로로 보내려면 짐꾼 곁을 지킬 사람이 있어야 하오. 내 앞에서 한 수 보여 주면 맡기겠소.”');
    q.seal=true;return;
  }
  if(q.stage==='ask') {
    const path=await choice('죽란이 약봉지를 거두었다. “배는 물이 더 빠지기 전에 떠야 하고, 짐마차는 해 지기 전에 떠야 해. 자네는 어느 쪽을 맡겠나?”',[
      '물길 · 경공으로 약짐 회수 (쾌검심결 · 초식 대기 단축)','육로 · 진강과 호위 비무 (철포삼 · 받는 피해 감소)','더 생각한다',
    ]);
    if(path===0 || path===1) {q.route=path===0?'water':'road';q.stage=q.route;}
    return;
  }
  if(q.stage==='road') {
    const ready=await choice('진강이 칼집을 거꾸로 쥐었다. “발을 곧게 모으고 다가오면 찌르기요. 옆으로 흘려도 좋고, 칼끝을 튕겨도 좋소. 내가 먼저 물러서면 마차는 자네 거요.”',
      ['호위 비무를 시작한다','준비하고 돌아온다']);
    if(ready!==0) return;
    const won=await duel({foes:['ferry_escort'],title:'동문 호위 비무',arena:'yard',bgm:'fight',noIntro:true,noLoot:true,optional:true,noFollow:true,spar:true,yieldAt:.35,expMul:0});
    if(won) q.stage='deliver';
    await say(null,won?'진강이 목검을 거두고 붉은 끈을 건넸다. “이걸 죽란에게 주시오. 오늘 마차의 뒷자리는 내가 지키겠소.”':'진강이 한 걸음 물러섰다. “짐꾼 자리가 비었소. 숨을 고르고 다시 오시오.”');
    return;
  }
  if(q.stage==='deliver') {
    const end=outcome[q.route],known=s.hearts.includes(end.heart);
    if(!known) {s.hearts.push(end.heart);if(s.heart==='none') s.heart=end.heart;}
    else if(s.study) s.study.points+=40;
    else s.silver+=40;
    s.ins=(s.ins || 0)+1;q.stage='after';q.day=s.day;
    s.notes.push(caseTitle+' · '+end.record);
    const reward=known?(s.study?'무학 40':'은자 40냥'):HEARTS[end.heart].name;
    await say(null,(q.route==='water'?'죽란은 마른 봉지를 하나씩 새 삿갓에 감싸 배 밑창에 눕혔다.':'죽란이 마부 손에 약짐을 얹었다. 동문 너머로 붉은 끈이 세 번 흔들렸다.')+' '+reward+'와 깨달음 1을 얻었다. 메뉴의 경맥에서 혈을 열 수 있다.');
    return;
  }
  await say(null,q.route==='water'?'초빈이 삿갓 하나를 내밀었다. 챙 안쪽에 작은 손자국이 먹으로 찍혀 있었다. “약 먹고 기운 차렸다고, 이걸 꼭 배에 돌려 달래요.”':'진강은 동문 기둥에 붉은 끈을 새로 걸었다. “약짐인 줄 알면 교대할 때도 먼저 보낼 수 있소. 어제 그 마차 덕에 생긴 약조요.”');
  s.notes.push(q.route==='water'?'강 건너의 답장 · 약을 먹은 아이가 삿갓에 손도장을 보냈다.':'동문의 새 약조 · 야경꾼들은 붉은 끈을 단 약짐부터 보내기로 했다.');
  q.stage='closed';
}

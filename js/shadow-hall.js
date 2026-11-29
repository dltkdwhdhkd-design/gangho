import { G, Sound, josa } from './core.js';
import { DIFF, save } from './state.js';
import { NAME, LV, playerRealm } from './realm.js';
import { SKILLS } from './data.js';
import { nativeMoveNames } from './combat-loadout.js';
import { nextTrial, promote, trialPlan, recordTrialWin } from './shadow-trial.js';
import { fight } from './battle.js';
import { openMenu, closeMenu, selectMenuTab } from './ui.js';

let report;
export function shadowHall(body,step=nextTrial(G.S)) {
  const s=G.S,rank=playerRealm(s),next=nextTrial(s),plan=trialPlan(s,step);
  const hp=Math.round(plan.foe.hp*(DIFF[s.diff] || DIFF.normal).foeHp*plan.foeHpMul);
  const status=i=>i<=rank?'달성':i===next && s.lv>=LV[i]?'돌파 가능':'레벨 '+LV[i];
  const stages=NAME.slice(1).map((name,i)=>
    `<button class="btn sm" data-trial-step="${i+1}" aria-pressed="${step===i+1}" ${i+1>next?'disabled':''}>${name}<small>${status(i+1)}</small></button>`).join('');
  const recent=report?.state===s?report:null;
  const mostHit=recent && Object.entries(recent.hitBy).sort((a,b)=>b[1]-a[1])[0];
  const moves=plan.foe.moves.map(id=>SKILLS[id]?.name || nativeMoveNames[id]).join(' → ');
  const best=s.shadowBest?.[step];
  const label=plan.promotion?'돌파에 도전':step<=rank?'다시 겨루기':'미리 연습하기';
  body.innerHTML=`<div class="trial-heading"><h2>그림자 수련장</h2><span>현재 ${NAME[rank]} · 레벨 ${s.lv}</span></div>
    <div class="trial-steps">${stages}</div>
    ${recent?`<div class="note trial-report" role="status"><b>${recent.title}</b><span>막기 ${recent.blocks} · 튕겨내기 ${recent.parries} · 직격 ${recent.hits}${mostHit?' · 가장 많이 맞은 초식 '+(SKILLS[mostHit[0]]?.name || nativeMoveNames[mostHit[0]] || '타격')+' '+mostHit[1]+'회':''}</span>${recent.raised?'<button class="btn sm" data-use-insight>경맥 열기</button>':''}</div>`:''}
    <section class="note trial-card"><div class="trial-portrait"><img alt="" src="assets/art/lead_${s.gender==='f'?'f':'m'}.webp"></div>
    <div><small>${plan.name}의 그림자</small><h2>${plan.form.name}</h2>
    <p>${plan.weapon.name} · ${moves}</p>
    <p>체력이 55%에 닿으면 <b>${josa(nativeMoveNames[plan.form.move],'을/를')}</b> 쓴다. ${plan.form.hint}</p>
    <p>열린 혈 ${plan.count}개 · 그림자 체력 <b>${hp}</b>${plan.count?' (−'+plan.count+'%)':''}</p>
    <p>${best==null?'기록 도전 · 상대의 공격을 한 번도 직접 맞지 않고 이겨 보자.':'최고 기록 · 직격 '+best+'회로 승리'}</p>
    <p class="hint">${plan.promotion?'첫 승리 보상 · '+plan.name+' 경지와 깨달음 4':step<=rank?'이 경지는 이미 달성했다. 같은 상대와 다시 겨룰 수 있다.':'레벨 '+plan.level+'부터 정식 돌파에 도전할 수 있다.'} 수련용 금창약 한 개가 주어진다.</p>
    <button class="btn pri" data-start-trial ${G.battle || G.field?.busy || G.scene!=='field'?'disabled':''}>${label}</button></div></section>`;
  body.querySelectorAll('[data-trial-step]').forEach(b=>b.onclick=()=>shadowHall(body,Number(b.dataset.trialStep)));
  const invest=body.querySelector('[data-use-insight]');
  if (invest) invest.onclick=()=>selectMenuTab('mer');
  body.querySelector('[data-start-trial]').onclick=()=>runTrial(s,step);
}
async function runTrial(s,step) {
  const field=G.field, plan=trialPlan(s,step);
  if (!plan || !G.menuOpen || !field || field.busy || G.scene!=='field' || G.battle) return;
  closeMenu();
  await field.run(async()=>{
    try {
      const result=await fight({shadow:plan.foe,foeHpMul:plan.foeHpMul,foes:['self_shadow'],
        arena:'moon',bgm:'fight',spar:true,title:plan.name+'의 그림자',tip:plan.form.hint});
      if (G.S!==s) return;
      const won=result.outcome==='win';
      const raised=won && plan.promotion && promote(s,step);
      const best=won && recordTrialWin(s,step,result.trialLog.hits);
      report={state:s,raised,...result.trialLog,title:raised?plan.name+' 돌파 · 깨달음 +4':plan.form.name+(won?' · 연습 승리':' · 패배. 다시 도전할 수 있다.')};
      if (raised || best) save();
    } finally {
      Sound.bgm(field.m.bgm);
    }
  });
  if (G.S===s && G.scene==='field' && !field.busy && !G.menuOpen) openMenu('trial');
}

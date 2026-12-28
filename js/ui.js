import { shadowHall } from './shadow-hall.js';
import { readyForTrial } from './shadow-trial.js';
import { playerRealm, NAME as REALM_NAMES } from './realm.js';
import { rankOfArt, raiseArt, studyPrice } from './martial-study.js';
import { disciplines, disciplineOf, practiceOf, equipWeapon, skillCost, skillCooldown, skillEstimate } from './training.js';
import { changeGear, compareGear, gearRatings, numberText, projectGear, ratingChanges } from './gear-comparison.js';
import { currentRefinement } from './refinements.js';
import { nativeMoveNames } from './combat-loadout.js';
import { MOVES as combatMoves } from './foes.js';
// 제목 화면, 주인공 만들기, 메뉴, 상점, 결과창
import { TITLES } from './titles.js';
import { G, IMG, ART, Input, Sound, $, $$, el, esc, toast, clamp, wait, fadeTo, TS, josa } from './core.js';
import { Keys, KEY_ACTIONS, KEY_PRESETS } from './core.js';
import { SKILLS, WEAPONS, HEARTS, ITEMS, expNeed } from './data.js';
import { LEAD_LOOK, canRomance, newState, stats, bonus, save, load, hasSave, saveToFile, loadFromFile, canEquip, DIFF, learn, have, give, take, SLOTS, slotInfo, autoInfo, saveSlot, loadSlot, delSlot, exportSlot, readSaveFile, importToSlot } from './state.js';
import { DB, ACCS, FURN, TREES, HOUSES } from './items.js';
import { icon } from './icons.js';
import { caseTitle, caseHint } from './ferry-medicine.js';
import { drawChannels } from './meridian-chart.js';
import * as MER from './meridian.js';
import { ARMORS, SLOTS as WEAR_SLOTS, gname, fxText, wearOf, wearPut, accWorn, accPut, pairOf, pairsWith, setsOf, SETS } from './gear.js';
import { Story } from './story.js';
import { CLANS, SAPA, clansWon } from './clandata.js';

function titleBg(c) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  // 도트 그림을 먼저 깔고, 일러스트가 도착하면 천천히 겹친다
  const pic = ART.get('cg_title'); if (pic && !titleBg.t0) titleBg.t0 = performance.now();
  if (IMG['ui/title'] || pic) { if (IMG['ui/title']) c.drawImage(IMG['ui/title'], 0, 0, 1280, 720); if (pic) { c.globalAlpha = Math.min(1, (performance.now() - titleBg.t0) / 900); const s = Math.max(1280 / pic.width, 720 / pic.height), w = pic.width * s, h = pic.height * s; c.drawImage(pic, (1280 - w) / 2, (720 - h) / 2, w, h); c.globalAlpha = 1; } const v = c.createLinearGradient(0, 0, 0, 720); v.addColorStop(0, 'rgba(10,8,6,.35)'); v.addColorStop(.45, 'rgba(10,8,6,.1)'); v.addColorStop(1, 'rgba(10,8,6,.55)'); c.fillStyle = v; c.fillRect(0, 0, 1280, 720); return; }
  const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#1b2348'); g.addColorStop(.62, '#4b3560'); g.addColorStop(1, '#c0694a'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  c.fillStyle = '#f7eecb'; c.beginPath(); c.arc(960, 170, 76, 0, 7); c.fill(); c.fillStyle = 'rgba(247,238,203,.12)'; c.beginPath(); c.arc(960, 170, 120, 0, 7); c.fill();
  const hill = (b, a, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 720); for (let x = 0; x <= 1280; x += 40) c.lineTo(x, b + Math.sin(x * .006 + a) * 50 + Math.sin(x * .017 + a * 2) * 20); c.lineTo(1280, 720); c.fill(); };
  hill(500, 1, '#3a2b52'); hill(570, 2.6, '#2a2038'); hill(650, 4, '#17121f');
}
export function showTitle() {
  G.scene = 'title'; G.bgDraw = titleBg; $('#hud').innerHTML = '';
  const s = $('#screen'); s.innerHTML = `<div id="title"><div class="logo">강호행</div><div class="han">江湖行</div><div class="sub">군적에서 지워진 낭인, 찢어진 비급 일곱 장</div><div class="col"><button class="btn pri" id="bNew">새로 시작</button><button class="btn" id="bLoad">이어 하기</button><button class="btn" id="bSlot">저장 칸에서 불러오기</button><button class="btn" id="bFile">저장 파일 불러오기</button><button class="btn" id="bFs">전체 화면 (Alt+Enter)</button><input type="file" id="fFile" accept=".json,application/json" hidden></div><div class="foot">도트 그림·소리: Ninja Adventure (CC0) · 글꼴: 갈무리 (OFL)</div></div>`;
  if(G.hd?.ready){
    const demo=el('button','btn','청풍골 · 빙결 수련');
    demo.onclick=()=>location.assign('?hd2d=1&frost=replay');
    $('#bLoad').after(demo);
  }
  $('#bNew').onclick = () => { Sound.init(); Sound.resume(); Sound.bgm('story'); showCreate(); };
  $('#bFile').onclick = () => $('#fFile').click(); $('#bFs').onclick = () => G.fullscreen?.();
  $('#bSlot').onclick = () => { Sound.init(); Sound.resume(); showSlotScreen(); };
  $('#fFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { G.S = await loadFromFile(f); Sound.init(); Sound.resume(); s.innerHTML = ''; Story.resume(); } catch (err) { toast('저장 파일을 읽지 못했습니다', 3); } };
  { const n = G.endings?.seen().length || 0; if (n) { const d = el('div', 'hint', `결말 기록 ${G.endings.seenText()}`); d.style.cssText = 'margin-top:10px;max-width:640px;text-align:center'; $('#title .col').after(d); } }
  const l = $('#bLoad'); if (!hasSave()) l.disabled = true; else l.classList.add('pri'); (hasSave() ? l : $('#bNew')).focus(); l.onclick = () => { Sound.init(); G.S = load(); s.innerHTML = ''; Story.resume(); };
}
function showCreate() {
  const s = $('#screen'); let diff = 'normal', mode = 'story', gender = 'm';
  s.innerHTML = `<div class="sheet"><div class="card create-card"><div class="lead-portrait"><img id="lead-art" src="assets/art/lead_m.webp" alt="남성 주인공"></div><div class="lead-form"><h2>어떤 낭인입니까?</h2><div class="hint">군막에서는 번호로 불렸습니다. 이름 하나만은 잊지 않았습니다.</div>
  <div class="field"><span id="gender-label">주인공</span><div class="seg" id="leads" role="group" aria-labelledby="gender-label"><button type="button" class="btn on" data-gender="m" aria-pressed="true">남성</button><button type="button" class="btn" data-gender="f" aria-pressed="false">여성</button></div></div>
  <div class="field"><label for="nm">이름</label><input id="nm" maxlength="6" placeholder="이름을 입력하세요" autocomplete="off"></div>
  <div class="field"><span>방식</span><div class="seg" id="md"></div></div>
  <div class="hint" id="mdh">아홉 부의 본편과 달맞이 행록을 함께 진행합니다. 첫 권은 객잔에서 점소이가 된 뒤 열립니다.</div>
  <div class="field"><span>난이도</span><div class="seg" id="df"></div></div>
  <div class="hint">쉬움은 적이 약하고, 어려움은 적의 공격이 세고 체력도 많습니다. 나중에 바꿀 수 없습니다.</div>
  <div class="row"><button class="btn" id="back">돌아가기</button><button class="btn pri" id="go">시작</button></div></div></div></div>`;
  const leadArt = $('#lead-art');
  for (const button of $$('#leads button')) {
    button.onclick = () => {
      gender = button.dataset.gender;
      for (const b of $$('#leads button')) {
        const selected = b === button;
        b.classList.toggle('on', selected);
        b.setAttribute('aria-pressed', String(selected));
      }
      leadArt.src = 'assets/art/lead_' + gender + '.webp';
      leadArt.alt = button.textContent + ' 주인공';
    };
  }
  for (const k of ['easy', 'normal', 'hard']) { const b = el('button', 'btn' + (k === diff ? ' on' : ''), DIFF[k].name); b.onclick = () => { diff = k; $$('#df .btn').forEach(e => e.classList.remove('on')); b.classList.add('on'); }; $('#df').appendChild(b); }
  for (const [k, n, h] of [['story', '이야기', '아홉 부의 본편과 달맞이 행록을 함께 진행합니다. 첫 권은 객잔에서 점소이가 된 뒤 열립니다.'], ['free', '자유', '이야기 없이 강호를 삽니다. 문파에 들어가도, 낭인으로 살아도, 내 문파를 세워도, 악인이 되어도 됩니다.']]) { const b = el('button', 'btn' + (k === mode ? ' on' : ''), n); b.onclick = () => { mode = k; $$('#md .btn').forEach(e => e.classList.remove('on')); b.classList.add('on'); $('#mdh').textContent = h; }; $('#md').appendChild(b); }
  $('#back').onclick = showTitle;
  $('#go').onclick = () => { const name = $('#nm').value.trim().slice(0, 6); if (!name) { Sound.sfx('cancel'); $('#nm').focus(); return; } G.S = newState(name, LEAD_LOOK[gender], gender, diff); s.innerHTML = ''; G.bgDraw = null; if (mode === 'free') G.free.start(); else Story.begin(); };
  setTimeout(() => $('#nm')?.focus(), 50);
}
// ── 메뉴 ──
let tab = 'stat', slotSel = 0, accessorySlot=null;
export function openMenu(t) {
  if (G.menuOpen) return;
  if (G.decor) G.life.closeDecor();
  accessorySlot=null; G.menuOpen = true; Input.clear(); if (t) tab = t;
  const M = $('#modal'); M.classList.add('on'); drawMenu();
  Sound.sfx('select');
}
G.closeMenu = () => closeMenu();
export function closeMenu() { G.chronicle?.closed(); G.keyWait = false; G.menuOpen = false; $('#modal').classList.remove('on'); $('#modal').innerHTML = ''; Input.clear(); save(); document.removeEventListener('keydown', menuKey); if (G.battle) G.battle.refreshGear(); else if (G.field?.m && G.scene === 'field') G.field.showHud(); }
function menuKey(e) { if (G.keyWait) return; if (e.repeat || (Keys.is('opt', e.code) && document.activeElement?.tagName === 'INPUT')) return; if (e.code === 'Escape' || Keys.is('opt', e.code)) { e.preventDefault(); e.stopPropagation(); closeMenu(); } }
function drawMenu() {
  document.removeEventListener('keydown', menuKey); document.addEventListener('keydown', menuKey);
  if (((tab==='chronicle' || tab==='trial') && G.battle) || (tab==='fighters' && !G.battle)) tab='stat';
  const M = $('#modal'), S = G.S, tabs = [['stat', '상태'], ['skill', '초식'], ['tree', '트리'], ['mer', '경맥'], ['lib', '무공록'], ['gear', '장비'], ['bag', '소지품'], ['clan', '강호'], ['news', '소식'], ['party', '동료'], ['love', '인연'], ['fate', '인연의 실'], ['note', '수첩'], ['chronicle', '달맞이 행록'], ['save', '저장'], ['set', '설정']].filter(([k]) => (k !== 'fate' || S.mode !== 'free') && (k !== 'chronicle' || !G.battle));
  if (G.battle) tabs.splice(2,0,['fighters','참전 인물']);
  const keep = M.querySelector('.body')?.scrollTop || 0;
  M.innerHTML = `<div class="menu"><div class="pane"><div class="tabs">${tabs.map(([k, n]) => `<button data-t="${k}" class="${k === tab || (k==='stat' && tab==='trial') ? 'on' : ''}">${n}</button>`).join('')}<button class="x">닫기 (${Keys.label('opt')})</button></div><div class="body"></div></div></div>`;
  $$('.tabs button[data-t]', M).forEach(b => b.onclick = () => { tab = b.dataset.t; Sound.sfx('tick'); drawMenu(); });
  $('.tabs .x', M).onclick = closeMenu;
  const B = $('.body', M); ({ trial: shadowHall, fighters: tabFighters, stat: tabStat, skill: tabSkill, tree: tabTree, mer: tabMeridian, gear: tabGear, bag: tabBag, clan: S.mode === 'free' ? G.free.tab : tabClan, note: tabNote, chronicle: G.chronicle.tab, love: tabLove, save: B => slotPanel(B, true), set: tabSet, title: tabTitle, lib: G.arts.codex, party: G.party.tab, news: G.jh.tab, fate: G.fate.tab })[tab](B); B.scrollTop = keep;
}
function tabFighters(B) {
  B.innerHTML='<h2>참전 인물</h2>';
  for (const a of G.battle.actors.filter(a=>!a.isPlayer)) {
    const e=a.equipment, line=document.createElement('section');
    const moves=a.moves.map(k=>combatMoves[k]?.name || SKILLS[k]?.name || nativeMoveNames[k]).filter(Boolean);
    const title=document.createElement('h3'), gear=document.createElement('p'), skills=document.createElement('p');
    title.textContent=(a.team===0?'아군 · ':'상대 · ')+a.name;
    gear.textContent=e?[e.weapon.name,e.armor.name,e.trinket.name].join(' · '):a.def_.mirrorWeapon?WEAPONS[a.def_.mirrorWeapon].name:'타고난 무장';
    skills.textContent='초식 · '+moves.join(' · ');
    line.append(title,gear,skills); B.append(line);
  }
}
function tabStat(B) {
  const S = G.S, st = stats(), need = expNeed(S.lv);
  const base=gearRatings(S);
  const line=(k,label,v,tip)=>{
    const gain=S.pts>0 ? ratingChanges(base,gearRatings({...S,[k]:v+1})).map(c=>c.label+' '+c.old+' → '+c.next).join(' · ') : tip;
    return `<div class="stat"><b>${label}</b><span>${v} <small class="hint">${gain}</small></span>${S.pts>0?`<button class="btn sm" data-up="${k}" aria-label="${label} 1 올리기">+1</button>`:''}</div>`;
  };
  const schools=Object.keys(disciplines).map(type=>{
    const d=disciplineOf(S,type),active=WEAPONS[S.weapon].type===type;
    return `<div class="disc-row ${active?'active':''}"><b>${d.name} · ${d.stage}</b><span>${fxText(d.fx) || '입문 효과 · '+fxText(disciplines[type].effect)}</span><small>${d.next?'다음 단계 '+d.points+' / '+d.next:'12 / 12'}${active?' · 현재 무기':''}</small></div>`;
  }).join('');
  B.innerHTML = `<div class="two"><div><h2>${esc(S.name)}</h2><div class="hint" style="margin-bottom:6px">호칭 <b style="color:var(--red);font-weight:400">${esc(S.title)}</b> <button class="btn sm" id="ttl">바꾸기</button></div><div class="hint">경지 <b style="color:var(--red);font-weight:400">${REALM_NAMES[playerRealm(S)]}</b> · 레벨 ${S.lv} · 다음 레벨까지 경험 ${need - S.exp}</div>
  ${G.battle?'':'<button class="btn sm" data-open-trial>그림자 수련장'+(readyForTrial(S)?' · 돌파 가능':'')+'</button>'}
  <div class="stat"><b>체력</b><span>${st.maxHp}</span></div><div class="stat"><b>내력</b><span>${st.maxMp} (초당 ${st.regen.toFixed(1)} 회복)</span></div><div class="stat"><b>공격력</b><span>${numberText(st.atk)}</span></div><div class="stat"><b>방어</b><span>${numberText(st.def)}</span></div><div class="stat"><b>은자</b><span>${S.silver} 냥</span></div><div class="stat"><b>금창약</b><span>${S.potion} / ${S.potionMax} 개</span></div><div class="stat"><b>내 집</b><span>${S.house.lv ? HOUSES[S.house.lv].name : '없음'}</span></div></div>
  <div><h2>능력치 ${S.pts > 0 ? `<span class="tag ult">남은 점수 ${S.pts}</span>` : ''}</h2>${line('str', '근력', S.str, '공격력')}${line('con', '근골', S.con, '체력과 방어')}${line('agi', '민첩', S.agi, '속도, 치명타, 쿨타임')}${line('inn', '내공', S.inn, '내력과 초식 위력')}
  <p class="hint" style="margin-top:12px">전투 경험으로 레벨을 올리면 능력치 점수를 얻습니다. ${S.study?'초식은 사용 횟수가 쌓이면 승급에 드는 무학이 줄어듭니다.':'초식은 많이 쓸수록 성이 오르고 강해집니다.'}</p></div></div><h2>병기 숙련</h2><p class="hint">계열마다 숙련이 높은 전용 초식 세 가지를 셉니다. 각 초식은 2성부터 성이 오를 때마다 1점을 보탭니다.</p><div class="discipline-grid">${schools}</div>`;
  $$('[data-up]', B).forEach(b => b.onclick = () => { S[b.dataset.up]++; S.pts--; Sound.sfx('tick'); drawMenu(); });
  bindTrial(B);
  $('#ttl', B).onclick = () => { tab = 'title'; Sound.sfx('tick'); drawMenu(); };
}
function tabTitle(B) {
  const S = G.S, free = S.flags.title_free;
  B.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">호칭 <span class="tag ult">${esc(S.title)}</span></h2><button class="btn sm" id="tback">돌아가기</button></div>
  ${free ? `<div class="field"><span>직접 짓기</span><input id="tname" maxlength="10" autocomplete="off" placeholder="별호를 적으세요"> <button class="btn sm" id="tset" style="flex:none;white-space:nowrap">정한다</button></div>` : '<p class="hint">구화성 천하비무에 등록하면 별호를 직접 지을 수 있습니다.</p>'}
  <div class="list">${TITLES.map(t => S.titles.includes(t.id) ? `<button class="item ${t.name === S.title ? 'eq' : ''}" data-tt="${t.name}">${t.name}<small>${t.how}</small></button>` : `<div class="item" style="opacity:.45">……<small>${t.how}</small></div>`).join('')}</div>`;
  const use = n => { S.title = n; Sound.sfx('accept'); drawMenu(); };
  $('#tback', B).onclick = () => { tab = 'stat'; Sound.sfx('tick'); drawMenu(); };
  $$('[data-tt]', B).forEach(b => b.onclick = () => use(b.dataset.tt));
  if (free) { const i = $('#tname', B), ok = () => { const n = i.value.trim(); if (n) use(n); }; $('#tset', B).onclick = ok; i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) ok(); }); }
}
let showAll = false;
function tabSkill(B) {
  const S=G.S, bonuses=bonus(S), values=stats(S,bonuses), type=WEAPONS[S.weapon].type;
  const known=S.skills.filter(id=>SKILLS[id]);
  const sorted=known.filter(id=>showAll || canEquip(id)).sort((a,b)=>SKILLS[a].school.localeCompare(SKILLS[b].school));
  const study=SKILLS[S.studyFocus], progress=study && practiceOf(S,S.studyFocus);
  const cost=(k,rank)=>numberText(skillCost(k,rank,bonuses));
  const cooldown=(k,rank)=>numberText(skillCooldown(k,rank,values));
  const slotButtons=S.slots.map((id,i)=>{
    const k=SKILLS[id],rank=practiceOf(S,id).rank;
    return `<button class="slot ${i===slotSel?'on':''} ${k?'fill':''}" data-s="${i}"><b>${Keys.label('s'+i)}</b> ${k?k.name:'빈 칸'}${k?`<small>내력 ${cost(k,rank)} · 대기 ${cooldown(k,rank)}초</small>`:''}</button>`;
  }).join('');
  const skills=sorted.map(id=>{
    const k=SKILLS[id], {rank,next,uses}=practiceOf(S,id), compatible=canEquip(id);
    const estimate=compatible && skillEstimate(k,rank,values,bonuses);
    const spec=compatible ? (estimate?estimate+' · ':'')+'내력 '+cost(k,rank)+' · 대기 '+cooldown(k,rank)+'초' : k.w+' 계열 무기 착용 시 사용';
    return `<button class="item ${S.slots.includes(id)?'eq':''}" data-k="${id}" ${compatible?'':'disabled'}>
      ${k.name} ${k.han?`<small class="han">${k.han}</small>`:''} ${k.ult?'<span class="tag ult">절초</span>':''}<span class="tag">${k.w}</span><span class="tag">${rank}성</span>
      <small>${k.desc}</small><small>${spec}${next?(S.study?' · 다음 승급 할인까지 ':' · 다음 성까지 ')+(next-uses)+'회':''}</small></button>`;
  }).join('');
  const options=known.map(id=>{
    const {rank,next}=practiceOf(S,id);
    return `<option value="${id}" ${S.studyFocus===id?'selected':''} ${!next && S.studyFocus!==id?'disabled':''}>${SKILLS[id].name} · ${rank}성 · ${SKILLS[id].w}</option>`;
  }).join('');
  const focusHint=progress ? (progress.next?(S.study?'다음 승급 할인까지 ':'다음 '+(progress.rank+1)+'성까지 ')+(progress.next-progress.uses)+'회 · '+(canEquip(S.studyFocus)?'현재 무기로 수련 가능':study.w+' 계열 무기 필요'):(S.study?'승급 할인 최대':'5성 수련 완료')) : '';
  B.innerHTML=`<div class="practice-controls"><label for="study-focus">집중 수련</label><select id="study-focus" ${G.battle?'disabled':''}><option value="">지정하지 않음</option>${options}</select><span>${focusHint}</span></div>
    <p class="hint">전투 전에 초식 하나를 고르세요. 그 계열 무기를 사용해 승리하면 지정한 초식에 숙련이 1~3회 더 쌓입니다.</p>
    <h2>${disciplines[type].name} 초식 배치</h2><div class="slots practice-slots">${slotButtons}</div>
    <div class="practice-heading"><p class="hint">배치할 칸과 초식을 차례로 누르세요. 피해는 방어 20인 표적에 처음 적중한 일반 타격 기준입니다.</p>
    <button class="btn sm" id="skall">${showAll?'현재 무기만 보기':'익힌 초식 전체 ('+known.length+')'}</button></div>
    <div class="skill-collection">${skills || '<p class="hint">지금 배치할 수 있는 초식이 없습니다.</p>'}</div>`;
  if (S.study) {
    const section=document.createElement('section');
    const title=document.createElement('h2');
    title.textContent='초식·심법 승급 · 무학 '+S.study.points;
    section.append(title);
    for (const id of [...known,...S.hearts.filter(k=>k!=='none' && HEARTS[k])]) {
      const rank=rankOfArt(S,id), cost=studyPrice(S,id), button=document.createElement('button');
      button.className='btn sm'; button.dataset.raise=id;
      button.textContent=(SKILLS[id] || HEARTS[id]).name+' '+rank+'성'+(rank===10?' · 대성':' → '+(rank+1)+'성 · 무학 '+cost);
      button.disabled=!!G.battle || rank===10 || S.study.points<cost;
      button.onclick=()=>{if (raiseArt(S,id)) {save();Sound.sfx('bonus');drawMenu();}};
      section.append(button);
    }
    B.prepend(section);
  }
  $('#study-focus',B).onchange=e=>{
    const id=e.target.value;
    if (G.battle || (id && (!known.includes(id) || !practiceOf(S,id).next))) return;
    S.studyFocus=id || null;Sound.sfx('select');drawMenu();
  };
  $('#skall',B).onclick=()=>{showAll=!showAll;drawMenu();};
  $$('[data-s]',B).forEach(b=>b.onclick=()=>{slotSel=+b.dataset.s;Sound.sfx('tick');drawMenu();});
  $$('[data-k]',B).forEach(b=>b.onclick=()=>{
    const id=b.dataset.k,cur=S.slots.indexOf(id);
    if (cur>=0) S.slots[cur]=null;
    if (cur!==slotSel) { S.slots[slotSel]=id;slotSel=(slotSel+1)%4; }
    Sound.sfx('accept');drawMenu();
  });
}
function tabGear(B) {
  const S=G.S, worn=wearOf(S), base=gearRatings(S), activePair=pairOf(S);
  const target=accessorySlot ?? (S.acc && !S.acc2 ? 1 : 0);
  const delta=(kind,id)=>compareGear(S,projectGear(S,kind,id,target),base);
  const item=(attr,id,title,detail,active,changes)=>`<button class="item ${active?'eq':''}" data-${attr}="${id}">
    ${title} ${active?'<span class="tag">착용 중</span>':''}<small>${detail}</small>${changes}</button>`;
  const weapons=S.weapons.filter(id=>WEAPONS[id]).map(id=>{
    const w=WEAPONS[id],plus=S.wplus?.[id] || 0,refit=currentRefinement(S,id);
    const title=icon(id)+gname('weapon',id,w.name+(plus?' +'+plus:''))+' <span class="tag">'+w.type+'</span>';
    return item('w',id,title,(refit?refit.name+' · ':'')+w.desc,id===S.weapon,delta('weapon',id));
  }).join('');
  const armor=WEAR_SLOTS.map(([slot,name])=>{
    const list=(S.armors || []).filter(id=>ARMORS[id]?.slot===slot).map(id=>{
      const w=ARMORS[id],active=worn[slot]===id;
      return item('r',id,gname('armor',id,w.name),fxText(w.fx)+(active?' · 누르면 해제':''),active,delta('armor',id));
    }).join('');
    return `<div class="gear-slot-title">${name} · ${ARMORS[worn[slot]]?.name || '미착용'}</div>${list}`;
  }).join('');
  const slots=['acc','acc2'].map((key,i)=>`<button class="btn sm ${target===i?'pri':''}" data-accslot="${i}" aria-pressed="${target===i}">${i===0?'첫째':'둘째'} · ${ACCS[S[key]]?.name || '빈 칸'}</button>`).join('');
  const accessories=(S.accs || []).filter(id=>ACCS[id]).map(id=>{
    const w=ACCS[id],active=accWorn(S).includes(id);
    const pairs=pairsWith(id).filter(q=>S.accs.includes(q.other)).map(q=>ACCS[q.other].name+'와 짝을 맞추면 '+fxText(q.fx));
    return item('a',id,gname('acc',id,w.name),[w.desc,...pairs,active?'누르면 해제':''].filter(Boolean).join(' · '),active,delta('acc',id));
  }).join('');
  const hearts=S.hearts.filter(id=>HEARTS[id]).map(id=>{
    const w=HEARTS[id];return item('h',id,w.name,w.desc,id===S.heart,delta('heart',id));
  }).join('');
  const sets=setsOf(S).map(q=>q.name+' '+q.c+'벌'+(q.next?' · '+q.next+'벌이면 '+fxText(SETS[q.k][q.next]):' · '+fxText(q.fx))).join(' / ');
  B.innerHTML=`<div class="gear-totals"><b>현재 장비</b> 공격 ${numberText(base.atk)} · 방어 ${numberText(base.def)} · 체력 ${base.hp} · 치명 ${numberText(base.crit)}%</div>
    <div class="two gear-grid"><section><h2>무기</h2><div class="list">${weapons}</div><h2>의복</h2>${sets?`<p class="hint">${sets}</p>`:''}<div class="list">${armor}</div></section>
    <section><h2>장신구</h2><div class="gear-accessories" aria-label="교체할 장신구 칸">${slots}</div>
    <p class="hint">교체할 칸을 고른 뒤 장신구를 누르세요.${activePair?' 현재 짝 효과 · '+activePair[1]+' ('+fxText(activePair[2])+')':''}</p>
    <div class="list">${accessories || '<p class="hint">가진 장신구가 없습니다.</p>'}</div><h2>심법</h2><div class="list">${hearts}</div></section></div>`;
  $$('[data-accslot]',B).forEach(b=>b.onclick=()=>{accessorySlot=+b.dataset.accslot;drawMenu();});
  if (S.study && S.hearts.some(id=>id!=='none' && id!==S.heart)) {
    const group=document.createElement('fieldset');
    const legend=document.createElement('legend');legend.textContent='보조 심법 · 두 가지까지 (효과 30%)';group.append(legend);
    for (const id of S.hearts.filter(k=>k!=='none' && k!==S.heart && HEARTS[k])) {
      const label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';box.checked=S.study.supports?.includes(id) || false;
      box.disabled=!!G.battle || (!box.checked && S.study.supports?.length>=2);
      box.onchange=()=>{
        const current=S.study.supports || [];
        if (box.checked && current.length>=2) return;
        S.study.supports=box.checked?[...current,id]:current.filter(k=>k!==id);
        save();drawMenu();
      };
      label.append(box,HEARTS[id].name);group.append(label);
    }
    B.querySelector('section:last-child').append(group);
  }
  for (const [attr,kind] of Object.entries({a:'acc',w:'weapon',r:'armor',h:'heart'})) {
    $$('[data-'+attr+']',B).forEach(b=>b.onclick=()=>{
      if (changeGear(S,kind,b.dataset[attr],target)) {Sound.sfx('accept');drawMenu();}
    });
  }
}
function tabBag(B) {
  const S = G.S, kinds = ['요리', '선물', '보물', '물고기', '재료'], meal = S.meal && S.meal.left > 0 ? `먹은 음식: ${DB[S.meal.id].name} (전투 ${S.meal.left}번 남음)` : '먹은 음식 없음';
  let h = `<p class="hint">${meal} · 은자 ${S.silver}냥 · 금창약 ${S.potion}/${S.potionMax}</p><div class="two">`;
  const ids = Object.keys(S.inv).filter(k => DB[k]);
  if (!ids.length) h += '<p class="hint">가진 물건이 없습니다. 채집, 사냥, 낚시로 모을 수 있습니다.</p>';
  for (const kd of kinds) { const l = ids.filter(k => DB[k].kind === kd); if (!l.length) continue; h += `<div><h2>${kd}</h2><div class="list">${l.map(k => `<button class="item" ${DB[k].meal ? `data-eat="${k}"` : 'disabled style="opacity:1"'}>${icon(k)}${DB[k].name} × ${have(k)}${DB[k].meal ? '<span class="tag">먹기</span>' : ''}<small>${DB[k].desc}</small></button>`).join('')}</div></div>`; }
  B.innerHTML = h + '</div>';
  $$('[data-eat]', B).forEach(b => b.onclick = () => { const k = b.dataset.eat; take(k); S.meal = { id: k, left: 3 }; Sound.sfx('ok1'); toast(`${josa(DB[k].name, '을/를')} 먹었다`); drawMenu(); });
}
let treeTab = 'sword';
export const nodeOpen = (n, tr) => !n.req.length || n.req.some(r => (G.S.tree[r] || 0) > 0);
export function learnNode(n) { const S = G.S, r = S.tree[n.id] || 0; if (r >= n.max || (S.tp || 0) < 1 || !nodeOpen(n)) return false; S.tree[n.id] = r + 1; S.tp--; return true; }
// 경맥 판(js/meridian.js): 맥마다 혈 셋(임·독맥은 넷). 뚫린 혈은 붉게, 뚫을 수 있는 혈은 금빛 테
export function selectMenuTab(next) {
  tab=next;drawMenu();$('#modal .body').scrollTop=0;
}
function bindTrial(body) {
  const button=body.querySelector('[data-open-trial]');
  if (button) button.onclick=()=>selectMenuTab('trial');
}
let selectedChannel='lung';
function tabMeridian(B) {
  const s=G.S, m=MER.channels.find(ch=>ch.id===selectedChannel);
  const n=MER.opened(s,m), next=m.pts[n], refund=MER.spent(s), price=MER.resetPrice(s);
  const gate=MER.MERIDIANS.filter(ch=>MER.rooted(s,ch)).length;
  const locked=MER.VESSELS.includes(m) && gate<4;
  const preview=next?compareGear(s,{...s,mer:{...s.mer,[m.id]:n+1}}):'';
  const buttons=group=>group.map(ch=>{
    const count=MER.opened(s,ch);
    return `<button class="btn sm" data-channel="${ch.id}" aria-pressed="${ch===m}">${ch.name} <small>${count}/${ch.pts.length}</small></button>`;
  }).join('');
  const points=m.pts.map((p,i)=>`<li class="${i<n?'opened':i===n?'next':''}"><span aria-hidden="true">${i<n?'●':'○'}</span><b>${p.name}</b><span>${fxText(p.fx)}</span><small>${i<n?'개방':MER.cost(m,i)+'점'}</small></li>`).join('');
  B.innerHTML=`<div class="mer-top"><h2>경맥도</h2><span>깨달음 <b>${s.ins || 0}</b> · 지금 열 수 있는 혈 ${MER.availableCount(s)}개</span>${G.battle?'':'<button class="btn sm" data-open-trial>돌파 수련</button>'}</div>
    <div class="mer-layout"><div><figure class="mer-atlas"><canvas width="432" height="308" role="img" aria-label="몸 앞면과 뒷면의 경맥도 · 선택한 맥 ${m.name}"></canvas><figcaption><span>앞</span><span>뒤</span></figcaption></figure>
    <h3>십이정경</h3><div class="mer-picks">${buttons(MER.MERIDIANS)}</div><h3>기경팔맥</h3><div class="mer-picks">${buttons(MER.VESSELS)}</div></div>
    <section class="note mer-detail"><h2>${m.name} <small>${m.what} · ${n}/${m.pts.length}혈</small></h2>
    <ol>${points}</ol>
    ${m.foundation?'<p>셋째 혈 보너스 · '+fxText(m.foundation)+'</p>':''}
    ${m.perk?'<p>완성 특전 · '+m.perk+(m.done?' · '+fxText(m.done):'')+'</p>':''}
    ${next?`<h3>다음 혈 · ${next.name}</h3>${preview}<button class="btn pri" data-mer="${m.id}" ${MER.canOpen(s,m)?'':'disabled'}>${next.name} 열기 · 깨달음 ${MER.cost(m,n)}</button>${locked?'<p class="hint">정경 네 줄의 관문을 열면 시작할 수 있다.</p>':!MER.canOpen(s,m)?'<p class="hint">깨달음이 더 필요하다.</p>':''}`:'<p>모든 혈이 열렸다.</p>'}
    <hr><p class="hint">정경 관문 ${gate}/12 · 기존 여덟 맥은 셋째 혈, 나머지 네 맥은 마지막 혈에서 관문이 열린다.</p>
    ${MER.joined(s)?'<p>'+MER.TATONG.name+' · '+fxText(MER.TATONG.fx)+'</p>':''}
    <p class="hint">심법 수련과 강적 첫 승리, 마을 사건으로 깨달음을 얻는다.</p>
    <button class="btn sm" data-refund ${!refund || s.silver<price?'disabled':''}>환맥 · 은자 ${price}냥</button>
    <button class="btn sm" data-cancel-refund hidden>취소</button>
    <small>보유 ${s.silver}냥 · 되받을 깨달음 ${refund}</small></section></div>`;
  bindTrial(B);
  const select=id=>{selectedChannel=id;drawMenu();};
  drawChannels(B.querySelector('canvas'),s,m,select);
  for(const b of B.querySelectorAll('[data-channel]')) b.onclick=()=>select(b.dataset.channel);
  const invest=B.querySelector('[data-mer]');
  if(invest) invest.onclick=()=>{if(MER.open(s,m)){save();drawMenu();}};
  const reset=B.querySelector('[data-refund]'),cancel=B.querySelector('[data-cancel-refund]');
  cancel.onclick=drawMenu;
  reset.onclick=()=>{
    if (cancel.hidden) {
      cancel.hidden=false;reset.textContent='전체 환맥 확정 · '+price+'냥';return;
    }
    if (MER.reset(s)) {save();drawMenu();}
  };
}
function tabTree(B) {
  const S = G.S, t = TREES.find(x => x.id === treeTab), X = c => 40 + c * 240, Y = r => 8 + r * 88;
  let lines = '', nodes = '';
  for (const n of t.nodes) { for (const q of n.req) { const p = t.nodes.find(z => z.id === q); lines += `<line x1="${X(p.c) + 100}" y1="${Y(p.r) + 34}" x2="${X(n.c) + 100}" y2="${Y(n.r) + 34}" stroke="${(S.tree[q] || 0) > 0 ? '#b5352a' : '#a8947a'}" stroke-width="4"/>`; } const r = S.tree[n.id] || 0, open = nodeOpen(n); nodes += `<button class="tnode ${r ? 'got' : ''} ${r >= n.max ? 'full' : ''}" data-n="${n.id}" ${!open || r >= n.max || !(S.tp > 0) ? 'disabled' : ''} style="left:${X(n.c)}px;top:${Y(n.r)}px"><b>${n.name}</b> <span>${r}/${n.max}</span><small>${n.desc}</small></button>`; }
  const wt = WEAPONS[S.weapon].type;
  B.innerHTML = `<div class="ttabs">${TREES.map(x => `<button class="btn sm ${x.id === treeTab ? 'pri' : ''}" data-t="${x.id}">${x.name}</button>`).join('')}<span class="hint" style="margin-left:14px">수련 점수 <b style="color:var(--red);font-weight:400">${S.tp || 0}</b> · 경지가 오를 때마다 1점</span><button class="btn sm" id="trs" style="margin-left:auto">초기화 (100냥)</button></div>${t.w && t.w !== wt ? `<p class="hint">${t.name} 트리는 ${josa(t.name, '을/를')} 들었을 때만 효과가 납니다. 지금 무기는 ${wt}입니다.</p>` : ''}<div class="tree"><svg width="760" height="460">${lines}</svg>${nodes}</div>`;
  $$('[data-t]', B).forEach(b => b.onclick = () => { treeTab = b.dataset.t; Sound.sfx('tick'); drawMenu(); });
  $$('[data-n]', B).forEach(b => b.onclick = () => { if (learnNode(t.nodes.find(n => n.id === b.dataset.n))) Sound.sfx('power1'); drawMenu(); });
  $('#trs').onclick = () => { if (S.silver < 100) return; S.silver -= 100; S.tp = (S.tp || 0) + Object.values(S.tree).reduce((a, b) => a + b, 0); S.tree = {}; drawMenu(); };
}
function tabClan(B) {
  const S = G.S, row = c => { const w = S.flags['clan_' + c.id]; return `<div class="note" style="margin-bottom:6px;padding:7px 10px"><b style="font-weight:400;font-size:18px">${c.name}</b> <small class="hint">${c.han}</small>${w ? '<span class="tag ult">인정받음</span>' : ''}<div class="hint" style="line-height:1.35">${c.desc}${S.flags.boat_guhwa || w ? ` 대표 ${c.who}.` : ''}${w ? ` 전수: ${c.gift.map(id => SKILLS[id].name).join(', ')}` : ''}</div></div>`; };
  const sap = c => `<div class="note" style="margin-bottom:6px;padding:7px 10px"><b style="font-weight:400;font-size:18px">${S.flags[c.open] ? c.name : '???'}</b> ${S.flags[c.open] ? `<small class="hint">${c.han}</small><div class="hint" style="line-height:1.35">${c.desc}</div>` : ''}</div>`, demon = S.flags.cleared || S.flags.cross ? '<b style="font-weight:400;font-size:18px">천마신교</b> <small class="hint">天魔神敎</small><div class="hint">천산 너머에서 달을 먹는다는 자들.</div>' : S.flags.demon_hint ? '<b style="font-weight:400;font-size:18px">세 번째 길</b><div class="hint">백랑은 이 이름을 말하면 혀가 잘린다고 했다.</div>' : '<b style="font-weight:400;font-size:18px">???</b>';
  B.innerHTML = `<p class="hint">강호는 세 갈래다. 내 평판: 정파 ${S.rep.jeong} · 사파 ${S.rep.sa} · 마교 ${S.rep.ma || 0} · 소속: ${{ jeong: '정파 쪽', sa: '흑도맹', ma: '천마신교', free: '무소속 낭인' }[S.side] || '없음'} · 인정받은 세력 ${clansWon()} / 15</p><div class="two"><div><h2>정파 · 구파일방</h2>${CLANS.filter(c => c.group === '구파일방').map(row).join('')}</div><div><h2>정파 · 오대세가</h2>${CLANS.filter(c => c.group === '오대세가').map(row).join('')}<h2 style="margin-top:12px">사파 · 흑도맹</h2>${SAPA.map(sap).join('')}<h2 style="margin-top:12px">마교</h2><div class="note">${demon}</div></div></div>`;
}
function tabNote(B) {
  const S = G.S, moon = ['moon1', 'moon2', 'moon3', 'moon4', 'moon5', 'moon6', 'moon7'];
  B.innerHTML = `<div class="two"><div><h2>월하칠식 낱장 ${S.pages.length} / 7</h2>${moon.map((id, i) => S.pages.includes(id) ? `<div class="note">${SKILLS[id].name} <small class="hint">${SKILLS[id].han}</small></div>` : `<div class="note" style="opacity:.5">제${i + 1}식 ……</div>`).join('')}</div><div><h2>적어 둔 것</h2>${S.notes.length ? S.notes.map(n => `<div class="note">${n}</div>`).join('') : '<p class="hint">아직 적어 둔 것이 없습니다.</p>'}</div></div>`;
  const task=caseHint(S);
  if (task) {const row=el('div','note',caseTitle+' · '+task);B.prepend(row);}
  if (!G.battle) { const button=el('button','btn','달맞이 행록 열기'); button.onclick=()=>{tab='chronicle';drawMenu();}; B.prepend(button); }
}
function tabLove(B) {
  const S = G.S, L = G.life, list = Object.entries(L.cand).filter(([k]) => S.flags['met_' + k] || (S.love[k] || 0) > 0);
  const faces = { igyeom: 'Igyeom', yun: 'Princess', so: 'RedSamurai', cheol: 'Monk2', baekrang: 'Cavegirl', hyeok: 'Hyeok', clan_dang: 'Dang', clan_moyong: 'Moyong', clan_namgung: 'Namgung' }, desc = { igyeom: '청하진 나루의 뱃사공. 안개가 끼면 밧줄 매듭으로 길을 읽는다.', yun: '청하진 약방집 딸. 말이 짧고 손이 빠르다.', so: '벽수궁 출신의 검객. 찾는 사람이 있다.', cheol: '소림에서 쫓겨난 스님. 밥값을 낸 적이 없다.', clan_dang: '사천당가의 딸. 찻잔에 손대지 말 것.', clan_moyong: '받은 것은 그대로 돌려주는 모용세가의 딸.', clan_namgung: '남궁세가의 딸이자 후계자. 자존심이 높다.', baekrang: '하오문의 소문을 쥔 도박장 주인. 값을 먼저 말한다.', hyeok: '천마신교의 성녀. 향을 판다고 했다.' };
  const riverHint = !S.flags.met_igyeom ? '<p class="hint">청하진 나루에 가면 수로 지도를 그리는 서이겸을 만날 수 있습니다.</p>' : '';
  const roadHints = Object.entries(L.cand).filter(([key,c]) => c.place && !S.flags['met_'+key]).map(([,c]) => '<p class="hint">'+c.place+' · '+c.name+'</p>').join('');
  if (!list.length) { B.innerHTML = riverHint + roadHints; return; }
  B.innerHTML = `<p class="hint">이야기는 하루 한 번, 선물도 하루 한 번. 호감이 쌓이면 머리 위에 ! 표시가 뜨고 그 사람의 사연이 열립니다. 이성 인물에게는 호감 70에 셋째 사연까지 보면 마음을 전할 수 있고, 연인이 되어 호감 100에 옥가락지와 집이 있으면 혼인을 청할 수 있습니다. 연인은 마지막 싸움에 달려옵니다. 철우와 화산귀환 인물에게는 셋째 사연 뒤에 의형제·의자매·의남매의 맹세를 청할 수 있습니다.</p>` + riverHint + roadHints + list.map(([k, c]) => `<div class="note" style="display:flex;gap:14px;align-items:center"><canvas data-f="${c.spr || faces[k]}" data-a="${k}" width="38" height="38" style="width:66px;height:66px;image-rendering:pixelated;border-radius:4px"></canvas><div style="flex:1"><b style="font-weight:400;font-size:19px">${c.name}</b> <span class="tag ${S.partner === k || S.married === k || L.isSworn(k) ? 'ult' : ''}">${L.stageOf(k)}</span> <small class="hint">${canRomance(k) ? '연애 가능' : '우정'} · 호감 ${S.love[k] || 0} · 사연 ${G.bond.done(k)}/${G.bond.total(k)}</small><div class="bar" style="height:10px;margin:4px 0"><i class="val" style="width:${S.love[k] || 0}%"></i></div><div class="hint">${c.desc || desc[k]}</div></div></div>`).join('');
  // 일러스트가 있으면 얼굴 부분을 잘라 쓴다. 없으면 옛 도트 얼굴
  $$('canvas[data-f]', B).forEach(c => { const x = c.getContext('2d'), a = ART.get(c.dataset.a + '_n');
    if (a) {
      const paint = () => {
        if (!a.naturalWidth) return;
        c.width = c.height = 132; c.style.imageRendering = 'auto';
        const side = a.naturalWidth * .75;
        x.drawImage(a, (a.naturalWidth-side)/2, a.naturalHeight*.43-side/2, side, side, 0, 0, 132, 132);
      };
      if (a.complete && a.naturalWidth) { paint(); return; }
      a.addEventListener('load',paint,{once:true});
    }
    x.imageSmoothingEnabled = false; const im = IMG['faces/' + c.dataset.f]; if (im) x.drawImage(im, 0, 0); });
}
// 키 설정. 칸을 누르고 쓰고 싶은 키나 마우스 버튼을 누른다
function drawKeys(T) {
  const row = (a, n) => `<div style="display:flex;align-items:center;gap:6px;margin:2px 0"><span style="width:84px">${n}</span>${[0, 1].map(i => `<button class="btn sm" data-ka="${a}" data-ks="${i}" style="min-width:72px">${Keys.name(Keys.map[a][i])}</button>`).join('')}</div>`, half = Math.ceil(KEY_ACTIONS.length / 2);
  T.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><b style="font-weight:400">쓰기 쉬운 묶음</b>${Object.keys(KEY_PRESETS).map(n => `<button class="btn sm" data-kp="${n}">${n}</button>`).join('')}</div><div class="hint">칸을 누르고 쓰고 싶은 키나 마우스 버튼을 누르세요. 지우려면 Delete, 취소는 Esc. 전투 키와 필드 키는 겹쳐도 됩니다.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 18px;margin-top:6px"><div>${KEY_ACTIONS.slice(0, half).map(k => row(k[0], k[1])).join('')}</div><div>${KEY_ACTIONS.slice(half).map(k => row(k[0], k[1])).join('')}</div></div>`;
  T.querySelectorAll('[data-kp]').forEach(b => b.onclick = () => { Keys.use(b.dataset.kp); Sound.sfx('tick'); drawKeys(T); toast(`키 묶음: ${b.dataset.kp}`, 2); });
  T.querySelectorAll('[data-ka]').forEach(b => b.onclick = ev => { ev.stopPropagation(); if (G.keyWait) return; const a = b.dataset.ka, s = +b.dataset.ks; b.textContent = '누르세요…'; G.keyWait = true;
    const done = code => { removeEventListener('keydown', kd, true); removeEventListener('mousedown', md, true); setTimeout(() => { G.keyWait = false; }, 60); if (code === '') { Keys.map[a] = [...Keys.map[a]]; Keys.map[a][s] = ''; Keys.save(); } else if (code) Keys.set(a, s, code); Sound.sfx('tick'); drawKeys(T); };
    const kd = e => { e.preventDefault(); e.stopPropagation(); if (e.code === 'Escape') return done(null); if (e.code === 'Delete' || e.code === 'Backspace') return done(''); if (e.code === 'Enter') return done(null); done(e.code); }, md = e => { e.preventDefault(); e.stopPropagation(); done('Mouse' + e.button); };
    addEventListener('keydown', kd, true); setTimeout(() => addEventListener('mousedown', md, true), 80); });
}
function tabSet(B) {
  B.innerHTML = `<h2>조작</h2><div class="two"><div class="note" id="keyTable" style="grid-column:1 / -1"></div><div class="note">메뉴는 언제나 Esc로도 엽니다. 대사는 Enter로도 넘어갑니다.</div><div class="note">막기를 맞기 직전에 누르면 <b>튕겨내기</b>가 됩니다.<br>노란 예고는 막을 수 있습니다.<br>붉은 예고는 막을 수 없으니 경공으로 피하세요.</div></div>
  <h2>생활</h2><div class="note">제작: 대장간(무기·강화·옥가락지), 약방(약), 부뚜막(요리), 작업대(가구) · 사냥: 청풍골에서 평타 키로 활 쏘기, 사나운 짐승은 전투 · 낚시: 뱃사공에게 낚싯대를 받고 물가에서 대화 키<br>집: 청하진 복덕방에서 구입, 집 안에서 꾸미기 키, 침상에서 자면 다음 날 · 비무: 이기면 상대 물건 하나를 고른다 · 연애: 인연 탭의 호감 조건 참고</div>
  <h2>설정</h2><div class="vol"><button class="btn sm" id="fsBtn">전체 화면 (Alt+Enter)</button></div><div class="vol"><label>음악 <input type="range" id="vBgm" min="0" max="100" value="${Math.round(Sound.bgmVol * 100)}"><span id="vBgmN">${Math.round(Sound.bgmVol * 100)}</span></label><label>효과음 <input type="range" id="vSfx" min="0" max="100" value="${Math.round(Sound.sfxVol * 100)}"><span id="vSfxN">${Math.round(Sound.sfxVol * 100)}</span></label></div><p class="hint">진행은 이 브라우저에 자동으로 저장되고, 제목 화면의 이어 하기로 이어집니다. 지금 이 순간을 따로 남기려면 저장 탭의 칸에 저장하세요. 파일로 내보내면 그 순간이 파일 한 장으로 남아서 다른 기기에서도 불러올 수 있습니다.</p><div class="row" style="justify-content:flex-start"><button class="btn" id="mute">소리 ${Sound.muted ? '켜기' : '끄기'}</button><button class="btn" id="sv">저장 칸 열기</button><button class="btn" id="svf">지금 상태를 파일로 내보내기</button><button class="btn" id="tt">제목으로</button></div>`;
  drawKeys($('#keyTable', B));
  if (G.hd?.want && !G.hd.failed) { // 새 화면 옵션(전에는 화면 구석의 '시제품' 판에 있었다)
    const H = G.hd, d = el('div', 'note'); d.style.marginTop = '8px';
    const row = (lab, key, items, cur) => `<div style="margin:3px 0"><span style="display:inline-block;width:5.5em">${lab}</span>${items.map(([v, t]) => `<button class="btn sm${String(cur) === String(v) ? ' pri' : ''}" data-k="${key}" data-v="${v}" style="margin-right:4px">${t}</button>`).join('')}</div>`;
    d.innerHTML = `<b style="font-weight:400">화면</b> <span id="hdFps" style="opacity:.75;margin-left:8px"></span>`
      + row('보기', 'view', [['hd', '새 화면'], ['2d', '옛 2D']], H.off ? '2d' : 'hd')
      + row('화질', 'fx', [['auto', '자동'], ['low', '낮음'], ['mid', '보통'], ['high', '높음']], H.opt.fx)
      + row('숲길 시점', 'overview', [[0, '후방'], [1, '높게']], H.opt.overview ?? 0)
      + row('전투', 'battle3d', [[1, '새 화면'], [0, '옛 2D']], H.opt.battle3d ?? 1)
      + row('빛', 'time', [['auto', '게임대로'], ['morning', '아침'], ['day', '낮'], ['evening', '저녁'], ['night', '밤']], H.opt.time)
      + `<div class="hint" style="margin-top:4px">자동은 보통으로 시작해 느리면 낮음으로 내립니다. 낮음·보통·높음을 고르면 고른 그대로 둡니다.</div>`;
    B.appendChild(d);
    d.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; if (k === 'view') H.set2d(v === '2d'); else H.setOpt(k, k === 'battle3d' || k === 'overview' ? +v : v); Sound.sfx('tick'); drawMenu(); });
    const NM = { low: '낮음', mid: '보통', high: '높음' }, fps = () => { const e = $('#hdFps'); if (!e) return clearInterval(t); e.textContent = H.off ? '' : `초당 ${H.fps()}장${H.opt.fx === 'auto' ? ` · 지금 ${NM[H.fxNow()]}${H.fxNow() === 'low' ? '(느려서 낮춤)' : ''}` : ''}`; }; const t = setInterval(fps, 500); fps();
  }
  { // 쿼터뷰 미리보기: 그림을 바꾸는 동안 비스듬한 집으로 바꿔 보는 스위치. 지도를 다시 만들어야 해서 저장하고 새로 연다
    const restore=el('button','btn sm','HD-2D로 열기');
    restore.onclick=()=>{save();try{localStorage.setItem('gangho_view','hd');}catch{}const url=new URL(location.href);url.searchParams.set('hd2d','1');location.assign(url);};
    B.appendChild(restore);
    const on = (() => { try { return localStorage.getItem('gangho_iso') === '1'; } catch { return false; } })();
    const d = el('div', 'note', `쿼터뷰 미리보기 <b style="font-weight:400">${on ? '켜짐' : '꺼짐'}</b> · 그림을 쿼터뷰로 바꾸는 중이라 아직 임시 그림이 섞여 있습니다. `); d.style.marginTop = '8px';
    const b = el('button', 'btn', on ? '끄기' : '켜기'); b.onclick = () => { try { save(); localStorage.setItem('gangho_iso', on ? '0' : '1'); } catch (e) { } location.reload(); }; d.appendChild(b); B.appendChild(d);
  }
  if (G.S.mode === 'free') { const d = el('div', 'note', `자유 모드의 하루는 현실 시간으로 <b style="font-weight:400">${Math.round(G.free.dayLen() / 60)}분</b>입니다. `); d.style.marginTop = '8px'; for (const [n, v] of [['15분', 900], ['30분', 1800], ['45분', 2700], ['1시간', 3600]]) { const q = el('button', 'btn sm', n); q.style.marginLeft = '5px'; q.onclick = () => { G.S.dayLen = v; G.S.fr.clock = 0; Sound.sfx('tick'); drawMenu(); }; d.appendChild(q); } B.appendChild(d); }
  $('#vBgm').oninput = e => { Sound.setBgm(e.target.value / 100); $('#vBgmN').textContent = e.target.value; };
  $('#vSfx').oninput = e => { Sound.setSfx(e.target.value / 100); $('#vSfxN').textContent = e.target.value; };
  $('#vSfx').onchange = () => Sound.sfx('tick');
  $('#mute').onclick = () => { Sound.setMuted(!Sound.muted); drawMenu(); };
  $('#fsBtn').onclick = () => G.fullscreen?.();
  $('#sv').onclick = () => { tab = 'save'; Sound.sfx('tick'); drawMenu(); };
  $('#svf').onclick = () => { save(); saveToFile(); };
  $('#tt').onclick = () => {
    if (G.battle || G.field?.busy) { save(); location.reload(); return; }
    closeMenu();showTitle();
  };
}
// ── 저장 칸: 고른 순간을 그대로 남긴다. 다시 저장하기 전에는 바뀌지 않는다 ──
function placeName() { const m = G.field?.m; if (!m) return ''; if (m.live) { const p = $('#place')?.textContent; return '강호' + (p ? ' · ' + p : ''); } return m.name || ''; }
function shot() { try { const cv = $('#cv'), c = document.createElement('canvas'); c.width = 192; c.height = 108; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; G.hd?.snap?.(x, 192, 108); x.drawImage(cv, 0, 0, 192, 108); return c.toDataURL('image/jpeg', .7); } catch (e) { return ''; } }
const when = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const metaHtml = m => `<b>${esc(m.name)}</b> · ${m.lv}레벨 · ${m.day}일째 ${m.night ? '밤' : '낮'}<br><small>${m.mode === 'free' ? '자유' : '이야기'}${m.place ? ' · ' + esc(m.place) : ''}</small><br><small class="hint">${when(m.at)}</small>`;
function arm(b, label, go) { // 한 번 더 눌러야 실행되는 단추
  b.onclick = () => { if (b.dataset.arm) { delete b.dataset.arm; go(); return; } b.dataset.arm = 1; const old = b.textContent; b.textContent = label; b.classList.add('pri'); setTimeout(() => { if (b.dataset.arm) { delete b.dataset.arm; b.textContent = old; b.classList.remove('pri'); } }, 2600); };
}
function startFrom(S, inGame) {
  if (inGame) { if (G.battle || G.field?.busy) { toast('싸움이나 이야기 중에는 불러올 수 없습니다', 2.6); return; } G.S = S; closeMenu(); G.field.busy = false; Story.resume(); }
  else { G.S = S; save(); $('#screen').innerHTML = ''; Story.resume(); }
  toast(`${S.day}일째로 돌아왔습니다`, 2.4);
}
function slotPanel(B, inGame) {
  const auto = autoInfo(), redraw = () => inGame ? drawMenu() : slotPanel(B, false);
  B.innerHTML = `<p class="hint">칸을 골라 <b style="font-weight:400">지금 이 순간</b>을 저장합니다. 저장한 칸은 그 순간 그대로 남고, 같은 칸에 다시 저장하기 전에는 바뀌지 않습니다. 진행하면서 계속 덮어쓰는 것은 자동 저장 하나뿐입니다.</p>
  <div class="slots">${auto ? `<div class="slotc auto"><div class="th">자동</div><div class="mi"><b style="font-weight:400;color:var(--red)">자동 저장</b><br>${metaHtml(auto)}</div><div class="sb">${inGame ? '' : '<button class="btn sm" data-a="autoload">불러오기</button>'}<button class="btn sm" data-a="autoexp">파일로 내보내기</button></div></div>` : ''}
  ${Array.from({ length: SLOTS }, (_, i) => { const m = slotInfo(i); return `<div class="slotc" data-i="${i}">${m && m.shot ? `<img class="th" src="${m.shot}" alt="">` : `<div class="th">${i + 1}</div>`}<div class="mi">${m ? `<small>${i + 1}번 칸</small><br>${metaHtml(m)}` : `<small>${i + 1}번 칸</small><br><span class="hint">비어 있음</span>`}</div><div class="sb">${inGame ? `<button class="btn sm" data-a="save">${m ? '덮어쓰기' : '여기에 저장'}</button>` : ''}${m ? '<button class="btn sm" data-a="load">불러오기</button><button class="btn sm" data-a="exp">내보내기</button><button class="btn sm" data-a="del">지우기</button>' : '<button class="btn sm" data-a="imp">파일 넣기</button>'}</div></div>`; }).join('')}</div><input type="file" id="slotFile" accept=".json,application/json" hidden>`;
  let target = -1; const fi = $('#slotFile', B);
  fi.onchange = async e => { const f = e.target.files[0]; fi.value = ''; if (!f || target < 0) return; try { const S = await readSaveFile(f); if (importToSlot(target, S)) { toast(`${target + 1}번 칸에 넣었습니다`, 2.4); redraw(); } else toast('저장 공간이 모자랍니다', 3); } catch (err) { toast('저장 파일을 읽지 못했습니다', 3); } };
  $$('[data-a]', B).forEach(b => {
    const card = b.closest('.slotc'), i = card.dataset.i !== undefined ? +card.dataset.i : -1, a = b.dataset.a, m = i >= 0 ? slotInfo(i) : null;
    if (a === 'save') { const go = () => { save(); if (saveSlot(i, placeName(), shot())) { Sound.sfx('coin', .6); toast(`${i + 1}번 칸에 저장했습니다`, 2.4); } else toast('저장 공간이 모자랍니다. 다른 칸을 지워 주세요', 3.2); redraw(); }; if (m) arm(b, '덮어쓰려면 한 번 더', go); else b.onclick = go; }
    if (a === 'load') arm(b, inGame ? '저장 안 한 진행은 사라집니다 · 한 번 더' : '불러오려면 한 번 더', () => { const S = loadSlot(i); if (S) startFrom(S, inGame); });
    if (a === 'exp') b.onclick = () => exportSlot(i);
    if (a === 'del') arm(b, '지우려면 한 번 더', () => { delSlot(i); Sound.sfx('cancel'); redraw(); });
    if (a === 'imp') b.onclick = () => { target = i; fi.click(); };
    if (a === 'autoload') b.onclick = () => { const S = load(); if (S) startFrom(S, false); };
    if (a === 'autoexp') b.onclick = () => { if (inGame) { save(); } const S = load(); if (S) saveToFile(S); };
  });
}
function showSlotScreen() {
  const s = $('#screen'); s.innerHTML = `<div class="sheet"><div class="card wide"><h2>저장 칸</h2><div id="slotBody"></div><div class="row"><button class="btn" id="slotBack">돌아가기</button></div></div></div>`;
  slotPanel($('#slotBody'), false); $('#slotBack').onclick = showTitle;
}
// ── 상점 ──
export function openShop(title, goods) {
  return new Promise(res => {
    G.menuOpen = true; Input.clear(); const M = $('#modal'); M.classList.add('on');
    const close = () => { G.menuOpen = false; M.classList.remove('on'); M.innerHTML = ''; Input.clear(); document.removeEventListener('keydown', k); save(); res(); };
    const k = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }; document.addEventListener('keydown', k);
    const draw = () => {
      const S = G.S;
      M.innerHTML = `<div class="menu"><div class="pane" style="width:820px"><div class="tabs"><button class="on">${title}</button><button class="x">나가기 (Esc)</button></div><div class="body"><p class="hint">가진 은자 ${S.silver} 냥</p><div class="list" id="gl"></div></div></div></div>`;
      $('.x', M).onclick = close;
      goods.forEach(g => {
        const d = g.info(), owned = g.owned && g.owned();
        const b = el('button', 'item', `${d.name}<span class="tag">${owned ? '가지고 있음' : d.price + ' 냥'}</span><small>${d.desc}</small>`);
        b.disabled = owned || S.silver < d.price;
        b.onclick = () => { S.silver -= d.price; g.buy(); Sound.sfx('coin'); draw(); };
        $('#gl', M).appendChild(b);
      });
    };
    draw();
  });
}
// 가게에서 옷을 볼 때 지금 그 칸에 입은 것과 견준 차이(초록은 나아짐, 빨강은 나빠짐)
function shopComparison(kind,id) {
  const s=G.S,slot=s.acc && !s.acc2?1:0;
  if ((kind==='weapon' && s.weapon===id) || (kind==='armor' && wearOf(s)[ARMORS[id].slot]===id) ||
      (kind==='acc' && accWorn(s).includes(id))) return '';
  const changes=compareGear(s,projectGear(s,kind,id,slot));
  if (changes && kind==='acc' && s.acc && s.acc2) return ' · 첫째 칸에 착용할 때'+changes;
  return changes;
}
export const shopItem = {
  armor: id => ({ info: () => { const w = ARMORS[id]; return { name: `${gname('armor', id, w.name)} (${WEAR_SLOTS.find(q => q[0] === w.slot)[1]})`, price: w.price, desc: `${fxText(w.fx)} · ${w.desc}${shopComparison('armor',id)}` }; }, owned: () => (G.S.armors || []).includes(id), buy: () => { (G.S.armors ||= []).push(id); const wr = wearOf(G.S); if (wr[ARMORS[id].slot] !== id) wearPut(G.S, id); toast(`${josa(ARMORS[id].name, '을/를')} ${ARMORS[id].slot === 'boots' ? '신었다' : ARMORS[id].slot === 'head' ? '썼다' : '입었다'}`); } }),
  acc: id => ({ info: () => { const w = ACCS[id]; return { name: `${gname('acc', id, w.name)} (장신구)`, price: w.price, desc: w.desc + pairsWith(id).map(q => ` · ${ACCS[q.other].name}와 함께 끼면 ${fxText(q.fx)}`).join('') + shopComparison('acc',id) }; }, owned: () => (G.S.accs || []).includes(id), buy: () => { (G.S.accs ||= []).push(id); if (accWorn(G.S).length < 2) accPut(G.S, id); toast(`${josa(ACCS[id].name, '을/를')} 얻었다`); } }),
  weapon: id => ({ info: () => { const w = WEAPONS[id]; return { name: `${gname('weapon', id, w.name)} (${w.type})`, price: w.price, desc: `공격 ${w.atk}. ${w.desc}${shopComparison('weapon',id)}` }; }, owned: () => G.S.weapons.includes(id), buy: () => { G.S.weapons.push(id); equipWeapon(G.S,id); toast(`${josa(WEAPONS[id].name, '을/를')} 들었다`); } }),
  potion: (price = ITEMS.hp.price) => ({ info: () => ({ name: '금창약', price, desc: `전투 중 H 키로 체력을 35% 되찾는다. 지금 ${G.S.potion}개` }), buy: () => { G.S.potion++; } }),
  stuff: (id, price) => ({ info: () => ({ name: DB[id].name, price, desc: `${DB[id].desc} 지금 ${have(id)}개` }), buy: () => give(id) }),
  furn: id => ({ info: () => ({ name: FURN[id].name, price: FURN[id].price, desc: `가구. 꾸밈 점수 ${FURN[id].score}. 가진 수 ${G.S.house.furn[id] || 0}` }), buy: () => { G.S.house.furn[id] = (G.S.house.furn[id] || 0) + 1; } }),
  book: (id, price) => ({ info: () => ({ name: `비급: ${SKILLS[id].name}`, price, desc: `[${SKILLS[id].w}] ${SKILLS[id].desc}` }), owned: () => G.S.skills.includes(id), buy: () => learn(id) }),
  heart: (id, price) => ({ info: () => ({ name: `심법서: ${HEARTS[id].name}`, price, desc: HEARTS[id].desc+shopComparison('heart',id) }), owned: () => G.S.hearts.includes(id), buy: () => { G.S.hearts.push(id); toast(`${josa(HEARTS[id].name, '을/를')} 익혔다. 메뉴에서 고르세요.`, 3); } }),
};
// 전투 결과
export function showResult(r) {
  return new Promise(res => {
    if (G.auto) return res();
    const h = $('#hud'), e = el('div', 'result');
    e.innerHTML = `<h2>승리</h2><p>전투 경험 +${r.exp}${G.S.study && r.exp?' · 무학 +'+Math.floor(r.exp/2):''}${r.silver ? ` · 은자 +${r.silver}냥` : ''}</p>${r.drops && r.drops.length ? `<p>${r.drops.join(', ')}</p>` : ''}${r.study?`<p>집중 수련 · ${SKILLS[r.study.id].name} 숙련 +${r.study.gain}회 · ${r.study.rank}성${r.study.before<r.study.rank?' 달성':''}</p>`:''}${r.levelUp ? `<p style="color:var(--red)">레벨 ${G.S.lv} · ${REALM_NAMES[playerRealm()]}<br>${readyForTrial(G.S)?'상태 메뉴에서 경지 돌파에 도전할 수 있습니다.':'메뉴에서 능력치와 무공 트리를 올리세요.'}</p>` : ''}<p class="hint">E 또는 누르기</p>`;
    h.appendChild(e); if (r.levelUp) Sound.sfx('ok3');
    let done = false; const go = () => { if (done) return; done = true; e.remove(); document.removeEventListener('keydown', kd); res(); };
    const kd = ev => { if (Keys.is('ok', ev.code) || Keys.is('atk', ev.code)) go(); }; document.addEventListener('keydown', kd); e.onclick = go; e.style.pointerEvents = 'auto';
  });
}
export function choiceLose(canEase) {
  return new Promise(res => {
    if (G.auto) return res('retry');
    const h = $('#hud'), e = el('div', 'result');
    e.innerHTML = `<h2>패배</h2><p>정신을 차려 보니 아직 숨은 붙어 있다.</p><div class="row" style="justify-content:center;white-space:nowrap"><button class="btn pri" id="rt">다시 도전</button><button class="btn" id="mn">초식 고치고 도전</button></div>${canEase ? '<div class="row" style="justify-content:center;margin-top:8px;white-space:nowrap"><button class="btn" id="ez" title="이번 싸움의 적이 1할 약해집니다. 고를 때마다 더해져 3할까지">숨을 고르고 도전 (적 1할 약하게)</button></div>' : ''}`;
    h.appendChild(e); e.style.pointerEvents = 'auto';
    if (canEase) $('#ez').onclick = () => { e.remove(); res('easy'); };
    $('#rt').onclick = () => { e.remove(); res('retry'); };
    $('#mn').onclick = () => { e.remove(); openMenu('skill'); const t = setInterval(() => { if (!G.menuOpen) { clearInterval(t); res('retry'); } }, 100); };
  });
}

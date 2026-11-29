const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function simulate(expected) {
  const g=window.__G,b=g.battle, foe=b.actors.find(a=>a.team===1);
  const ck=(q,why)=>{if(!q)throw Error(why);};
  if(new URLSearchParams(location.search).get('hd2d')==='1') ck(b.stage,'HD 대련 무대');
  g.fast(1);
  ck(b.cfg.shadow && b.actors.length===2 && foe.spr===b.p.spr,'홀로 자기 그림자와 겨루기');
  ck(foe.wpn===b.p.wpn && foe.maxHp===expected.hp,'예고한 무기와 체력');
  const hp=b.p.hp, potion=g.S.potion;
  b.p.hp=hp/2;b.usePotion(b.p);b.usePotion(b.p);
  ck(b.trialPotions===0 && g.S.potion===potion && b.p.hp>hp/2,'수련 약 한 개');
  b.p.hp=hp;
  if(expected.forceLoss){b.p.hp=0;}
  let ticks=0;
  while(!b.resolved && ++ticks<=10800) b.update(1/60);
  ck(b.resolved,'대결 제한 시간 초과');
  return {result:b.outcome,phase:foe.phase,forms:foe.moves,seconds:Math.round(ticks/60)};
}

async function audit() {
  const g=window.__G,{newState,readSaveFile}=await import('./js/state.js');
  const {LV,playerRealm}=await import('./js/realm.js');
  const {nextTrial,promote,readyForTrial,trialPlan,recordTrialWin}=await import('./js/shadow-trial.js');
  const {channels,resetPrice}=await import('./js/meridian.js');
  const {MOVES}=await import('./js/foes.js');
  const check=(value,msg)=>{if(!value)throw Error(msg);};
  const old=newState('지난 낭인','JadeRunner','f','normal');delete old.realmStep;old.lv=24;old.ins=13;
  for(const v of [1,5]) {
    const saved=await readSaveFile(new File([JSON.stringify({...old,v})],'낭인.json'));
    check(playerRealm(saved)===4 && nextTrial(saved)===5 && saved.ins===13 && resetPrice(saved)===500,'예전 저장 경지 유지 '+v);
  }
  const fresh=newState('연무객','JadeRunner','f','normal');fresh.lv=50;
  Object.assign(fresh,{weapon:'iron_spear',skills:['breath','cloud_flash','sweep_army'],slots:['breath','cloud_flash','sweep_army',null]});
  for(let step=1;step<=7;step++) {
    check(!promote(fresh,step+1) && readyForTrial(fresh),'순서대로 승급 '+step);
    const plan=trialPlan(fresh,step);
    check(plan.copied==='sweep_army' && plan.foe.phases[0].add.every(id=>MOVES[id]) && plan.level===LV[step],'무기와 초식 '+step);
    check(promote(fresh,step) && !promote(fresh,step) && fresh.ins===step*4,'첫 승리 보상 '+step);
  }
  check(!readyForTrial(fresh) && nextTrial(fresh)===7 && trialPlan(fresh,7).promotion===false,'최고 경지 재전');
  fresh.mer=Object.fromEntries(channels.map(c=>[c.id,c.pts.length]));
  check(trialPlan(fresh,7).count===86 && trialPlan(fresh,7).foeHpMul===.14,'최대 경맥 효과');
  check(recordTrialWin(fresh,7,4) && !recordTrialWin(fresh,7,5) && recordTrialWin(fresh,7,0) && !recordTrialWin(fresh,7,1),'최소 직격 기록');
  const {Battle}=await import('./js/battle.js');
  const s=g.S,saved={...s};const rows=[];
  try {
    for(let step=1;step<=7;step++) {
      // Allocate three ordinary level-up points per level. Exercise each fight with a fixed seed.
      const lv=LV[step],points=(lv-1)*3;
      Object.assign(s,{lv,realmStep:step-1,str:5+Math.floor(points*.46),con:5+Math.floor(points*.34),
        agi:5+Math.floor(points*.1),inn:5+Math.floor(points*.1),weapon:step<3?'iron_sword':'blue_sword',mer:{},
        skills:['flow_three'],slots:['flow_three',null,null,null]});
      const plan=trialPlan(s,step);
      const rand=Math.random;let seed=310+step;
      try {
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const b=new Battle({shadow:plan.foe,foes:['self_shadow'],foeHpMul:plan.foeHpMul,arena:'moon',spar:true,noIntro:true});
        const enemy=b.actors[1],start=b.start.bind(b);let signature=false;
        b.start=(a,move,key)=>{if(a===enemy && key===plan.form.move && a.phase) signature=true;return start(a,move,key);};
        let elapsed=0;while(!b.ended && elapsed++<10800)b.update(1/60);
        check(b.ended && b.outcome==='win' && enemy.phase===1 && signature,'정상 장비 돌파 '+step+' '+b.outcome);
        rows.push(Math.round(elapsed/60));
      } finally {Math.random=rand;}
    }
  } finally {Object.assign(s,saved);}
  return rows;
}

(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error' && !m.text().includes('Failed to load resource')) errors.push(m.text());});
    await p.goto(process.env.GAME_URL);await p.waitForFunction(()=>window.__G?.dbg);
    await p.evaluate(()=>{__G.auto=true;__G.speedup=4;__G.bot={skill:.72};});
    await p.click('#bNew');await p.fill('#nm','연무객');await p.click('#go');
    await p.waitForFunction(()=>__G.S?.flags.step==='p0a' && !__G.field.busy);
    await p.click('#mbtn');await p.click('[data-t="stat"]');await p.click('[data-open-trial]');
    assert.match(await p.locator('[data-start-trial]').textContent(),/미리 연습/);
    assert.ok(await p.locator('[data-trial-step="2"]').isDisabled());
    await p.evaluate(()=>{__G.manual=true;});
    const attempt=async(args)=>{
      await p.click('[data-start-trial]');await p.waitForFunction(()=>__G.battle?.cfg.shadow);
      const r=await p.evaluate(simulate,args);
      await p.waitForFunction(()=>__G.menuOpen && document.querySelector('.trial-report'));return r;
    };
    assert.equal((await attempt({hp:315})).result,'win');
    assert.equal(await p.evaluate(()=>__G.S.ins),0);
    await p.click('#modal .x');await p.evaluate(async()=>{
      const {gainExp,save}=await import('./js/state.js'),{expNeed}=await import('./js/data.js');const s=__G.S;
      const until=Array.from({length:5},(_,i)=>expNeed(1+i)).reduce((a,b)=>a+b,0);
      gainExp(until);s.mer={lung:2,ht:2};s.silver=25;s.potion=0;s.meal={id:'riceball',left:2};
      const {DB}=await import('./js/items.js');s.meal.id=Object.keys(DB).find(id=>DB[id].meal);save();__G.field.showHud();
    });
    assert.deepEqual(await p.evaluate(()=>[__G.S.lv,__G.S.pts,__G.S.realmStep,__G.S.ins]),[6,15,0,0]);
    assert.match(await p.locator('#mbtn').textContent(),/돌파 가능/);
    await p.click('#mbtn');assert.match(await p.locator('[data-start-trial]').textContent(),/돌파에 도전/);
    assert.equal((await attempt({hp:302,forceLoss:true})).result,'lose');
    assert.equal(await p.evaluate(()=>__G.S.realmStep),0);
    assert.equal((await attempt({hp:302})).result,'win');
    assert.match(await p.locator('.trial-report').textContent(),/이류 돌파 · 깨달음 \+4/);
    await p.click('[data-use-insight]');assert.equal(await p.locator('.mer-top b').textContent(),'4');
    await p.click('[data-open-trial]');await p.click('[data-trial-step="1"]');assert.equal((await attempt({hp:302})).result,'win');
    assert.deepEqual(await p.evaluate(()=>[__G.S.realmStep,__G.S.ins,__G.S.silver,__G.S.potion,__G.S.meal.left]),[1,4,25,0,2]);
    await p.reload();await p.waitForFunction(()=>window.__G?.dbg);
    await p.evaluate(()=>{__G.auto=true;__G.bot={skill:.72};});await p.click('#bLoad');
    await p.waitForFunction(()=>__G.scene==='field' && !__G.field.busy);
    assert.deepEqual(await p.evaluate(()=>[__G.S.realmStep,__G.S.ins,__G.S.notes.filter(n=>n.includes('이류 돌파')).length]),[1,4,1]);
    await p.evaluate(()=>{__G.manual=true;});
    assert.ok(await p.evaluate(()=>Number.isInteger(__G.S.shadowBest[1])));
    const seconds=await p.evaluate(audit);assert.equal(seconds.length,7);
    assert.deepEqual(errors,[]);console.log('첫 연습, 6레벨 패배·재도전·보상·재전·저장, 기존 경지 유지 통과. 일곱 돌파 전투 시간(게임 초)',seconds);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

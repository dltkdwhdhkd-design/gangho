const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function interact(id) {
  const {field:f}=window.__G,{Input}=await import('./js/core.js');
  const t=f.npcs.find(n=>n.id===id) || f.spots.find(n=>n.kind==='find' && n.key===id);
  if(!t) throw Error('현장에 대상 없음 '+id);
  const tx=t.px ?? t.x, ty=t.py ?? t.y;
  // Try positions on the walkable floor, then send the normal interaction input.
  for(let r=0;r<=36;r+=3) for(let a=0;a<16;a++) {
    const x=tx+r*Math.cos(a*Math.PI/8), y=ty+r*Math.sin(a*Math.PI/8);
    if(f.m.blocked(x,y) || f.npcs.some(n=>!n.ghost && Math.hypot(n.x-x,n.y-1-y)<6)) continue;
    Object.assign(f.p,{x,y,diag:undefined});
    for(let dir=0;dir<4;dir++) {
      f.p.dir=dir;
      if(f.target()!==t) continue;
      Input.press('ok');f.update(1/60);Input.release('ok');return;
    }
  }
  throw Error('상호작용할 자리 없음 '+id);
}
async function cross() {
  const f=__G.field,{Input}=await import('./js/core.js');
  const entry=f.spots.find(n=>n.key==='cheongha:yard' && n.kind==='leap' && !n.back);
  Object.assign(f.p,{x:entry.px,y:entry.py});Input.press('dash');f.update(1/60);Input.release('dash');
}
async function progression() {
  const M=await import('./js/meridian.js'),{readSaveFile,newState,save,load}=await import('./js/state.js');
  const {Battle}=await import('./js/battle.js');
  const assert=(condition,label)=>{if(!condition)throw Error(label);};
  const s=__G.S;
  const old=newState('옛 낭인','BlueSamurai','m','normal');delete old.study;
  old.mer={lung:3,li:3,st:3,sp:3,ren:4,du:4};
  const imported=await readSaveFile(new File([JSON.stringify(old)],'기존.json'));
  assert(M.vesselsOpen(imported) && M.joined(imported) && M.spent(imported)===32,'기존 저장의 관문과 투자액');
  assert(M.fxOf(imported).def===11 && M.fxOf(imported).skill===10,'기존 완성 보너스');
  s.mer={};s.ins=178;s.silver=100;
  assert(!M.open(s,M.VESSELS[0]),'기경 개방 제한');
  for(const m of M.channels) for(let i=0;i<m.pts.length;i++) assert(M.open(s,m),m.name+i);
  assert(!s.ins && M.spent(s)===178 && Object.values(s.mer).reduce((a,b)=>a+b,0)===86,'86혈 실제 투자');
  save();assert(M.spent(load())===178,'투자 저장');
  const battle=new Battle({foes:['ferry_escort'],arena:'yard',spar:true,noIntro:true});
  const p=battle.p,other=battle.actors[1],dt=.05;
  p.mp=1;battle.tickActor(p,dt);
  assert(Math.abs(p.mp-1-p.regen*2*dt)<1e-6,'임맥 내력 부족 시 두 배');
  p.mp=p.maxMp/2;battle.tickActor(p,dt);
  assert(Math.abs(p.mp-p.maxMp/2-p.regen*dt)<1e-6,'임맥 일반 회복');
  const random=Math.random;
  try {
    Math.random=()=>.5;
    p.hp=p.maxHp;const full=battle.calc(p,other,{mul:1});
    p.hp=p.maxHp*.29;assert(Math.abs(battle.calc(p,other,{mul:1})/full-1.1)<1e-8,'독맥 위기 피해');
  } finally {Math.random=random;}
  p.mp=10;battle.parry(p,other,false);assert(p.mp===23,'대맥 튕겨내기 +5');
  other.x=p.x+10;other.y=p.y;p.ax=1;p.ay=0;p.st='guard';p.guardT=2;
  p.mp=10;battle.calc=()=>10;battle.applyHit(other,p,{mul:1});
  assert(Math.abs(p.mp-14.12)<1e-7,'대맥 정면 막기 +5');
  // Remove just the final point to compare the remaining five gate perks.
  for(const [id,measure,delta] of [
    ['chong',()=>{other.st='idle';p.mp=0;battle.applyHit(p,other,{mul:1},{basic:true});return p.mp;},2],
    ['yinwei',()=>{p.hp=1;s.potion=1;battle.usePotion(p);return p.hp;},Math.round(p.maxHp*.35*1.2)-Math.round(p.maxHp*.35)],
    ['yangqiao',()=>{battle.dash(p,{x:1,y:0});return p.dashCd;},-.12],
    ['yinqiao',()=>{p.st='guard';p.guardT=.21;p.mp=10;battle.applyHit(other,p,{mul:1});return p.mp;},23-14.12],
    ['yangwei',()=>{other.st='idle';other.maxPoise=other.poise=100;battle.applyHit(p,other,{mul:1},{basic:true});return 100-other.poise;},7*(.20+.04)],
  ]) {
    const withGate=measure();s.mer[id]--;battle.refreshStats();const without=measure();
    assert(Math.abs(withGate-without-delta)<1e-6,id+' 완성 특전 '+withGate+' / '+without);
    s.mer[id]++;battle.refreshStats();
  }
  const price=M.resetPrice(s);s.silver=price-1;
  assert(!M.reset(s) && M.spent(s)===178,'잔액 부족 보호');s.silver=price;
  __G.field.showHud();
  return {price,perks:M.VESSELS.length};
}

async function run(browser,route) {
  const page=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];
  try {
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error' && !m.text().includes('Failed to load resource')) errors.push(m.text());});
    await page.goto(process.env.GAME_URL);await page.waitForFunction(()=>window.__G?.dbg);
    const automatic=()=>page.evaluate(()=>{__G.auto=true;__G.speedup=4;__G.bot={skill:1};});
    await automatic();await page.click('#bNew');await page.fill('#nm','약짐객');await page.click('#go');
    const ready=()=>page.waitForFunction(()=>__G.scene==='field' && __G.field.m?.id==='cheongha' && !__G.field.busy);
    await ready();
    const get=fn=>page.evaluate(fn);
    const act=async(id,answer=0)=>{
      await page.evaluate(i=>{__G.autoPick=()=>i;},answer);
      await page.evaluate(interact,id);await page.click('[data-ferry-case]');await ready();
    };
    const viaWater=route==='water', npc=viaWater?'herb_runner':'night_watch', art=viaWater?'swift':'iron_shirt';
    await act('reed_weaver',1);assert.equal(await get(()=>__G.S.ferryMedicine),undefined);
    await act('reed_weaver');
    if(viaWater) {
      await act('herb_runner');
      await page.reload();await page.waitForFunction(()=>window.__G?.dbg);await automatic();await page.click('#bLoad');await ready();
      assert.equal(await get(()=>__G.S.ferryMedicine.herb),true);
      await act('night_watch');
    } else {await act('night_watch');await act('herb_runner');}
    await act('reed_weaver',2);assert.equal(await get(()=>__G.S.ferryMedicine.stage),'ask');
    await act('reed_weaver',viaWater?0:1);
    assert.equal(await get(()=>__G.S.ferryMedicine.stage),route);
    const before=await get(()=>__G.S.ins);
    if(viaWater) {
      await page.evaluate(cross);await ready();
      assert.ok(await get(()=>__G.S.crossings['cheongha:yard']));
      await page.evaluate(interact,'cheongha:yard');await ready();
      assert.equal(await get(()=>__G.S.inv.ginseng),1);
      await page.evaluate(interact,'cheongha:yard');await ready();assert.equal(await get(()=>__G.S.inv.ginseng),1);
    } else {
      await act(npc,1);assert.equal(await get(()=>__G.S.ferryMedicine.stage),'road');
      assert.ok(await page.evaluate(async()=>{
        const {playCase}=await import('./js/ferry-medicine.js');let fought=false;
        __G.autoPick=()=>0;
        await playCase(__G.S,'night_watch',async()=>{fought=true;return false;});return fought;
      }));
      assert.equal(await get(()=>__G.S.ferryMedicine.stage),'road');
      await act(npc);
    }
    assert.equal(await get(()=>__G.S.ferryMedicine.stage),'deliver');
    await act('reed_weaver');assert.equal(await get(()=>__G.S.heart),art);
    assert.equal(await get(()=>__G.S.ins),before+1);
    assert.equal(await page.evaluate(async id=>(await import('./js/ferry-medicine.js')).caseAction(__G.S,id),npc),'');
    await page.evaluate(async()=>{(await import('./js/state.js')).nextDay();__G.field.refresh();});
    await act(npc);assert.equal(await get(()=>__G.S.ferryMedicine.stage),'closed');
    assert.equal(await get(()=>__G.S.ins),before+1);
    assert.ok(await get(()=>__G.S.notes.some(n=>n.includes('약짐'))));
    if(viaWater) {
      await page.click('#mbtn');await page.click('[data-t="mer"]');await page.click('[data-channel="ren"]');
      assert.ok(await page.locator('[data-mer="ren"]').isDisabled());
      await page.click('[data-channel="lung"]');await page.click('[data-mer="lung"]');
      assert.equal(await get(()=>__G.S.mer.lung),1);await page.click('#modal .x');
      const oldChest=await page.evaluate(async()=>{
        const s=__G.S,{discoverySpots}=await import('./js/finds.js'),{playCase}=await import('./js/ferry-medicine.js');
        s.ferryMedicine={route:'water',stage:'water'};const before=s.study.points;
        discoverySpots(__G.field.m,s).find(q=>q.key==='cheongha:yard').act();
        if(s.ferryMedicine.stage!=='deliver')throw Error('기개봉 상자에서 약짐 회수');
        await playCase(s,'reed_weaver');
        return [s.inv.ginseng,s.study.points-before,s.hearts.filter(id=>id==='swift').length];
      });
      assert.deepEqual(oldChest,[1,40,1]);
      const {price,perks}=await page.evaluate(progression);assert.equal(perks,8);
      await page.click('#mbtn');await page.click('[data-t="mer"]');
      await page.click('[data-refund]');await page.click('[data-cancel-refund]');
      assert.equal(await get(()=>__G.S.silver),price);
      await page.click('[data-refund]');assert.equal(await get(()=>__G.S.ins),0);
      await page.click('[data-refund]');assert.equal(await get(()=>__G.S.ins),178);
      assert.deepEqual(await get(()=>__G.S.mer),{});assert.equal(await get(()=>__G.S.silver),0);
      const bounds=await page.locator('.mer-layout').evaluate(e=>[e.scrollWidth,e.clientWidth]);assert.ok(bounds[0]<=bounds[1]+1);
      console.log('86혈 · 깨달음 178 · 기경 특전 8개 · 환맥 '+price+'냥 · 기존 저장 및 전투 판정 통과');
    }
    assert.deepEqual(errors,[]);console.log(route,'의뢰 수락, 단서, 현장 해결, 인계, 다음 날 후일담 통과');
  } finally {await page.close();}
}
(async()=>{const browser=await chromium.launch();try{for(const route of ['water','road'])await run(browser,route);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

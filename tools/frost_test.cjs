// GAME_URL must end at the game root. Covers both the public replay and regular battle code.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch(),errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|TypeError/i.test(m.text()))errors.push(m.text());});
    const url=new URL(process.env.GAME_URL||'http://127.0.0.1:3179/');
    url.search='hd2d=1&frost=replay';
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__G?.frost?.reset,null,{timeout:120000});
    const result=await page.evaluate(()=>{
      const g=__G,r=g.frost;
      g.manual=true;r.reset();
      g.fast(155);
      const single=r.hits;
      g.fast(175);
      const all=r.hits,stopped=r.targets.filter(a=>a.frozen>0).length;
      g.fast(140);
      return [g.noSave,single,all,stopped,r.hits,g.hd.travelInfo().pitch,g.hd.failed];
    });
    assert.deepEqual(result,[true,1,7,6,0,13,false]);
    await page.locator('#storm').tap();
    const manual=await page.evaluate(()=>{
      __G.fast(55);
      return [__G.frost.auto,__G.frost.hits];
    });
    assert.equal(manual[0],false);assert.ok(manual[1]>0);
    await page.keyboard.down('KeyW');
    assert.ok(await page.evaluate(()=>{const y=__G.field.p.y;__G.fast(5);return __G.field.p.y<y;}));
    await page.keyboard.up('KeyW');
    console.log('Replay, touch, takeover and keyboard OK',result,manual);
    await page.locator('#training a').click();
    await page.waitForFunction(()=>window.__G?.dbg&&!__G.frost,null,{timeout:120000});
    assert.ok(await page.getByText('청풍골 · 빙결 수련').isVisible());
    const battle=await page.evaluate(async()=>{
      const g=__G,h=g.hd;
      g.manual=g.noSave=true;g.S=g.dbg.newState('나그네','BlueSamurai','m','normal');
      document.querySelector('#screen').innerHTML='';g.scene='field';
      g.field.load('valley',18,20,1);await g.field.peopleReady;
      const angles=[];
      for(const setting of [0,1,0]){
        h.opt.overview=setting;h.aim(g.field);h.render(g.field);angles.push(h.travelInfo().pitch);
      }
      const {SKILLS}=await import(new URL('js/data.js',location.href));
      g.dbg.fight({foes:['bandit'],arena:'forest',noIntro:true});
      const b=g.battle,o=b.actors[1];o.maxPoise=0;o.hp=99999;
      for(const id of ['x_bukhae2','x_bukhae3']){
        const sk=SKILLS[id];b.applyHit(b.p,o,sk.steps.find(s=>s.hit).hit,sk);
      }
      const hits=b.frost.length;
      if(o.kx||o.ky)throw Error("frozen target moved");
      o.armor=2;
      const sk=SKILLS.x_bukhae2;b.applyHit(b.p,o,sk.steps.find(s=>s.hit).hit,sk);
      b.frostTime=.22;h.renderBattle(b);
      return [angles,hits,b.frost.length,!!b.stage,h.failed];
    });
    assert.deepEqual(battle,[[13,26,13],2,2,true,false]);
    assert.deepEqual(errors,[]);
    console.log('Camera switch, battle frost and armor OK',battle);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

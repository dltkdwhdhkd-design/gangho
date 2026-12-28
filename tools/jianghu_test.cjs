// Run with a local web server and Playwright. GAME_URL should point at the game root.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch(),errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|TypeError/i.test(m.text())) errors.push(m.text());});
    const url=new URL(process.env.GAME_URL||'http://127.0.0.1:3179/');
    url.search='hd2d=1';
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__G?.dbg&&__G.hd?.ready,null,{timeout:120000});
    await page.locator('#bNew').waitFor();
    const snap=async name=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name+'.png',timeout:60000});};
    await snap('jiang-title');
    const counts=await page.evaluate(async()=>{
      const g=__G;g.manual=g.noSave=true;
      const mod=path=>import(new URL('js/'+path+'.js',location.href));
      const {SKILLS,BASIC}=await mod('data'),{MOVES}=await mod('foes');
      const {drawInk,strike,tickInk,impact}=await mod('technique-ink');
      const {prepareBeasts,beasts,beastTile}=await mod('hd2d/foe-art');
      const {province}=await mod('hd2d/provinces');
      await prepareBeasts();
      for(const id in beasts){
        const t=beastTile(id);
        if(!t||t.x+t.w>t.page.width||t.y+t.h>t.page.height)throw Error('Atlas bounds '+id);
      }
      const c=document.createElement('canvas').getContext('2d');
      const a={x:50,y:50,ax:1,ay:0,team:0},b={ink:[],actors:[a],proj:[],zones:[]};
      const totals={};
      for(const [side,skills] of [[0,Object.values(BASIC).flat()],[0,Object.values(SKILLS)],[1,Object.values(MOVES)]]){
        a.team=side;
        for(const sk of skills)for(const s of sk.steps){
          const kind=s.hit?.shape||(s.zone?'zone':s.proj?'proj':s.rush?'rush':s.moonstrike?'moon':null);
          if(!kind)continue;
          totals[kind]=(totals[kind]||0)+1;
          a.rush=s.rush;a.sk=sk;
          if(s.hit)strike(b,a,s.hit,sk);
          if(s.proj)b.proj.push({...s.proj,owner:a,sk,x:60,y:50,vx:150,vy:0,age:.1});
          if(s.zone)b.zones.push({...s.zone,owner:a,sk,team:side,x:50,y:50,tot:1,left:.4});
          if(s.moonstrike)impact(b,a,{x:60,y:50},sk,'heavy');
          tickInk(b,.06);drawInk(c,b);tickInk(b,.6);
          if(b.ink.length)throw Error('Effect lifetime');
          b.proj=[];b.zones=[];
        }
      }
      g.S=g.dbg.newState('낭인','BlueSamurai','m','normal');
      document.querySelector('#screen').innerHTML='';g.scene='field';g.bgDraw=null;
      g.field.load('valley',18,20,1);await g.field.peopleReady;
      for(const m of Object.values(g.dbg.MAPS))if(!province(m).pitch)throw Error(m.id);
      g.hd.aim(g.field);g.hd.render(g.field);
      g.dbg.fight({foes:['bandit','demon_eye','ghost2'],arena:'forest',noIntro:true});
      const B=g.battle,p=B.p;
      B.actors.slice(1).forEach((q,i)=>{q.x=p.x+(i-1)*34;q.y=p.y-34;q.hp=99999;});
      p.ax=0;p.ay=-1;
      B.melee(p,{shape:'arc',a:67,r:42,mul:.3},SKILLS.x_hwasan2);
      B.tickFx(.062);B.draw(g.ctx);
      if(!B.ink.some(e=>e.h)||!B.ink.some(e=>e.kind))throw Error('Missing strike or impact');
      return totals;
    });
    console.log(counts);
    for(const key of ['circle','arc','line','proj','zone','rush','moon'])assert.ok(counts[key]>0);
    await page.evaluate(()=>{__G.battle.draw(__G.ctx);});
    await snap('jiang-arc');
    await page.evaluate(async()=>{
      const g=__G,B=g.battle;
      const {SKILLS}=await import(new URL('js/data.js',location.href));
      B.tickFx(1);B.melee(B.p,{shape:'circle',r:39,off:20,mul:.2},SKILLS.x_wudang2);
      B.tickFx(.09);B.draw(g.ctx);
      if(g.hd.failed)throw Error('WebGL battle failed');
    });
    await snap('jiang-taiji');
    assert.deepEqual(errors,[]);
    console.log('Enemy atlases, skill steps, battle hit effects OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

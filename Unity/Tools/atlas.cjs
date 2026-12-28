// Start a static server at the repository root. Requires playwright and Chromium.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
try{
 const p=await b.newPage();
 await p.goto((process.env.GAME_URL||'http://127.0.0.1:3181/')+'?hd2d=0');
 await p.waitForFunction(()=>window.__G?.dbg,null,{timeout:90000});
 const atlas=await p.evaluate(async()=>{
  const G=__G;G.noSave=true;G.S=G.dbg.newState('낭인','BlueSamurai','m','normal');
  const {LOCS}=await import('/js/worlddata.js'),{STAMPS}=await import('/js/tiles.js'),{province}=await import('/js/hd2d/provinces.js');
  G.free.start();for(let i=0;i<500&&G.field.busy;i++)await new Promise(r=>setTimeout(r,20));
  G.manual=true;
  for(const place of LOCS)G.world.ensure(place.map);
  return {maps:Object.values(G.dbg.MAPS).filter(m=>!m.live).map(m=>{
   const {id,name,w,h,room}=m,style=province(m),tiles=[],solids=[];
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    tiles.push(m.g[j][i]);solids.push(m.blocked(i*16+8,j*16+8)?1:0);
   }
   const props=m.stamps.map(s=>{
    const spec=STAMPS[s.name],sc=s.sc||1;
    return {key:s.name,x:+((s.x+(spec?.[3]||0)*sc*.5)/16).toFixed(2),y:+(s.base/16).toFixed(2),w:+((spec?.[3]||0)*sc/16).toFixed(2)};
   }).filter(s=>isFinite(s.x+s.y)&&s.w>.25);
   const gates=m.portals.map(g=>({to:g.to,x:(g.x+.5*g.w)/16,y:(g.y+.5*g.h)/16,tx:g.tx,ty:g.ty}));
   return {id,name,w,h,room:!!room,zone:style.row,tiles,solids,props,gates};
  })};
 });
 fs.writeFileSync(path.join(__dirname,'Atlas.json'),JSON.stringify(atlas));
 console.log(atlas.maps.length,atlas.maps.filter(m=>m.room).length,atlas.maps.reduce((a,m)=>a+m.props.length,0))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});

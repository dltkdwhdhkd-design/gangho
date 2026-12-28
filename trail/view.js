// A small browser viewer for the same meshes and layouts shipped with the Unity project.
import * as T from '../js/lib/three/three.module.min.js';
const $=q=>document.querySelector(q),root='../Unity/Assets/Resources/',PI=Math.PI;
window.addEventListener('unhandledrejection',()=>$('#wait').textContent='파일을 읽지 못했습니다. 새로고침해 주세요.');
const [data,world]=await Promise.all([fetch(root+'Martial.bytes').then(r=>r.arrayBuffer()),fetch(root+'World.json').then(r=>r.json())]);
const geo={},v=new DataView(data);
let ptr=4;
function uint(){ptr+=4;return v.getUint32(ptr-4,true)}
const count=uint();
for(let m=0;m<count;m++){
 const name=new TextDecoder().decode(new Uint8Array(data,ptr,32)).split('\0')[0];ptr+=32;
 const n=uint(),l=uint(),g=new T.BufferGeometry();
 for(const key of ['position','normal']){
  const a=new Float32Array(data,ptr,n*3);ptr+=n*12;
  for(let j=2;j<a.length;j+=3)a[j]*=-1;
  g.setAttribute(key,new T.BufferAttribute(a,3));
 }
 const c=new Uint8Array(data,ptr,n*4);ptr+=4*n;
 for(let j=0;j<c.length;j++)if(j%4!==3)c[j]=Math.round(255*(c[j]/255)**2.2);
 g.setAttribute('color',new T.BufferAttribute(c,4,true));
 const idx=new Uint32Array(data,ptr,l);ptr+=l*4;
 for(let j=0;j<l;j+=3)[idx[j],idx[j+1]]=[idx[j+1],idx[j]];
 g.setIndex(new T.BufferAttribute(idx,1));geo[name]=g;
}
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.05,140),clock=new T.Clock();
function size(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?54:40;cam.updateProjectionMatrix()}
size();window.onresize=size;
const tex=async file=>{const x=await new T.TextureLoader().loadAsync(root+file+'.jpg');x.colorSpace=T.SRGBColorSpace;return x};
const [sky,field,trail,provinces]=await Promise.all(['Summit','Field','Trail','Provinces'].map(tex));
scene.background=sky;scene.fog=new T.FogExp2(0xcfe8cb,.016);
const sun=new T.DirectionalLight(0xffedca,2.27),ambient=new T.HemisphereLight(0xf1faff,0xffdcbb,1.87);
scene.add(ambient,sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-16,right:16,bottom:-16,top:16,near:1,far:80});
sun.shadow.normalBias=.024;sun.shadow.bias=-.00022;
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const breeze=mat.clone(),time={value:0};
breeze.onBeforeCompile=s=>{s.uniforms.clock=time;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float wave=sin(clock*2.7+instanceMatrix[3].x*1.45+instanceMatrix[3].z*.72);
 transformed.x+=position.y*position.y*wave*.75;`)};
const frost=mat.clone();frost.emissive.setHex(0x083975);frost.emissiveIntensity=.52;frost.metalness=.21;frost.roughness=.14;
const heroRig={Head:[0,1.08,0],Tail:[-.12,1.04,.21],ArmL:[-.226,.969,0],ArmR:[.226,.969,0],LegL:[-.128,.556,0],LegR:[.128,.556,0],Torso:[0,0,0]};
const blockers=[];
const arena=new T.Group();scene.add(arena);
let map,player,foes,now=0,next=0,angle=0,auto=false,begin=0,stage=0,msg=0,stick=[0,0],effects=[];
function actor(role,x,z){
 const body=new T.Group(),bones={};arena.add(body);body.position.set(x,0,z);
 for(const [key,off] of Object.entries(heroRig)){
  const bone=new T.Group();bones[key]=bone;bone.position.set(...off);body.add(bone);
  for(const part of key==='ArmR'?[key,'Blade']:[key]){
   const obj=new T.Mesh(geo[role+'/'+part],mat);obj.position.copy(bone.position).multiplyScalar(-1);
   obj.castShadow=obj.receiveShadow=true;bone.add(obj);if(part==='Blade'&&role==='Hero')obj.visible=false;
   if(part==='Blade')bones.blade=obj;
  }
 }
 return {role,body,bones,p:body.position,hp:100,freeze:0,walk:0,attack:-10,cool:0,phase:x+z,dash:0};
}
function pose(a,moving,dt){
 const q=a.bones,frozen=a.freeze>now;
 if(frozen)return;
 const t=now+a.phase;
 a.walk+=dt*10*moving;
 const cycle=Math.sin(a.walk)*moving,hit=Math.max(0,1-Math.abs(now-a.attack-.155)*5.2);
 a.p.y=.032*Math.abs(cycle)+.012*Math.sin(t*3);
 q.LegL.rotation.x=.73*cycle;q.LegR.rotation.x=-.73*cycle;
 q.ArmL.rotation.x=-.46*cycle+.12;q.ArmR.rotation.x=.48*cycle+.17+hit*1.28;
 q.ArmR.rotation.y=hit*1.42;q.ArmR.rotation.z=hit*.41;
 q.Head.rotation.y=.105*Math.sin(t*2.1)-.14*cycle;
 q.Tail.rotation.x=.33*Math.sin(t*5)+.43*moving;
 q.Tail.rotation.y=.21*Math.sin(t*4);
 q.blade.visible=a.role!=='Hero'||now-a.attack<.56;
}
function batch(key,items){
 const grass=key.endsWith('Grass')||key==='Grass'||key==='Bloom'||key==='Frostgrass';
 const mesh=new T.InstancedMesh(geo[key],grass?breeze:mat,items.length),tmp=new T.Object3D();
 items.forEach(({x,z,s,ry},i)=>{
  tmp.position.set(x,0,-z);tmp.rotation.y=-ry*PI/180;tmp.scale.setScalar(s);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);
 });
 mesh.castShadow=!grass;mesh.receiveShadow=true;arena.add(mesh);
 const r={House:3.05,Panel:1.1,Ridge:1,Maple:1.87,Pine:1.94,Plum:1.88,Fir:1.41,Shelf:.94}[key];
 if(r)blockers.push({mesh,items,r});
}
function unblock(p){
 const dx=(cam.position.x-p.x)/8.21,dz=(cam.position.z-p.z)/8.21;
 for(const {mesh,items,r} of blockers){
  const m=mesh.instanceMatrix;let dirty=false;
  items.forEach(({x,z,s},i)=>{
   const a=x-p.x,b=-z-p.z,depth=a*dx+b*dz;
   const hide=depth>.04&&depth<9&&Math.abs(b*dx-a*dz)<s*r+.21;
   const y=hide?-90:0;
   if(m.array[i*16+13]!==y){m.array[i*16+13]=y;dirty=true}
  });
  if(dirty)m.needsUpdate=true;
 }
}
function floor(m){
 const c=document.createElement('canvas');c.width=m.w*32;c.height=m.h*32;const ctx=c.getContext('2d');
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
  const k=m.tiles[x+y*m.w];
  ctx.drawImage((k||m.room?trail:field).image,x*32,y*32,32,32);
  ctx.fillStyle=m.room?'#603118b3':k===2?'#256779df':m.zone===2?'#eefaffc2':m.zone===3?'#efaf5e99':k?'#dbaa4866':'#73951c44';
  ctx.fillRect(x*32,y*32,32,32);
 }
 // Feather the square, walkable terrain into a continuous painted trail.
 const blur=document.createElement('canvas');blur.width=c.width;blur.height=c.height;
 const painter=blur.getContext('2d');painter.filter='blur(9px)';painter.drawImage(c,0,0);
 ctx.globalAlpha=.78;ctx.drawImage(blur,0,0);ctx.globalAlpha=1;
 for(let i=0;i<36000;i++){
  ctx.fillStyle=i%2?'#d3b4491b':'#73432216';
  ctx.fillRect((Math.sin(i*194.7)*.5+.5)*c.width,(Math.cos(i*298.46)*.5+.5)*c.height,3,1.6);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const a=new T.Mesh(new T.PlaneGeometry(m.w*2,m.h*2),new T.MeshStandardMaterial({map:t,roughness:1}));
 a.rotation.x=-PI/2;a.position.set(m.w,-.017,m.h);a.receiveShadow=true;a.userData.dispose=true;arena.add(a);
}
function start(id){
 arena.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.dispose){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});
 arena.clear();blockers.length=0;effects=[];angle=0;stage=0;begin=now;next=0;msg=0;
 map=world.maps.find(m=>m.id===id)||world.maps.find(m=>m.id==='valley');
 scene.background=map.zone<0?sky:provinces;
 provinces.repeat.set(.475,.232);provinces.offset.set(.2625,(3-Math.max(map.zone,0))*.25+.009);
 scene.fog.density=map.room?.008:.016;
 ambient.intensity=map.room?2.44:1.87;
 sun.color.setHex(map.room?0xffce84:0xffedca);
 $('#title').textContent=map.name;$('select').value=map.id;floor(map);
 const groups={};const push=o=>(groups[o.key]??=[]).push(o);
 map.items.forEach(push);
 const grass=map.grass||[];
 for(let i=0;i<grass.length;i+=5)push({key:grass[i+4]?'Bloom':'Grass',x:grass[i],z:grass[i+1],s:grass[i+2],ry:grass[i+3]});
 if(!grass.length&&!map.room)for(let i=0;i<map.tiles.length;i++)if(map.tiles[i]===0&&!map.solids[i])for(let j=0;j<3;j++){
  const h=i*3+j;
  push({key:map.zone===2?'Frostgrass':map.zone===3?'GoldGrass':'Grass',x:2*(i%map.w)+1+.85*Math.sin(h),z:-2*Math.floor(i/map.w)-1+.82*Math.cos(h*4.5),s:.55,ry:h%80});
 }
 Object.entries(groups).forEach(([key,list])=>batch(key,list));
 const valley=map.id==='valley',i=map.solids.map((s,i)=>s?Infinity:Math.hypot(i%map.w-map.w*.5,Math.floor(i/map.w)-map.h*.63)).reduce((a,d,i,arr)=>d<arr[a]?i:a,0);
 player=actor('Hero',valley?26:(i%map.w)*2+1,valley?40:2*Math.floor(i/map.w)+1);
 foes=[];
 if(!map.room)for(const [i,[x,z]] of [[-1.6,7.2],[2.12,9.15],[-4.63,10.45],[.23,12.75],[5.2,12.81],[-2.5,15.4]].entries()){
  const X=player.p.x+x,Z=player.p.z-z;if(!pass(X,Z))continue;
  const a=actor(['Rogue','Guard','Monk'][i%3],X,Z);a.body.rotation.y=PI;foes.push(a);
 }
 $('#info').textContent=map.room?'실내 탐방':'무사 '+foes.length+'명';
}
function pass(x,z){return x>.5&&z>.5&&x<map.w*2-.5&&z<map.h*2-.5&&!map.solids[Math.floor(z/2)*map.w+Math.floor(x/2)]}
function step(a,x,z){if(pass(a.p.x+x,a.p.z))a.p.x+=x;if(pass(a.p.x,a.p.z+z))a.p.z+=z}
function fx(o,life,animate){
 arena.add(o);effects.push({o,life,animate,t:now});animate(o,0);
}
function slash(a,area,color){
 const radius=area?2.9:2.12,arc=area?PI*2:2.32;
 const o=new T.Mesh(new T.RingGeometry(radius-.19,radius,72,1,PI/2-arc/2,arc),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 o.position.copy(a.p);o.position.y=.66;o.rotation.order='YXZ';o.rotation.y=a.body.rotation.y;o.rotation.x=-PI*.46;o.userData.dispose=true;
 fx(o,.33,(o,q)=>{o.scale.setScalar(.6+q*.6);o.material.opacity=1-q*q});
}
function shower(a,ice){
 const n=ice?38:17,points=new Float32Array(3*n),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(points,3));
 const o=new T.Points(g,new T.PointsMaterial({color:ice?0xb4ffff:0xffd687,size:ice?.074:.048,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 o.userData.dispose=true;o.position.copy(a.p);o.frustumCulled=false;
 fx(o,ice?1.36:.45,(o,t)=>{
  for(let i=0;i<n;i++){
   const d=(.19+Math.sqrt(t))*(.67+(i%7)*.11);
   points[3*i]=d*Math.cos(2.4*i+t);points[3*i+2]=d*Math.sin(2.4*i+t);
   points[3*i+1]=(ice?.19:.75)+(ice?4.8:2.6)*t*(.7+i%5*.11)-2.8*t*t;
  }
  g.attributes.position.needsUpdate=true;o.material.opacity=1-t;
 });
 if(!ice)return;
 const ring=new T.Mesh(new T.RingGeometry(.72,.77,48),new T.MeshBasicMaterial({color:0x68eaff,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 ring.userData.dispose=true;ring.position.copy(a.p);ring.position.y=.042;ring.rotation.x=-PI/2;
 fx(ring,1.1,(o,t)=>{o.scale.setScalar(.32+Math.sqrt(t)*1.85);o.material.opacity=1-t*t});
}
function hit(a,damage,ice){
 shower(a,ice);
 if(ice){
  a.freeze=now+2.25;const o=new T.Mesh(geo.Ice,frost);o.position.copy(a.p);o.castShadow=true;
  fx(o,2.25,(o,q)=>o.scale.setScalar(Math.max(.001,Math.min(1,q*9,(1-q)*7))));
 }
 a.hp-=damage;
 if(a.hp<=0)a.body.visible=false;
}
function announce(v){$('#report').textContent=v;msg=now+1}
function attack(n){
 if(now<next)return;
 if(player.hp<=0||(!foes.some(a=>a.hp>0)&&!map.room)){start(map.id);return}
 const targets=foes.filter(a=>a.hp>0).sort((a,b)=>a.p.distanceTo(player.p)-b.p.distanceTo(player.p));
 const a=targets[0];next=now+[.38,.54,.75,1.14][n];
 if(n===1){player.dash=now+.21;return}
 if(a){player.body.rotation.y=Math.atan2(player.p.x-a.p.x,player.p.z-a.p.z)}
 player.attack=now;
 if(n===0){slash(player,false,0xffdf96);for(const e of targets)if(e.p.distanceTo(player.p)<2.5)hit(e,37,false)}
 else{
  announce(n===2?'빙백신장':'빙하세계');slash(player,true,0x79edff);
  for(const e of n===2?targets.slice(0,1):targets)if(e.p.distanceTo(player.p)<18)hit(e,n===2?44:57,true);
 }
}
const keys={};
function direct(){auto=false;$('#auto').textContent='자동 시연'}
function replay(){start('valley');auto=true;$('#auto').textContent='직접 조작'}
for(const m of world.maps)$('select').add(new Option(m.name,m.id));
$('select').onchange=e=>{direct();start(e.target.value);e.target.blur()};
$('#auto').onclick=()=>auto?direct():replay();
onkeydown=e=>{if(e.target.tagName==='SELECT')return;
 const k=e.code;if(k==='KeyH'){document.body.classList.toggle('clean');return}
 if(k==='KeyE'){
  const g=map.gates.find(g=>Math.hypot(player.p.x-g.x*2,player.p.z-g.y*2)<3.4&&world.maps.some(m=>m.id===g.to));
  if(g){direct();start(g.to);if(pass(g.tx*2,g.ty*2))player.p.set(g.tx*2,0,g.ty*2)}
  return;
 }
 if(!/^(Key[WASDJKUIR]|Digit[12])$/.test(k))return;
 direct();keys[k]=true;
 const n=['KeyJ','KeyK','KeyU','KeyI','Digit1','Digit2'].indexOf(k);
 if(n>=0)attack(n>3?n-2:n);
 if(k==='KeyR')start(map.id);
};
onkeyup=e=>keys[e.code]=false;
onblur=()=>{for(const k in keys)keys[k]=false;stick=[0,0]};
for(const b of document.querySelectorAll('[data-act]'))b.onclick=()=>{direct();attack(+b.dataset.act)};
let drag=null;const canvas=renderer.domElement;
canvas.onpointerdown=e=>{direct();drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag!==null){angle-=(e.clientX-drag)*.008;drag=e.clientX}};
canvas.onlostpointercapture=()=>drag=null;
const pad=$('#pad');
pad.onpointerdown=e=>{direct();pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;const b=pad.getBoundingClientRect(),x=e.clientX-b.x-52,z=e.clientY-b.y-52,d=Math.max(32,Math.hypot(x,z));stick=[x/d,z/d];pad.firstChild.style.transform='translate('+x*32/d+'px,'+z*32/d+'px)'};
pad.onlostpointercapture=()=>{stick=[0,0];pad.firstChild.style.transform=''};
function frame(){
 const dt=Math.min(.14,clock.getDelta());now+=dt;time.value=now;
 const f=now-begin;
 if(auto){
  if(f>1.6&&stage===0){stage++;attack(2)}
  if(f>3.8&&stage===1){stage++;attack(3)}
  if(f>6.8)replay();
 }
 const p=player.p;
 let x=auto?0:(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick[0],z=auto?(f<1.43?-.68:0):(keys.KeyS?1:0)-(keys.KeyW?1:0)+stick[1];
 const moving=!!(x||z),a=angle,c=Math.cos(a),s=Math.sin(a);
 if(player.hp>0){
  if(player.dash>now)step(player,-Math.sin(player.body.rotation.y)*dt*14,-Math.cos(player.body.rotation.y)*dt*14);
  else if(moving){const vx=x*c+z*s,vz=z*c-x*s;player.body.rotation.y=Math.atan2(-vx,-vz);const d=dt*3.52/Math.max(1,Math.hypot(vx,vz));step(player,vx*d,vz*d)}
  pose(player,moving?1:0,dt);
 }
 let alive=0;
 for(const e of foes)if(e.hp>0){
  alive++;
  const d=p.distanceTo(e.p);let run=0;
  if(now>e.freeze){
   e.body.rotation.y=Math.atan2(e.p.x-p.x,e.p.z-p.z);
   if(!auto&&player.hp>0&&d<6.9){
    if(d>1.39){step(e,(p.x-e.p.x)*dt*1.18/d,(p.z-e.p.z)*dt*1.18/d);run=.85}
    else if(now>e.cool){e.cool=now+1.78;e.attack=now;slash(e,false,0xff7851);if(now>player.dash)player.hp=Math.max(0,player.hp-7)}
   }
  }
  pose(e,run,dt);
 }
 for(let j=effects.length-1;j>=0;j--){
  const {o,life,t,animate}=effects[j],q=(now-t)/life;
  if(q>=1){arena.remove(o);if(o.userData.dispose){o.geometry.dispose();o.material.dispose()}effects.splice(j,1)}else animate(o,q);
 }
 if(now>msg)$('#report').textContent=player.hp<=0?'패배 · 무공을 눌러 다시 시작':!alive&&!map.room?'수련 완료 · 무공을 눌러 다시 시작':'';
 const near=map.gates.find(g=>Math.hypot(p.x-g.x*2,p.z-g.y*2)<3.4&&world.maps.some(m=>m.id===g.to));
 $('#info').textContent=near?'E · '+world.maps.find(m=>m.id===near.to).name+' 이동':map.room?'실내 탐방':'남은 무사 '+alive+'명';
 $('meter').value=player.hp;
 cam.position.set(p.x+8.21*s,map.room?5:3.17,p.z+8.21*c);
 cam.lookAt(p.x-2*s,1.46,p.z-2*c);
 sun.position.set(p.x+10,15,p.z-4);sun.target.position.set(p.x,0,p.z-4);
 unblock(p);renderer.render(scene,cam);requestAnimationFrame(frame);
}
const params=new URLSearchParams(location.search);
if(params.has('auto'))replay();else start(params.get('map')||'valley');
$('#wait').remove();frame();

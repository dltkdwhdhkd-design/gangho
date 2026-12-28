import {province} from './provinces.js';
import {assetImage} from '../asset-loader.js';
import {hashLand} from '../landscape.js';

const wind={value:0},feet={value:null};
export const woodland=m=>['valley','wolha','bamboo'].includes(m?.id);
export function breeze(t,p,zs) {
  wind.value=t;
  feet.value?.set(p.x,p.y*zs);
}

// One tuft has curved, tapered leaves. All roots are fixed in map coordinates.
function tuft(T,flower){
  const p=[],c=[],n=[],ids=[];
  function vertex(x,y,z,tint){
    p.push(x,y,z);n.push(0,1,0);c.push(...new T.Color(tint).toArray());
  }
  for(let i=0;i<9;i++){
    const a=i*2.4,r=Math.sqrt(i)*.43,x=r*Math.sin(a),z=r*Math.cos(a);
    const h=2.95+Math.cos(i*7.5)*.75,w=.17+.085*Math.sin(i*4);
    const k=p.length/3;
    for(const t of [0,.55,1]){
      const lean=t*t*.85,dx=x*(1+lean)+lean*.68,dz=z*(1+lean);
      for(const s of [-1,1])vertex(dx+w*s*(1-t),h*t-.35,dz+s*.08*(1-t),t===0?0x3c5321:t===1?0xc9cf70:0x819c45);
    }
    ids.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  }
  if(flower)for(let j=0;j<3;j++){
    const x=Math.cos(j*2.1),z=Math.sin(j*2.1),y=2.9+.4*j;
    for(let i=0;i<5;i++){
      const a=i*1.257,k=p.length/3;
      vertex(x,y,z,0xffbd33);
      for(const d of [-.61,0,.61]){
        const r=d===0?.51:.32;
        vertex(x+Math.cos(a+d)*r,y+.14+Math.sin(a+d)*r*.73,z+Math.sin(a+d)*r*.62,0xfffbe5);
      }
      ids.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,list] of [['position',p],['color',c],['normal',n]])g.setAttribute(key,new T.Float32BufferAttribute(list,3));
  g.setIndex(ids);return g;
}

export function plantMeadow(T,group,map,land,height,zs){
  const style=province(map);
  if(!style.grass||map.live||map.win)return;
  if(map.id==='valley')stoneGarden(T,group,map,height,zs);
  feet.value??=new T.Vector2();
  const patches=new Map(),tmp=new T.Object3D();
  for(let j=0;j<map.h;j++)for(let i=0;i<map.w;i++){
    if(map.g[j][i]!==0)continue;
    const seed=j*map.w+i;
    for(let k=0;k<style.grass;k++){
      const rand=s=>hashLand(seed,k,s),x=(i+rand(1))*16,y=(j+rand(2))*16;
      if(land&&land.shore(x/16,y/16)<.28)continue;
      if(!style.wilderness && (map.stair?.[i+','+j] || map.blocked?.(x,y)))continue;
      const path=map.id==='valley'?Math.min(1,Math.abs(x-207-9*Math.sin(y*.043))/19):1;
      const size=(style.wilderness?1:.57)*(.52+.75*rand(3))*(.84+.2*Math.sin(x*.11+y*.06))*(.2+.8*path);
      if(size<.32)continue;
      tmp.position.set(x,height(map,x,y),y*zs);tmp.rotation.y=rand(4)*1.3-.65;
      tmp.scale.set(1.2,size,1.2);tmp.updateMatrix();
      const flower=style.row!==3&&rand(5)<.055;
      const key=flower?'flower':Math.floor(i/6)+','+Math.floor(j/6);
      if(!patches.has(key))patches.set(key,[]);
      patches.get(key).push(tmp.matrix.clone());
    }
  }
  patches.forEach((arr,key)=>{
    const i=key==='flower';
    if(!arr.length)return;
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    if(style.row===2)mat.color.setRGB(.8,1.05,2.8);
    if(style.row===3)mat.color.setRGB(1.5,.76,.54);
    if(style.kind==='plum')mat.color.setRGB(1.32,.81,.64);
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{wind,feet});
      s.vertexShader='uniform float wind;uniform vec2 feet;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        vec2 root=instanceMatrix[3].xz;
        float wave=sin(dot(root,vec2(.105,.055))-wind*2.4)+.55*sin(root.y*.28-wind*3.8);
        float tip=max(0.,position.y*.31);
        transformed.x+=tip*tip*(.9+wave*.83);
        transformed.y*=.45+.55*smoothstep(1.,6.,distance(root,feet));
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal*=faceDirection;');
    };
    const o=new T.InstancedMesh(tuft(T,i),mat,arr.length);
    arr.forEach((m,k)=>o.setMatrixAt(k,m));
    o.receiveShadow=true;o.name=i?'white-aster':'wind-grass';o.userData={deco:true,disposePaint:true};
    o.raycast=()=>{};group.add(o);
  });
}

// Move the far ridge a fraction of the camera travel, keeping a real gap to the near trees.
const ridges=new Map();
export function skyline(T,scene,cam,m,show,light){
  for(const o of ridges.values())o.visible=false;
  const {row,world,room}=province(m);
  if(!show||world||room)return;
  let ridge=ridges.get(row);
  if(!ridge){
    const mat=new T.MeshBasicMaterial({fog:false});
    ridge=new T.Mesh(new T.PlaneGeometry(1,1),mat);
    ridge.visible=false;ridge.name='skyline-'+row;scene.add(ridge);
    ridges.set(row,ridge);
    assetImage('assets/hd2d/landscape/'+(row<0?'jade-summits':'provinces')+'.webp').then(img=>{
      const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;
      if(row>=0){tex.repeat.y=.24;tex.offset.y=(3-row)*.25+.005;}
      tex.needsUpdate=true;mat.map=tex;mat.needsUpdate=true;
    }).catch(()=>{});
  }
  if(!ridge.material.map)return;
  ridge.visible=true;
  const distance=Math.max(80,cam.position.z+24);
  ridge.scale.set(distance*1.67,distance*(row<0?.74:.48),1);
  ridge.position.set(cam.position.x*.92+m.w*.64,cam.position.y-(row<0?.115:.12)*distance,-24);
  ridge.material.color.setRGB(.92,.94,.92).lerp(new T.Color(0x496394),Math.min(1,light.lamp));
}

// Hide individual trees between the lens and hero, preserving the shared source mesh.
export function clearSight(group,targets,cam,zs,enabled){
  const people=Array.isArray(targets)?targets:[targets];
  for(const o of group.children){
    const roots=o.userData.roots;
    if(!o.isInstancedMesh||!roots)continue;
    const to=o.instanceMatrix.array;
    let dirty=false;
    for(let k=0;k<to.length;k+=16){
      const root=roots[k/16],size=root.h;
      const hide=enabled&&size>16&&people.some(p=>{
        const t=(root.z-p.y*zs)/Math.max(1,cam.position.z-p.y*zs);
        const across=Math.abs(root.x-p.x-(cam.position.x-p.x)*t);
        return t>0&&t<1.2&&across<size*.61+5;
      });
      const dy=hide?-2*size:0;
      const delta=dy-(root.shift||0);
      if(delta){to[k+13]+=delta;root.shift=dy;dirty=true;}
    }
    if(dirty)o.instanceMatrix.needsUpdate=true;
  }
}

// Low, weathered outcrops along the meadow. Keep the playable path and river open.
function stoneGarden(T,group,map,height,zs){
  const stone=new T.IcosahedronGeometry(1,1),tmp=new T.Object3D();
  const positions=stone.attributes.position,colors=[];
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    const top=y>.45+.2*x;
    const k=1+.11*Math.sin(13*x+7*z);
    positions.setXYZ(i,x*k,Math.max(-.72,Math.min(.73,y))+.1*x,z*k);
    const tint=new T.Color(top?0x87933e:0x898071).multiplyScalar(.68+y*.37);
    colors.push(...tint.toArray());
  }
  stone.setAttribute('color',new T.Float32BufferAttribute(colors,3));stone.computeVertexNormals();
  const rocks=new T.InstancedMesh(stone,new T.MeshLambertMaterial({vertexColors:true}),120);
  rocks.count=0;
  for(const [x,y,size] of [[121,143,12],[164,128,9],[211,119,11],[251,123,8],[279,147,10],[145,213,6],[259,226,5],[180,278,3],[245,311,5],[89,201,9],[434,135,11],[489,202,7]]){
    for(let j=0;j<10;j++){
      const r=hashLand(x,y,j),u=x+(j-5)*size*.66,v=y+r*5;
      const h=size*(.34+r*.75);
      tmp.position.set(u,height(map,u,v),v*zs);tmp.rotation.set(.12,r*6,.16-r*.32);
      tmp.scale.set(h,h*(.52+.26*r),h*.82);tmp.updateMatrix();
      rocks.setMatrixAt(rocks.count++,tmp.matrix);
    }
  }
  rocks.receiveShadow=rocks.castShadow=true;rocks.name='mossy-stones';
  rocks.userData={deco:true,disposePaint:true};rocks.raycast=()=>{};group.add(rocks);
}

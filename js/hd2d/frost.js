// Shared world-space renderer for training and confirmed battle hits.
const tau=Math.PI*2;
const clamp=t=>Math.min(1,Math.max(0,t));
function prism(T){
  const p=[],c=[];
  const at=(i,h,r)=>[Math.sin(i*tau/6)*r,h,Math.cos(i*tau/6)*r];
  function face(a,b,d,light){
    for(const v of [a,b,d]){
      const tint=new T.Color(0x116ac3).lerp(new T.Color(0x99faff),v[1]*.96).multiplyScalar(light);
      if(v[1]===1)tint.setRGB(2,3,3);
      p.push(...v);c.push(...tint.toArray());
    }
  }
  for(let i=0;i<6;i++){
    const a=at(i,0,.59),b=at(i+1,0,.59),d=at(i,.7,1),e=at(i+1,.7,1);
    face(a,b,d,.65+.32*(i%3));face(d,b,e,.36+.44*(i%3));face(d,e,[.06,1,0],i%2?.7:1.7);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo;
}

// A six-fold seal, projected onto the terrain at each impact.
function seal(T){
  const c=document.createElement('canvas');c.width=c.height=256;
  const a=c.getContext('2d');a.translate(128,128);
  const g=a.createRadialGradient(0,0,0,0,0,126);
  g.addColorStop(0,'#faffff');g.addColorStop(.54,'#44bfff9a');g.addColorStop(1,'#2377ff00');
  a.fillStyle=g;a.fillRect(-128,-128,256,256);a.strokeStyle='#daffff';a.shadowColor='#5cdfff';a.shadowBlur=7;
  for(const r of [88,96]){a.lineWidth=r===88?1:3;a.beginPath();a.arc(0,0,r,0,tau);a.stroke();}
  for(let i=0;i<6;i++){
    a.rotate(tau/6);a.lineWidth=3;a.beginPath();a.moveTo(0,0);a.lineTo(0,119);
    for(const s of [-1,1])for(const d of [32,52,70]){a.moveTo(0,d);a.lineTo(s*19,d+16);}
    a.stroke();
  }
  return new T.CanvasTexture(c);
}

function spriteSpirit(T){
  const group=new T.Group(),ball=new T.SphereGeometry(1,20,14);
  function part(color,x,y,z,w,h,d,tilt=0){
    const mat=new T.MeshPhongMaterial({color,shininess:46,specular:0x9fcfbe});
    const o=new T.Mesh(ball,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=tilt;
    o.castShadow=true;group.add(o);return o;
  }
  part(0x188577,0,0,0,5.7,4.9,4.4);
  part(0x97efd0,0,-1.24,2.1,4.6,3,2.28);
  for(const s of [-1,1]){
    part(0x27543a,s*2.5,4.5,0,1.4,3.5,.93,-s*1.07);
    part(0xa7cf4a,s*2.2,5.2,.3,1.16,3.1,.79,-s*.93);
    part(0x0d2536,s*1.8,.07,4.03,.64,1.1,.49);
    part(0xffffff,s*1.8-.16,.51,4.49,.21,.25,.13).material.emissive.setHex(0xffffff);
    part(0xf4bb71,s*3.03,-.85,3.6,.54,.29,.27);
    part(0x168c7c,s*3,-3,0,1.95,1.9,2);
  }
  part(0x144740,0,-1.17,4.34,.47,.32,.25);
  return group;
}

export function makeFrost(T,scene,zs){
  const root=new T.Group();scene.add(root);
  const shard=new T.InstancedMesh(prism(T),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),800);
  shard.frustumCulled=false;root.add(shard);
  const emblem=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map:seal(T),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
  }),144);
  emblem.frustumCulled=false;root.add(emblem);
  const flash=new T.PointLight(0x50dfff,0,65,1.65);root.add(flash);
  const tmp=new T.Object3D(),spirits=[],tint=new T.Color();
  function put(o,x,y,z,w,h,d,rx,ry,rz){
    if(o.count>=o.instanceMatrix.count)return;
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);
    tmp.updateMatrix();o.setMatrixAt(o.count++,tmp.matrix);
  }
  return function update(events,now,targets,ground,convert){
    root.visible=!!(events?.length||targets?.length);
    if(!root.visible)return;
    shard.count=emblem.count=0;flash.intensity=0;
    for(const o of spirits)o.visible=false;
    targets?.forEach((a,i)=>{
      if(!spirits.length){spirits.push(spriteSpirit(T));root.add(spirits[0]);}
      if(!spirits[i]){spirits[i]=spirits[0].clone();root.add(spirits[i]);}
      const o=spirits[i],rise=a.frozen>0?0:Math.max(0,Math.sin(now*3+i*2.3));
      o.visible=true;o.position.set(a.x,ground(a.x,a.y)+5+rise*2,a.y*zs);
      o.rotation.y=.24*Math.sin(i+now*.6);o.scale.y=1+rise*.07;
    });
    for(const event of events||[]){
      const age=now-event.at;
      if(age<0||age>event.hold+.52)continue;
      const {x,y}=convert(event.target||event),z=y*zs,b=ground(x,y);
      const burst=clamp((age-event.hold)/.52),s=event.size||1;
      const grow=Math.sin(clamp(age/.19)*1.57),power=grow*(1-burst);
      const r=s*power*(event.trail?10:35);
      put(emblem,x,b+1.1,z,r,1,r,0,age*.42,0);
      emblem.setColorAt(emblem.count-1,tint.setScalar(event.trail?.65:1.45));
      if(!event.trail&&age<.48){
        flash.position.set(x,b+9,z);flash.intensity=520*(1-age/.48);
      }
      const count=event.trail?3:12;
      for(let i=0;i<count;i++){
        const a=i*2.4,radius=(event.trail?1.5:5.3)*s,dx=Math.sin(a),dz=Math.cos(a);
        const h=(event.trail?4:12+5*Math.cos(i*17.3)-dz*4)*s*grow*(1-clamp(burst*4));
        const w=(event.trail?.83:2.55)*s*power;
        if(h>.01)put(shard,x+dx*radius,b-.25,z+dz*radius,w,h,w,dz*.38,a,-dx*.39);
      }
      if(event.trail)continue;
      for(let i=0;i<39;i++){
        const a=i*2.4,g=burst||clamp(age/.53),rad=s*(5+(burst?28:10)*g*(.57+.42*Math.cos(i*9)));
        const h=(burst?11+13*g-24*g*g:2+g*15)+6*Math.sin(i*7.4);
        const w=s*(burst?.55:.22)*(1-burst);
        put(shard,x+Math.sin(a)*rad,b+h*s,z+Math.cos(a)*rad,w,w*(2+i%5),w,a+g*6,a,i+g);
      }
    }
    shard.instanceMatrix.needsUpdate=emblem.instanceMatrix.needsUpdate=true;
    if(emblem.instanceColor)emblem.instanceColor.needsUpdate=true;
  };
}

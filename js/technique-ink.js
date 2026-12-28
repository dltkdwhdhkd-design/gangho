// 전투 판정과 같은 좌표에서 그리는 검흔과 잔광. 난수와 전투 시계는 바꾸지 않는다.
import { PAL, styleOf } from './battlefx.js';

const PI = Math.PI, TAU = PI * 2;
const weapon = { BigSword:'blade', Axe:'blade', Lance:'spear', Lance2:'spear', Stick:'wind', Sai:'gold', Club:'gold' };
const hostile = ['#ff9063','#fff1c1','#a22924'];
function colors(a, sk, st) {
  const style = st || styleOf(a, sk);
  if (style === 'steel') return a.team ? hostile : PAL[weapon[a.wpn]] || PAL.steel;
  return PAL[style] || PAL.steel;
}
export function strike(b,a,h,sk,x=a.x,y=a.y) {
  const off = h.shape === 'circle' ? h.off || 0 : 0;
  add(b,{x:x+a.ax*off,y:y+a.ay*off,angle:Math.atan2(a.ay,a.ax),h,
    pal:colors(a,sk),life:sk?.ult ? .46 : sk?.basic ? .19 : .29,heavy:sk?.ult || h.ub});
}
export function impact(b,a,o,sk,kind,st) {
  const guard = kind === 'parry' || kind === 'block';
  add(b,{x:o.x,y:o.y,angle:Math.atan2(o.y-a.y,o.x-a.x),kind,
    pal:guard ? PAL.gold : colors(a,sk,st),life:kind === 'light' ? .16 : .28});
}
function add(b,e) {
  if (b.ink.length >= 64) b.ink.shift();
  e.t=0;
  b.ink.push(e);
}
export function tickInk(b,dt) {
  for (const e of b.ink) e.t+=dt;
  if (b.ink.length) b.ink=b.ink.filter(e=>e.t<e.life);
}
function flare(c,r,color) {
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'#fffbe9');g.addColorStop(.24,color+'c4');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
}
function needle(c,x,end,w,bend,color) {
  c.beginPath();c.moveTo(x,0);
  c.quadraticCurveTo((x+end)/2,bend-w,end,0);
  c.quadraticCurveTo((x+end)/2,bend+w,x,0);
  c.fillStyle=color;c.fill();
}
// Vary the width along the cutting edge so both tips finish in a hairline.
function stroke(c,r,from,to,w,color) {
  c.beginPath();c.arc(0,0,r,from,to);
  for(let i=24;i>=0;i--){
    const u=i/24,t=from+(to-from)*u,d=r-w*Math.sin(u*PI)*(.65+.55*u);
    c.lineTo(Math.cos(t)*d,Math.sin(t)*d);
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function seal(c,r,phase,pal) {
  c.strokeStyle=pal[0];c.lineWidth=.44;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  c.save();c.rotate(phase);
  for(let i=0;i<8;i++){
    c.rotate(PI/4);
    stroke(c,r*.94,0,.67,.85,pal[1]);
    for(let j=0;j<3;j++){
      const x=r*.79+j*.94;
      c.fillStyle=pal[0];
      if(i & (1<<j)){
        c.fillRect(x,-1.9,.48,1.45);c.fillRect(x,.45,.48,1.45);
      }else c.fillRect(x,-1.9,.48,3.8);
    }
  }
  c.restore();
}
function swing(c,e,u) {
  const {h,pal:[color,light,shade]}=e, power=e.heavy?1.42:1;
  c.rotate(e.angle);
  if(h.shape==='circle'){
    const r=h.r*(1-.36*(1-u)**5);
    seal(c,r,u*.45,e.pal);
    c.rotate(-u*1.8);
    for(let i=0;i<3;i++){
      c.rotate(TAU/3);
      stroke(c,r*.99,0,1.97,6*power,color+'84');
      stroke(c,r*.98,.18,1.95,1.5*power,light);
    }
  }else if(h.shape==='arc'){
    const a=h.a*PI/180,r=h.r,from=-a+u*u*a,to=a*(1-1.5*(1-u)**7);
    stroke(c,r,from,to,r*.35,shade+'82');
    stroke(c,r,from,to,r*.17,color+'d5');
    stroke(c,r-.45,from,to,1.85*power,light);
    stroke(c,r*.77,from,to*.89,.68,color);
    stroke(c,r*.69,from*.81,to*.75,.26,light);
    c.translate(r*Math.cos(to),r*Math.sin(to));flare(c,5*power,color);
  }else{
    const x=-(h.back||4),w=h.w||8;
    needle(c,x,h.len,w,0,shade+'8c');
    needle(c,x,h.len,w*.63,0,color+'cc');
    needle(c,x,h.len,1.64*power,0,light);
    for(const side of [-1,1]) needle(c,x,h.len,.48,w*side*(1-u),light);
    c.translate(h.len,0);flare(c,6*power,color);
  }
}
function sparks(c,e,u) {
  const r=e.kind==='light'||e.kind==='block'?9:16;
  const [color,light]=e.pal;
  flare(c,r*(1-.7*u),color);
  c.rotate(e.angle);
  if(e.kind==='block'||e.kind==='parry') stroke(c,r*.65,PI-1.4,PI+1.4,2.5,light);
  for(let i=0;i<11;i++){
    c.rotate(2.4);
    const d=r*(.66+(i%4)*.32);
    needle(c,d*u,d*(.38+u*.62),i%3?.6:1.55,0,i%2?color:light);
  }
}
export function drawInk(c,b,matrix) {
  function at(x,y,flat,opacity=1) {
    c.save();
    if(matrix)c.setTransform(...matrix(x,y,flat));
    c.translate(x,y);c.globalAlpha=opacity;
    c.globalCompositeOperation='lighter';
  }
  for(const z of b.zones){
    const u=1-z.left/(z.tot||1);
    at(z.x,z.y,true,.4+.45*u);seal(c,z.r,-u*.48,z.team?hostile:colors(z.owner,z.sk));c.restore();
  }
  for(const a of b.actors){
    if(a.dead)continue;
    if(a.st==='skill'&&a.sk&&!a.sk.basic&&a.skT<a.hitT){
      const u=a.skT/a.hitT,pal=colors(a,a.sk,a.fxSt);
      at(a.x,a.y,true,.34+.48*u);c.rotate(u*PI);
      for(let j=0;j<3;j++){c.rotate(TAU/3);stroke(c,18-9*u,0,1.66,1.6,pal[0]);}
      c.restore();
    }
    if(a.rush||a.st==='dash'){
      const pal=colors(a,a.sk);
      at(a.x,a.y,true,.68);c.rotate(Math.atan2(a.mv?.vy??a.vy,a.mv?.vx??a.vx));
      for(let i=-2;i<=2;i++)needle(c,-24+Math.abs(i)*4,1,1,i*5,i?pal[0]:pal[1]);
      c.restore();
    }
  }
  for(const p of b.proj){
    const [color,light]=colors(p.owner,p.sk,p.st);
    const d=Math.min(34,p.age*Math.hypot(p.vx,p.vy));
    at(p.x,p.y,true,.86);c.rotate(Math.atan2(p.vy,p.vx));
    needle(c,-d,0,Math.min(5,p.r||3),0,color+'9a');
    needle(c,-d*.83,0,1.15,0,light);flare(c,p.st?5:3,color);c.restore();
  }
  for(const e of b.ink){
    const u=e.t/e.life;
    at(e.x,e.y,!!e.h,1-u*u);
    if(e.h)swing(c,e,u);
    else{c.translate(0,-7);sparks(c,e,u);}
    c.restore();
  }
}

// 경맥 선택용 약도. 앞·뒤 그림은 같은 좌표계를 쓰며 점을 누르면 해당 맥을 고른다.
import { channels, opened } from './meridian.js';

const routes={
  lung:[0,[[44,47],[38,56],[31,66],[25,77],[19,88]]],
  li:[1,[[18,87],[24,75],[30,65],[37,54],[44,44]]],
  st:[0,[[60,32],[64,54],[64,83],[67,107],[69,132]]],
  sp:[0,[[45,139],[45,117],[46,99],[48,82],[49,62]]],
  ht:[0,[[64,48],[68,57],[73,67],[78,78],[85,90]]],
  si:[1,[[89,88],[81,75],[74,64],[69,55],[63,48]]],
  bl:[1,[[50,28],[48,51],[48,79],[44,110],[41,135]]],
  ki:[0,[[59,141],[58,117],[57,95],[56,76],[57,54]]],
  pc:[0,[[48,48],[41,60],[35,68],[29,81],[23,93]]],
  sj:[1,[[84,94],[78,82],[72,72],[66,60],[62,53]]],
  gb:[1,[[60,29],[65,53],[64,82],[68,107],[69,137]]],
  lv:[0,[[64,140],[62,121],[61,102],[61,87],[60,69]]],
  ren:[0,[[53,86],[53,70],[53,52],[53,38]]],
  du:[1,[[54,85],[54,69],[54,48],[54,20]]],
  chong:[0,[[51,84],[51,71],[50,58]]], dai:[1,[[45,74],[54,76],[63,74]]],
  yinqiao:[0,[[42,137],[43,120],[44,105]]], yangqiao:[1,[[64,140],[62,124],[61,108]]],
  yinwei:[0,[[47,122],[49,94],[51,44]]], yangwei:[1,[[44,128],[47,96],[44,57]]],
};
const body=new Path2D('M48 38 Q46 39 41 40 Q36 41 34 48 L26 65 16 87 Q14 95 20 97 L25 91 37 74 43 63 Q43 75 40 85 L38 108 36 139 33 145 Q32 149 44 147 L48 128 52 96 54 91 57 100 62 130 65 147 Q75 150 74 145 L70 138 68 108 66 84 Q62 70 65 62 L72 73 83 92 Q90 100 92 92 L86 80 78 65 71 48 Q69 42 62 40 L58 38 58 34 Q64 30 63 20 Q62 12 54 12 Q45 12 44 20 Q43 29 49 34 Z');
const offsets=[3,111];
export function drawChannels(canvas,s,selected,onSelect) {
  const ctx=canvas.getContext('2d'), hits=[];
  ctx.scale(2,2);
  for(const x of offsets) {
    ctx.save();ctx.translate(x,0);ctx.fillStyle='#e5d3ac';ctx.strokeStyle='#927955';ctx.lineWidth=1;
    ctx.fill(body);ctx.stroke(body);ctx.restore();
  }
  for(const m of [...channels.filter(m=>m!==selected),selected]) {
    const [side,pts]=routes[m.id],x=offsets[side],active=m===selected,n=opened(s,m);
    ctx.strokeStyle=active?'#973f24':'rgba(111,88,54,.32)';ctx.lineWidth=active?1.65:.8;
    ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(x+a,b):ctx.moveTo(x+a,b));ctx.stroke();
    pts.forEach(([a,b],i)=>{
      ctx.beginPath();ctx.arc(x+a,b,active?2.8:1.45,0,2*Math.PI);
      ctx.fillStyle=i<n?'#9b351d':active?'#fff5d3':'#d9c9a5';ctx.fill();ctx.stroke();
      hits.push({x:x+a,y:b,id:m.id});
    });
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*216/r.width,y=(e.clientY-r.top)*154/r.height;
    let nearest,dist=5;
    for(const hit of hits) {const d=Math.hypot(x-hit.x,y-hit.y);if(d<=dist){dist=d;nearest=hit;}}
    if(nearest) onSelect(nearest.id);
  };
}

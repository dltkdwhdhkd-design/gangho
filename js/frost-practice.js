import {G, $, Input, Keys, Sound, clamp} from './core.js';
import {newState} from './state.js';

// Use the regular field, camera and fixed simulation step. No quests, saves or rewards.
const guards=[
  ['mob_assassin','sabre'],['mob_cult','spear'],['mob_bandit','blade'],
  ['mob_archer','bow'],['mob_brute','glaive'],['mob_pirate','sword']
];
export async function practice(replay){
  const f=G.field,p=f.p,hd=G.hd;
  G.noSave=true;G.scene='field';G.S=newState('낭인','BlueSamurai','m','normal');
  hd.opt.time='day';f.noBgm=true;f.load('valley',13,19,1);
  await f.peopleReady;await hd.prepareCombat(['type_BlueSamurai',...guards.map(g=>g[0])]);
  f.animals=[];f.npcs=[];f.spots=[];f.roam=[];
  $('#screen').innerHTML='';
  const hud=$('#hud');
  hud.innerHTML=`<div id="training">
    <div class="placeName">청풍골 <small>北海氷宮</small></div>
    <div class="exit"><button id="auto"></button> <a href="?hd2d=1">본편으로</a></div>
    <div id="marks"></div><div id="moveName"></div>
    <div class="launch"><button id="palm">빙백신장</button><button id="storm">빙하세계</button></div>
    <div id="guide"></div></div>`;
  const mode=G.frost=f.frost={targets:[],events:[],auto:replay,hits:0};
  const marks=$('#marks'),move=$('#moveName'),auto=$('#auto'),guide=$('#guide');
  let release=-1,lock=0,request=0,start,next,focus=null;
  function setAuto(value){
    mode.auto=value;auto.textContent=value?'직접 조작':'시연 재생';
    guide.textContent=value?'자동 시연 중 · 이동하거나 무공을 누르면 직접 조작합니다':G.touch?'왼쪽으로 이동 · 무사를 눌러 조준':'WASD 이동　·　무사 클릭 또는 '+Keys.label('s0')+' 빙백신장　·　'+Keys.label('s1')+' 빙하세계';
  }
  function reset(){
    Object.assign(p,{x:208,y:310,dir:1,walk:0});hd.resetCam();
    mode.events=[];mode.hits=0;release=-1;p.castPose=null;start=f.t;next=0;lock=0;focus=null;
    mode.targets=[[-8,222],[25,205],[-45,194],[3,175],[57,176],[-25,156]].map(([x,y],i)=>({id:guards[i][0],gear:guards[i][1],x:208+x,y,cx:208+x,cy:y,frozen:0}));
    setAuto(mode.auto);
  }
  reset();
  auto.onclick=()=>{setAuto(!mode.auto);if(mode.auto)reset();};
  $('#palm').onclick=()=>{request=1;};
  $('#storm').onclick=()=>{request=2;};
  $('#stage').addEventListener('pointerdown',e=>{
    if(e.target.closest('button,a,#touch'))return;
    const b=$('#stage').getBoundingClientRect(),mx=(e.clientX-b.left)*1280/b.width,my=(e.clientY-b.top)*720/b.height;
    let best=Infinity;
    for(const a of mode.targets){
      const [x,y]=hd.proj(a.x,a.y,8),d=Math.hypot(x-mx,y-my);
      if(d<best){best=d;focus=a;}
    }
    request=1;
  });
  function cast(wide){
    const distance=a=>Math.hypot(a.x-p.x,a.y-p.y);
    const list=mode.targets.filter(a=>distance(a)<(wide?128:148));
    list.sort((a,b)=>distance(a)-distance(b));
    const aim=focus&&list.includes(focus)?focus:list.find(a=>!a.frozen)||list[0];
    focus=null;
    if(!aim){move.textContent='무사에게 가까이 다가가세요';lock=.4;return;}
    const dx=aim.x-p.x,dy=aim.y-p.y;
    p.dir=Math.abs(dx)>Math.abs(dy)?dx<0?2:3:dy>0?0:1;
    lock=wide?2.3:1.15;
    move.textContent=wide?'빙하세계':'빙백신장';
    release=f.t;p.castRight=dx>0;
    Sound.sfx('magic1',.65);
    for(const a of wide?list:[aim]){
      const delay=.12+distance(a)/216;
      for(let i=1;i<=14;i++){
        const t=i/15;
        mode.events.push({x:p.x+(a.x-p.x)*t,y:p.y+(a.y-p.y)*t,trail:true,at:f.t+delay*t,hold:.17,size:wide?1.35:1});
      }
      mode.events.push({target:a,at:f.t+delay,hold:wide?1.36:1.04,size:wide?1.18:1});
    }
  }
  function tick(dt){
    Input.tick(dt);f.t+=dt;
    const t=f.t-start,d=Input.dir();
    lock=Math.max(0,lock-dt);p.hopT=Math.max(0,(p.hopT||0)-dt);
    if(Input.take('s0')||Input.take('atk'))request=1;
    if(Input.take('s1'))request=2;
    if(mode.auto&&(d.x||d.y||request))setAuto(false);
    if(mode.auto){
      if(t>=7.8){reset();return;}
      if(t<1.7||t>3.38&&t<4.25)d.y=-.64;
      if(next===0&&t>1.75){request=1;next++;}
      if(next===1&&t>4.32){request=2;next++;}
    }
    if(d.x||d.y){
      p.x=clamp(p.x+d.x*38*dt,151,272);p.y=clamp(p.y+d.y*38*dt,167,315);
      p.dir=Math.abs(d.x)>Math.abs(d.y)?d.x<0?2:3:d.y<0?1:0;p.walk+=dt*8;
    }else p.walk=0;
    if(request&&!lock)cast(request===2);
    const age=f.t-release;
    p.castPose=age<.12?'seal':age<.21?'chamber':age<.41?'palm':age<.53?'step':null;
    request=0;
    if(!lock)move.textContent='';
    for(const [i,a] of mode.targets.entries()){
      a.frozen=Math.max(0,a.frozen-dt);
      if(!a.frozen){a.x=a.cx+Math.sin(f.t*1.24+i*2)*4;a.y=a.cy+Math.cos(f.t+i*5)*3;}
    }
    mode.events=mode.events.filter(e=>f.t<e.at+e.hold+.53);
    for(const e of mode.events)if(e.target&&!e.hit&&f.t>=e.at){
      e.target.frozen=e.hold;e.hit=true;mode.hits++;
      if(mode.hits===1||f.t-(mode.lastSound||0)>.25){Sound.sfx('hit3',.45);mode.lastSound=f.t;}
    }
    marks.textContent=mode.hits?'빙결　'+mode.hits+'회':'';
    $('#palm').disabled=$('#storm').disabled=lock>0;
  }
  function draw(ctx){
    ctx.clearRect(0,0,1280,720);hd.render(f);
    const aim=mode.targets.filter(a=>a.y<p.y&&!a.frozen).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
    if(!aim)return;
    const [x,y]=hd.proj(aim.x,aim.y,9);
    ctx.save();ctx.translate(x,y);ctx.strokeStyle='#fff7be';ctx.shadowColor='#162320';ctx.shadowBlur=3;ctx.lineWidth=2;
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(0,21);ctx.stroke();}
    ctx.restore();
  }
  return Object.assign(mode,{tick,draw,reset});
}

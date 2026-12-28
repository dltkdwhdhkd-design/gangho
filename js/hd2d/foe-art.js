import {assetImage} from '../asset-loader.js';

// Atlas coordinates include the tails, blade tips and ribbons. Heights are in map units.
export const beasts={
  boar:[0,22,39,459,399,15],snake:[0,572,53,381,377,13],
  raccoon:[0,1074,57,405,382,14],raccoon_king:[0,14,480,529,519,43],
  ghost:[0,554,458,414,537,20],demon_eye:[0,970,454,564,546,44],
  bamboo:[1,0,0,512,454,19],python:[1,523,4,485,449,17],
  scorpion:[1,1016,25,520,424,13],sand_worm:[1,8,457,499,552,26],
  ghost2:[1,508,459,483,553,20],gwima:[1,995,450,541,571,44]
};
const uniforms={
  levy:'mob_soldier',ferry_escort:'mob_soldier',gate_guard:'mob_soldier',hitman:'mob_assassin',
  wanted1:'mob_bandit',wanted3:'mob_brute',thug_boss:'mob_brute',mask_low:'mob_assassin',
  hyeol_elite:'uniform_hyeoleui',hyeol_kill:'uniform_hyeoleui',hyeolgyo:'uniform_hyeoleui',
  odok_man:'uniform_odok',hao_cut:'uniform_haomun',dang_guard:'uniform_dang',luohan:'uniform_shaolin',
  monk_block:'uniform_shaolin',jongnam_d:'uniform_jongnam',ng_guard:'uniform_namgung',
  jeong_guard:'mob_jeong',jeong_elite:'mob_jeong',icefolk:'uniform_bukhae',paeng_guard:'uniform_paeng',
  paeng_cap:'uniform_paeng',fighter_a:'uniform_gongdong',fighter_b:'uniform_paeng',fighter_c:'uniform_gonryun',
  disciple:'uniform_changun',cheon2:'uniform_cheonma',majang:'uniform_cheonma'
};
export function attire(id){
  if(!id)return;
  const sect=/^(?:clan|fd|sgn|sga)_([a-z]+)/.exec(id);
  return uniforms[id]||(sect?'uniform_'+sect[1]:undefined);
}
const pages=[];
let pending;
export function prepareBeasts(){
  return pending??=Promise.all(['beasts','fiends'].map(async(key,i)=>{
    pages[i]=await assetImage('assets/hd2d/field/jianghu-'+key+'.webp');
  })).catch(()=>{pending=null;});
}
export function beastTile(id){
  const spec=beasts[id];
  if(!spec)return;
  if(!pages[spec[0]]){prepareBeasts();return;}
  const [page,x,y,w,h,size]=spec;
  return {page:pages[page],x,y,w,h,size};
}
export function drawBeast(c,a,x,y,flash){
  const tile=beastTile(a.id);if(!tile)return false;
  const {page,x:sx,y:sy,w,h,size}=tile;
  c.save();c.translate(x,y);c.scale(a.ax>0?-1:1,1);
  c.imageSmoothingEnabled=true;
  if(flash)c.filter='brightness(3) saturate(.2)';
  const lift=a.st==='move'?Math.max(0,Math.sin(a.walk*3.14))*1.5:0;
  c.drawImage(page,sx,sy,w,h,-size*w/h/2,-size-lift,size*w/h,size);
  c.restore();return true;
}

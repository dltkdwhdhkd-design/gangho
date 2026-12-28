"""Build the Unity and web mesh placements from Gangho's map export."""
import math,json,random,re,sys
from pathlib import Path
dest=Path(__file__).resolve().parents[1]/'Assets'/'Resources'
data=json.load(open(Path(__file__).with_name('Atlas.json')))
for m in data['maps']:
 w,h=m['w'],m['h'];valley=m['id']=='valley'
 rng=random.Random(m['id']);u=rng.uniform
 placed=[]
 def put(key,x,z,s,angle=0):
  placed.append(dict(key=key,x=round(x,3),z=round(z,3),s=round(s,3),ry=round(angle,2)))
 for p in m.pop('props',[]):
  key=p['key'];x=p['x']*2;z=-p['y']*2
  if m['room']:
   if re.search('shelf|rack|case|drawer|cabinet',key):put('Shelf',x,z,1.05)
   elif re.search('stool|seat|chair',key):put('Stool',x,z,1)
   elif re.search('pot|jar|vase|censer',key):put('Vase',x,z,1.5)
   elif re.search('lamp|lantern',key):put('Lamp',x,z,1.37)
   elif re.search('statue|boulder|tablet|stump',key):put('Stone',x,z,2.6)
   elif re.search('counter|table|bed|bench|desk|chest|box|altar',key):put('Bench',x,z,min(2.35,max(.78,p['w']*.82)))
   continue
  if key in ('house_red','lodge','inn','hall','hut_b','hut_o','hut_o2','shop_blue','shop_green','clay','mud','wood_o','wood_b','straw','house','tent','gate','gate_arch'):
   put('House',x,z+1.65,min(2.4,max(.76,p['w']*.37)))
  elif re.search('^tree|^plum|^grove|bamboo|willow',key):
   use='Plum' if 'plum' in key or 'pink' in key else 'Fir' if m['zone']==2 else 'Maple' if 'dead' in key or u(0,1)<.08 else 'Pine'
   put(use,x,z,u(.75,1.36),u(-180,180))
  elif re.search('^wall|^fence|^wood_h',key):put('Wall',x,z,1,90 if key.endswith('_v') else 0)
  elif re.search('rock|boulder|stone|stump|log',key):put('Stone',x,z,u(.69,1.62),u(0,360))
  elif 'lamp' in key or 'lantern' in key:put('Lamp',x,z,.87)
  elif 'flower' in key:put('Bloom',x,z,1.3)
 if valley:
  for i in range(-8,9):
   if i not in [-1,0,1,6]:put('Wall',26+2.09*i,-20+abs(i)*.33,u(.82,1.12),u(-8,8))
  for s in [-1,1]:
   for j in range(11):
    put('Stone',26+s*u(5.6,12),u(-41,-17),u(.75,2.2),u(0,360))
   for i in range(8):
    put('Pine' if i!=7 else 'Maple',26+s*u(9.4,16),-37+i*3.3,u(.89,1.54),u(-180,180))
  for j in range(6):
   put('Pine',u(7,43),u(-13,-2),u(.82,1.38),u(-180,180))
  for k in range(18):put('Stone',u(13,39),u(-18,-14),u(.82,2.22),u(-180,180))
 if valley:
  for side in [-1,1]:
   for j in range(7):
    put('Ridge',26+side*(7.9+j*4),u(-10,-5),u(3,6.1),u(-90,90))
   for j in range(4):put('Ridge',26+side*(2+j*5),-57,u(2,4.9),0)
  for j in range(15):
   put('Ridge',u(10,43),u(-10,-6),u(1,3.36),u(-45,45))
  placed=[o for o in placed if not(o['key'] in ('Pine','Maple','Plum') and abs(o['x']-26)<8 and o['z']>-19)]
  put('House',16.9,-14,1.04,18)
  for j in range(5):put('Pine',26+(-1 if j%2==0 else 1)*u(9,12),u(-16,-6),u(.91,1.38),u(0,360))
 if m['room']:
  for i in range(w):
   put('Panel',2*i+1,-.11,1)
   put('Panel',2*i+1,-2*h+.11,1,180)
   if i%4==1:put('Lamp',2*i+1,-1.08,1.53)
  for j in range(h):
   put('Panel',.1,-2*j-1,1,-90);put('Panel',2*w-.1,-2*j-1,1,90)
 m['items']=placed
 if valley:
  for j in range(10,25):
   x=13+int(math.sin(j*.69)*.81+.49)
   if not m['tiles'][j*w+x]:m['tiles'][j*w+x]=1
m=next(m for m in data['maps'] if m['id']=='valley')
# Dense meadow detail in the opening training ground. Other maps use local patches around the camera.
rng=random.Random(131)
def meadow():
 for i in range(5400):
  x=u(-16,15);z=u(-10,26)
  if abs(x-.99*math.sin(z*.448))<u(.2,1.46) or abs(z-10)<u(.2,1.1) or 12<x<16:continue
  s=u(.48,1.24)*(.93+.21*math.sin(x*2+z*.58))
  yield [round(26+x,3),round(-40+z,3),round(s,3),round(u(-43,43),1),int(u(0,1)<.046)]
m['grass']=[v for row in meadow() for v in row]
(dest/'World.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print(len(m['grass'])//5,'patches',sum(len(m['items']) for m in data['maps']),'props')

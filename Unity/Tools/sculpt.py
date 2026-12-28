"""Original 3D martial figures, seed-grown trees, tiled roofs and wind grass.
Y is up. X right. Positive Z points down the trail. Run with Python 3 and numpy.
"""
from math import sin,cos,pi,acos,sqrt
import struct,random,sys,os
import numpy as np
from pathlib import Path
from collections import defaultdict
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
M=defaultdict(lambda:[[],[],[]])
tau=2*pi
rng=random.Random(719)
u=rng.uniform
def vec(v):return np.array(v,dtype=float)
def norm(x):return x/max(1e-9,np.linalg.norm(x))
def tint(col,f):
 if isinstance(col,str):col=bytes.fromhex(col)
 return tuple(min(255,max(0,round(i*f))) for i in col)
def build(pts,cols,faces):
 v,c,f=M[name]
 i=len(v)
 v.extend(pts);c.extend(cols);f.extend([tuple(i+j for j in face) for face in faces])
def surface(rings,n,col,shade=1):
 pts=[];colors=[];faces=[]
 for i,ring in enumerate(rings):
  pts.extend(ring)
  colors.extend([tint(col,(1-.16*shade+.23*shade*i/max(1,len(rings)-1))*(1-.035*shade*cos(k*tau/n*5))) for k in range(n)])
  if not i:continue
  for j in range(n):
   a=(i-1)*n+j;b=(i-1)*n+(j+1)%n
   faces.extend([(a,a+n,b),(b,a+n,b+n)])
 build(pts,colors,faces)
def lathe(rows,col,n=20,pleat=0):
 rings=[]
 for row in rows:
  x,y,z,w,d=row[:5];twist=row[5] if len(row)>5 else 0
  rings.append([(x+w*cos(a)*(1+pleat*cos(8*a)),y+twist*sin(a),z+d*sin(a)*(1+pleat*cos(8*a))) for a in (i*tau/n for i in range(n))])
 surface(rings,n,col)
def ball(o,r,col,n=14,h=9):
 x,y,z=o;w,v,d=r
 lathe([(x,y+v*sin(a),z,max(.0001,w*cos(a)),max(.0001,d*cos(a))) for a in ((i/h-.5)*pi for i in range(h+1))],col,n)
def line(path,width,col,n=8,flat=1):
 path=list(map(vec,path));rings=[];prev=None
 for i,p in enumerate(path):
  d=norm(path[min(i+1,len(path)-1)]-path[max(0,i-1)])
  ref=prev if prev is not None else (vec([0,0,1]) if abs(d[2])<.94 else vec([1,0,0]))
  b=norm(np.cross(d,ref));a=norm(np.cross(b,d));prev=a
  w=width[i] if isinstance(width,list) else width
  rings.append([p+w*(a*cos(j*tau/n)*flat-b*sin(j*tau/n)) for j in range(n)])
 surface(rings,n,col)
def box(p,r,col):
 x,y,z=p;w,h,d=r
 for k in range(3):
  for s in [-1,1]:
   pts=[]
   for a,b in [(-1,-1),(-1,1),(1,1),(1,-1)]:
    q=[0.,0.,0.];q[k]=s;q[(k+1)%3]=a;q[(k+2)%3]=b*s
    pts.append([p[t]+q[t]*r[t] for t in range(3)])
   build(pts,[tint(col,1)]*4,[(0,2,1),(0,3,2)])
def belt(y,x,z,h,c):
 lathe([(0,y-h,0,x*.97,z*.97),(0,y-h*.7,0,x,z),(0,y+h*.7,0,x,z),(0,y+h,0,x*.97,z*.97)],c,28)
gold='e7a341';hi='ffda72';leather='492525';ink='191727';jade='32c6a2';red='bf3022'
for role in ['Hero','Rogue','Guard','Monk']:
 rng.seed(381)
 hero=role=='Hero';hat=role=='Rogue';guard=role=='Guard'
 robe,coat,band,hair,lit,skin={
 'Hero':('993620','cd5d26','c51f14','d1d4dc','fffbdf','ffbb80'),
 'Rogue':('222237','453955','a52725','292131','544250','d99d70'),
 'Guard':('1a3b50','32787b','d4a34d','241d2a','604357','df976a'),
 'Monk':('7c2d27','bd5a2c','683146','462d2c','956240','d18958')}[role]
 trim=hi if hero else 'd8a049'
 name=role+'/Torso'
 # Pleated cross collar coat and split back skirt.
 lathe([(0,.42,-.015,.315,.222,.035),(0,.51,0,.285,.21),(0,.68,0,.214,.17),(0,.82,0,.242,.18),(0,1,0,.272,.173),(0,1.065,0,.152,.119)],robe,40,.055)
 lathe([(0,.424,-.016,.319,.225,.035),(0,.451,-.015,.312,.223,.033)],trim,40,.055)
 for side in [-1,1]:
  line([(side*.17,1.05,.122),(side*.06,.91,.191),(-side*.11,.748,.16)],[.041,.045,.032],ink,9,.52)
  line([(side*.147,1.05,.14),(side*.04,.91,.21),(-side*.124,.758,.171)],.009,trim)
  line([(side*.19,.726,-.09),(side*.24,.56,-.117),(side*.279,.436,-.121)],.011,gold)
  ball((side*.18,.61,-.146),(.056,.068,.039),leather)
  ball((side*.18,.63,-.183),(.018,.016,.009),trim,8,5)
 belt(.715,.251,.198,.062,leather);belt(.755,.251,.202,.008,trim);belt(.682,.249,.199,.008,gold)
 for s in [-1,1]:
  box((0,.716,.2*s),(.067,.044,.012),gold)
  ball((0,.716,.215*s),(.03,.028,.013),jade,10)
  for j in [-1,1]:ball((j*.133,.717,.173*s),(.012,.012,.012),hi,7,5)
 for i in range(3):belt(1.011+i*.034,.245-i*.012,.219-i*.011,.043,band if i!=1 else robe)
 # Diagonal scabbard, ridged hilt, gold ferrules and jade guard.
 A=vec([-.473,.259,-.28]);B=vec([.414,1.277,-.262]);D=B-A
 def at(t):return A+D*t
 if hero or guard:
  line([at(t) for t in [0,.05,.64,.76]],[.025,.046,.054,.053],ink,12,.58)
  line([at(0),at(.05)],.048,gold,10,.7)
  for t in [.11,.16,.49,.55,.715,.745,.77]:line([at(t),at(t+.015)],.055,trim,12,.68)
  line([at(.76),B],.031,leather,10)
  for i in range(9):
   t=.79+.024*i;line([at(t),at(t+.008)],.034,gold if i%3==0 else red,10)
  Q=at(.774);V=vec([.101,-.088,0])
  line([Q-V,Q,Q+V],[.018,.04,.018],gold)
  ball(Q+(0,0,-.032),(.037,.037,.02),jade)
  ball(B,(.043,.044,.041),gold)
  line([B,B+(.055,-.028,0),B+(.082,-.145,.022),B+(.057,-.212,.045)],[.01,.014,.022,.009],band)
 name=role+'/Head'
 ball((0,1.315,.015),(.33,.315,.299),skin,28,18)
 for s in [-1,1]:
  ball((s*.317,1.283,.012),(.055,.069,.04),skin)
  ball((s*.122,1.3,.292),(.049,.077,.023),'391e25',14)
  ball((s*.122,1.283,.31),(.034,.035,.01),'99451a',12)
  ball((s*.113,1.337,.311),(.016,.018,.009),'fffcef',9)
  line([(s*.048,1.37,.323),(s*.152,1.407,.278),(s*.208,1.41,.241)],[.008,.024,.002],'47291f')
  ball((s*.327,1.232,.024),(.017,.023,.017),hi,9)
 line([(-.042,1.179,.284),(0,1.17,.288),(.045,1.183,.28)],.006,'9a4839')
 if not hero:
  lathe([(0,1.045,.065,.19,.165),(0,1.21,.022,.325,.31),(0,1.272,0,.337,.316)],ink,24)
  line([(-.09,1.239,.322),(0,1.188,.339),(.09,1.239,.322)],.009,gold)
 if role!='Monk':
  ball((0,1.439,-.05),(.373,.33,.356),hair,28,18)
  # Two rows of swept, overlapping clumps with finer individual glints.
  for layer in [0,1]:
   for j in range(22):
    a=(j+layer*.47)*tau/22;back=cos(a);q=u(-.04,.04)
    def lock(r,y,k):return (sin(a+k)*r,y,-cos(a+k)*r-.042)
    end=1.258-.14*back+q+layer*.173
    if back<-.52:end+=.056
    path=[lock(.055,1.732,.81),lock(.247,1.681+layer*.028,.47),lock(.35,1.528+layer*.045,.21),lock(.339+.025*layer,(end+1.5)/2,.04),lock(.301+layer*.11,end,-.084)]
    col=tint(hair,u(.62,1.03) if not layer else u(.94,1.14))
    line(path,[.031,.093,.087,.069,.002],col,10,.88)
    if j%2==0:
     off=vec([sin(a)*.073,.014,-cos(a)*.073])
     line([vec(v)+off*(.4 if k==0 or k==3 else 1) for k,v in enumerate(path[1:])],[.001,.012,.009,.001],lit,5)
  if not hat:
   ball((0,1.75,-.105),(.112,.076,.114),band,16)
   ball((0,1.852,-.141),(.148,.119,.149),hair,20)
   line([(-.235,1.802,-.132),(.208,1.845,-.131)],.014,gold)
   ball((-.235,1.802,-.132),(.026,.027,.027),jade)
   for j in range(6):
    a=j*tau/6
    line([(.08*sin(a),1.818,-.128+.08*cos(a)),(.09*sin(a),1.922,-.132+.09*cos(a)),(.06*sin(a),1.957,-.145+.06*cos(a))],[.036,.046,.013],tint(hair,u(.8,1.12)))
 if hat:
  lathe([(0,1.442,0,.584,.562),(0,1.48,0,.563,.552),(0,1.74,0,.136,.13),(0,1.79,0,.003,.003)],'9b6030',48,.018)
  belt(1.453,.59,.571,.014,'d39444')
  for j in range(24):
   a=j*tau/24;line([(cos(a)*.571,1.476,sin(a)*.56),(cos(a)*.12,1.754,sin(a)*.116)],.007,'d8a957',5)
  belt(1.744,.15,.148,.026,band)
 if role=='Monk':
  for j in range(16):
   t=j*tau/16;ball((.284*sin(t),1-.11*cos(t),.23*cos(t)),(.054,)*3,leather,8,5)
 name=role+'/Tail'
 for i in range(2):
  path=[(-.106,1.064,-.194),(-.267,.966,-.269),(-.398,.934-i*.077,-.37),(-.538,.949-i*.076,-.382),(-.681+i*.094,1.01-i*.2,-.51)]
  line(path,[.042,.081,.072,.059,.026],band,8,.38)
  line([vec(p)+(0,.043,-.016) for p in path],[.002,.009,.008,.005,.002],gold)
 for s in [-1,1]:
  side='L' if s<0 else 'R'
  name=role+'/Leg'+side
  x=.127*s
  line([(x,.58,0),(x,.36,.035),(x,.209,0)],[.114,.124,.082],'342938',12)
  line([(x,.302,.01),(x,.123,0),(x,.043,.015)],[.095,.084,.091],leather,12)
  for y in [.277,.244,.134]:line([(x,y-.009,.01),(x,y+.009,.01)],.098,trim if y>.26 else robe,12)
  ball((x,.085,.066),(.101,.084,.166),leather)
  ball((x,.042,.072),(.109,.038,.17),ink)
  name=role+'/Arm'+side
  x=.32*s
  line([(.227*s,.98,0),(.29*s,.86,.006),(x,.743,.015)],[.106,.132,.112],coat,14)
  ball((.254*s,.977,0),(.119,.082,.131),ink)
  line([(.259*s,.931,0),(.268*s,.953,0)],.134,trim,14)
  line([(x,.772,.018),(x,.592,.082)],[.094,.073],leather,12)
  for y in [.743,.713,.631]:line([(x,y-.009,.023+(.74-y)*.32),(x,y+.009,.023+(.74-y)*.32)],.096 if y>.68 else .08,trim if y!=.713 else red,12)
  ball((x,.564,.094),(.083,.086,.088),skin)
  if s==1:
   name=role+'/Blade'
   line([(.32,.534,-.12),(.32,.593,.237)],.026,leather,10)
   line([(.32,.606,.215),(.321,.61,.252)],.092,gold,12)
   line([(.32,.609,.242),(.354,.661,.836),(.366,.83,1.14)],[.069,.06,.001],'cdedf2',4,.32)
   line([(.32,.551,.246),(.354,.61,.83),(.366,.83,1.14)],[.012,.009,.001],'f9ffff',6)

rng.seed(178)
name='Ridge'
# Low, irregular grass banks soften the boundary between the trail and the distant ink landscape.
rings=[]
for y,r in [(-.4,1),(0,.99),(.34,.87),(.69,.57),(.9,.26),(1,.001)]:
 rings.append([(cos(a)*r*(1+.07*cos(7*a)),y+u(-.075,.075),sin(a)*r*(1+.05*sin(5*a))) for a in [j*tau/18 for j in range(18)]])
surface(rings,18,'758336')
for i in range(86):
 a=i*tau/19;r=u(.23,.89)
 ball((cos(a)*r,.96-r*r,sin(a)*r),(.154,.138,.158),rng.choice(['71862e','768832','7d9a36','5e7631','586d2a']),7,4)
name='Stone'
for i in range(3):
 x=u(-.32,.35);z=u(-.29,.28)
 ring=[]
 for j in range(9):
  a=tau*j/9;ring.append((cos(a)*u(.23,.45),sin(a)*u(.27,.43)))
 rings=[]
 height=u(.24,.58)
 for y,r in [(-.09,.88),(.09,1),(height-.08,.82),(height,.56),(height+.034,.001)]:
  rings.append([(x+dx*r,y+u(-.024,.024),z+dz*r) for dx,dz in ring])
 surface(rings,9,rng.choice(['938770','7f8265','89836d']))
for style in ['Pine','Maple','Plum','Fir']:
 name=style
 line([(0,-.4,0),(.21,.6,.1),(-.12,1.65,0),(.27,2.6,-.1),(.21,3.73,.14),(.47,4.34,.23)],[.52,.337,.237,.16,.1,.03],'634235',12)
 for j in range(8):
  a=j*tau/8
  line([(0,.65,.02),(.34*cos(a),.17,.34*sin(a)),(.93*cos(a),-.03,.93*sin(a))],[.17,.154,.016],'553f30',7)
 for j in range(12):
  a=j*2.41;y=1.49+j*.237;r=1.75-j*.122 if style=='Fir' else u(1.32,2.53)*(1-(j/14)**3)
  tip=vec([r*cos(a),y+.89,r*sin(a)])
  root=vec([0,y,0]);mid=(tip+root)*.5
  line([root,mid+(.13,-.16,.16),tip+(-.17,-.21,0),tip],[.153,.117,.062,.028],'563927',8)
  for k in range(3):
   center=tip+vec([u(-.65,.65),u(-.13,.45),u(-.65,.65)])
   color=rng.choice({'Pine':['5c802b','799738','335928','4e7721','93ad2e'],'Maple':['b54b21','d46f26','d18a21'],'Plum':['c55a63','ed99a2','db7b86'],'Fir':['4a6756','576a51','b4c4bc']}[style])
   rad=u(.71,1.27)*(1 if style!='Fir' else .78)
   ball(center,(rad,.50*rad,rad*.83),tint(color,.83),10,6)
   for _ in range(25):
    t=u(0,tau);y1=u(-.77,1);f=rad*sqrt(1-y1*y1)
    o=center+vec([f*cos(t),y1*.5*rad,f*sin(t)*.84]);sc=u(.046,.15)
    vv=vec([sc*cos(t),sc*u(.24,1.36),sc*sin(t)]);ww=vec([sc*sin(t),sc*u(-.24,.24),-sc*cos(t)])
    build([o-ww,o+vv,o+ww,o-vv],[tint(color,k*(1+.28*y1)) for k in [1.05,1.39,.94,.57]],[(0,1,2),(0,2,3)])
for style in ['Grass','GoldGrass','Frostgrass','Bloom']:
 name=style
 col={'Grass':'80a82e','GoldGrass':'c4a455','Frostgrass':'b0cbbc','Bloom':'608e2d'}[style]
 for j in range(19 if style!='Bloom' else 4):
  a=u(0,tau);x=u(-.29,.29);z=u(-.28,.28);w=u(.022,.044);h=u(.225,.456);lean=u(.1,.33)
  pts=[];colors=[]
  for t in [0,.47,.82,1]:
   q=vec([x+cos(a)*lean*t*t+.13*t*t,h*t-.026,z+sin(a)*lean*t*t])
   for d in [-1,1]:
    pts.append(q+vec([cos(a+.93),0,sin(a+.93)])*d*w*(1-t*t))
    colors.append(tint(col,.41+1.03*t))
  build(pts,colors,[(0,2,1),(1,2,3),(2,4,3),(3,4,5),(4,6,5)])
 if style=='Bloom':
  for k in range(2):
   x=u(-.24,.24);z=u(-.21,.21);h=u(.24,.47)
   line([(x,0,z),(x+.04,h,z)],.009,'698d33',4)
   for i in range(5):
    a=i*tau/5
    ball((x+.04+.044*cos(a),h,z+.044*sin(a)),(.035,.021,.034),'fff9da',6,4)
   ball((x+.04,h+.01,z),(.027,.024,.028),'ffaf13',7,4)
name='Panel'
box((0,3,0),(1.008,3.11,.104),'b77945')
for x in [-.941,.941]:
 box((x,2.99,0),(.073,3.12,.179),'622f1e')
 for y in [.43,3.93,5.51]:box((x,y,0),(.081,.048,.196),'cc8e49')
for y in [.24,.96,3.62,4.21,5.42]:box((0,y,0),(1.002,.11,.14),'572823')
for i in range(-4,5):box((.2*i,.57,-.119),(.085,.279,.038),'8b4e2a')
box((0,2.31,-.117),(.73,1.05,.068),'ffbe62')
for i in range(-3,4):box((i*.244,2.31,-.2),(.022,1.074,.028),'582c1a')
for i in range(-4,5):box((0,2.31+.259*i,-.2),(.73,.022,.028),'582c1a')
name='Shelf'
box((0,.99,0),(.84,1,.21),'633120')
for j in range(4):
 for i in range(8):
  y=.14+j*.47
  box((-.71+.194*i,y+.157,-.255),(.081,u(.104,.192),.134),rng.choice(['955638','60747a','a5774f','705742','b99363']))
  box((-.71+.194*i,y+.219,-.395),(.073,.019,.009),'d3b07a')
 box((0,.043+j*.47,-.101),(.875,.045,.357),'48251e')
name='Stool'
for x in [-.192,.192]:
 for z in [-.19,.19]:box((x,.179,z),(.038,.18,.037),'623625')
box((0,.393,0),(.265,.062,.265),'a55c38')
name='Vase'
lathe([(0,.008,0,.15,.15),(0,.055,0,.17,.17),(0,.284,0,.22,.22),(0,.421,0,.123,.123),(0,.456,0,.075,.075),(0,.534,0,.089,.089)],'34837c',12)
belt(.53,.098,.098,.012,'dfa954')
belt(.278,.225,.225,.009,'f4cb87')
name="Bench"
box((0,.53,0),(1,.081,.438),"82402a")
for x in [-.81,.81]:
 for z in [-.31,.31]:box((x,.27,z),(.07,.261,.071),"542f22")
name="Lamp"
box((0,.58,0),(.062,.59,.061),"573124")
ball((0,1.39,0),(.17,.284,.17),"ff571a")
for y in [1.13,1.65]:box((0,y,0),(.129,.038,.121),"fbb041")
name='Wall'
for i in range(4):
 for j in range(4):
  box((j*.51-.76+(i%2)*.097,.123+i*.239,0),(.25,.116,u(.176,.212)),rng.choice(['887b6e','716c59','968e81','7a795e']))
box((.041,.99,0),(1.06,.056,.25),'4c5543')
name='House'
box((0,.09,0),(2.49,.12,1.93),'807563')
box((0,1.52,0),(2.19,1.38,1.63),'e2c38d')
for s in [-1,1]:
 for x in [-2.19,-.84,.84,2.19]:
  box((x,1.56,1.72*s),(.102,1.47,.11),'782f1f')
  box((x,.264,1.72*s),(.14,.127,.14),'978676')
 for x in [-1.52,0,1.52]:
  box((x,1.46,1.65*s),(.545,.77,.056),'4f2923')
  box((x,1.60,1.73*s),(.474,.524,.043),'edb25b')
  for j in range(-3,4):box((x+j*.132,1.61,1.79*s),(.017,.548,.019),'4b3126')
  for j in [-1,0,1]:box((x,1.60+j*.312,1.79*s),(.483,.018,.026),'49261b')
 for x in [-1.98,1.98]:
  ball((x,2.31,2.07*s),(.217,.32,.217),'e73716',14)
  for y in [2.05,2.57]:line([(x,y-.03,2.07*s),(x,y+.03,2.07*s)],.149,'ffbf52')
  line([(x,1.814,2.07*s),(x,2.09,2.07*s)],.03,'d33220')
 for y in [.46,2.59,2.86]:box((0,y,1.69*s),(2.39,.074,.11),'6e3324')
 for i in range(-20,21):
  x=i*.143;path=[(x,2.75+1.57*(1-t)**2+.56*(x/2.86)**6*t*t,2.452*s*t) for t in [0,.26,.50,.78,1]]
  line(path,.106,'344451' if i%2 else '49545c',8)
  ball(path[-1],(.103,.103,.092),'ab8345' if i%4==0 else '38434b',8,5)
line([(-3,4.71,0),(-2.75,4.44,0),(0,4.402,0),(2.75,4.44,0),(3,4.71,0)],.139,'494953',12)
name='Ice'
for j in range(8):
 a=j*tau/8;r=0 if j==0 else .42;h=2.44 if not j else u(1.12,2.1)
 x,z=r*cos(a),r*sin(a)
 rings=[]
 for rr,yy,w in [(1,-.1,.23),(1.22,.44*h,.252),(1.3,h*.68,.256),(1.56,h,.002)]:
  rings.append([(x*rr+w*cos(k*tau/6),yy,z*rr+w*sin(k*tau/6)) for k in range(6)])
 for side in range(6):
  for j in range(3):
   a=side;b=(side+1)%6
   points=[rings[j][a],rings[j+1][a],rings[j+1][b],rings[j][b]]
   palette=['084b9d','118ecd','5bdcfe','eeffff']
   build(points,[tint(palette[q],1-.24*(side%3)) for q in [j,j+1,j+1,j]],[(0,1,2),(0,2,3)])
 for k in range(3):
  b=k*tau/3
  line([(x+.22*cos(b),0,z+.22*sin(b)),(x*1.3+.256*cos(b),h*.68,z*1.3+.256*sin(b)),(x*1.56,h,z*1.56)],[.007,.019,.008],'ecffff',4)
with (out/'Martial.bytes').open('wb') as f:
 f.write(b'GHM1'+struct.pack('<I',len(M)))
 for key,(verts,c,faces) in M.items():
  v=np.array(verts,dtype='<f4');idx=np.array(faces,dtype='<u4')
  normal=np.zeros_like(v);a,b,d=v[idx[:,0]],v[idx[:,1]],v[idx[:,2]]
  face=np.cross(b-a,d-a)
  for k in range(3):np.add.at(normal,idx[:,k],face)
  normal/=np.maximum(.00000001,np.linalg.norm(normal,axis=1,keepdims=True))
  f.write(key.encode().ljust(32,b'\0'));f.write(struct.pack('<II',len(v),idx.size))
  f.write(v.tobytes());f.write(normal.tobytes());f.write(np.array([(*cc,255) for cc in c],dtype='uint8').tobytes());f.write(idx.tobytes())
print(len(M),'meshes,',sum(len(x[2]) for x in M.values()),'triangles')

"""강호행 M5. 저장소 루트에서 blender -b -t 2 -P art-src/blender/gangho_m5.py"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools' / 'blender'))
from gangho_kit import Model, look, done

def hip(m, r, z, rise, mat='tile', ridge=True):
    # 귀를 들어 올리고 가운데의 처마선을 낮춘다.
    def course(s, h, lift):
        return [(u*s, v*s, z+h+lift*abs(u*v)) for u,v in
                [(-1,-1),(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0)]]
    lift = min(r*.18, rise*.38)
    m.loft(mat, [course(r*.82,0,lift*.65), course(r,.55,lift),
                 course(r,1.18,lift), course(r*.52,rise*.42+.55,lift*.22),
                 course(r*.1,rise,0)])
    if ridge:
        for x in (-1,1):
            for y in (-1,1):
                a = (x*r*.98, y*r*.98, z+1.18+lift)
                b = (x*r*.52, y*r*.52, z+rise*.42+.55+lift*.22)
                m.bar(mat,a,b,.85)
                m.bar(mat,b,(0,0,z+rise),.85)

def gable(m, w, depth, z, rise, mat='tile'):
    # 지붕은 좌우로 휘어진 단면을 잇고 용마루를 한 겹 올린다.
    def profile(u):
        a=z+abs(u)**3*rise*.24
        e=depth
        return [(u*w,y*e,a+h) for y,h in [
            (-1,0),(-1,.85),(-.5,rise*.39),(0,rise),(.5,rise*.39),(1,.85),
            (1,0),(.5,rise*.39-.92),(0,rise-1.3),(-.5,rise*.39-.92)]]
    steps=[-1,-.85,-.55,0,.55,.85,1]
    m.loft(mat,[profile(u) for u in steps])
    for a,b in zip(steps,steps[1:]):
        m.bar(mat,profile(a)[3],profile(b)[3],1.3,1.05)
    for u in (-.84,-.56,-.28,0,.28,.56,.84):
        row=profile(u)
        for i in (1,2):
            m.bar(mat,row[i],row[i+1],.65)

def gate():
    m=Model('lm_paifang')
    for x in (-42,-21,21,42):
        h=56 if abs(x)==21 else 44
        m.lathe('stone',(x,0),[(3.5,0),(3.5,2),(3,2.5),(3,5),(3.4,5.3),(3.4,6)],4)
        m.cyl('wood_red',(x,0),2.25,6,h,8)
        for z in (7,h-4,h-1):
            m.cyl('gold',(x,0),2.5,z,z+.85,8)
        m.box('wood_red',(x-3,-4,h),(x+3,4,h+3))
    for x,w,z,r in [(0,24,59,13),(-33,14.8,47,11),(33,14.8,47,11)]:
        with m.at((x,0,0)):
            for a in (z-14,z-3):
                m.box('wood_red',(-w+.8,-2.7,a),(w-.8,2.7,a+3.8))
                m.box('gold',(-w+.7,-3,a+.6),(w-.7,-2.4,a+1.35))
            for side in (-1,1):
                m.bar('wood_red',(side*(w-4),0,z-11),(side*(w-10),0,z-2),2)
                m.box('wood_red',(side*w*.5-1.6,-4,z),(side*w*.5+1.6,4,z+2))
            gable(m,w,7.55,z+1, r*.92)
    m.box('gold',(-15.6,-3.65,46),(15.6,-2.6,57.2))
    m.box('wood_black',(-15,-4,46.6),(15,-3.4,56.6))
    m.save(lim=((-48,48),(-8,8),(0,78)),tris=2500)

def pavilion():
    m=Model('lm_pavilion')
    m.lathe('stone',(0,0),[(17,0),(17,1),(16.5,1.4),(16.5,2.2),(17,2.3),(17,3)],4)
    for i in range(2):
        m.box('stone',(-5.5,-20+i*1.6,0),(5.5,-18.1+i*1.6,i+1))
    for i in range(4):
        with m.at(rz=90*i):
            m.cyl('wood_red',(13,-13),1.5,3,26)
            m.cyl('stone',(13,-13),2,3,4.5)
            m.cyl('gold',(13,-13),1.75,23,24)
            m.box('wood_red',(-15,-14.8,25),(15,-11.2,28))
            m.box('gold',(-14.7,-15.1,26),(14.7,-14.3,26.8))
            for side in (-1,1):
                m.bar('wood_red',(side*13,-13,20),(side*8,-13,25.5),1.3)
                m.box('wood_red',(side*13-2,-16,28),(side*13+2,-10,30))
            for a,b in ([(-13,-5),(5,13)] if i==0 else [(-13,13)]):
                for z in (4.7,8.4):
                    m.box('wood_red',(a,-13.6,z),(b,-12.4,z+1))
                for j in range(a+2,b,3):
                    m.cyl('wood_red',(j,-13),.5,3,8.6,4)
    hip(m,19.6,29,15)
    m.lathe('metal',(0,0),[(2.1,43),(2.1,44),(1,44.6),(1.5,46),(.8,47),(0,48)])
    m.save(lim=((-20,20),(-20,20),(0,48)),tris=2500)

def pagoda():
    m=Model('lm_pagoda')
    m.lathe('stone',(0,0),[(12,0),(12,1.5),(10,2),(10,3),(11,3.2),(11,4)],4)
    z=4
    for i in range(5):
        r=8-i*.875
        h=13-i
        m.cyl('brick',(0,0),r,z,z+h-3,4)
        m.cyl('stone',(0,0),r+.4,z,z+.85,4)
        for side in range(4):
            with m.at(rz=90*side):
                base=z+(.9 if not i else 1.6)
                m.box('stone',(-1.95,-r-.35,base),(1.95,-r+.2,z+h-4))
                m.box('stone_dark',(-1.32,-r-.64,base+.12),(1.32,-r-.18,z+h-4.6))
        hip(m,r+2.5,z+h-4.2,4.2)
        z+=h
    m.lathe('metal',(0,0),[(2,58),(2,60),(1.2,61),(1.2,65),(0,68)])
    for z in (61,63,65):
        m.lathe('metal',(0,0),[(1,z-.8),(1.9,z),(1,z+.8)])
    m.save(lim=((-13,13),(-13,13),(0,76)),tris=2500)

def stele():
    m=Model('lm_stele')
    m.box('stone',(-5,-4,0),(5,4,2))
    m.box('stone',(-4.5,-3,2),(4.5,3,4))
    m.box('stone_dark',(-3.5,-1,4),(3.5,1,22))
    m.box('stone',(-4.5,-1.5,22),(4.5,1.5,23.3))
    with m.at(rz=90):
        m.prism('stone',[(-4.1,23),(4.1,23),(4,24.6),(3,26.4),(1.5,27.5),(0,28),(-1.5,27.5),(-3,26.4),(-4,24.6)],-1.24,1.24)
    m.save(lim=((-6,6),(-5,5),(0,28)),tris=500)

def lantern():
    m=Model('lm_lantern')
    m.lathe('stone',(0,0),[(4,0),(4,1.2),(3,2),(1.5,2.8),(1.5,10),(3,11.3),(3,12)])
    m.cyl('lantern',(0,0),2,12,16.5,4)
    for x in (-2,2):
        for y in (-2,2):
            m.box('stone',(x-.46,y-.46,12),(x+.46,y+.46,16.6))
    hip(m,4.5,16.45,3.55,'stone',False)
    m.lathe('stone',(0,0),[(.65,19.5),(1.1,20.8),(0,22)])
    m.lamp(0,0,14)
    m.save(lim=((-5,5),(-5,5),(0,22)),tris=500)

def censer():
    m=Model('lm_censer')
    m.cyl('stone',(0,0),9,0,3)
    for i in range(3):
        with m.at(rz=i*120):
            m.bar('metal',(0,-5.7,3),(0,-4,10),2.4)
            m.cyl('metal',(0,-5),1.86,7,10,6)
    m.lathe('metal',(0,0),[(4,8),(6.6,10),(7.5,13),(6.6,17),(7.4,17.5),(7.4,19),(5.4,19),(5.4,16)])
    m.cyl('stone_dark',(0,0),5.65,16,18.2)
    for s in (-1,1):
        m.box('metal',(s*8.3,-1.2,17),(s*9.8,1.2,23))
        for z in (17.6,22):
            m.box('metal',(s*6,-.9,z),(s*9,.9,z+1.2))
        for y in (-4,4):
            m.cyl('metal',(s*4,y),.6,18,28,6)
    hip(m,8,27,6,'metal')
    m.lathe('gold',(0,0),[(1.4,32),(1.4,33.5),(.8,34),(1,35),(0,36)])
    m.lamp(0,0,21)
    m.save(lim=((-10,10),(-10,10),(0,36)),tris=900)

def well():
    m=Model('lm_well')
    m.lathe('stone_rough',(0,0),[(4,0),(6,0),(6,4),(6.5,4.2),(6.5,5),(4,5)],12,ring=True)
    m.cyl('stone_dark',(0,0),4.3,0,1,12)
    for x in (-7,7):
        m.box('wood_dark',(x-.9,-.9,0),(x+.9,.9,18.5))
    m.box('wood_dark',(-8,-1.25,16),(8,1.25,18.5))
    gable(m,9,7,18,4,'thatch')
    m.cyl('rope',(0,0),.32,1,17,6)
    m.lathe('plank',(0,-5),[(1.15,5),(1.65,8),(1.1,8),(.71,5.5)])
    m.save(lim=((-10,10),(-10,10),(0,24)),tris=700)

for make in (gate,pavilion,pagoda,stele,lantern,censer,well):
    make()
look(person=16)
done(pack='gangho_m5')

"""Validate both loaders' shared binary format and all exported map references."""
import json,struct,math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
assets=root/'Assets'/'Resources'
meshes=set()
triangles=0
with (assets/'Martial.bytes').open('rb') as f:
 assert f.read(4)==b'GHM1'
 for _ in range(struct.unpack('<I',f.read(4))[0]):
  key=f.read(32).rstrip(b'\0').decode()
  assert key not in meshes
  meshes.add(key)
  n,l=struct.unpack('<II',f.read(8))
  assert 0<n<65536 and l>0 and l%3==0
  triangles+=l//3
  assert all(math.isfinite(v[0]) for v in struct.iter_unpack('<f',f.read(24*n)))
  assert len(f.read(4*n))==4*n
  assert max(struct.unpack('<%dI'%l,f.read(l*4)))<n
 assert not f.read(1)
for role in ['Hero','Guard','Rogue','Monk']:
 for limb in ['Torso','Head','ArmL','ArmR','LegL','LegR','Blade','Tail']:
  assert role+'/'+limb in meshes
assert {'Ice','Frostgrass','GoldGrass','Grass','Bloom'}<=meshes
maps=json.loads((assets/'World.json').read_text())['maps']
assert len(maps)==len(set(m['id'] for m in maps))==78
for m in maps:
 assert len(m['tiles'])==len(m['solids'])==m['w']*m['h']
 assert 0 in m['solids'] and len(m.get('grass',[]))%5==0
 for obj in m['items']:
  assert obj['key'] in meshes,(m['id'],obj['key'])
  assert obj['s']>0 and all(math.isfinite(obj[k]) for k in ['x','z','ry','s'])
for file,reference in [('Assets/Scripts/Journey.cs','Assets/Scenes/Cheongpung.unity'),('Assets/Scenes/Cheongpung.unity','ProjectSettings/EditorBuildSettings.asset')]:
 guid=(root/(file+'.meta')).read_text().split('guid: ')[1].splitlines()[0]
 assert guid in (root/reference).read_text()
print(len(maps),'maps,',sum(m['room'] for m in maps),'rooms,',len(meshes),'meshes,',triangles,'triangles. OK')

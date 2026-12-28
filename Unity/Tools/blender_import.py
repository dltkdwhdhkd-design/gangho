"""blender -b --factory-startup --python Tools/blender_import.py -- /path/to/models.blend
Open an editable copy of all original pieces, including the character pivot structure.
"""
import bpy, struct, sys
from pathlib import Path
from mathutils import Vector
from array import array
source=Path(__file__).resolve().parents[1]/'Assets'/'Resources'/'Martial.bytes'
target=Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
mat=bpy.data.materials.new('Paint')
mat.use_nodes=True
paint=mat.node_tree.nodes.new('ShaderNodeVertexColor')
paint.layer_name='Color'
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.65
mat.node_tree.links.new(paint.outputs['Color'],shader.inputs['Base Color'])
rigs={}
origins={'LegL':(-.128,.556,0),'LegR':(.128,.556,0),'Head':(0,1.08,0),'Tail':(-.12,1.04,-.21),'ArmL':(-.226,.969,0),'ArmR':(.226,.969,0),'Blade':(.226,.969,0)}
def xyz(v):return Vector((v[0],v[2],v[1]))
def new(n,data=None):
 o=bpy.data.objects.new(n,data);scene.collection.objects.link(o);return o
def empty(n,x):
 o=new(n);o.empty_display_size=.17;o.location.x=x;return o
with source.open('rb') as f:
 assert f.read(4)==b'GHM1'
 for _ in range(struct.unpack('<I',f.read(4))[0]):
  name=f.read(32).rstrip(b'\0').decode()
  n,l=struct.unpack('<II',f.read(8))
  points=list(struct.iter_unpack('<fff',f.read(12*n)))
  normals=list(struct.iter_unpack('<fff',f.read(12*n)))
  rgba=f.read(4*n);faces=[(i,k,j) for i,j,k in struct.iter_unpack('<III',f.read(l*4))]
  rig,_,part=name.partition('/')
  mesh=bpy.data.meshes.new(name)
  pivot=xyz(origins.get(part,(0,0,0)))
  mesh.from_pydata([xyz(v)-pivot for v in points],[],faces)
  mesh.update();assert not mesh.validate(verbose=True),name
  color=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
  color.data.foreach_set('color_srgb',array('f',(x/255 for x in rgba)))
  for polygon in mesh.polygons:polygon.use_smooth=True
  mesh.normals_split_custom_set_from_vertices([xyz(v) for v in normals])
  obj=new(name,mesh);mesh.materials.append(mat)
  if part:
   if rig not in rigs:rigs[rig]=empty(rig,len(rigs)*2.25)
   obj.parent=rigs[rig];obj.location=pivot
   if part=='Blade':obj.parent=bpy.data.objects[rig+'/ArmR'];obj.location=(0,0,0)
  else:
   j=len([ob for ob in scene.objects if ob.type=='MESH' and '/' not in ob.name])-1
   obj.location=((j%5-2)*9,10+j//5*9,0)
main=rigs['Hero']
bpy.context.view_layer.objects.active=main;main.select_set(True)
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  area.spaces.active.shading.color_type='VERTEX'
  area.spaces.active.region_3d.view_distance=6
  area.spaces.active.region_3d.view_location=Vector((3,0,1))
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
print('Saved',len(bpy.data.meshes),'editable meshes')

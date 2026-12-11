import bpy as b,os
for n in ['meadow','ryokan','hanok']:
 b.ops.wm.open_mainfile(filepath=os.path.abspath(n+'.blend'))
 import bmesh
 me=b.data.objects[n].data
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.00001);bm.to_mesh(me);bm.free()
 b.ops.export_scene.gltf(filepath=os.path.abspath(n+'.glb'),export_format='GLB',export_normals=False,export_texcoords=False,export_cameras=True,export_lights=True,export_yup=True,export_animations=False)

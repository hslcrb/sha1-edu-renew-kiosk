"""Run from the repository root: blender -b -P scripts/blender/night-train.py
The three winter dioramas share these distant mountains, bridge and moving train.
Dimensions and origins match winter.py. Keep train geometry in a separate node.
"""
import bpy as b, bmesh, random
from math import cos, sin, pi
from pathlib import Path

b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
random.seed(1217)
palette = {
    0: (.68,.81,1), 1: (.01,.07,.06), 2: (.14,.04,.025), 3: (.018,.032,.065),
    6: (1,.48,.12), 7: (1,.09,.015), 8: (1,.8,.4), 9: (.42,.024,.03),
    12: (.075,.12,.2), 13: (.19,.25,.35), 14: (.32,.36,.5), 15: (.44,.48,.63)
}
materials = []
for key, col in palette.items():
    mat = b.data.materials.new(str(key))
    mat.diffuse_color = (*col,1)
    materials.append(mat)
verts, faces, ids = [], [], []

def poly(material,*points):
    faces.append(tuple(range(len(verts),len(verts)+len(points))))
    verts.extend(points)
    ids.append(list(palette).index(material))

def cube(m,x,y,z,w,d,h):
    p = [(x+i*w/2,y+j*d/2,z+k*h/2) for k in [-1,1]
         for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    for f in [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]:
        poly(m,*(p[i] for i in f))

def barrel(m,x,y,z,r,length,axis=0):
    def ring(t):
        return [(x+t,y+u,z+v) if axis==0 else (x+u,y+t,z+v) if axis==1 else (x+u,y+v,z+t)
                for i in range(12) for u,v in [(r*cos(i*pi/6),r*sin(i*pi/6))]]
    a, c = ring(-length/2),ring(length/2)
    poly(m,*a)
    poly(m,*reversed(c))
    for i in range(12):
        poly(m,a[i-1],c[i-1],c[i],a[i])

def mesh(name):
    me = b.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    for mat in materials: me.materials.append(mat)
    me.polygons.foreach_set('material_index',ids)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
    bm.to_mesh(me)
    bm.free()
    me.update()
    obj=b.data.objects.new(name,me)
    scene.collection.objects.link(obj)
    verts.clear()
    faces.clear()
    ids.clear()

# Three distinct depth layers. Points are irregular, lit ridges fold toward the lens.
for layer in range(3):
    y = 23 + layer*9
    last = None
    for i in range(-110,111):
        x = i*.58
        z = 5.3+2.25*layer+(.85+.4*layer)*sin(x*.27+layer*3)+.52*cos(.91*x)+.24*sin(2.8*x)+random.uniform(-.29,.29)
        row = [(x,y,z),(x+.65,y-random.uniform(.5,2),z-random.uniform(.3,1.7)),(x+.8,y-2.5,-3)]
        if last:
            for j in [0,1]:
                m=13+layer if j==0 and layer>0 else 12+layer
                poly(m,last[j],last[j+1],row[j])
                poly(m,row[j+1],row[j],last[j+1])
        last=row

# Repeating stone arches. The track is slightly behind the existing pines.
for x in range(-32,33,4):
    cube(12,x,13,.4,.67,1.1,4.8)
    cube(3,x,13,2.43,.92,1.2,.22)
    for j in range(10):
        a,c=[(x+2-1.71*cos(k*pi/10),1.09+sin(k*pi/10)*1.52) for k in [j,j+1]]
        for y in [12.49,13.51]:
            poly(12,(a[0],y,a[1]),(c[0],y,c[1]),(c[0],y,2.75),(a[0],y,2.75))
        poly(3,(a[0],12.49,a[1]),(c[0],12.49,c[1]),(c[0],13.51,c[1]),(a[0],13.51,a[1]))
    cube(2,x,12.49,3.12,.048,.05,.58)
    cube(6,x,12.49,3.44,.12,.12,.17)
    cube(3,x,12.49,3.55,.18,.18,.06)
cube(3,0,13,2.77,68,1.27,.17)
cube(0,0,13,2.86,68,1.28,.05)
cube(2,0,12.49,3.06,68,.04,.042)
mesh('Pass')

# Night express travelling along X. Windows are individual lit panes.
for car in range(4):
    x=-3.44*car
    cube(3,x,13,3.22,3.44,.85,.17)
    for dx in [-1.21,-.75,.74,1.17]:
        barrel(3,x+dx,13,3.08,.2,.85,1)
        barrel(2,x+dx,12.56,3.08,.105,.03,1)
    if car:
        cube(9,x,13,3.78,3.26,.91,1)
        cube(0,x,13,4.31,3.36,1.03,.1)
        cube(6,x,12.54,3.46,3.26,.014,.027)
        for j in range(7):
            cube(6 if j%4 else 8,x-1.32+.44*j,12.53,3.93,.32,.02,.46)
    else:
        cube(9,-1,13,3.9,1.12,.92,1.32)
        cube(0,-1,13,4.57,1.34,1.07,.09)
        cube(8,-1,12.52,4.1,.65,.05,.51)
        barrel(3,.5,13,3.75,.42,2.1)
        for dx in [0,.69,1.41]: barrel(9,dx,13,3.75,.44,.075)
        barrel(3,1.16,13,4.36,.15,.6,2)
        barrel(3,1.16,13,4.62,.22,.12,2)
        barrel(8,1.59,13,3.8,.16,.18)
        cube(9,1.54,13,3.26,.36,.96,.21)
mesh('Express')
scene.render.fps=24
scene.frame_end=576
obj=b.data.objects['Express']
for frame,x in [(1,-28),(576,39)]:
    obj.location.x=x
    obj.keyframe_insert(data_path='location',frame=frame)
scene.frame_set(1)
root=Path.cwd()
b.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/night-train.blend'),compress=True)
obj.animation_data_clear()
obj.location.x=0
b.ops.export_scene.gltf(filepath=str(root/'site/assets/winter/night-train.glb'),export_format='GLB',
    export_normals=False,export_texcoords=False,export_yup=True,export_animations=False)

"""Build from the repository root with Blender 4.3: blender -b -P scripts/blender/new-year.py
Metres, Z up. Only fixed architecture is exported as triangles. The browser
reads the sparks and motion samples from the same animated Blender scene.
"""
import json
import random
from math import cos, sin, pi, exp, sqrt, atan2
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
root = Path.cwd()
web = root / 'site/assets/winter'
rng = random.Random(2027)
rand = rng.uniform
scene.frame_start, scene.frame_end = 1, 576
scene.render.fps = fps = 24
scene.render.engine = 'CYCLES'
scene.cycles.samples = 6
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 3
scene.render.resolution_x, scene.render.resolution_y = 1600, 900
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Midnight')
scene.world.color = (.006, .015, .084)
scene.view_settings.view_transform = 'AgX'
scene.use_nodes = True
tree = scene.node_tree
glare = tree.nodes.new('CompositorNodeGlare')
glare.glare_type = 'FOG_GLOW'
glare.quality = 'HIGH'
glare.size = 7
tree.links.new(tree.nodes.get('Render Layers').outputs[0], glare.inputs[0])
tree.links.new(glare.outputs[0], tree.nodes.get('Composite').inputs[0])

def group(name):
    g = bpy.data.collections.new(name)
    scene.collection.children.link(g)
    return g

town = group('01   Water gate and valley')
shells = group('02   Chrysanthemums, rings and willows')
flights = group('03   Comets and launches')
stage = group('04   Water, sky and lights')
colors = [
    (.61,.77,1), (.016,.055,.08), (.19,.04,.025), (.018,.026,.07), # snow, pine, wood, roof
    (.62,.093,.042), (.16,.2,.31), (1,.34,.05), (1,.078,.02), (1,.68,.19),
    (.025,.29,.24), (.36,.38,.46), (.72,.35,.085),
    (.045,.086,.21), (.09,.16,.34), (.19,.24,.48), (.38,.32,.49), # ridges
    (.92,.17,.31), (.37,.55,1), (.12,.81,1), (1,.46,.075), (.89,.52,1), (1,.86,.54),
]
materials = []
for i, rgb in enumerate(colors):
    mat = bpy.data.materials.new(str(i))
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    if i in (6,7,8) or i >= 16:
        shader.inputs['Emission Color'].default_value = (*rgb, 1)
        shader.inputs['Emission Strength'].default_value = 14 if i >= 16 else 3
    materials.append(mat)

verts, faces, labels, lights = [], [], [], []

def face(m, *points):
    faces.append(tuple(range(len(verts), len(verts)+len(points))))
    verts.extend(points)
    labels.append(m)

def finish(name, collection=town):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    for m in materials:
        mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index', labels)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00002)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    verts.clear()
    faces.clear()
    labels.clear()
    return obj

def box(m, x, y, z, w, d, h):
    p = [(x+i*w/2, y+j*d/2, z+k*h/2) for k in (-1,1)
         for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for f in [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]:
        face(m, *(p[i] for i in f))

def frustum(m, x,y,z, r,top,h, n=8, jitter=0):
    ring = []
    for i in range(n):
        a = 2*pi*i/n
        q = r*rand(1-jitter,1+jitter)
        ring.append(((x+q*cos(a),y+q*sin(a),z+rand(-jitter,jitter)*r),
                     (x+top*cos(a),y+top*sin(a),z+h)))
    for i,(a,b) in enumerate(ring):
        c,d = ring[i-1]
        if top:
            face(m,c,a,b,d)
        else:
            face(m,c,a,b)
    if top:
        face(m, *(p[1] for p in ring))

def lamp(x,y,z,s=1):
    frustum(7,x,y,z-.21*s,.13*s,.175*s,.13*s)
    frustum(6,x,y,z-.08*s,.175*s,.175*s,.19*s)
    frustum(7,x,y,z+.11*s,.175*s,.11*s,.11*s)
    box(11,x,y,z+.24*s,.2*s,.2*s,.055*s)
    box(6,x,y,z-.29*s,.025*s,.025*s,.17*s)
    lights.append([x,y-.19*s,z,2.15*s])

def pine(x,y,z,h):
    frustum(2,x,y,z,.045*h,.02*h,.72*h,6)
    for i in range(5):
        r = (.245-.036*i)*h
        a = z+(.08+i*.155)*h
        frustum(1,x,y,a,r,0,.33*h,10,.26)
        frustum(0,x,y,a+.045*h,r*.92,0,.31*h,10,.18)

# The eaves flare both up and out at the hip. Each strip has a separate
# snow cap, dark tile course, painted bracket band and gold fascia.
def roof(x,y,z,w,d,rise):
    def point(u,t,side,dz=0):
        curve = .68*abs(u)**4
        return (x+u*(w/2-1.45*(1-t)), y+side*d*.5*t,
                z+rise*(1-t)**1.65+curve*(.51+.49*t)+dz)
    for side in (-1,1):
        for i in range(-26,26):
            a,b = i/26,(i+1)/26
            def strip(m,t1,t2,lo,hi):
                face(m,point(a,t1,side,lo),point(b,t1,side,lo),
                     point(b,t2,side,hi),point(a,t2,side,hi))
            for j in range(6):
                strip(0,j/6,(j+1)/6,.115,.115)
            for mat,low,high in [(0,0,.115),(3,-.17,0),(11,-.21,-.17),(9,-.36,-.21),(4,-.41,-.36)]:
                strip(mat,1,1,low,high)
            if i%2 == 0:
                xx,yy,zz = point(a,1,side)
                box(3,xx,yy,zz-.06,.094,.11,.13)
                box(0,xx,yy,zz+.045,.111,.125,.065)
                box(11,xx,yy,zz-.28,.062,.06,.065)
            strip(3,0,1,-.37,-.41)
        for end in (-1,1):
            for i in range(10):
                a,b = i/10,(i+1)/10
                face(3,point(end,a,side,-.39),point(end,b,side,-.39),
                     point(end,b,side,.19),point(end,a,side,.19))
                face(0,point(end,a,side,.085),point(end,b,side,.085),
                     point(end,b,side,.19),point(end,a,side,.19))
    for i in range(-24,24):
        xx,yy,zz = point((i+.5)/24,0,1,.18)
        box(3,xx,yy,zz,(w-2.9)/47,.23,.27)
        box(0,xx,yy,zz+.155,(w-2.9)/47,.24,.075)

def hall(x,y,base,width,height,bays):
    front = y-1.56
    box(2,x,y,base+height/2,width,3,height)
    bay = width/bays
    for i in range(bays):
        mid = x-width/2+(i+.5)*bay
        box(6,mid,front,base+height*.52,bay-.15,.08,height*.78)
        for k in range(-4,5):
            box(2,mid+k*bay/10,front-.06,base+height*.52,.026,.04,height*.8)
        for k in range(4):
            box(2,mid,front-.07,base+height*(.24+k*.18),bay,.042,.038)
        lamp(mid,front-.92,base+height-.81,.93)
    for j in range(bays+1):
        p = x-width/2+j*bay
        frustum(4,p,front-.37,base,.126,.114,height)
        box(10,p,front-.37,base+.104,.36,.36,.208)
        for i in range(3):
            box([11,4,9][i],p,front-.4-i*.175,base+height-.48+i*.14,
                .33+i*.21,.42+.34*i,.14)
    for dz,m,h in [(0,3,.22),(.17,11,.06),(.58,4,.09),(height-.21,9,.27)]:
        box(m,x,front-.65,base+dz,width+.68,.23,h)
    for i in range(bays*6+1):
        box(4,x-width/2+i*bay/6,front-.65,base+.33,.06,.09,.68)
    roof(x,y,base+height,width+3.75,5.85,1.36)

# Seven stone waterways with individually tapered voussoirs and recessed amber lamps.
for i in range(-3,4):
    x = i*3.9
    for j in range(16):
        def arch(k,r,y):
            a = k*pi/16
            return (x-r*cos(a), y, .61+r*sin(a))
        a,b = arch(j,1.48,0),arch(j+1,1.48,0)
        c,d = arch(j,1.87,0),arch(j+1,1.87,0)
        face(10 if j%3 else 5,a,b,d,c)
        face(5,c,d,(d[0],0,2.76),(c[0],0,2.76))
        face(2,a,arch(j,1.48,5),arch(j+1,1.48,5),b)
    for sign in (-1,1):
        box(5,x+sign*1.715,2.5,.29,.47,5,.64)
        box(5,x+sign*1.91,2.5,1.66,.088,5,2.22)
    for dz,h,m in [(2.78,.21,10),(2.94,.09,3),(3.04,.12,0)]:
        box(m,x,2.5,dz,3.91,5.24,h)
    lamp(x,.53,1.72,1.15)
    for j in range(7):
        box(4,x-1.67+j*.557,0,3.36,.086,.115,.57)
    box(4,x,0,3.63,3.91,.16,.086)
    box(0,x,0,3.695,3.91,.17,.053)
    for j in (-1,1):
        lamp(x+j*.98,-.12,2.45,.54)
finish('Seven arches')
hall(0,2.46,3.23,12,2.59,7)
hall(0,2.46,6.21,7.9,2.15,5)
finish('Water gate')
for s in (-1,1):
    for i in range(38):
        x = s*(14.13+i)
        z = 3.1+.43*sin(i*.42)+.07*i
        y = 1+i*.36
        box(5,x,y,z/2,1.03,3,z)
        box(10,x,y-1.38,z+.21,.92,.46,.48)
        box(0,x,y-1.38,z+.48,.97,.52,.1)
        if i%3 == 0:
            box(2,x,y-1.58,z+.7,.071,.071,1.4)
            lamp(x,y-1.62,z+1.21,.95)
    hall(s*20,4.6,3.49,5.2,2.15,3)
    for i in range(19):
        x = s*(12.6+i*1.3)
        y = -2-rand(0,2)-i*.15
        h = rand(.55,1.55)
        frustum(5,x,y,0,2.35,1.6,h,7,.13)
        frustum(0,x,y,h-.1,1.71,.49,.39,7,.075)
        if i%2 == 0 or i>6:
            pine(x,y,h,rand(2.1,5.3))
finish('Walls and snowy banks')
for layer in range(4):
    last = None
    for i in range(-135,136):
        x = i*.94
        y = 19+layer*13
        k = .47+.53*min(1, abs(x)/35)
        z = k*(7+layer*3.15+2.2*sin(x*.21+layer*2)+1.1*cos(.59*x)+rand(-.63,.63))
        row = [(x,y,z), (x+.83,y-rand(2,5),z*.74), (x,y-6,0)]
        if last:
            for j in (0,1):
                face(12+layer,last[j],last[j+1],row[j])
                face(12+layer,row[j+1],row[j],last[j+1])
        last = row
        if not layer and i%2 == 0:
            pine(x,y-4,z*.56,rand(1.5,3.7))
        if layer < 2 and abs(x)>8 and abs(x)<78:
            for _ in range(3):
                p = (x+rand(-1,1),y-6.1,z*rand(.27,.64))
                box(6 if i%4 else 8,*p,.16,.07,.14)
                lights.append([*p,.82])
finish('Ridges and village')
for side in (-1,1):
    for x,y,h in [(22,-14,7.9),(26,-12,9.8),(27,-7,8.8),(29,-11,6.7),(34,-9,10)]:
        pine(side*x,y,0,h+rand(-.9,.9))
    for i in range(22):
        x,y = side*rand(13,33),rand(-18,-15)
        frustum(3,x,y,0,2.1,1.53,.56,8,.19)
        frustum(0,x,y,.48,1.69,.77,.37,8,.09)
    for i in range(4):
        x,y = side*(14.2+i*3),-16.5+rand(0,1)
        box(2,x,y,1.32,.11,.11,1.32)
        lamp(x,y,2,1.15)
finish('Near shore')
bpy.ops.export_scene.gltf(filepath=str(web/'new-year.glb'), export_format='GLB',
    export_normals=False, export_texcoords=False, export_yup=True, export_animations=False)

# The seven arch lights, rippled lake, star field and lens are also visible
# when rendering the original file in Cycles without any external assets.
def light(name,kind,xyz,power,color):
    data = bpy.data.lights.new(name,kind)
    data.energy = power
    data.color = color
    obj = bpy.data.objects.new(name,data)
    stage.objects.link(obj)
    obj.location = xyz
    return obj

sun = light('Blue moon','SUN',(0,0,30),2.15,(.44,.55,1))
sun.rotation_euler = (.61,-.47,-.1)
for i in range(-3,4):
    light('Arch','POINT',(i*3.9,-.48,1.61),63,(1,.28,.04))
for i in (-6,-3,0,3,6):
    light('Eaves','POINT',(i,-1.63,5.2),76,(1,.46,.145))

face(3,(-132,-41,0),(132,-41,0),(132,90,0),(-132,90,0))
water = finish('Lake',stage)
mat = materials[3].copy()
water.data.materials[3] = mat
mat.name = 'Ripples'
nodes = mat.node_tree.nodes
bs = nodes.get('Principled BSDF')
bs.inputs['Metallic'].default_value = .71
bs.inputs['Roughness'].default_value = .12
bs.inputs['Base Color'].default_value = (.31,.39,.57,1)
noise = nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 390
bump = nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .31
bump.inputs['Distance'].default_value = .054
mat.node_tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
mat.node_tree.links.new(bump.outputs[0],bs.inputs['Normal'])
camera = bpy.data.cameras.new('Lake lens')
camera.lens = 21.9
scene.camera = bpy.data.objects.new('Opening',camera)
stage.objects.link(scene.camera)
scene.camera.location = (0,-38,5.06)
scene.camera.rotation_euler = (pi/2+.131,0,0)
for frame,x in [(1,0),(145,2.3),(289,0),(433,-2.3),(577,0)]:
    scene.camera.location.x = x
    scene.camera.rotation_euler.z = atan2(x,41)
    scene.camera.keyframe_insert('location',frame=frame)
    scene.camera.keyframe_insert('rotation_euler',frame=frame)

stars = []
for _ in range(1850):
    x,y,z = rand(-112,112),rand(70,93),rand(8,88)
    r = rand(.019,.098)**2*8
    stars.append([x,y,z,r])
    face(21,(x-r,y,z),(x,y,z+r),(x+r,y,z),(x,y,z-r))
finish('Starlight',stage)

# Reusable, three-dimensional constellations. Every vector defines one
# glowing tip on a shell, including the sparsely spaced inner pistil.
vectors, patterns = {}, {}
for style,count in [('peony',162),('willow',110),('ring',110),('palm',54)]:
    tips = []
    for i in range(count):
        angle = i*2.39996323+rand(-.044,.044)
        depth = 2*i/count-1
        r = sqrt(1-depth*depth)
        v = Vector((r*cos(angle),depth,r*sin(angle)))
        if style == 'ring':
            angle = i*2*pi/count
            v = Vector((cos(angle),.43*sin(angle),sin(angle)))
        elif style == 'palm':
            v.z = abs(v.z)*1.46-.42
        v *= rand(.97,1.03) if style=='ring' else rand(.81,1.09)
        tips.append(list(v))
    for i in range(42):
        v = Vector((rand(-1,1),rand(-1,1),rand(-1,1))).normalized()*rand(.19,.53)
        tips.append(list(v))
    vectors[style] = tips
    for coords in tips:
        v = Vector(coords)
        u = v.orthogonal().normalized()*.008
        w = v.cross(u).normalized()*.008
        for a,b in [(u,w),(w,-u),(-u,-w),(-w,u)]:
            face(19, v*1.013, v+a, v+b)
            face(19, v+a, v*.69, v+b)
    obj = finish(style,shells)
    patterns[style] = obj.data
    bpy.data.objects.remove(obj,do_unlink=True)

def animate(o,key,value,f):
    setattr(o,key,value)
    o.keyframe_insert(key,frame=f)

def linear(o):
    for curve in o.animation_data.action.fcurves:
        for key in curve.keyframe_points:
            key.interpolation = 'LINEAR'

def comet(name,coords,start,seconds,thickness):
    curve = bpy.data.curves.new(name,'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = thickness
    curve.bevel_resolution = 1
    curve.materials.append(materials[21])
    path = curve.splines.new('POLY')
    path.points.add(len(coords)-1)
    for p,xyz in zip(path.points,coords):
        p.co = (*xyz,1)
    obj = bpy.data.objects.new(name,curve)
    flights.objects.link(obj)
    for offset,prop in [(0,'bevel_factor_end'),(.59,'bevel_factor_start')]:
        for fraction in [0,1]:
            animate(curve,prop,fraction,1+round(fps*(start+offset+seconds*fraction)))
    linear(curve)
    return [list(p.co.xyz) for p in path.points]

# Cue time in seconds, centre XYZ, radius, material, distribution.
cues = [
    (-1.1,-31,18,21,12,19,'willow'),(-.68,31,19,22,11.5,16,'peony'),
    (-.32,-22,12,15,5.4,18,'ring'),(.34,24,16,14,6.2,19,'palm'),
    (1.6,-38,24,23,9,20,'peony'),(2.25,35,20,21,12.1,19,'willow'),
    (3.18,-29,18,16,9.7,16,'peony'),(3.88,25,13,16,6.5,18,'ring'),
    (4.8,-33,22,24,12,19,'willow'),(5.35,34,24,22,11.8,17,'peony'),
    (6.39,-22,15,13,6.9,20,'palm'),(6.63,23,16,12,6.7,16,'palm'),
    (7.62,32,18,22,11.3,19,'willow'),(8.31,-35,20,20,12.4,18,'peony'),
    (9.02,-26,17,16,6.3,19,'ring'),(9.97,30,16,21,10.9,20,'peony'),
    (11.48,-32,18,24,12,16,'peony'),(11.76,31,18,22,12.8,19,'willow'),
    (12.8,-22,16,13,6.6,19,'palm'),(13.84,33,22,17,9,18,'ring'),
    (14.53,-35,20,21,11.4,20,'peony'),(15.25,29,17,21,10.4,16,'peony'),
    (16.03,-29,16,18,8.7,19,'willow'),(16.83,36,21,23,11,17,'peony'),
    (17.45,-36,22,24,10,18,'ring'),(18.38,28,18,17,9.2,19,'palm'),
    (19.11,-30,17,21,11.7,16,'peony'),(19.74,34,19,23,12.3,20,'peony'),
    (20.28,-24,16,15,6.1,19,'ring'),(20.62,24,16,15,6.1,19,'ring'),
    (21.2,-38,24,22,12.6,19,'willow'),(21.41,38,24,22,12.6,19,'willow')
]
shots = []
for index,(t,x,y,z,r,m,style) in enumerate(cues):
    life = 3.8 if style == 'willow' else 2.78
    mesh = patterns[style]
    name = f'{index+1:02} {style}'
    for when in ([t,t+24] if t<1.25 else [t-24,t] if t+life>24 else [t]):
        obj = bpy.data.objects.new(name,mesh)
        shells.objects.link(obj)
        obj.material_slots[19].link = 'OBJECT'
        obj.material_slots[19].material = materials[m]
        for j in range(18):
            age = j*life/17
            frame = 1+round(fps*(when+age))
            spread = r*(1-exp(-age*1.97))
            drop = age**2*(1.07 if style in ('palm','willow') else .73)
            animate(obj,'scale',[spread]*3,frame)
            animate(obj,'location',(x+.18*age,y,z-drop),frame)
        animate(obj,'scale',[0]*3,frame+1)
        linear(obj)
        coords = [(x*(.69+.31*u),y-7*(1-u),1+(z-1)*(1.52*u-.52*u*u))
                  for u in (i/32 for i in range(33))]
        path = comet(name,coords,when-1.23,1.23,.026)
    samples = []
    for frame in range(1+round(fps*when),1+round(fps*(when+life))+1):
        scene.frame_set(frame)
        samples.append([obj.location.x,obj.location.y,obj.location.z,obj.scale.x])
    shots.append(dict(start=t,style=style,color=m-16,frames=samples,path=path))
arc = []
for sign,start in [(1,-.28),(-1,8.65),(1,17.44),(1,23.72)]:
    coords = [(sign*(u-.5)*96,21-19*sin(pi*u),12+9*sin(pi*u)+2*sin(2*pi*u))
              for u in (i/128 for i in range(129))]
    arc = comet('River of light',coords,start,3.2,.036)

def rounded(obj):
    if isinstance(obj,dict):
        return {k:rounded(v) for k,v in obj.items()}
    if isinstance(obj,(list,tuple)):
        return [rounded(v) for v in obj]
    return round(obj,4) if isinstance(obj,float) else obj

data = dict(fps=fps,seconds=scene.frame_end/fps,lights=lights,stars=stars,
            shots=shots,arc=arc,vectors=vectors,colors=colors[16:])
(web/'new-year.json').write_text(json.dumps(rounded(data),separators=(',',':')))
scene.frame_set(1)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.region_3d.view_perspective = 'CAMERA'
        area.spaces.active.shading.color_type = 'MATERIAL'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/new-year.blend'),compress=True)

"""blender -b -P scripts/blender/clinic.py. Render the original hospital maquette."""
from pathlib import Path
from math import pi
import bpy as b
from mathutils import Vector

b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.render.engine = 'CYCLES'
s.cycles.use_denoising = False
s.cycles.samples = 22
s.cycles.max_bounces = 4
s.render.resolution_x = 1200
s.render.resolution_y = 1000
s.render.resolution_percentage = 100
s.render.film_transparent = True
s.render.image_settings.file_format = 'WEBP'
s.render.image_settings.color_mode = 'RGBA'
s.render.image_settings.quality = 94
s.render.filepath = str(Path.cwd()/'site/assets/brand/clinic.webp')
s.world = b.data.worlds.new('Skylight')
s.world.color = (.73,.86,1)
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
mats = {}
for name,color in dict(white=(.96,1,1),ice=(.53,.81,.95),teal=(.009,.45,.46),
                       deep=(.02,.115,.235),glass=(.06,.47,.69),mint=(.025,.68,.48),
                       warm=(1,.09,.055),silver=(.35,.56,.68),green=(.26,.72,.22),
                       road=(.21,.4,.48),yellow=(1,.62,.069)).items():
    m = b.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color,1)
    bs.inputs['Roughness'].default_value = .23 if name in ('glass','teal','warm') else .39
    bs.inputs['Metallic'].default_value = .32 if name=='glass' else .045
    mats[name] = m

def block(m,x,y,z,w,d,h,r=.045,ball=False):
    if ball:
        b.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=(x,y,z))
    else:
        b.ops.mesh.primitive_cube_add(location=(x,y,z))
    o = b.context.object
    o.dimensions = (w,d,h)
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mats[m])
    if ball:
        b.ops.object.shade_smooth()
    else:
        bevel = o.modifiers.new('Round','BEVEL')
        bevel.width = r
        bevel.segments = 6
        o.modifiers.new('Flat','WEIGHTED_NORMAL')
    return o

def cross(x,y,z,size):
    for w,h in [(.34,1),(1,.34)]:
        block('teal',x,y,z,size*w,(.13+.012*w)*size,h*size,.045*size)

block('ice',0,0,-.19,8.58,6.65,.46,.24)
block('white',0,0,.02,8.51,6.57,.33,.15)
block('road',0,-2.18,.17,8.44,1.6,.06,.03)
for i in range(-3,4):
    block('white',i*1.16,-2.67,.209,.42,.071,.012)
for i in range(6):
    block('white',-1.67,-2.78+i*.224,.22,.94,.098,.013)
for x,y,w,d,h in [(-1.53,1.12,3.8,2.93,4.59),(1.51,.8,2.82,2.21,2.71)]:
    block('white',x,y,h/2+.2,w,d,h,.21)
    block('ice',x,y,h+.2,w-.38,d-.35,.16,.08)
    block('white',x+.43,y+.2,h+.39,1.27,1.12,.36,.1)
    for i in range(3):
        block('silver',x+.43,y+.2+i*.21,h+.575,.86,.076,.035,.012)
    for j in range(2 if h<3 else 4):
        z = .94+j*.91
        block('glass',x,y-d*.5,z,w-.35,.125,.61,.06)
        block('glass',x+w/2,y,z,.12,d-.35,.61,.06)
        for k in range(1,4):
            block('white',x+(k/4-.5)*(w-.33),y-d*.5-.05,z,.076,.09,.66,.018)
        for k in (1,2):
            block('white',x+w/2+.05,y+(k/3-.5)*(d-.31),z,.09,.079,.66,.015)
block('white',-.91,-.56,2.8,1.88,.76,5.33,.21)
cross(-.91,-.971,4.53,1.19)
for i in range(3):
    block('teal',-1.34+i*.432,-.954,2.7,.29,.08,1.69,.034)
block('glass',-.87,-.94,.89,1.69,.15,1.42)
block('white',-.87,-1.035,.89,.052,.11,1.42)
block('teal',-.87,-1.02,1.61,2.7,1,.27,.12)
for x in (-1.98,.24):
    block('white',x,-1.28,.85,.135,.145,1.37)
for i,(x,y,h) in enumerate([(-3.64,-.92,1.9),(-3.03,-.77,1.38),(3.43,-.58,2.02),
                           (3.64,.35,1.43),(3.5,2.0,2.65),(2.46,2.61,1.55),(-3.8,1,2.4)]):
    block('deep',x,y,.67,.108,.108,.98)
    block(['teal','green','mint'][i%3],x,y,.5+h*.5,.85,.84,h,ball=True)
for i in range(6):
    block('mint' if i%2 else 'green',.78+i*.41,-.59,.38,.68,.7,.6,ball=True)
# Ambulance with a wraparound windshield and two roof beacons.
block('white',1.57,-2,.72,2.3,1.16,.83,.21)
block('glass',1.03,-2,.99,1.05,1.18,.54,.15)
block('white',1.98,-2,1.03,1.51,1.2,.9,.16)
block('warm',1.61,-2,.58,2.23,1.18,.113,.05)
cross(1.94,-2.613,1.06,.49)
for x in (.85,2.28):
    for y in (-2.53,-1.47):
        block('deep',x,y,.446,.52,.24,.52,.105,True)
        block('ice',x,y-.108,.446,.276,.071,.276,.04,True)
for y in (-2.29,-1.71):
    block('warm',1.53,y,1.507,.25,.33,.19,.08)
for p,size,power in [((-5,-6,10),7,1050),((4,3,9),5,890)]:
    b.ops.object.light_add(type='AREA',location=p)
    o=b.context.object
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=power
    o.data.shape='DISK'
    o.data.size=size
b.ops.object.camera_add(location=(8,-15,10.1))
s.camera=b.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=11.55
s.camera.rotation_euler=(Vector((0,0,1.69))-s.camera.location).to_track_quat('-Z','Y').to_euler()
b.ops.render.render(write_still=True)

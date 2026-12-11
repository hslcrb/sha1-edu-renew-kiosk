# blender -b -t 8 -P winter.py
import bpy as b, math, random
from math import sin,cos,pi,exp
from random import uniform as U
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=12
s.cycles.max_bounces=2
s.cycles.use_denoising=False
s.render.resolution_x=2400
s.render.resolution_y=600
s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.world=b.data.worlds.new('Twilight')
s.world.color=(.105,.18,.38)
s.view_settings.view_transform='AgX'
b.ops.object.camera_add(location=(0,-40,12.4),rotation=(pi/2-math.atan(.24),0,0))
s.camera=b.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=40
b.ops.object.light_add(type='SUN',rotation=(.78,-.85,-.2))
sun=b.context.object
sun.data.energy=1.15
sun.data.color=(.48,.67,1)
sun.data.angle=.14
palette=[(.86,.94,1),(.012,.065,.055),(.105,.032,.014),(.014,.022,.044),(.25,.07,.02),(.25,.3,.38),(1,.42,.085),(1,.08,.012),(1,.68,.22),(.5,.01,.01),(.155,.24,.32),(.02,.08,.18)]
mats=[]
for i,c in enumerate(palette):
 m=b.data.materials.new(str(i));m.diffuse_color=(*c,1)
 if i in (6,7,8):
  m.use_nodes=True
  bs=m.node_tree.nodes.get('Principled BSDF')
  bs.inputs['Emission Color'].default_value=(*c,1)
  bs.inputs['Emission Strength'].default_value=[2,6,10][i-6]
 mats.append(m)
def face(c,*points):
 n=len(V);V.extend(points);F.append(tuple(range(n,n+len(points))));C.append(c)
def box(x,y,z,w,d,h,c):
 p=[(x+i*w/2,y+j*d/2,z+k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 for a in [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]:face(c,*[p[i] for i in a])
def ring(x,y,z,r,h,c,t=0,n=10,j=0):
 p=[]
 for i in range(n):
  a=i*2*pi/n;q=U(1-j,1+j);p.append(((x+r*q*cos(a),y+r*q*sin(a),z+U(-j,j)*r),(x+t*cos(a),y+t*sin(a),z+h)))
 for i,(a,d) in enumerate(p):
  e,f=p[i-1];face(c,e,a,d,f)
 if t:face(c,*[a[1] for a in p])
def lamp(x,y,z,power):
 l=b.data.lights.new('Amber','POINT');l.energy=power;l.color=(1,.32,.065);l.shadow_soft_size=.42
 o=b.data.objects.new('Glow',l);s.collection.objects.link(o);o.location=(x,y,z);lights.append(o)
def pine(x,y,z,h,lit=False):
 ring(x,y,z,.045*h,h*.8,2,.02*h)
 for k in range(7):
  a=k/7;r=h*.29*(1-a*.85);base=z+h*(.13+.71*a)
  ring(x,y,base,r,h*.28,1,0,16,.13)
  ring(x,y,base+h*.043,r*.91,h*.25,0,0,16,.13)
  if lit:
   for i in range(22):
    u=i*2*pi/22+.52*k;rr=r*1.04
    ring(x+rr*cos(u),y+rr*sin(u),base+.04+.062*sin(4*u),.068,.12,8 if i%4 else 7,.03,6)
 if lit:
  lamp(x,y-1,z+2,48)
  for i in range(10):
   def star(k):
    a=k*pi/5;r=.32 if k%2==0 else .14
    return (x+sin(a)*r,y,z+h*.995+r*cos(a))
   face(8,(x,y,z+h*.995),star(i),star(i+1))
def hill(x,y):
 return .13+.28*sin(.43*x+y*.52)+.14*cos(.74*y-.12*x)+(1.12*exp(-((x-5)**2/44+y*y/22)) if park else -.29)
def roof(x,y,z,w,d):
 def pt(i,j,up=0):
  a=abs(i);k=abs(j)
  return (x+i*(w/2-(1-k)*(1.45 if han else .22)),y+j*d,z+1.45*(1-k)**(1.55 if han else 1)+(.74*a**5*(.45+k*.55) if han else 0)+up)
 for side in [-1,1]:
  for i in range(-32,32):
   for j in range(8):
    def p(u,v,t):return pt((i+u)/32,side*(j+v)/8,t)
    face(0,p(0,0,.15),p(1,0,.15),p(1,1,.15),p(0,1,.15))
    if j==7:
     for c,lo,hi in [(0,0,.15),(3,-.24,0),(4,-.33,-.24)]:
      face(c,p(0,1,lo),p(1,1,lo),p(1,1,hi),p(0,1,hi))
     a,b1,h=p(.5,1,-.1);box(a,b1,h,.084,.13,.13,5 if han else 2)
 if han:
  for i in range(-32,32):
   a,b1,h=pt(i/32,0,.23);box(a,b1,h,w/60,.23,.25,3);box(a,b1,h+.15,w/60,.24,.08,0)
def house(x,y,w,floors):
 box(x,y,.12,w+1,4.9,.6,5);box(x,y,.5,w+1,5,.22,2)
 for k in range(floors):
  z=.6+2.14*k;f=y-1.55
  box(x,y,z+1,w,3,2.14,2)
  for i in range(w):
   a=x-w/2+i+.5
   box(a,f,z+1,.91,.08,1.62,6 if (i+k)%5 else 4)
   for n in range(-2,3):box(a+n*.16,f-.06,z+1,.018,.04,1.64,2)
   for n in range(1,8):box(a,f-.065,z+.2+n*.2,.94,.04,.022,2)
   box(a-.5,f-.22,z+1,.11,.16,2.2,4)
  box(x,f-.2,z+2,w+.45,.42,.21,4)
  if k:
   for i in range(w*6):box(x-w/2+i/6,f-.55,z+.28,.045,.06,.61,2)
   box(x,f-.55,z+.6,w,.11,.1,2)
  if k==floors-1:roof(x,y,z+2.18,w+2,2.58)
  else:
   box(x,f-.35,z+2,w+1,1.4,.13,3);box(x,f-.35,z+2.12,w+1,1.4,.12,0)
 for i in [-1,1]:lamp(x+i*w*.32,f-.9,1.7,95)
 for i in range(3):box(x,y-2.55-i*.3,.44-i*.16,2.5,.36,.16,5)
def lantern(x,y):
 ring(x,y,-.35,.11,1.22,2,.11)
 box(x,y,1,.42,.42,.57,6)
 for i in [-1,1]:
  for j in [-1,1]:box(x+i*.2,y+j*.2,1,.045,.045,.6,2)
 ring(x,y,1.28,.54,.32,3,.06,4);ring(x,y,1.38,.53,.31,0,.1,4)
 lamp(x,y-.35,1,64)
for name in ['meadow','ryokan','hanok']:
 random.seed(20261211);park=name=='meadow';han=name=='hanok'
 V=[];F=[];C=[];lights=[]
 for i in range(-85,85):
  for j in range(-55,65):
   face(0,*[(x,y,hill(x,y)) for x,y in [(i*.25,j*.25),((i+1)*.25,j*.25),((i+1)*.25,(j+1)*.25),(i*.25,(j+1)*.25)]])
 for i in range(94):
  x=U(-21,21);y=U(7,12)
  if not park or abs(x-5)>6:pine(x,y,hill(x,y),U(.7,2.8) if not park else U(.25,1.15))
 if park:
  pine(5,0,hill(5,0),5.45,True)
  for x in [-15,-13,-12,16,18]:pine(x,3,hill(x,3),U(2,4))
  for i in range(13):
   x=-19+i*1.8;y=-3+sin(x*.36);z=hill(x,y)
   box(x,y,z+.38,.13,.13,.85,2);box(x,y,z+.84,.16,.16,.1,0)
   if i<12:
    for t in [.32,.64]:
     for j in range(12):
      a=x+.15*j;b1=-3+sin(a*.36)
      box(a,b1,hill(a,b1)+t,.165,.07,.084,2)
      box(a,b1,hill(a,b1)+t+.05,.165,.075,.03,0)
   if i%3==0:lantern(x,y-.25)
  for i in range(30):
   x=-9+sin(i*.25)*2+i*.45;y=-9+i*.3
   box(x+.14*(-1)**i,y,hill(x,y)+.01,.15,.25,.015,10)
 else:
  house(-4 if han else 3,1,12 if han else 10,1 if han else 2)
  house(12 if han else -11,3,8,1)
  for x in [-19,-16,-14,-10,-7,-5,3,5,9,11,15,16,19]:
   if abs(x-(-4 if han else 3))>6:pine(x,-2,hill(x,-2),U(2.8,6))
  for x in [-17,-12,-8,-5,0,5,9,14,18]:lantern(x,-4+sin(x))
  for i in range(11):
   x=(-4 if han else 3)+sin(i*.55)*.7;y=-2.6-i*.61
   ring(x,y,hill(x,y)-.1,.58,.14,5,.54,8)
  if not han:
   for x in [-1,1.4,4.6,7]:
    ring(x,-1.79,1.6,.155,.18,7,.25,16)
    ring(x,-1.79,1.78,.25,.39,7,.25,16)
    ring(x,-1.79,2.17,.25,.16,7,.15,16)
    for z in [1.59,2.34]:ring(x,-1.79,z,.16,.07,3,.16)
    lamp(x,-2,1.9,12)
   box(3,-1.54,1.7,2.2,.08,1.34,11)
   for i in range(3):
    ring(2.27+i*.73,-1.61,1.06,.02,.81,2,.02)
   font=b.data.curves.new('Onsen','FONT');font.body='雪の湯';font.align_x='CENTER';font.size=.77;font.font=b.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc');font.materials.append(mats[8])
   sign=b.data.objects.new('Noren',font);s.collection.objects.link(sign);sign.location=(3,-1.65,1.52);sign.rotation_euler.x=pi/2
 for j in range(2):
  def ridge(x):
   return 1.25+.57*j+.54*sin(x*.48+j*1.7)+.23*cos(1.31*x)+.12*sin(3*x)+.04*sin(15*x)
  for k in range(-400,400):
   a=k/20;q=a+.05;y=17+j
   face(10 if j else 11,(a,y,-2),(q,y,-2),(q,y,ridge(q)),(a,y,ridge(a)))
 mesh=b.data.meshes.new(name);mesh.from_pydata(V,[],F);mesh.update()
 for m in mats:mesh.materials.append(m)
 mesh.polygons.foreach_set('material_index',C)
 obj=b.data.objects.new(name,mesh);s.collection.objects.link(obj)
 s.render.filepath=b.path.abspath('//'+name+'.png')
 if "--render" in __import__("sys").argv:b.ops.render.render(write_still=True)
 mesh.update();mesh.calc_loop_triangles()
 import struct,gzip,os
 with gzip.open(name+".mesh.gz","wb",compresslevel=6) as stream:
  for tri in mesh.loop_triangles:
   for vi in tri.vertices:
    co=mesh.vertices[vi].co;stream.write(struct.pack("<hhh",*[round(a*1000) for a in co]))
 b.ops.wm.save_as_mainfile(filepath=os.path.abspath(name+".blend"),compress=True)
 for o in [obj]+lights+([sign] if name=='ryokan' else []):b.data.objects.remove(o,do_unlink=True)

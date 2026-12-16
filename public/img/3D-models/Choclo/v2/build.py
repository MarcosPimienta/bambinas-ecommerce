import bpy as b,numpy as n,os,math,random
from mathutils import Vector
from math import sin,cos,pi
D=os.path.dirname(os.path.abspath(__file__))+'/'
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.unit_settings.scale_length=.01;s.unit_settings.length_unit='MILLIMETERS'
s.render.engine='CYCLES';preview="--preview" in __import__("sys").argv
s.cycles.samples=10 if preview else 40;s.cycles.use_denoising=True;s.cycles.max_bounces=5
s.render.resolution_x=s.render.resolution_y=760 if preview else 1600;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
rng=n.random.default_rng(405);random.seed(484)
def col(h):return (n.array(list(bytes.fromhex(h)))/255.)**2.2
def mat(name,h,rough,scale=0,depth=0,paint=False):
 m=b.data.materials.new(name);m.use_nodes=True;t=m.node_tree;add=t.nodes.new;link=t.links.new;p=t.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col(h),1);p.inputs['Roughness'].default_value=rough
 if paint:
  a=add('ShaderNodeVertexColor');a.layer_name='Color';a.location=(-400,330);link(a.outputs[0],p.inputs[0])
 if scale:
  a=add('ShaderNodeTexCoord');a.location=(-930,0);f=add('ShaderNodeTexNoise');f.location=(-700,0);link(a.outputs['Object'],f.inputs[0]);f.inputs['Scale'].default_value=scale;f.inputs['Detail'].default_value=3.6;f.inputs['Roughness'].default_value=.68
  q=add('ShaderNodeBump');q.location=(-300,-100);q.inputs['Strength'].default_value=.55;q.inputs['Distance'].default_value=depth;link(f.outputs[0],q.inputs['Height']);link(q.outputs[0],p.inputs['Normal'])
 return m
def obj(name,V,F,m,C=None):
 me=b.data.meshes.new(name);me.from_pydata(V,[],F);me.update();o=b.data.objects.new(name,me);s.collection.objects.link(o);me.materials.append(m);me.polygons.foreach_set('use_smooth',n.ones(len(F),bool))
 if C is not None:
  a=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT');a.data.foreach_set('color',n.column_stack((C,n.ones(len(V)))).astype('f').ravel())
 return o
grid=rng.normal(size=(96,96,96))
def noise(P,f):
 x=P*f+34.32;i=n.floor(x).astype(int);a=x-i;a=a*a*(3-2*a);v=0
 for k in range(8):
  d=n.array([k&1,k>>1&1,k>>2]);v+=grid[tuple(((i+d)%96).T)]*n.prod(n.where(d,a,1-a),axis=1)
 return v
def box(N,M,h,r):
 I=n.arange((N+1)**2*(M+1)).reshape(N+1,N+1,M+1);faces=[]
 for a in [I[-1],I[0].T,I[:,0],I[:,-1].T,I[:,:,-1],I[:,:,0].T]:
  faces.append(n.stack([a[:-1,:-1],a[1:,:-1],a[1:,1:],a[:-1,1:]],-1).reshape(-1,4))
 ids,F=n.unique(n.vstack(faces),return_inverse=True);P=(n.array(n.unravel_index(ids,I.shape)).T/[N,N,M]*2-1)*h
 A=n.clip(P,-n.array(h)+r,n.array(h)-r);U=P-A;U/=n.linalg.norm(U,axis=1)[:,None];return A+r*U,U,F.reshape(-1,4)
clip=lambda t:n.clip(t,0,1)
def mix(a,b,t):return col(a)+(col(b)-col(a))*clip(t)[:,None]
def dome(P):return .115*(1-(P[:,0]/2.5)**4)*(1-(P[:,1]/2.5)**4)+.029*noise(P* [1,1,0],1.45)
P,U,F=box(188,110,[2.48,2.48,1.405],.139);P[:,2]+=1.435
v=noise(P,6.1);w=noise(P,17);l=noise(P,1.65)
pits=clip((-v-1.22)*1.6)+.68*clip((-w-.96)*1.65)+.2*clip(-noise(P,31))
z=P[:,2].copy();P[:,2]+=dome(P)*clip(z-1.73)
P[:,:2]*=(.988+.012*z[:,None]/2.85)
P+=U*((.027*l+.009*v+.011*w-.073*pits+.008*noise(P,35))*clip(z*9+.13))[:,None]
C=mix('bc762e','ffdf80',.64+.10*l+.085*v+.10*w+.09*noise(P,4)-.28*pits-.63*clip((.26-z)*6))
C=mix('963b0c','e89028',.41+.17*w+.17*l)*clip((z-2.68)*8)[:,None]+C*(1-clip((z-2.68)*8))[:,None]
C+=clip((noise(P,5.9)-.68)*2)[:,None]*(col('ffe7ab')-C)*.43*clip((2.67-z)*9)[:,None]
C=C*(1-clip((.16-z)*11)[:,None]) + col("a05418")*clip((.16-z)*11)[:,None]
C*=n.maximum(.25,1-.47*pits)[:,None]
cake=obj('01   Choclo • miga de maíz blanco',P,F,mat('Bizcocho de maíz tierno','bf7944',.75,57,.028,True),C)
def food(o,amount,radius):
 t=o.data.materials[0].node_tree;p=t.nodes.get('Principled BSDF')
 p.inputs['Subsurface Weight'].default_value=amount
 p.inputs['Subsurface Scale'].default_value=radius
 p.inputs['Subsurface Radius'].default_value=(1,.7,.38)
 return t,p
t,p=food(cake,.15,.043)
add=t.nodes.new;link=t.links.new
v=add('ShaderNodeTexVoronoi');v.location=(-690,-520);v.inputs['Scale'].default_value=23
link(t.nodes.get('Texture Coordinate').outputs['Object'],v.inputs[0])
r=add('ShaderNodeValToRGB');r.location=(-440,-490);r.color_ramp.elements[0].position=.09;r.color_ramp.elements[1].position=.39
link(v.outputs[0],r.inputs[0])
q=add('ShaderNodeBump');q.location=(-140,-480);q.inputs['Strength'].default_value=.5;q.inputs['Distance'].default_value=.012
link(r.outputs[0],q.inputs['Height']);link(t.nodes.get('Bump').outputs[0],q.inputs['Normal']);link(q.outputs[0],p.inputs['Normal'])

import sys,mathutils,bmesh



def frosting(P):
 q=P*[1,1,0];x,y=q[:,:2].T
 d=(abs(x)**4+abs(y)**4)**.25
 def stroke(cx,cy,r,lim):
  a=n.hypot(x-cx,y-cy)-r+.025*noise(q,1.9)
  return lim*(.132*n.exp(-((a+.084)/.117)**2)-.043*n.exp(-((a-.071)/.16)**2))
 return (.76*dome(q)+.018*noise(q,2.6)+.005*noise(q,11)
  +stroke(-1.23,2.96,3.56,clip((x+1.8)*2)*clip(1.1-x))
  +stroke(2.46,-.84,1.61,clip(1.2-y)*clip(1.6+y))
  +stroke(-.41,-2.53,3.42,clip(x+1.41)*clip(1.7-x))
  +stroke(.23,.09,1.56,clip(-x*1.8))
  +.109*n.exp(-((d-1.86+.04*noise(q,3))/.13)**2))
P,U,F=box(234,22,[2.04,2.04,.238],.185);P[:,2]+=2.925
x,y=P[:,:2].T;rad=n.maximum(abs(x),abs(y));a=n.arctan2(y,x)
scale=rad/n.maximum(.00001,(abs(x)**4.25+abs(y)**4.25)**(1/4.25))
scale+=clip(rad/2)**3*(.032*n.sin(5*a)+.023*n.cos(9*a+.4)+.013*n.sin(16*a)+.021*noise(P,3)+.009*noise(P,8))
P[:,:2]*=1.045*scale[:,None]
P[:,2]+=frosting(P)
cream=obj('02   Crema de quesito',P,F,mat('Quesito fresco','fff1d7',.39,47,.006,True),mix('f3d99d','fffae8',.79+.085*noise(P,3)+.048*noise(P,18)))
food(cream,.19,.045)
def top(x,y):return 3.163+frosting(n.array([[x,y,0.]]))[0]
V=[];F=[];C=[]
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1);bm.verts.index_update()
for j in range(240):
 x=random.gauss(0,.39);y=random.gauss(0,.32)
 if math.hypot(x,y)>1.12:continue
 r=.009+.065*random.random()**2
 if j<12:r=random.uniform(.078,.132);x*=.72;y*=.78
 z=top(x,y)+r*.44+r*.35*math.exp(-12*(x*x+y*y))*random.random()
 idx=len(V);c=col(random.choice(['e5a640','f9cb71','d39737','efbb5a','ffdb87']))
 for v in bm.verts:
  a,b1,h=v.co*random.uniform(.63,1.36);V.append((x+a*r,y+b1*r*.87,z+h*r*.83));C.append(c*random.uniform(.63,1.16))
 for f in bm.faces:F.append(tuple(idx+v.index for v in f.verts))
bm.free()
corn=obj('03   Migas de choclo',V,F,mat('Migas doradas','e2a543',.71,60,.028,True),n.array(C))
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,w,size):
 a=b.data.lights.new(name,'AREA');a.energy=w;a.shape='DISK';a.size=size;o=b.data.objects.new(name,a);s.collection.objects.link(o);o.location=loc;aim(o,(0,0,1))
light('Front silk',(-3,-6,4),92,6);light('Large window',(-6,3.8,8),640,4);light('Bounce',(5,-4,6),148,7);light('Rim',(2,6,5),210,4)
s.world=b.data.worlds.new('Studio');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.96,.89,.78,1)
bg.inputs[1].default_value=.34
b.ops.mesh.primitive_plane_add(size=200);floor=b.context.object;floor.name='Warm stone';floor.data.materials.append(mat('Sand','ebdabe',.84,12,.012))
b.ops.object.camera_add(location=(7.7,-14.6,13.5));cam=s.camera=b.context.object;cam.data.lens=67;aim(cam,(0,0,1.33))

import mathutils
b.context.preferences.filepaths.save_version=0
bounds=n.vstack([n.array([v.co[:] for v in o.data.vertices]) for o in (cake,cream)])
factor=n.array([5,5,3])/n.ptp(bounds,axis=0)
for o in (cake,cream,corn):
 o.data.transform(mathutils.Matrix.Diagonal((*factor,1)))
 o.data.update()
b.context.preferences.filepaths.save_version=0
s.cycles.samples=10 if preview else 20
s.render.resolution_x=s.render.resolution_y=700 if preview else 1280
s.camera.location=(-10.35,-13.4,15.95);s.camera.data.lens=78
s.camera.rotation_euler=(Vector((0,0,1.72))-s.camera.location).to_track_quat('-Z','Y').to_euler()
V=[];F=[];UV=[];slots=[]
def vertex(x,y,z,u,v):
 V.append((x,y,z));UV.append((u,v));return len(V)-1
def panel(k,u,v,offset=0):
 a=k*pi/2
 # Slight curl, pressure marks along the creases, and a soft outward bow
 x=(u-.5)*(5.2+.108*v)
 wav=sin(pi*u)*(.052*sin(7*u+k)+.017*sin(18*u+2*v+k)+.011*sin(39*u-3*v+k))
 y=-2.6-.054*v-v*(.041*sin(pi*u)+wav)-offset
 z=.012+v*(3.4+.043*sin(2*pi*u+k*2)*sin(pi*u)+.021*sin(18*u+2*k)*sin(pi*u)-.048*sin(pi*u)**4)
 return (x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z)
def patch(fn,m,h,slot=0,flip=False):
 start=len(V)
 for j in range(h+1):
  for i in range(m+1):
   fn(i/m,j/h)
   if j*i:
    q=start+j*(m+1)+i;f=(q-m-2,q-m-1,q,q-1);F.append(f[::-1] if flip else f);slots.append(slot)
for k in range(4):
 patch(lambda u,v:vertex(*panel(k,u,v),u,v),92,24)
 # A folded return at each corner, tucked on the lateral faces.
 if k in (1,3):
  for side in (0,1):
   def fold(t,v):
    u=.235*v*t
    if side:u=1-u
    rise=v*(1-.16*t)
    off=.012+.024*v+.04*sin(pi*t)*v
    vertex(*panel(k,u,rise,off),.006+.139*t*v,.04+.94*v)
   patch(fold,28,30,1,bool(side))
   def lip(t,v):
    u=.235*t
    if side:u=1-u
    vertex(*panel(k,u,1-.16*t-.034*t*v,.037+.04*sin(pi*t)-.03*v),.03+.11*t,.9-.04*v)
   patch(lip,30,3,1,not side)
patch(lambda u,v:vertex((u-.5)*5.2,(v-.5)*5.2,.012,.02,.02),1,1,2,True)
me=b.data.meshes.new('52 mm base • 34 mm folded sides');me.from_pydata(V,[],F);me.update()
paper=b.data.objects.new('05   Bambinas | Papel encerado',me);s.collection.objects.link(paper)
uv=me.uv_layers.new(name='Print')
for f,slot in zip(me.polygons,slots):
 f.material_index=slot;f.use_smooth=True
 for i in f.loop_indices:uv.data[i].uv=UV[me.loops[i].vertex_index]
mod=paper.modifiers.new('Wax paper • 0.044 mm','SOLIDIFY');mod.thickness=.0044;mod.offset=-1
def make(style):
 m=b.data.materials.new(style);m.use_nodes=True;t=m.node_tree;add=t.nodes.new;link=t.links.new
 p=t.nodes.get('Principled BSDF');out=t.nodes.get('Material Output');out.location=(850,150)
 p.inputs[0].default_value=(1,.94,.84,1);p.inputs['Roughness'].default_value=.62
 tex=add('ShaderNodeTexNoise');tex.location=(-800,-360);tex.inputs['Scale'].default_value=265;tex.inputs['Detail'].default_value=4
 bump=add('ShaderNodeBump');bump.location=(-350,-320);bump.inputs['Strength'].default_value=.32;bump.inputs['Distance'].default_value=.004;link(tex.outputs[0],bump.inputs['Height']);link(bump.outputs[0],p.inputs['Normal'])
 tr=add('ShaderNodeBsdfTranslucent');tr.location=(0,-420);tr.inputs[0].default_value=(1,.94,.84,1)
 if style!='Unprinted':
  a=add('ShaderNodeTexImage');a.location=(-720,320);a.image=b.data.images.load(D+'../../Pistacho/v3/'+style+'.png');a.image.pack();a.extension='EXTEND'
  link(a.outputs[0],p.inputs[0]);link(a.outputs[0],tr.inputs[0])
 mx=add('ShaderNodeMixShader');mx.location=(340,180);mx.inputs[0].default_value=.27;link(p.outputs[0],mx.inputs[1]);link(tr.outputs[0],mx.inputs[2])
 clear=add('ShaderNodeBsdfTransparent');clear.location=(340,-110)
 veil=add('ShaderNodeMixShader');veil.location=(590,120);grain=add('ShaderNodeTexNoise');grain.location=(-700,-750);grain.inputs['Scale'].default_value=9;grain.inputs['Detail'].default_value=6
 ramp=add('ShaderNodeMapRange');ramp.location=(30,-710);ramp.inputs[3].default_value=.33;ramp.inputs[4].default_value=.87
 link(grain.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],veil.inputs[0])
 link(mx.outputs[0],veil.inputs[1]);link(clear.outputs[0],veil.inputs[2]);link(veil.outputs[0],out.inputs[0])
 return m
prod,bot,plain=[make(x) for x in ('Production','Botanical','Unprinted')]
for m in (prod,plain,plain):me.materials.append(m)
for o in s.objects:o.select_set(False)
paper.select_set(True);b.context.view_layer.objects.active=paper
for a in b.context.screen.areas:
 if a.type=='VIEW_3D':a.spaces.active.shading.color_type='TEXTURE'
def setup(style,garnish):
 me.materials[0]=bot if style=='Botanical' else prod
 me.materials[1]=bot if style=='Botanical' else plain
 
 corn.hide_render=not garnish;corn.hide_set(not garnish)
 return D+'Choclo-'+style+('-Garnish' if garnish else '')
for style in ('Botanical','Production'):
 for garnish in (True,False):
  if preview or not garnish:continue
  name=setup(style,garnish)
  s.render.filepath=name+'.png' if not preview else '/tmp/Choclo-'+style+'.png'
  if not preview and garnish:b.ops.wm.save_as_mainfile(filepath=D+'Choclo-'+style+'.blend',compress=True)
  b.ops.render.render(write_still=True)

setup('Botanical',True)
paper.hide_render=True
s.camera.location=(-9.9,-14.5,12.3);aim(s.camera,(0,0,1.21));s.camera.data.lens=82
s.render.resolution_y=594 if preview else 1120
s.render.resolution_x=768 if preview else 1440
floor.location.z=-.32
floor.data.materials[0]=mat('Nogal','916342',.64,4,.022)
profile=[(.001,.012),(3.69,.012),(4.12,.042),(4.59,.15),(5.08,.35),(5.27,.39),(5.36,.35),(5.37,.265),(5.19,.16),(4.09,-.118),(3.25,-.19),(3.19,-.31),(2.99,-.31),(2.94,-.22),(.001,-.2)]
V=[(r*cos(i*pi/128),r*sin(i*pi/128),z) for r,z in profile for i in range(256)]
F=[]
for j in range(len(profile)-1):
 for i in range(256):
  a=j*256+i;l=j*256+(i+1)%256;F.append((a,a+256,l+256,l))
plate=obj('Plato de gres',V,F,mat('Gres crema','e1d2b7',.38,70,.002))
sub=plate.modifiers.new('Glaze','SUBSURF');sub.levels=2
t=plate.data.materials[0].node_tree;p=t.nodes.get('Principled BSDF')
v=t.nodes.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=3.3
t.links.new(t.nodes.get('Texture Coordinate').outputs['Object'],v.inputs[0])
r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.015;r.color_ramp.elements[1].position=.061
r.color_ramp.elements[0].color=(*col('7d583b'),1);r.color_ramp.elements[1].color=(*col('e3d5bc'),1)
t.links.new(v.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],p.inputs[0])
if preview:D='/tmp/'
else:b.ops.wm.save_as_mainfile(filepath=D+'Choclo-Plated.blend',compress=True)
s.render.filepath=D+'Choclo-Crumb.png';b.ops.render.render(write_still=True)
if preview:sys.exit(0)
plate.select_set(False)
paper.hide_render=False
for m in (prod,bot,plain):
 t=m.node_tree;t.links.new(t.nodes.get('Principled BSDF').outputs[0],t.nodes.get('Material Output').inputs[0])
s.unit_settings.scale_length=1
for o in (cake,cream,corn,paper):o.scale=(.01,)*3
for style in ('Botanical','Production'):
 for garnish in (True,False):
  name=setup(style,garnish)
  for o in (cake,paper):o.select_set(True)
  cream.select_set(True);corn.select_set(garnish)
  b.ops.export_scene.gltf(filepath='/tmp/choclo2-raw/'+os.path.basename(name)+'.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

paper.select_set(False)
corn.hide_set(False);corn.hide_render=False;corn.select_set(True)
b.ops.export_scene.gltf(filepath=D+'Choclo-Unwrapped.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

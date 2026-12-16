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
pits=clip((-v-1.03)*1.6)+.68*clip((-w-.72)*1.65)+.2*clip(-noise(P,31))
z=P[:,2].copy();P[:,2]+=dome(P)*clip(z-1.73)
P[:,:2]*=(.988+.012*z[:,None]/2.85)
P+=U*((.027*l+.009*v+.011*w-.053*pits+.008*noise(P,35))*clip(z*9+.13))[:,None]
C=mix('af6726','ffdf95',.57+.11*l+.09*v+.13*w+.09*noise(P,4)-.36*pits-.43*clip((abs(z-1.46)-1.16)*4.3))
C=mix('aa5920','e8a94c',.55+.17*w+.2*l)*clip((z-2.56)*4)[:,None]+C*(1-clip((z-2.56)*4))[:,None]
C+=clip((noise(P,5.9)-.68)*2)[:,None]*(col('ffe7ab')-C)*.74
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
 def passmark(a,b,r,w,limit):
  d=n.hypot(x-a,y-b)-r+.018*noise(q,1.45)
  return limit*(.087*n.exp(-((d+.11)/w)**2)-.046*n.exp(-((d-.08)/.17)**2)+.012*n.exp(-((d-.38)/.09)**2))
 return (dome(q)*.84+.021*noise(q,1.85)+.006*noise(q,9)+.003*noise(q,23)
  +passmark(-3.55,1.1,3.68,.18,clip(1-.51*y)*clip((y+2.22)*1.1))
  +passmark(2.56,-3.95,4.12,.21,clip(x+.66))
  +passmark(-1.7,4.65,3.43,.17,clip(1-x))
  +passmark(-4.98,-2.6,3.76,.14,clip(-y+.44)))
P,U,F=box(248,14,[2.448,2.442,.185],.154);P[:,2]+=2.894
P[:,:2]+=U[:,:2]*(.039*noise(P,1.8)+.016*noise(P,5)+.006*noise(P,17))[:,None]
P[:,2]+=frosting(P)
cream=obj('02   Crema de quesito',P,F,mat('Quesito fresco','fff1d7',.445,49,.009,True),mix('f1d49d','fff7e6',.77+.074*noise(P,3)+.052*noise(P,18)))
food(cream,.26,.074)
def top(x,y):return 3.079+frosting(n.array([[x,y,0.]]))[0]
# Rounded kernels with compressed sides, shallow crown dimples and a tapered germ.
V=[];F=[];C=[]
spots=[(-1.72,.84,.243),(-1.31,1.15,.26),(-1.06,.69,.193),(-.13,1.68,.221),(.94,.91,.246),(1.39,1.14,.186),(1.44,.59,.257),(-.42,-.05,.239),(.05,-.25,.224),(-1.54,-.96,.211),(-1.13,-1.26,.258),(.74,-1.12,.226),(1.14,-1.4,.191)]
for j,(x,y,r) in enumerate(spots):
 rot=mathutils.Euler((random.uniform(-.35,.35),random.uniform(-.37,.37),random.uniform(0,6.28))).to_matrix()
 z=top(x,y)+r*.18;start=len(V);N=28
 for k,(rad,h) in enumerate([(.045,-.83),(.57,-.62),(.87,-.39),(.99,-.15),(1,.1),(.94,.36),(.78,.53),(.52,.58),(.22,.56),(.04,.51)]):
  for i in range(N):
   a=2*pi*i/N;X=math.copysign(abs(cos(a))**.61,cos(a))*rad;Y=math.copysign(abs(sin(a))**.68,sin(a))*rad
   Q=rot@Vector((r*(X*(.83+.24*Y)+.04*sin(a*3)*rad),r*Y*1.12,r*(h-.21*math.exp(-((X-.18)/.18)**2)*max(Y,0)+.019*cos(3*a)*rad)))
   V.append((x+Q.x,y+Q.y,z+Q.z))
   tone=min(1,max(0,.29+.47*h+.25*Y+.14*sin(j*3.3)+.055*cos(4*a)))
   C.append(col('d39836')*(1-tone)+col('fff3c4')*tone)
   if k:
    t=start+k*N+i;l=start+k*N+(i+1)%N;F.append((t-N,l-N,l,t))
 F.extend([tuple(reversed(range(start,start+N))),tuple(range(len(V)-N,len(V)))])
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1);bm.verts.index_update()
for j in range(139):
 x,y,_=random.choice(spots);x+=random.gauss(0,.51);y+=random.gauss(0,.51)
 if max(abs(x),abs(y))>2.18 or any(math.hypot(x-X,y-Y)<r for X,Y,r in spots):continue
 r=.015+.085*random.random()**2;z=top(x,y)+r*.23;idx=len(V);c=col(random.choice(['cb842e','f2bc5b','be7623','e3a142']))
 for v in bm.verts:
  a,b1,h=v.co*random.uniform(.66,1.29);V.append((x+a*r,y+b1*r*.83,z+h*r*.81));C.append(c*random.uniform(.72,1.13))
 for f in bm.faces:F.append(tuple(idx+v.index for v in f.verts))
bm.free()
corn=obj('03   Maíz blanco y migas doradas • opcional',V,F,mat('Maíz tierno','f6d58e',.325,35,.007,True),n.array(C))
food(corn,.21,.045)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,w,size):
 a=b.data.lights.new(name,'AREA');a.energy=w;a.shape='DISK';a.size=size;o=b.data.objects.new(name,a);s.collection.objects.link(o);o.location=loc;aim(o,(0,0,1))
light('Front silk',(-3,-6,4),92,6);light('Large window',(-6,3.8,8),540,4);light('Bounce',(5,-4,6),148,7);light('Rim',(2,6,5),210,4)
s.world=b.data.worlds.new('Studio');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.95,.91,.83,1)
bg.inputs[1].default_value=.48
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
  a=add('ShaderNodeTexImage');a.location=(-720,320);a.image=b.data.images.load(D+'../Pistacho/v3/'+style+'.png');a.image.pack();a.extension='EXTEND'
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
  if preview and garnish!=(style=='Botanical'):continue
  name=setup(style,garnish)
  s.render.filepath=name+'.png' if not preview else '/tmp/Choclo-'+style+'.png'
  if not preview and garnish:b.ops.wm.save_as_mainfile(filepath=D+'Choclo-'+style+'.blend',compress=True)
  b.ops.render.render(write_still=True)
if preview:sys.exit(0)
setup('Botanical',True)
paper.hide_render=True
s.camera.location=(-8.9,-13.8,10.5);aim(s.camera,(0,0,1.48));s.camera.data.lens=74
s.render.filepath=D+'Choclo-Crumb.png';b.ops.render.render(write_still=True)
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
  b.ops.export_scene.gltf(filepath='/tmp/choclo-raw/'+os.path.basename(name)+'.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

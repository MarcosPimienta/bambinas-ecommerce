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
rng=n.random.default_rng(623);random.seed(703)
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
 I=n.arange((N+1)**2*(M+1),dtype=n.int32).reshape(N+1,N+1,M+1);faces=[]
 for a in [I[-1],I[0].T,I[:,0],I[:,-1].T,I[:,:,-1],I[:,:,0].T]:
  faces.append(n.stack([a[:-1,:-1],a[1:,:-1],a[1:,1:],a[:-1,1:]],-1).reshape(-1,4))
 ids,F=n.unique(n.vstack(faces),return_inverse=True);P=(n.array(n.unravel_index(ids,I.shape)).T/[N,N,M]*2-1)*h
 A=n.clip(P,-n.array(h)+r,n.array(h)-r);U=P-A;U/=n.linalg.norm(U,axis=1)[:,None];return A+r*U,U,F.reshape(-1,4)
clip=lambda t:n.clip(t,0,1)
def mix(a,b,t):return col(a)+(col(b)-col(a))*clip(t)[:,None]
def dome(P):return .52*(1-(P[:,0]/2.5)**2)*(1-(P[:,1]/2.5)**2)+.017*noise(P* [1,1,0],1.45)
P,U,F=box(328,184,[2.48,2.48,1.405],.085);P[:,2]+=1.435
z=P[:,2].copy()
# Sparse pockets cut across the face, with horizontal compression near the base.
grain=noise(P,37);fine=noise(P,65);mid=noise(P,13);large=noise(P,2.3)
pits=n.zeros(len(P));rims=pits.copy()
for axis in (0,1):
 for sign in (-1,1):
  ids=n.where(U[:,axis]*sign>.7)[0];a=P[ids,1-axis];h=z[ids]
  for i in range(235):
   x=rng.uniform(-2.49,2.49);y=rng.uniform(.09,2.8)
   rad=.017+.096*rng.random()**3
   near=n.where((abs(a-x)<rad*1.85)&(abs(h-y)<rad*1.8))[0]
   j=ids[near];dx=(a[near]-x)/rad;dy=(h[near]-y)/rad
   q=n.hypot(dx+dy*rng.uniform(-.51,.51),dy/(rng.uniform(.47,1.29)*(.61+.39*min(1,y))))+.105*grain[j]+.14*mid[j]
   pits[j]=n.maximum(pits[j],clip((1-q)*2.4)**.65*(.42+rad*4.6))
   rims[j]=n.maximum(rims[j],n.exp(-((q-1.08)/.18)**2))
P[:,2]+=dome(P)*clip(z-1.73)
P[:,:2]*=(.973+.024*z[:,None]/2.85+.017*clip((z[:,None]-2.64)*6))
side=1-abs(U[:,2])
coarse=clip((-mid-.56)*1.4)*clip(.68+.28*large)
texture=.018*large+.012*mid+.009*grain+.008*fine-.031*coarse-.06*pits+.011*rims
P+=U*(texture*(.7+.3*side)*clip(z*9+.1))[:,None]

C=mix('8c4015','ffc577',.64+.16*large+.087*mid+.11*grain+.065*fine+.066*noise(P,5)-.145*coarse)
crust=clip((z-2.695+.023*mid+.012*large)*11)
bottom=clip((.235-z+.029*grain+.021*large)*11)
x,y=P[:,:2].T
toast=clip(n.maximum(abs(x),abs(y))/2.46)
brown=mix('491909','b45215',.46-.105*toast**3+.125*grain+.091*mid+.082*large+.07*noise(P,1.1))
C=C*(1-crust[:,None])+brown*crust[:,None]
C=C*(1-bottom[:,None])+mix('863b0c','de8328',.43+.22*grain+.15*large)*bottom[:,None]
# Dark, gently undulating seam in the lower crumb
seam=z-.525-.08*noise(P,1.08)-.018*mid-.014*grain
band=n.exp(-(seam/.156)**2)*clip(.82+.14*large+.13*grain)
C+=(mix('3b170f','91502b',.42+.14*mid+.12*grain)-C)*band[:,None]
P+=U*(.014*band-.021*pits)[:,None]
# Seat each slice in the crust. Local coordinates follow each cut's oval outline.
cuts=[(-1.35,.07,1.116,.982,.49,1.2),(.01,1.39,1.18,1.01,-.93,4.5),(1.41,-.14,1.12,1.04,.62,2.6),(-.055,-1.379,1.051,1.014,-.41,5.1)]
def local(q,cut):
 x,y,w,h,a,phase=cut
 u,v=(q[:,:2]-[x,y]).T
 X=(cos(a)*u+sin(a)*v)/w;Y=(cos(a)*v-sin(a)*u)/h
 theta=n.arctan2(Y,X)
 r=n.hypot(X,Y)/(1+.037*n.sin(3*theta+phase)+.022*n.cos(5*theta-phase)+.012*n.sin(8*theta+phase))
 return r,theta
ids=n.where(z>2.56)[0];q=P[ids]*[1,1,0]
rise=clip((z[ids]-2.56)/.28)
m=noise(q,3.35);l=noise(q,1.66)
P[ids,2]+=rise*(.066*l+.038*m+.01*mid[ids])
# Split the crown where the batter rose between slices.
gap=n.abs(abs(q[:,0]) - abs(q[:,1])+.083*l+.051*m+.024*mid[ids])
tear=clip((.109-gap)*10)*clip((2.95-n.linalg.norm(q,axis=1))*.86)*rise
P[ids,2]-=.131*tear
C[ids]+=tear[:,None]*(mix('703211','e6953e',.48+.25*m+.12*grain[ids])-C[ids])
for cut in cuts:
 r,theta=local(q,cut)
 edge=r+.053*m+.024*mid[ids]+.043*l
 seat=clip((1.017-edge)*4.75)
 P[ids,2]+=rise*(.035*n.exp(-((edge-1.02)/.17)**2)-(.28+.08*l+.038*m)*seat)
 C[ids]*=(1-.26*clip((1.11-edge)*5))[:,None]
C*=n.maximum(.16,1-.57*pits-.17*coarse+.042*rims)[:,None]
cake=obj('01   Banano • bizcocho',P,F,mat('Miga dorada','d59348',.69,67,.024,True),C)
def mottled(m,low,high,scale):
 t=m.node_tree;p=t.nodes.get('Principled BSDF')
 f=t.nodes.new('ShaderNodeTexNoise');f.inputs['Scale'].default_value=scale;f.inputs['Detail'].default_value=5
 t.links.new(t.nodes.get('Texture Coordinate').outputs['Object'],f.inputs[0])
 v=t.nodes.new('ShaderNodeMapRange')
 for j,value in enumerate([.34,.64,low,high]):v.inputs[j+1].default_value=value
 t.links.new(f.outputs[0],v.inputs[0]);t.links.new(v.outputs[0],p.inputs['Roughness'])
 p.inputs['Specular IOR Level'].default_value=.29
skin=mat('Costra de azúcar tostado','993e12',.54,72,.013,True)
mottled(skin,.14,.595,5.3)
cake.data.materials.append(skin)
cake.data.polygons.foreach_set('material_index',(z[F].mean(axis=1)>2.754).astype('i'))
def food(o,amount,radius):
 t=o.data.materials[0].node_tree;p=t.nodes.get('Principled BSDF')
 p.inputs['Subsurface Weight'].default_value=amount
 p.inputs['Subsurface Scale'].default_value=radius
 p.inputs['Subsurface Radius'].default_value=(1,.7,.38)
 return t,p
t,p=food(cake,.18,.036)
add=t.nodes.new;link=t.links.new
v=add('ShaderNodeTexVoronoi');v.location=(-690,-520);v.inputs['Scale'].default_value=23
link(t.nodes.get('Texture Coordinate').outputs['Object'],v.inputs[0])
r=add('ShaderNodeValToRGB');r.location=(-440,-490);r.color_ramp.elements[0].position=.09;r.color_ramp.elements[1].position=.39
link(v.outputs[0],r.inputs[0])
q=add('ShaderNodeBump');q.location=(-140,-480);q.inputs['Strength'].default_value=.5;q.inputs['Distance'].default_value=.012
link(r.outputs[0],q.inputs['Height']);link(t.nodes.get('Bump').outputs[0],q.inputs['Normal']);link(q.outputs[0],p.inputs['Normal'])

import sys
# Baked fruit, with a shallow depression around the three seed chambers
Vs=[];Cs=[];Fs=[];count=0
for cut in cuts:
 cx,cy,w,h,a,ph=cut
 B,N,T=box(122,12,[1,1,.17],.135)
 u,v,k=B.copy().T
 X=u*n.sqrt(1-v*v*.5);Y=v*n.sqrt(1-u*u*.5)
 angle=n.arctan2(Y,X)
 shape=1+.037*n.sin(3*angle+ph)+.022*n.cos(5*angle-ph)+.012*n.sin(8*angle+ph)
 X*=w*shape;Y*=h*shape
 B[:,0]=cx+cos(a)*X-sin(a)*Y;B[:,1]=cy+sin(a)*X+cos(a)*Y
 Q=B*[1,1,0];r,theta=local(Q,cut)
 g=noise(Q,6);f=noise(Q,23);broad=noise(Q,2.3)
 t=n.arctan2(Y+.047*g+.079*sin(ph),X+.105*cos(ph)+.032*broad)+ph+r*.29+.08*g
 rays=n.cos(t*3)
 fibers=n.sin(t*43+.7*g)+.7*n.sin(t*71+ph)+.49*n.cos(t*95)
 pit=n.zeros_like(r)
 for j in range(3):
  for rr,offset in [(.17,-.18),(.257,.08),(.31,-.14),(.21,.32)]:
   d=t-2*pi*j/3-offset-rng.uniform(-.1,.1)
   pit+=n.exp(-((r*n.cos(d)-rr-rng.uniform(-.025,.025))/.047)**2-(r*n.sin(d)/.024)**2)
 core=n.exp(-(r/(.38+.133*rays+.031*g))**2)
 edge=r+.073*broad+.038*g+.013*f+.052*n.sin(4*t)
 rim=clip((edge-.51)*2.48)
 fold=.068*n.sin(ph+3*X-1.7*Y)+.047*broad+.012*g+.004*f
 B[:,2]=2.84+.88*dome(Q)+.007+k-.157+fold+.001*fibers*r+.023*rays*r-.035*core+.009*pit+.041*rim-.083*r**6
 B[:,:2]+=N[:,:2]*(.022*g+.007*f)[:,None]
 color=mix('82350a','e59313',.63+.225*broad+.081*g+.051*f+.029*fibers+.113*rays)
 color+=(mix('682308','b9611a',.43+.18*g+.11*f+.11*broad)-color)*rim[:,None]
 color+=(mix('3f2010','975526',.42+.18*f+.09*fibers)-color)*clip(1.08*core)[:,None]
 color+=(col('2d1206')-color)*clip(pit*1.58)[:,None]
 color*=clip(1.25-.4*r**3+.051*g)[:,None]
 Vs.append(B);Cs.append(color);Fs.append(T+count);count+=len(B)
fruit=obj('02   Cuatro rodajas de banano',n.vstack(Vs),n.vstack(Fs),mat('Banano caramelizado','fda712',.438,64,.005,True),n.vstack(Cs))
t,p=food(fruit,.34,.068)
mottled(fruit.data.materials[0],.14,.51,3.4)
p.inputs['Coat Weight'].default_value=.012
p.inputs['Specular IOR Level'].default_value=.26
p.inputs['Coat Roughness'].default_value=.21
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,w,size):
 a=b.data.lights.new(name,'AREA');a.energy=w;a.shape='DISK';a.size=size;o=b.data.objects.new(name,a);s.collection.objects.link(o);o.location=loc;aim(o,(0,0,1))
light('Front silk',(-3,-6,4),60,6);light('Large window',(4,3.8,8),204,1.85);light('Bounce',(5,-4,6),585,3.5);light('Rim',(2,6,5),65,2)
s.world=b.data.worlds.new('Studio');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.94,.86,.76,1)
bg.inputs[1].default_value=.32
b.ops.mesh.primitive_plane_add(size=200);floor=b.context.object;floor.name='Warm stone';floor.data.materials.append(mat('Sand','ebdabe',.84,12,.012))
b.ops.object.camera_add(location=(7.7,-14.6,13.5));cam=s.camera=b.context.object;cam.data.lens=67;aim(cam,(0,0,1.33))

import mathutils
b.context.preferences.filepaths.save_version=0
bounds=n.vstack([n.array([v.co[:] for v in o.data.vertices]) for o in (cake,fruit)])
factor=n.array([5,5,3])/n.ptp(bounds,axis=0)
for o in (cake,fruit):
 o.data.transform(mathutils.Matrix.Diagonal((*factor,1)))
 o.data.update()
b.context.preferences.filepaths.save_version=0
s.cycles.samples=10 if preview else 30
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
 
 return D+'Banano-'+style
for style in ('Botanical','Production'):
 for garnish in (True,):
  if preview or not garnish:continue
  name=setup(style,garnish)
  s.render.filepath=name+'.png' if not preview else '/tmp/Banano-'+style+'.png'
  if not preview and garnish:b.ops.wm.save_as_mainfile(filepath=D+'Banano-'+style+'.blend',compress=True)
  b.ops.render.render(write_still=True)

setup('Botanical',True)
paper.hide_render=True;paper.hide_set(True)
s.camera.location=(-12.3,-12.9,11.8);aim(s.camera,(0,0,1.21));s.camera.data.lens=80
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
else:b.ops.wm.save_as_mainfile(filepath=D+'Banano-Plated.blend',compress=True)
s.render.filepath=D+'Banano-Crumb.png';b.ops.render.render(write_still=True)
if preview:sys.exit(0)
plate.select_set(False)
paper.hide_render=False;paper.hide_set(False)
for m in (prod,bot,plain):
 t=m.node_tree;t.links.new(t.nodes.get('Principled BSDF').outputs[0],t.nodes.get('Material Output').inputs[0])
s.unit_settings.scale_length=1
for o in (cake,fruit,paper):o.scale=(.01,)*3
for style in ('Botanical','Production'):
 for garnish in (True,):
  name=setup(style,garnish)
  for o in (cake,fruit,paper):o.select_set(True)
  b.ops.export_scene.gltf(filepath='/tmp/banano2-raw/'+os.path.basename(name)+'.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

paper.select_set(False)
b.ops.export_scene.gltf(filepath=D+'Banano-Unwrapped.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')
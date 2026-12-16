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
rng=n.random.default_rng(321);random.seed(83)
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
P+=U*((.027*l+.009*v+.011*w-.066*pits+.008*noise(P,35))*clip(z*9+.13))[:,None]
C=mix('864020','f2bd74',.57+.11*l+.09*v+.13*w+.09*noise(P,4)-.36*pits-.43*clip((abs(z-1.46)-1.16)*4.3))
C*=n.maximum(.25,1-.47*pits)[:,None]
cake=obj('01   Caramelo Salado  /  baked crumb',P,F,mat('Toasted sponge','bf7944',.75,57,.028,True),C)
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

def spread(P):
 xy=P*[1,1,0];x,y=xy[:,:2].T
 radius=n.maximum(abs(x),abs(y))
 return .82*dome(xy)+.013*noise(xy,2.1)+.003*noise(xy,7)+.033*n.exp(-((radius-2.06)/.19)**2)+.017*n.sin(3*y+1.1*x)*n.exp(-.25*(x*x+y*y))
P,U,F=box(235,13,[2.357,2.372,.156],.153);P[:,2]+=2.861;P[:,0]+=.017
P[:,:2]+=U[:,:2]*(.064*noise(P*[1,1,0],1.4)+.024*noise(P*[1,1,0],4))[:,None]
P[:,2]+=spread(P)
C=mix('8e3907','e28c30',.55+.15*noise(P,1.25)+.045*noise(P,4)-.33*clip((n.max(abs(P[:,:2]),axis=1)-2.12)*4.5))
cream=obj('02   Glaseado de caramelo',P,F,mat('Caramelo ámbar','ce721d',.286,40,.0018,True),C)
t,p=food(cream,.19,.073)
p.inputs['Coat Weight'].default_value=.26
p.inputs['Coat Roughness'].default_value=.19
# Continuous drizzle, rounded where the piping direction reverses.
pts=n.array([[-2.04,-1.74],[-1.72,1.91],[-1.09,-1.96],[-.63,1.8],[-.13,-1.85],[.47,1.96],[.94,-1.91],[1.54,1.87],[2.00,-1.64]])
path=[pts[0]]
for i in range(1,len(pts)-1):
 mid=pts[i];a=.91*mid+.09*pts[i-1];b1=.91*mid+.09*pts[i+1]
 path.extend(n.linspace(path[-1],a,110)[1:])
 left=mid+[-.104,.018*n.sign(mid[1])];right=mid+[.104,.018*n.sign(mid[1])]
 path.extend([(1-u)**3*a+3*u*(1-u)**2*left+3*u*u*(1-u)*right+u**3*b1 for u in n.linspace(0,1,34)[1:]])
path.extend(n.linspace(path[-1],pts[-1],110)[1:]);path=n.array(path)
dist=n.r_[0,n.cumsum(n.linalg.norm(n.diff(path,axis=0),axis=1))]
path[:,0]+=.046*n.sin(path[:,1]*2.1+path[:,0]*1.9)+.011*n.cos(dist*3)
d=n.gradient(path,axis=0);d/=n.linalg.norm(d,axis=1)[:,None]
side=n.column_stack((-d[:,1],d[:,0]))
width=(.082+.011*n.cos(dist*1.8)+.008*n.sin(dist*3.5))*(.25+.75*clip(dist/.39))*(.23+.77*clip((dist[-1]-dist)/.63))
N=20;theta=n.arange(N)*2*pi/N
xy=path[:,None,:]+width[:,None,None]*side[:,None,:]*n.cos(theta)[None,:,None]
P=n.column_stack((xy.reshape(-1,2),n.zeros(len(path)*N)))
P[:,2]=3.017+spread(P)+(width[:,None]*(.71*n.sin(theta)-.1)).ravel()
F=[]
for i in range(len(path)-1):
 for j in range(N):
  a=i*N+j;l=i*N+(j+1)%N;F.append((a,l,l+N,a+N))
F.extend([tuple(reversed(range(N))),tuple(range(len(P)-N,len(P)))])
C=mix('7b2a04','b9510b',.46+.11*noise(P,2.7))
ribbon=obj('03   Hilo de caramelo tostado',P,F,mat('Caramelo oscuro','973d09',.246,46,.001,True),C)
t,p=food(ribbon,.13,.048);p.inputs['Coat Weight'].default_value=.3;p.inputs['Coat Roughness'].default_value=.17
V=[];F=[];C=[];scattered=[]
for j in range(26):
 while True:
  x,y=random.uniform(-2.08,2.08),random.uniform(-2.08,2.08)
  sep=n.linalg.norm(path-[x,y],axis=1);k=sep.argmin()
  if all(math.hypot(x-X,y-Y)>.31 for X,Y in scattered) and (sep[k]>width[k]+.04 or sep[k]<width[k]*.42):break
 scattered.append((x,y));z=3.017+spread(n.array([[x,y,0.]]))[0]+max(0,.61*width[k]*(1-(sep[k]/width[k])**2)**.5 if sep[k]<width[k] else 0)
 rad=random.uniform(.044,.094);ang=random.uniform(0,pi);base=len(V)
 rot=mathutils.Euler((random.uniform(-.4,.4),random.uniform(-.39,.39),ang)).to_matrix()
 shape=[(-1,-.64),(.46,-.78),(.98,-.36),(.81,.7),(-.74,.82),(-1,.24)]
 for scale,h in [(.7,-.19),(1,.18),(.82,.43),(.45,.28)]:
  for a,b1 in shape:
   q=rot@Vector((a*scale*rad,b1*scale*rad,(h+random.uniform(-.1,.1))*rad))
   V.append((x+q.x,y+q.y,z+q.z));C.append(col('fffdf6')*random.uniform(.8,1.))
 for level in range(3):
  for i in range(6):
   a=base+level*6+i;l=base+level*6+(i+1)%6;F.append((a,l,l+6,a+6))
 F.extend([tuple(reversed(range(base,base+6))),tuple(range(base+18,base+24))])
salt=obj('04   Escamas de sal marina',V,F,mat('Cristales de sal','fffdf6',.32,45,.004,True),n.array(C))
for face in salt.data.polygons:face.use_smooth=False
food(salt,.29,.019)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,w,size):
 a=b.data.lights.new(name,'AREA');a.energy=w;a.shape='DISK';a.size=size;o=b.data.objects.new(name,a);s.collection.objects.link(o);o.location=loc;aim(o,(0,0,1))
light('Front silk',(-3,-6,4),92,6);light('Large window',(-6,2,8),685,5);light('Bounce',(5,-4,6),148,7);light('Rim',(2,6,5),210,4)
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
for o in (cake,cream,ribbon,salt):
 o.data.transform(mathutils.Matrix.Diagonal((*factor,1)))
 o.data.update()
b.context.preferences.filepaths.save_version=0
s.cycles.samples=10 if preview else 22
s.render.resolution_x=s.render.resolution_y=700 if preview else 1280
s.camera.location=(-10.35,-13.4,14.35);s.camera.data.lens=78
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
 for o in (ribbon,salt):o.hide_render=not garnish;o.hide_set(not garnish)
 return D+'Caramelo-Salado-'+style+('-Garnish' if garnish else '')
for style in ('Botanical','Production'):
 for garnish in (True,False):
  if preview and garnish!=(style=='Botanical'):continue
  name=setup(style,garnish)
  s.render.filepath=name+'.png' if not preview else '/tmp/Caramelo-Salado-'+style+'.png'
  if not preview and garnish:b.ops.wm.save_as_mainfile(filepath=D+'Caramelo-Salado-'+style+'.blend',compress=True)
  b.ops.render.render(write_still=True)
if preview:sys.exit(0)
for m in (prod,bot,plain):
 t=m.node_tree;t.links.new(t.nodes.get('Principled BSDF').outputs[0],t.nodes.get('Material Output').inputs[0])
s.unit_settings.scale_length=1
for o in (cake,cream,ribbon,salt,paper):o.scale=(.01,)*3
for style in ('Botanical','Production'):
 for garnish in (True,False):
  name=setup(style,garnish)
  for o in (cake,cream,paper):o.select_set(True)
  for o in (ribbon,salt):o.select_set(garnish)
  b.ops.export_scene.gltf(filepath='/tmp/bambinas-caramelo/'+os.path.basename(name)+'.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

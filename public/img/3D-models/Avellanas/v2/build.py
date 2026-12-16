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
rng=n.random.default_rng(211);random.seed(34)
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
cake=obj('01   Avellanas orgánicas  /  baked crumb',P,F,mat('Toasted sponge','bf7944',.75,57,.028,True),C)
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
 x,y=P[:,:2].T
 a=n.hypot(x+3.95,y+1.47)+.016*noise(P,1.6)
 b=n.hypot(x-1.25,y-4.68)
 g=lambda d,w:n.exp(-(d/w)**2)
 swipe=(.085*g(a-4.05,.19)-.044*g(a-4.29,.14)+.018*g(a-4.52,.065)+.049*g(a-3.08,.21)-.022*g(a-3.31,.13)+.0013*n.sin(27*a+noise(P,1.4))*g(a-3.7,1.13))*clip(1.06-.57*y)
 curl=(.084*g(b-3.92,.2)-.039*g(b-4.15,.12)+.018*g(b-4.41,.08)+.0008*n.sin(b*28+noise(P,1.7)))*clip(x+1.5)
 return dome(P)*.87+.012*noise(P,2.4)+.002*noise(P,10)+swipe+curl
P,U,F=box(245,12,[2.38,2.37,.158],.147);P[:,2]+=2.875;P[:,0]-=.021
P[:,:2]+=U[:,:2]*(.048*noise(P,1.6)+.016*noise(P,5)+.006*noise(P,16))[:,None]
P[:,2]+=spread(P)
C=mix('33150e','643018',.46+.093*noise(P,2)+.05*noise(P,9)+.04*noise(P,31))
cream=obj('02   Crema de avellanas y cacao puro',P,F,mat('Avellana y cacao','562611',.337,51,.0039,True),C)
t,p=food(cream,.065,.027)
p.inputs['Coat Weight'].default_value=.094
p.inputs['Coat Roughness'].default_value=.265
def surface(x,y):return 3.033+spread(n.array([[x,y,3.033]]))[0]
# Cut kernels with a toasted skin, a pale interior and a central seam.
V=[];F=[];C=[]
spots=[(-1.69,.87,.347),(-1.16,1.24,.249),(-.28,1.52,.36),(.98,1.23,.324),(1.47,.72,.244),(.25,.12,.405),(-1.38,-.82,.334),(-.84,-1.25,.259),(1.02,-1.19,.381)]
for j,(x,y,r) in enumerate(spots):
 rot=mathutils.Euler((random.uniform(-.58,.58),random.uniform(-.65,.65),random.random()*6.28)).to_matrix()
 cut=j not in (1,4,6)
 profile=[(.001,-.82),(.35,-.76),(.68,-.61),(.87,-.4),(.97,-.17),(1,0),(.98,.15)]
 profile+=([(.94,.23),(.86,.245),(.72,.244),(.55,.248),(.34,.24),(.2,.228),(.1,.184),(.001,.152)] if cut else [(.88,.36),(.74,.54),(.56,.68),(.35,.78),(.18,.83),(.001,.87)])
 base=len(V);N=52;z=surface(x,y)+r*(.47 if cut else .13)
 for k,(rad,h) in enumerate(profile):
  for i in range(N):
   a=2*pi*i/N;rr=rad*(1+.039*sin(3*a+j)+.021*cos(5*a)+.023*sin(11*a+j)+.012*sin(17*a+2*j))
   xx=rr*cos(a);yy=rr*sin(a)*(.85-.14*xx)
   zz=h+.016*cos(5*a+j)*rad+.008*sin(13*a)*rad
   if cut and k>7:zz-=.079*math.exp(-(yy/.059)**2)*max(0,1-rad)
   pos=rot@Vector((xx*r,yy*r,zz*r));V.append((x+pos.x,y+pos.y,z+pos.z))
   if cut and (k>=9 or (k==8 and sin(11*a+j)+cos(7*a)>.05)):
    c=col('efc58a')*(.98-.34*rad**6-.38*math.exp(-(yy/.12)**2)*(1-rad)+.034*cos(8*a))
   else:
    d=max(0,min(1,.32+.27*cos(3*a+6*h+j)+.23*sin(13*a+j+3*h)+.12*sin(34*a+9*h)+.19*cos(7*a-8*h+j)+.16*sin(17*h+5*a)))
    c=col('5d2412')*(1-d)+col('d78d43')*d
   C.append(c*random.uniform(.91,1.06))
   if k:
    q=base+k*N+i;l=base+k*N+(i+1)%N;F.append((q-N,l-N,l,q))
 F.extend([tuple(reversed(range(base,base+N))),tuple(range(len(V)-N,len(V)))])
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1);bm.verts.index_update()
for j in range(191):
 x,y,_=random.choice(spots);x+=random.gauss(0,.47);y+=random.gauss(0,.47)
 if j>=135:x,y=random.uniform(-2.14,2.14),random.uniform(-2.14,2.14)
 if max(abs(x),abs(y))>2.16 or any(math.hypot(x-X,y-Y)<R*1.09 for X,Y,R in spots):continue
 r=.018+.103*random.random()**2 if j<135 else random.uniform(.042,.104);z=surface(x,y)+r*.17;idx=len(V)
 shade=col(random.choice(['f2c67e','d99149','ae5d29','f7daa1']))
 for v in bm.verts:
  a,b1,c=v.co*random.uniform(.67,1.36);V.append((x+a*r,y+b1*r*.83,z+c*r*.65));C.append(shade*random.uniform(.68,1.16))
 for f in bm.faces:F.append(tuple(idx+v.index for v in f.verts))
bm.free()
nuts=obj('03   Avellanas tostadas • opcional',V,F,mat('Avellana tostada','d69d56',.52,44,.018,True),n.array(C))
food(nuts,.12,.036)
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
nuts.hide_render=True;nuts.hide_set(True)
import mathutils
b.context.preferences.filepaths.save_version=0
bounds=n.vstack([n.array([v.co[:] for v in o.data.vertices]) for o in (cake,cream)])
factor=n.array([5,5,3])/n.ptp(bounds,axis=0)
for o in (cake,cream,nuts):
 o.data.transform(mathutils.Matrix.Diagonal((*factor,1)))
 o.data.update()
b.context.preferences.filepaths.save_version=0
s.cycles.samples=10 if preview else 19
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
 nuts.hide_render=not garnish;nuts.hide_set(not garnish)
 return D+'Avellanas-'+style+('-Garnish' if garnish else '')
for style in ('Botanical','Production'):
 for garnish in (True,):
  if preview and garnish!=(style=='Botanical'):continue
  name=setup(style,garnish)
  s.render.filepath=name+'.png' if not preview else '/tmp/Avellanas-'+style+'.png'
  if not preview:b.ops.wm.save_as_mainfile(filepath=D+'Avellanas-'+style+'.blend',compress=True)
  b.ops.render.render(write_still=True)
if preview:sys.exit(0)
for m in (prod,bot,plain):
 t=m.node_tree;t.links.new(t.nodes.get('Principled BSDF').outputs[0],t.nodes.get('Material Output').inputs[0])
s.unit_settings.scale_length=1
for o in (cake,cream,nuts,paper):o.scale=(.01,)*3
for style in ('Botanical','Production'):
 for garnish in (True,):
  name=setup(style,garnish)
  for o in (cake,cream,paper):o.select_set(True)
  nuts.select_set(garnish)
  b.ops.export_scene.gltf(filepath='/tmp/avellanas-extra/'+os.path.basename(name)+'.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

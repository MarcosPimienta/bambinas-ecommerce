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
rng=n.random.default_rng(74);random.seed(34)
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
C=mix('864020','e5b574',.57+.11*l+.09*v+.13*w+.09*noise(P,4)-.36*pits-.43*clip((abs(z-1.46)-1.16)*4.3))
C*=n.maximum(.25,1-.47*pits)[:,None]
cake=obj('01   Pistacho  /  baked crumb',P,F,mat('Toasted sponge','bf7944',.75,57,.028,True),C)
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
def spread(P):
 x,y=P[:,:2].T
 arc=n.hypot(x+5.4,y+1.5)
 a=arc+.024*noise(P,2)
 swipe=.041*n.exp(-((a-4.87)/.15)**2)-.022*n.exp(-((a-5.04)/.1)**2)
 b=n.hypot(x-1.9,y-5.2)+.03*noise(P,1.8)
 return dome(P)+.017*noise(P,3)+.004*noise(P,11)+.003*noise(P,23)+swipe*clip(1.3-.6*y)+.037*n.exp(-((b-4.32)/.16)**2)*clip(x+.4)+.005*n.sin(arc*17)*clip(-x)
P,U,F=box(245,8,[2.34,2.394,.104],.095);P[:,2]+=2.844;P[:,0]-=.058
P[:,:2]+=U[:,:2]*(.079*noise(P,1.6)+.021*noise(P,6)+.013*noise(P,16))[:,None]
P[:,2]+=spread(P)
C=mix('857529','c7c665',.55+.102*noise(P,2)+.11*noise(P,14)+.12*noise(P,29))
cream=obj('02   Crema de pistacho',P,F,mat('Stone-ground pistachio','b5a651',.285,42,.008,True),C)
t,p=food(cream,.22,.058)
p.inputs['Coat Weight'].default_value=.105
p.inputs['Coat Roughness'].default_value=.24
import bmesh
def bits(big):
 bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2 if big else 1,radius=1);bm.verts.index_update();V=n.array([list(v.co) for v in bm.verts]);F=n.array([[v.index for v in f.verts] for f in bm.faces]);bm.free()
 N=145 if big else 1150
 A=rng.uniform(-2.23,2.23,(N,3));A[:,2]=2.948;A[:,2]+=spread(A)
 R=((.052+.235*rng.random(N)**2.15) if big else rng.uniform(.008,.039,N))[:,None,None]
 B=V[None,:,:]*rng.uniform(.63,1.32,(N,len(V),1))*R*[1,.71,.54];ang=rng.uniform(0,6.28,(N,1));X,Y=B[:,:,0].copy(),B[:,:,1].copy();B[:,:,0]=X*n.cos(ang)-Y*n.sin(ang);B[:,:,1]=Y*n.cos(ang)+X*n.sin(ang)
 if big:
  # Space the largest pieces, letting fine fragments gather alongside them.
  order=n.argsort(-R[:,0,0]);placed=[]
  for i in order:
   for attempt in range(60):
    if all(n.linalg.norm(A[i,:2]-A[k,:2])>.84*(R[i,0,0]+R[k,0,0]) for k in placed):break
    A[i,:2]=rng.uniform(-2.1,2.1,2)
   placed.append(i)
  A[:,2]=2.948;A[:,2]+=spread(A)
  B=V[None,:,:]*rng.uniform(.9,1.09,(N,len(V),1))
  B[:,:,1]*=1-.23*B[:,:,0]
  cut=rng.uniform(-.1,.72,(N,1))+.26*B[:,:,1]
  B[:,:,0]=n.minimum(B[:,:,0],cut)
  B[:,:,2]=n.minimum(B[:,:,2],rng.uniform(.28,.93,(N,1))+.24*B[:,:,0]-.23*B[:,:,1])
  B*=R*[1.22,.715,.61]
  from mathutils import Euler
  for i in range(N):
   B[i]=B[i]@n.array(Euler((rng.uniform(-.7,.7),rng.uniform(-.65,.7),ang[i,0])).to_matrix()).T
  A[:,2]+=-B[:,:,2].min(axis=1)*.68
 else:A[:,2]-=R[:,0,0]*.16
 colors=['87902d','c3b641','e2ce78','b29451','9aab31','88543a'] if big else ['857234','dccc78','675027','b79d4e','d5c578','9c943e','c7b55e']
 C=rng.choice(n.array([col(c) for c in colors]),N)[:,None,:]*rng.uniform(.68,1.23,(N,len(V),1))
 if big:
  core=rng.choice(n.array([col(c) for c in ['a7b132','bdc439','e5cc61','8eaa26','d6b846']]),N)
  skin=rng.choice(n.array([col(c) for c in ['80502d','774033','9e743b','716025']]),N)
  h=clip((V[None,:,1]+rng.uniform(-.85,.16,(N,1))+.17*rng.normal(size=(N,len(V))))*3)[:,:,None]
  C=(core[:,None,:]*(1-h)+skin[:,None,:]*h)*rng.uniform(.74,1.2,(N,len(V),1))
  C[:,V[:,0]>.53]=.52*C[:,V[:,0]>.53]+.48*col('eee08b')
 return obj('04   Optional  /  chopped kernels' if big else '03   Ground nuts and skins',(A[:,None,:]+B).reshape(-1,3),(F[None,:,:]+n.arange(N)[:,None,None]*len(V)).reshape(-1,3),mat('Roasted kernels' if big else 'Nut meal','aba448',.51,36,.034,True),C.reshape(-1,3))
meal=bits(False);nuts=bits(True)
food(nuts,.105,.022)
for face in nuts.data.polygons:
 if face.normal.z>.75 and rng.random()<.44:face.use_smooth=False
V=[];F=[];N=800
for j in range(31):
 u=j/30
 for i in range(N):
  t=2*pi*i/N;d=(abs(cos(t))**12+abs(sin(t))**12)**(-1/12);a=sin(t*58+1.6*sin(9*t)+u*sin(7*t)+.28*sin(21*t+u));corner=(d-1)/.335
  r=(2.6+.63*u+.19*u*u+.146*u*a+.112*u*sin(5*t)+.067*u*sin(13*t)+.04*u*sin(25*t+u*3))*d
  z=.01+u*(1.64+.78*corner+.24*sin(5*t)+.15*sin(8*t)+.04*a+.54*sin(t)+.082*sin(19*t))
  V.append((r*cos(t),r*sin(t),z))
  if j:
   k=(j-1)*N+i;l=(j-1)*N+(i+1)%N;F.append((k,l,l+N,k+N))
F.append(tuple(reversed(range(N))))
paper=obj('05   Pleated baking cup',V,F,mat('Ivory parchment','fff8e7',.68,60,.005));mod=paper.modifiers.new('Paper thickness','SOLIDIFY');mod.thickness=.004
t=paper.data.materials[0].node_tree
p=t.nodes.get('Principled BSDF');out=t.nodes.get('Material Output');out.location=(690,150)
tr=t.nodes.new('ShaderNodeBsdfTranslucent');tr.location=(30,-490);tr.inputs[0].default_value=(*col('fff6df'),1)
mx=t.nodes.new('ShaderNodeMixShader');mx.location=(425,180);mx.inputs[0].default_value=.44
t.links.new(p.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);clear=t.nodes.new('ShaderNodeBsdfTransparent');clear.location=(390,-190)
veil=t.nodes.new('ShaderNodeMixShader');veil.location=(670,100);out.location=(940,130)
veil.inputs[0].default_value=.24
t.links.new(mx.outputs[0],veil.inputs[1]);t.links.new(clear.outputs[0],veil.inputs[2]);t.links.new(veil.outputs[0],out.inputs[0])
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
bounds=n.vstack([n.array([v.co[:] for v in o.data.vertices]) for o in (cake,cream,meal)])
factor=n.array([5,5,3])/n.ptp(bounds,axis=0)
for o in (cake,cream,meal,nuts):
 o.data.transform(mathutils.Matrix.Diagonal((*factor,1)))
 o.data.update()
if preview:D='/tmp/v2-'
s.render.filepath=D+'Pistacho.png' 
for o in s.objects:o.select_set(False)
b.context.view_layer.objects.active=cake;cake.select_set(True)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA';sp.overlay.show_overlays=False;sp.shading.color_type='VERTEX'
if not preview:b.ops.wm.save_as_mainfile(filepath=D+'Pistacho.blend',compress=True)
b.ops.render.render(write_still=True)
nuts.hide_set(False);nuts.hide_render=False
s.render.filepath=D+'Pistacho-Garnish.png';b.ops.render.render(write_still=True)
if preview:sys=__import__('sys');sys.exit(0)
# Use a single ivory surface in glTF viewers.
t.links.new(p.outputs[0],out.inputs[0])
for o in [cake,cream,meal,paper]:
 o.select_set(True);o.scale=(.01,)*3
s.unit_settings.scale_length=1
b.ops.export_scene.gltf(filepath=D+'Pistacho.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='NONE')
nuts.select_set(True);nuts.scale=(.01,)*3
b.ops.export_scene.gltf(filepath=D+'Pistacho-Garnish.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='NONE')
for file in ('Pistacho','Pistacho-Garnish'):
 b.ops.wm.read_factory_settings(use_empty=True)
 b.ops.import_scene.gltf(filepath=D+file+'.glb')
 b.context.view_layer.update()
 parts=list(b.context.scene.objects)
 assert len(parts)==(4 if file=='Pistacho' else 5)
 bounds=n.array([o.matrix_world@Vector(c) for o in parts if o.name[:2] in ('01','02','03') for c in o.bound_box])
 print(file,n.ptp(bounds,axis=0)*1000)
 assert n.allclose(n.ptp(bounds,axis=0)*1000,[50,50,30],atol=.01)
 for o in parts:
  if not o.name.startswith('05'):assert len(o.data.color_attributes)>0

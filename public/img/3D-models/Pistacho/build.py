import bpy as b,numpy as n,os,math,random
from mathutils import Vector
from math import sin,cos,pi
D=os.path.dirname(os.path.abspath(__file__))+'/'
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.unit_settings.scale_length=.01;s.unit_settings.length_unit='MILLIMETERS'
s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=True;s.cycles.max_bounces=5
s.render.resolution_x=s.render.resolution_y=1440;s.render.resolution_percentage=100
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
v=noise(P,8);w=noise(P,20);l=noise(P,2);pits=clip((-v-.65)*1.25)+.58*clip(-w-.4)
z=P[:,2].copy();P[:,2]+=dome(P)*clip(z-1.73)
P[:,:2]*=(.988+.012*z[:,None]/2.85)
P+=U*((.032*l+.012*v+.014*w-.073*pits+.008*noise(P,39))*clip(z*9+.13))[:,None]
C=mix('80411e','e1ab62',.53+.19*l+.17*v+.16*w+.14*noise(P,4)-.42*pits-.33*clip((abs(z-1.46)-1.08)*4))
C*=n.maximum(.25,1-.47*pits)[:,None]
cake=obj('01   Pistacho  /  baked crumb',P,F,mat('Toasted sponge','bf7944',.77,42,.037,True),C)
def spread(P):
 x,y=P[:,:2].T
 arc=n.hypot(x+5.4,y+1.5)
 return dome(P)+.023*noise(P,3)+.008*noise(P,11)+.006*noise(P,23)+.025*n.exp(-((arc-4.9)/.11)**2)-.024*n.exp(-((arc-5.04)/.08)**2)+.0025*n.sin(arc*23+noise(P,2))
P,U,F=box(245,8,[2.34,2.394,.104],.095);P[:,2]+=2.844;P[:,0]-=.058
P[:,:2]+=U[:,:2]*(.075*noise(P,1.6)+.036*noise(P,6)+.022*noise(P,16))[:,None]
P[:,2]+=spread(P)
C=mix('736821','bdba57',.51+.13*noise(P,2)+.19*noise(P,14)+.18*noise(P,29))
cream=obj('02   Crema de pistacho',P,F,mat('Stone-ground pistachio','b5a651',.32,34,.014,True),C)
import bmesh
def bits(big):
 bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2 if big else 1,radius=1);bm.verts.index_update();V=n.array([list(v.co) for v in bm.verts]);F=n.array([[v.index for v in f.verts] for f in bm.faces]);bm.free()
 N=136 if big else 1550
 A=rng.uniform(-2.23,2.23,(N,3));A[:,2]=2.948;A[:,2]+=spread(A)
 R=(rng.uniform(.055,.253,N) if big else rng.uniform(.009,.048,N))[:,None,None]
 B=V[None,:,:]*rng.uniform(.63,1.32,(N,len(V),1))*R*[1,.71,.54];ang=rng.uniform(0,6.28,(N,1));X,Y=B[:,:,0].copy(),B[:,:,1].copy();B[:,:,0]=X*n.cos(ang)-Y*n.sin(ang);B[:,:,1]=Y*n.cos(ang)+X*n.sin(ang)
 A[:,2]+=R[:,0,0]*(.24 if big else -.11)
 colors=['87902d','c3b641','e2ce78','b29451','9aab31','88543a'] if big else ['857234','dccc78','675027','b79d4e','d5c578','9c943e','c7b55e']
 C=rng.choice(n.array([col(c) for c in colors]),N)[:,None,:]*rng.uniform(.68,1.23,(N,len(V),1))
 if big:
  C[B[:,:,2]>.25*R[:,:,0]]=C[B[:,:,2]>.25*R[:,:,0]]*.63+col('dfcd68')*.37
 return obj('04   Optional  /  chopped kernels' if big else '03   Ground nuts and skins',(A[:,None,:]+B).reshape(-1,3),(F[None,:,:]+n.arange(N)[:,None,None]*len(V)).reshape(-1,3),mat('Roasted kernels' if big else 'Nut meal','aba448',.51,36,.034,True),C.reshape(-1,3))
meal=bits(False);nuts=bits(True)
V=[];F=[];N=800
for j in range(31):
 u=j/30
 for i in range(N):
  t=2*pi*i/N;d=(abs(cos(t))**12+abs(sin(t))**12)**(-1/12);a=sin(t*64+1.2*sin(9*t)+u*sin(7*t));corner=(d-1)/.335
  r=(2.585+.84*u+.14*u*a+.08*u*sin(5*t)+.042*u*sin(13*t))*d
  z=.01+u*(1.55+.62*corner+.19*sin(5*t)+.12*sin(8*t)+.065*a+.39*sin(t))
  V.append((r*cos(t),r*sin(t),z))
  if j:
   k=(j-1)*N+i;l=(j-1)*N+(i+1)%N;F.append((k,l,l+N,k+N))
F.append(tuple(reversed(range(N))))
paper=obj('05   Pleated baking cup',V,F,mat('Ivory parchment','fff8e7',.68,60,.005));mod=paper.modifiers.new('Paper thickness','SOLIDIFY');mod.thickness=.006
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,w,size):
 a=b.data.lights.new(name,'AREA');a.energy=w;a.shape='DISK';a.size=size;o=b.data.objects.new(name,a);s.collection.objects.link(o);o.location=loc;aim(o,(0,0,1))
light('Front silk',(-3,-6,4),165,5);light('Large window',(-5,3,8),555,6);light('Bounce',(5,-4,6),210,7);light('Rim',(2,6,5),125,4)
s.world=b.data.worlds.new('Studio');s.world.color=(.66,.61,.54)
b.ops.mesh.primitive_plane_add(size=200);floor=b.context.object;floor.name='Warm stone';floor.data.materials.append(mat('Sand','e4cfac',.84,12,.012))
b.ops.object.camera_add(location=(8.4,-14.6,12.9));cam=s.camera=b.context.object;cam.data.lens=67;aim(cam,(0,0,1.33))
nuts.hide_render=True;nuts.hide_set(True)
import mathutils
b.context.preferences.filepaths.save_version=0
bounds=n.vstack([n.array([v.co[:] for v in o.data.vertices]) for o in (cake,cream,meal)])
factor=n.array([5,5,3])/n.ptp(bounds,axis=0)
for o in (cake,cream,meal,nuts):
 o.data.transform(mathutils.Matrix.Diagonal((*factor,1)))
 o.data.update()
s.render.filepath=D+'Pistacho.png'
for o in s.objects:o.select_set(False)
b.context.view_layer.objects.active=cake;cake.select_set(True)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA';sp.overlay.show_overlays=False;sp.shading.color_type='VERTEX'
b.ops.wm.save_as_mainfile(filepath=D+'Pistacho.blend',compress=True)
b.ops.render.render(write_still=True)
nuts.hide_set(False);nuts.hide_render=False
s.render.filepath=D+'Pistacho-Garnish.png';b.ops.render.render(write_still=True)
for o in [cake,cream,meal,paper]:
 o.select_set(True);o.scale=(.01,)*3
s.unit_settings.scale_length=1
b.ops.export_scene.gltf(filepath=D+'Pistacho.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='NONE')
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=D+'Pistacho.glb')
for o in b.context.scene.objects:print(o.name,tuple(round(x*1000,2) for x in o.dimensions),len(o.data.color_attributes))

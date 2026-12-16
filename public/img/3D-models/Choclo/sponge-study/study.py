import bpy as b,numpy as n,os,math,random,mathutils
from math import sin,cos,pi
from pathlib import Path
D=Path(__file__).resolve().parent
b.ops.wm.open_mainfile(filepath=str(D.parent/'v2/Choclo-Plated.blend'))
s=b.context.scene
old=next(o for o in s.objects if o.name.startswith('01 '))
src=(D.parent/'v2/build.py').read_text()
exec(src[src.index('rng=n.random'):src.index('P,U,F=box')].replace('n.arange((N+1)**2*(M+1))','n.arange((N+1)**2*(M+1),dtype=n.int32)'))
P,U,F=box(328,184,[2.48,2.48,1.405],.098);P[:,2]+=1.435
z=P[:,2].copy()
# Sparse pockets cut across the face, with horizontal compression near the base.
grain=noise(P,37);fine=noise(P,65);mid=noise(P,13);large=noise(P,2.3)
pits=n.zeros(len(P));rims=pits.copy()
for axis in (0,1):
 for sign in (-1,1):
  ids=n.where(U[:,axis]*sign>.7)[0];a=P[ids,1-axis];h=z[ids]
  for i in range(258):
   x=rng.uniform(-2.49,2.49);y=rng.uniform(.09,2.8)
   rad=.018+.098*rng.random()**3
   near=n.where((abs(a-x)<rad*1.85)&(abs(h-y)<rad*1.8))[0]
   j=ids[near];dx=(a[near]-x)/rad;dy=(h[near]-y)/rad
   q=n.hypot(dx+dy*rng.uniform(-.51,.51),dy/(rng.uniform(.47,1.29)*(.61+.39*min(1,y))))+.105*grain[j]+.14*mid[j]
   pits[j]=n.maximum(pits[j],clip((1-q)*2.4)**.65*(.42+rad*4.6))
   rims[j]=n.maximum(rims[j],n.exp(-((q-1.08)/.18)**2))
P[:,2]+=dome(P)*clip(z-1.73)
P[:,:2]*=(.98+.025*z[:,None]/2.85)
side=1-abs(U[:,2])
coarse=clip((-mid-.56)*1.4)*clip(.68+.28*large)
texture=.017*large+.012*mid+.009*grain+.007*fine-.022*coarse-.091*pits+.011*rims
P+=U*(texture*(.7+.3*side)*clip(z*9+.1))[:,None]
C=mix('cc8636','ffe58d',.73+.082*large+.10*mid+.135*grain+.085*fine+.10*noise(P,5)-.12*coarse)
bits=clip((noise(P,8)-.88)*3)
C+=bits[:,None]*(col('ffcd46')-C)*.72
crust=clip((z-2.674+.028*mid+.021*large)*8.7)
bottom=clip((.236-z+.032*grain+.022*large)*9.5)
for mask,c in [(crust,mix('8c390c','efa23b',.49+.18*grain+.14*mid+.13*large)),(bottom,mix('73340b','cc7726',.56+.22*grain+.15*large))]:
 C=C*(1-mask[:,None])+c*mask[:,None]
C*=n.maximum(.19,1-.46*pits-.17*coarse+.042*rims)[:,None]
m=old.data.materials[0].copy();t=m.node_tree;p=t.nodes.get('Principled BSDF')
p.inputs['Roughness'].default_value=.56;p.inputs['Subsurface Weight'].default_value=.24;p.inputs['Subsurface Scale'].default_value=.033
t.nodes.get('Noise Texture').inputs['Scale'].default_value=74
t.nodes.get('Voronoi Texture').inputs['Scale'].default_value=49
t.nodes.get('Bump.001').inputs['Strength'].default_value=.27
lo,hi=n.array([list(c) for c in old.bound_box]).min(0),n.array([list(c) for c in old.bound_box]).max(0)
P=(P-P.min(0))/n.ptp(P,axis=0)*(hi-lo)+lo
name=old.name;b.data.objects.remove(old,do_unlink=True)
cake=obj(name,P,F,m,C)
s.render.filepath=str(D/'Choclo-Sponge.png')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(D/'Choclo-Sponge.blend'),compress=True)
b.ops.render.render(write_still=True)

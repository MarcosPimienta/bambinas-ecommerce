import json,struct,glob,math,io,os,random
from PIL import Image,ImageChops,ImageOps
from pathlib import Path
os.chdir(Path(__file__).parent)
def pad(b,ch=b'\0'):return b+ch*(-len(b)%4)
def wax(style):
 im=Image.open('../../Pistacho/v3/'+style+'.png').convert('RGB')
 # Preserve ink density independently of the wax film.
 ink=ImageOps.invert(im.getchannel('R')).point(lambda v:min(255,v*(255/(200 if style=='Botanical' else 95))))
 rng=random.Random(87)
 def layer(w,h,sd):
  return Image.frombytes('L',(w,h),bytes(max(0,min(255,round(rng.gauss(128,sd)))) for _ in range(w*h))).resize(im.size,Image.Resampling.BICUBIC)
 grain=ImageChops.add(layer(43,28,10),layer(165,108,7),offset=-128)
 grain=ImageChops.add(grain,layer(990,645,6),offset=-128)
 a=grain.point(lambda v:max(145,min(228, v+57)))
 a=Image.composite(Image.new('L',im.size,254),a,ink)
 paper=grain.point(lambda v:max(190,min(255,round(242+(v-128)*.52))))
 rgb=Image.merge('RGB',[paper,paper.point(lambda v:max(0,v-8)),paper.point(lambda v:max(0,v-21))])
 im=Image.composite(im,rgb,ink);im.putalpha(a)
 buf=io.BytesIO();im.save(buf,'PNG');return buf.getvalue()
def fix(path,tex):
 raw=path.read_bytes();size=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+size]);data=bytearray(raw[28+size:])
 views=d['bufferViews'];acc=d['accessors'];mesh=d['meshes'][-1];main,flap,base=mesh['primitives']
 def offset(idx):return views[acc[idx]['bufferView']].get('byteOffset',0)+acc[idx].get('byteOffset',0)
 def read(idx,form):return list(struct.iter_unpack(form,data[offset(idx):offset(idx)+struct.calcsize(form)*acc[idx]['count']]))
 for pr in [main,flap,base]:
  # Keep one double-sided surface. Remove the solidify modifier's duplicate shell and rim.
  pos=pr['attributes']['POSITION'];norm=pr['attributes']['NORMAL'];ind=pr['indices']
  N=acc[pos]['count']//2;P=read(pos,'<3f')[:N];faces=[f for f in struct.iter_unpack('<3H',data[offset(ind):offset(ind)+acc[ind]['count']*2]) if max(f)<N]
  assert len(faces)==(17664 if pr==main else 7440 if pr==flap else 2),len(faces)
  ns=[[0.,0.,0.] for _ in P]
  for j,(a,b,c) in enumerate(faces):
   struct.pack_into('<3H',data,offset(ind)+6*j,a,b,c)
   x,y,z=[l-r for l,r in zip(P[b],P[a])];u,v,w=[l-r for l,r in zip(P[c],P[a])]
   for k in (a,b,c):
    ns[k][0]+=y*w-z*v;ns[k][1]+=z*u-x*w;ns[k][2]+=x*v-y*u
  for j,vec in enumerate(ns):
   length=math.hypot(*vec);unit=[x/length for x in vec] if length else [0,1,0]
   struct.pack_into('<3f',data,offset(norm)+12*j,*unit)
  for idx in pr['attributes'].values():acc[idx]['count']=N
  acc[pos].update(min=list(map(min,zip(*P))),max=list(map(max,zip(*P))))
  acc[ind]['count']=3*len(faces)
  for key in ('min','max'):acc[ind].pop(key,None)
 for material in d['materials']:
  if material['name'] in ('Quesito fresco','Maíz tierno'):
   factor=.675 if material['name']=='Quesito fresco' else .79
   material['pbrMetallicRoughness']['baseColorFactor']=[factor,factor,factor,1]
 mat=d['materials'][main['material']];mat['alphaMode']='BLEND';mat['doubleSided']=True
 mat['pbrMetallicRoughness']['roughnessFactor']=.84
 if flap['material']==base['material']:
  flap['material']=len(d['materials']);d['materials'].append(dict(name='Folded wax',doubleSided=True,alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorFactor=[.89,.82,.73,.74],metallicFactor=0,roughnessFactor=.84)))
 vi=d['images'][0]['bufferView'];views[vi].update(byteOffset=len(data),byteLength=len(tex));data.extend(pad(tex))
 d['buffers'][0]['byteLength']=len(data)
 js=pad(json.dumps(d,separators=(',',':')).encode(),b' ')
 out=struct.pack('<4s4I',b'glTF',2,28+len(js)+len(data),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(data),b'BIN\0')+data
 Path(path.stem+'-Babylon.glb').write_bytes(out)
for style in ('Botanical','Production'):
 tex=wax(style)
 for p in Path('/tmp/choclo2-raw').glob('*'+style+'*.glb'):fix(p,tex)

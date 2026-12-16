import bpy, numpy as np, json,struct
from pathlib import Path
root=Path(__file__).parent
bpy.ops.wm.open_mainfile(filepath=str(root/'Banano-Plated.blend'))
cake=next(o for o in bpy.context.scene.objects if o.name.startswith('01 '))
me=cake.data
xyz=np.empty(len(me.vertices)*3,'f')
me.vertices.foreach_get('co',xyz)
xyz=xyz.reshape(-1,3)[:,[0,2,1]]*np.array([1,1,-1],'f')
colors=np.empty(len(me.vertices)*4,'f')
me.color_attributes['Color'].data.foreach_get('color',colors)
colors=colors.reshape(-1,4)[:,:3]
lookup={tuple(v):i for i,v in enumerate(np.rint(xyz*1e6).astype(int)) if v[1]>1850000}
for path in root.glob('*.glb'):
 b=bytearray(path.read_bytes());s=struct.unpack_from('<I',b,12)[0]
 d=json.loads(b[20:20+s]);a=d['meshes'][0]['primitives'][1]['attributes']
 def view(attr):
  acc=d['accessors'][a[attr]]
  start=28+s+d['bufferViews'][acc['bufferView']]['byteOffset']+acc.get('byteOffset',0)
  return np.frombuffer(b,'<f',acc['count']*3,start).reshape(-1,3)
 pos=view('POSITION');c=view('COLOR_0')
 print(pos.min(0),pos.max(0))
 ids=np.array([lookup.get(tuple(v),-1) for v in np.rint(pos*1e6).astype(int)])
 assert sum(ids<0)<200
 for i in np.where(ids<0)[0]:
  ids[i]=np.argmin(np.sum((xyz-pos[i])**2,axis=1))
 assert np.max(np.abs(xyz[ids]-pos))<.000002
 c[:]=colors[ids]
 print(path,c.mean(0))
 path.write_bytes(b)
 # Carry patchy caramel gloss into glTF with a linear roughness lookup.
 import zlib
 def block(key,payload):
  return struct.pack('>I',len(payload))+key+payload+struct.pack('>I',zlib.crc32(key+payload))
 png=b'\x89PNG\r\n\x1a\n'+block(b'IHDR',struct.pack('>2I5B',256,1,8,2,0,0,0))+block(b'IDAT',zlib.compress(bytes([0])+bytes(v for i in range(256) for v in [255,i,0])))+block(b'IEND',b'')
 data=bytearray(b[28+s:])
 def append(payload):
  i=len(d['bufferViews'])
  d['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(payload)))
  data.extend(payload);data.extend(bytes(-len(data)%4))
  return i
 image=len(d.setdefault('images',[]));d['images'].append(dict(bufferView=append(png),mimeType='image/png'))
 tex=len(d.setdefault('textures',[]));d['textures'].append(dict(source=image))
 rng=np.random.default_rng(55)
 for mesh,pr,low,high in [(0,1,.31,.73),(1,0,.245,.535)]:
  prim=d['meshes'][mesh]['primitives'][pr];a=prim['attributes']
  pos=view('POSITION')
  v=np.zeros(len(pos))
  for freq,gain in [(2.,.7),(5.,.64),(11.,.42),(24.,.24)]:
   grid=rng.normal(size=(64,64))
   st=pos[:,[0,2]]*freq+31;ij=np.floor(st).astype(int);f=st-ij;f=f*f*(3-2*f)
   for k in range(4):
    shift=np.array([k&1,k>>1])
    v+=gain*grid[tuple(((ij+shift)%64).T)]*np.prod(np.where(shift,f,1-f),axis=1)
  rough=low+(high-low)*np.clip(.51+.35*v,0,1)
  uv=np.column_stack([rough,np.full(len(pos),.5)]).astype('<f4')
  a['TEXCOORD_0']=len(d['accessors'])
  d['accessors'].append(dict(bufferView=append(uv.tobytes()),componentType=5126,count=len(pos),type='VEC2'))
  pbr=d['materials'][prim['material']]['pbrMetallicRoughness']
  pbr.update(metallicFactor=0,roughnessFactor=1,metallicRoughnessTexture=dict(index=tex))
 d['buffers'][0]['byteLength']=len(data)
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
 path.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(data),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(data),b'BIN\0')+data)

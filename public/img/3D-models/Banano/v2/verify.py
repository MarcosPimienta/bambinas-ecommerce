from pathlib import Path
import json,struct,io
from PIL import Image
paths=sorted(Path('.').glob('*Babylon.glb'))
assert len(paths)==2
for p in paths+[Path('Banano-Unwrapped.glb')]:
 data=p.read_bytes();magic,v,total,size,j=struct.unpack_from('<4s4I',data)
 assert magic==b'glTF' and total==len(data)
 d=json.loads(data[20:20+size])
 assert len(d['meshes'])==(3 if p in paths else 2)
 assert all('COLOR_0' in pr['attributes'] for m in d['meshes'][:2] for pr in m['primitives'])
 for m,i in [(0,1),(1,0)]:
  pr=d['meshes'][m]['primitives'][i]
  assert d['accessors'][pr['attributes']['POSITION']]['count']==d['accessors'][pr['attributes']['TEXCOORD_0']]['count']
  tex=d['materials'][pr['material']]['pbrMetallicRoughness']['metallicRoughnessTexture']['index']
  v=d['bufferViews'][d['images'][d['textures'][tex]['source']]['bufferView']]
  start=28+size+v['byteOffset']
  assert Image.open(io.BytesIO(data[start:start+v['byteLength']])).getchannel('G').getextrema()==(0,255)
 crust=d['accessors'][d['meshes'][0]['primitives'][1]['attributes']['COLOR_0']]
 start=28+size+d['bufferViews'][crust['bufferView']]['byteOffset']
 assert all(r>g>b for r,g,b in struct.iter_unpack('<3f',data[start:start+12*128]))
 a=[d['accessors'][pr['attributes']['POSITION']] for m in d['meshes'][:2] for pr in m['primitives']]
 dims=[round((max(i['max'][k] for i in a)-min(i['min'][k] for i in a))*10,3) for k in (0,2,1)]
 assert dims==[50,50,30],dims
 if p not in paths:
  print(p.name,dims)
  continue
 assert all(d['materials'][pr['material']]['alphaMode']=='BLEND' for pr in d['meshes'][-1]['primitives'][:2])
 view=d['bufferViews'][d['images'][0]['bufferView']];off=28+size+view['byteOffset']
 alpha=Image.open(io.BytesIO(data[off:off+view['byteLength']])).getchannel('A').getextrema()
 assert alpha[0]<180 and alpha[1]>250
 print(p.name,dims,alpha)

from pathlib import Path
import json,struct,io
from PIL import Image
paths=sorted(Path('.').glob('*Babylon.glb'))
assert len(paths)==2
for p in paths:
 data=p.read_bytes();magic,v,total,size,j=struct.unpack_from('<4s4I',data)
 assert magic==b'glTF' and total==len(data)
 d=json.loads(data[20:20+size])
 assert len(d['meshes'])==3 and 'marfil' not in str(d).lower()
 a=[d['accessors'][m['primitives'][0]['attributes']['POSITION']] for m in d['meshes'][:2]]
 dims=[round((max(i['max'][k] for i in a)-min(i['min'][k] for i in a))*10,3) for k in (0,2,1)]
 assert dims==[50,50,30],dims
 assert all(d['materials'][pr['material']]['alphaMode']=='BLEND' for pr in d['meshes'][-1]['primitives'][:2])
 view=d['bufferViews'][d['images'][0]['bufferView']];off=28+size+view['byteOffset']
 alpha=Image.open(io.BytesIO(data[off:off+view['byteLength']])).getchannel('A').getextrema()
 assert alpha[0]<180 and alpha[1]>250
 print(p.name,dims,alpha)

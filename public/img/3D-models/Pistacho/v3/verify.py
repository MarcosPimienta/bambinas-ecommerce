import json,struct,glob
from PIL import Image
files=sorted(glob.glob('Pistacho-*.glb'))
assert len(files)==4
a=Image.new('RGB',(960,960))
for i,f in enumerate(files):
 data=open(f,'rb').read()
 magic,version,total,length,kind=struct.unpack('<4s4I',data[:20])
 assert magic==b'glTF' and total==len(data)
 d=json.loads(data[20:20+length]);print(f,len(d['meshes']),[m['name'] for m in d['materials']],[x['name'] for x in d['images']])
 assert len(d['meshes'])==4+int('Garnish' in f)
 assert all('bufferView' in x for x in d['images'])
 wrap=next(m for m in d['meshes'] if '52 mm' in m['name'])
 prim=wrap['primitives'][0]; assert 'TEXCOORD_0' in prim['attributes']
 material=d['materials'][prim['material']]
 assert material['name'] in f and 'baseColorTexture' in material['pbrMetallicRoughness']
 a.paste(Image.open(f[:-3]+'png').resize((480,480)),(480*(i%2),480*(i//2)))
a.save('/tmp/check-wrap.png')

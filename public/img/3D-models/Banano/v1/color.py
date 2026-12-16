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

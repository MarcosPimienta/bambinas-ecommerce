from pathlib import Path
import bpy as b
D=Path(__file__).resolve().parent
for style in ['Botanical','Production']:
 name='Choclo-'+style
 b.ops.wm.open_mainfile(filepath=str(D.parent/'v2'/(name+'.blend')))
 s=b.context.scene
 cake=next(o for o in s.objects if o.name.startswith('01 '))
 with b.data.libraries.load(str(D.parent/'sponge-study/Choclo-Sponge.blend')) as (src,dst):
  dst.meshes=[next(m for m in src.meshes if m.startswith('01 '))]
 cake.data=dst.meshes[0]
 print(cake.name,len(cake.data.vertices))
 assert len(cake.data.vertices)>400000
 paper=next(o for o in s.objects if o.name.startswith('05 '))
 paper.hide_render=False;paper.hide_set(False)
 parts=[o for o in s.objects if o.name[:2] in ('01','02','03','05')]
 assert len(parts)==4
 for o in s.objects:o.select_set(False)
 for o in parts:o.hide_set(False);o.hide_render=False;o.select_set(True)
 s.render.filepath=str(D/(name+'.png'))
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)
 b.ops.render.render(write_still=True)
 for m in paper.data.materials:
  t=m.node_tree;t.links.new(t.nodes.get('Principled BSDF').outputs[0],t.nodes.get('Material Output').inputs[0])
 s.unit_settings.scale_length=1
 for o in parts:o.scale=(.01,)*3
 b.ops.export_scene.gltf(filepath='/tmp/choclo3-raw/'+name+'-Garnish.glb',use_selection=True,export_apply=True,export_vertex_color='ACTIVE',export_image_format='AUTO')

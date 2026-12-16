import ctypes as c,glob,re,xml.etree.ElementTree as ET,subprocess
from PIL import Image,ImageOps,ImageChops
lib=c.CDLL('/opt/homebrew/lib/libcairo.dylib')
ptr=c.c_void_p
lib.cairo_image_surface_create.restype=lib.cairo_create.restype=ptr
def icon(name):
 root=ET.parse(glob.glob('../../logos/iconos/*'+name+'-verde*')[0])
 w,h=map(float,root.getroot().get('viewBox').split()[2:])
 surf=ptr(lib.cairo_image_surface_create(0,int(w*4+1),int(h*4+1)));ctx=ptr(lib.cairo_create(surf))
 for path in root.iter('{http://www.w3.org/2000/svg}path'):
  for cmd,data in re.findall('([MCLZ])([^MCLZ]*)',path.get('d')):
   args=[c.c_double(4*float(v)) for v in re.findall(r'-?[0-9.]+',data)]
   getattr(lib,'cairo_'+dict(M='move_to',C='curve_to',L='line_to',Z='close_path')[cmd])(ctx,*args)
  lib.cairo_fill(ctx)
 fn='/tmp/wax-'+name+'.png';lib.cairo_surface_write_to_png(surf,fn.encode());return Image.open(fn).getchannel('A')
subprocess.run(['pdftoppm','-r','1016','-x','2500','-y','1280','-W','1400','-H','700','-singlefile','-png','../../produccion/papel-encerado/bambinas-papel-encerado.pdf','/tmp/printlogo'],check=True)
logo=ImageOps.invert(Image.open('/tmp/printlogo.png').getchannel('B')).point(lambda v:min(255,v*255/142));logo=logo.crop(logo.getbbox())
paper='#fff8eb'
for style in ['Production','Botanical']:
 a=Image.new('L',(2080,1360))
 def put(im,x,y,w,angle=0):
  p=im.resize((round(w*40),round(w*40*im.height/im.width)),Image.Resampling.LANCZOS).rotate(angle,Image.Resampling.BICUBIC,expand=True)
  layer=Image.new('L',a.size);layer.paste(p,(round(x*40-p.width/2),round(y*40-p.height/2)));a.paste(ImageChops.lighter(a,layer))
 if style=='Production':put(logo,26,21,29)
 else:
  put(logo,27,16.3,34)
  put(icon('trigo'),4.6,23,5.7,19)
  put(icon('rama'),42,28,19,-21)
  put(icon('olivo'),14,1.8,9,-42)
  put(icon('trigo'),50,4,4.8,-25)
  put(icon('rama'),16,33,14,12)
 ImageOps.colorize(a,paper,'#a09771' if style=='Production' else '#37432c').save(style+'.png')

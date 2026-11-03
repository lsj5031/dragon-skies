"""Recover omitted authored forest-floor layers; read-only Blender, licensed local inputs."""
import sys,json,subprocess,hashlib
from pathlib import Path
from PIL import Image
source,out,blender=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
code="""
import bpy,json
from pathlib import Path
o=bpy.data.objects['terrain_main'];dg=bpy.context.evaluated_depsgraph_get();m=o.evaluated_get(dg).to_mesh(preserve_all_data_layers=True,depsgraph=dg)
uvs={}
for loop,uv in zip(m.loops,m.uv_layers.active.data):uvs[loop.vertex_index]=list(uv.uv)
rows=[[uvs[i],list(m.attributes['path'].data[i].color),list(m.attributes['river'].data[i].color)] for i in range(len(m.vertices))]
Path(OUT).write_text(json.dumps(rows))
""".replace('OUT',repr(str(out/'authored-masks.json')))
r=subprocess.run([str(blender),'--background','--disable-autoexec',str(source/'polyhaven_pine_fir_forest.blend'),'--python-expr',code],capture_output=True,text=True,timeout=90)
(out/'export.log').write_text(r.stdout+r.stderr);r.check_returncode()
tex=source/'textures';files=[]
def linear_channel(path):
 im=Image.open(path)
 # Pillow's direct 16-bit -> L conversion clips rather than normalizes.
 return im.convert('F').point(lambda v:v/257).convert('L') if im.mode.startswith('I;16') or im.mode=='I' else im.convert('L')
def record(name,inputs,role):
 files.append({'file':name,'sha256':hashlib.sha256((out/name).read_bytes()).hexdigest(),'role':role,'sources':[{'file':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in inputs]})
for stem in ['forest_leaves_04','forest_ground_04']:
 p=tex/(stem+'_diff.png');Image.open(p).convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS).save(out/(stem+'-color.png'));record(stem+'-color.png',[p],'sRGB original albedo, no tint')
 n=tex/(stem+'_nor_gl.png');rough=tex/(stem+'_rough.png');im=Image.open(n).convert('RGBA').resize((1024,1024),Image.Resampling.LANCZOS);im.putalpha(linear_channel(rough).resize((1024,1024),Image.Resampling.LANCZOS));im.save(out/(stem+'-normal-rough.png'));record(stem+'-normal-rough.png',[n,rough],'linear RGB tangent normal, alpha roughness')
p=tex/'forest_leaves_04_disp.png';linear_channel(p).resize((1024,1024),Image.Resampling.LANCZOS).save(out/'forest-leaves-height.png');record('forest-leaves-height.png',[p],'linear authored leaf relief, material blend only')
mask=Image.new('RGB',(257,257));pixels=mask.load()
for uv,path,river in json.loads((out/'authored-masks.json').read_text()):pixels[round(uv[0]*256),round((1-uv[1])*256)]=(round(path[0]*255),round(river[0]*255),0)
mask.save(out/'ground-masks.png');record('ground-masks.png',[source/'polyhaven_pine_fir_forest.blend'],'authored path/river attributes in glTF UV orientation')
manifest={'licenseID':'CC0-1.0','license':'https://polyhaven.com/license','collection':'https://polyhaven.com/collections/pine_forest','archiveSHA256':'9d08c4883a0b0eac2bd001ef874795d5120889b59e97c52f482cf1da77e42c33','layers':[{'name':'forest_leaves_04','scale':150},{'name':'forest_ground_04','scale':22}],'rockyScale':20,'files':files,'policy':'original main_terrain path/river mix; original Generated mapping scales; no source write or geometry displacement'}
(out/'ground-material.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'pass':True,'files':len(files),'layers':manifest['layers'],'out':str(out)}))

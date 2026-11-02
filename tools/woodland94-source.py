"""Run with Blender --background --python thisfile -- SOURCE OUTPUT.

Samples original16bit height at129x129 native UV sites (15.625mm spacing).
No synthesized relief. Original Blender displacement Scale=.035m, Midlevel=.32.
"""
import bpy, json, sys, struct, hashlib
from pathlib import Path
source, output = map(Path, sys.argv[sys.argv.index("--")+1:])
output.mkdir(parents=True, exist_ok=True)
image=bpy.data.images.load(str(source/"forrest_ground_03_disp_1k.png"))
image.colorspace_settings.name="Non-Color"
pixels=list(image.pixels)
width,height=image.size
values=[]
for v in range(129):
    for u in range(129):
        x=min(width-1,round(u*(width-1)/128))
        y=min(height-1,round(v*(height-1)/128))
        values.append(round(pixels[4*(y*width+x)]*65535))
data=struct.pack("<"+"H"*len(values),*values)
(output/"height129.u16").write_bytes(data)
info={"source":"forrest_ground_03_disp_1k.png","width":129,"height":129,
      "sample":"nearest original1024pixel, bottom-up UV, uint16 little endian",
      "sourceScaleMeters":.035,"sourceMidlevel":.32,"minimum":min(values),
      "maximum":max(values),"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),
      "maximumSourceReliefMeters":(max(values)-min(values))/65535*.035}
(output/"height129.json").write_text(json.dumps(info,indent=2))
print(json.dumps(info))

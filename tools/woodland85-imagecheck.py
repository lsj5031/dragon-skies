"""Actual PNG distance to same-state source, descriptive not a CG acceptance gate."""
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from io import BytesIO
import hashlib
import json
import struct
import sys

out=Path(sys.argv[1])
root=Path(__file__).resolve().parent.parent
rois={"whole":(340,420,510,555),"contact":(165,445,355,665),"detail":(520,235,1010,735)}
rows=[]
for view,roi in rois.items():
    source=Image.open(out/"matched85"/(view+"-source.png")).convert("RGB")
    for variant in ["84","85"]:
        candidate=Image.open(out/"matched85"/(view+"-"+variant+".png")).convert("RGB")
        delta=ImageChops.difference(source,candidate)
        crop=delta.crop(roi)
        pixels=list(crop.getdata())
        outside=delta.copy()
        outside.paste((0,0,0),roi)
        rows.append(dict(view=view,variant=variant,roi=roi,
            meanAbsoluteRGBError=sum(ImageStat.Stat(crop).mean)/3,
            differingPixels=sum(any(c for c in p) for p in pixels),
            outsideROIDifferingPixels=sum(any(c for c in p) for p in outside.getdata())))
data=(root/"public/woodland85/island_tree_original_leaves.glb").read_bytes()
n=struct.unpack_from("<I",data,12)[0]
doc=json.loads(data[20:20+n])
binary=data[28+n:]
leaf=next(m for m in doc["materials"] if m["name"]=="island_tree_01_leaves")
image=doc["images"][doc["textures"][leaf["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]]
v=doc["bufferViews"][image["bufferView"]]
pixels=Image.open(BytesIO(binary[v["byteOffset"]:v["byteOffset"]+v["byteLength"]])).convert("RGBA")
acquired=Path("/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1738/B/acquired/island_tree_01/textures")
alpha=Image.open(acquired/"island_tree_01_leaves_alpha_1k.png").convert("L")
rgb=Image.open(acquired/"island_tree_01_leaves_diff_1k.jpg").convert("RGB")
assert pixels.getchannel("A").tobytes()==alpha.tobytes()
assert pixels.convert("RGB").tobytes()==rgb.tobytes()
report=dict(passChecks=True,rows=rows,originalLeafRGBPixelsExact=True,originalLeafAlphaPixelsExact=True,
    alphaSHA256=hashlib.sha256(alpha.tobytes()).hexdigest(),
    interpretation="Source-distance only, not proof of density, beauty, FPS, or release acceptance. Original PNGs retained; no crop substitutes.")
(out/"imagecheck85.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))

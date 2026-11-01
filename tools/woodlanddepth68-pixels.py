"""Original-image differences, never a visual quality or acceptance score."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

out = Path(sys.argv[1]).resolve()
pairs = [(view, out / "candidate" / f"{view}-before67.png",
          out / "candidate" / f"{view}-after.png")
         for view in ["whole", "ground", "crown", "boundary"]]
pairs.append(("ground-boundary", out / "boundary" / "ground-boundary-before67.png",
              out / "boundary" / "ground-boundary-after68.png"))
report = {"meaning": "Changed game pixels only; not CG acceptance or GPU/FPS evidence",
          "region": [0, 0, 1200, 740], "threshold": "max RGB difference >3/255", "pairs": []}
for name, before, after in pairs:
    a, b = Image.open(before).convert("RGB"), Image.open(after).convert("RGB")
    assert a.size == b.size == (1600, 900)
    diff = ImageChops.difference(a.crop((0, 0, 1200, 740)), b.crop((0, 0, 1200, 740)))
    mask = Image.eval(diff.split()[0], lambda x: x)
    for channel in diff.split()[1:]:
        mask = ImageChops.lighter(mask, channel)
    mask = mask.point(lambda x: 255 if x > 3 else 0)
    report["pairs"].append({"name": name, "changed": mask.histogram()[255], "bounds": mask.getbbox()})
(out / "pixel-change.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))

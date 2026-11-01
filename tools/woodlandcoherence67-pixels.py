"""Describe real original pixels, never a quality score or acceptance gate."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

root = Path(sys.argv[1]).resolve()
result = {"region": [0, 0, 1200, 740], "threshold": "maximum RGB difference > 3/255", "views": {}}
for view in ("whole", "ground", "crown"):
    before = Image.open(root / f"{view}-before66.png").convert("RGB")
    after = Image.open(root / f"{view}-after.png").convert("RGB")
    assert before.size == after.size == (1600, 900)
    difference = ImageChops.difference(before, after).crop(tuple(result["region"]))
    changed = sum(max(pixel) > 3 for pixel in difference.getdata())
    result["views"][view] = {"changedPixels": changed, "fraction": changed / (1200 * 740)}
if root.name == "final":
    result["repeatability"] = []
    for name in ("first-candidate-whole", "whole-before66", "whole-after",
                 "ground-before66", "ground-after", "crown-before66", "crown-after"):
        before = Image.open(root.parent / "candidate" / f"{name}.png").convert("RGB")
        after = Image.open(root / f"{name}.png").convert("RGB")
        difference = ImageChops.difference(before, after)
        game_exact = difference.crop((0, 0, 1200, 900)).getbbox() is None
        assert game_exact, name
        result["repeatability"].append({
            "name": name, "gameExact": game_exact, "gameRegion": [0, 0, 1200, 900],
            "fullPageDifferenceBounds": difference.getbbox(),
            "fullPageChangedPixels": sum(max(pixel) > 0 for pixel in difference.getdata())
        })
(root / "pixel-change.json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps(result))

"""Descriptive original-image change counts, not aesthetic acceptance gates."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

root = Path(sys.argv[1]).resolve()
results = []
for view in ("whole", "ground", "crown"):
    before = Image.open(root / f"{view}-baseline.png").convert("RGB")
    after = Image.open(root / f"{view}-after.png").convert("RGB")
    assert before.size == after.size == (1600, 900)
    # Exclude the right-hand study controls and bottom-left game HUD. Originals
    # remain untouched; these are analysis regions only, not cropped evidence.
    box = (0, 0, 1200, 740)
    diff = ImageChops.difference(before.crop(box), after.crop(box))
    pixels = list(diff.getdata())
    changed = sum(max(p) > 3 for p in pixels)
    results.append({"view": view, "analysisBox": box,
                    "changedPixelsOver3": changed,
                    "fraction": changed / len(pixels),
                    "meaning": "visible pixel change, not coherence or quality"})
assert next(r for r in results if r["view"] == "ground")["changedPixelsOver3"] > 0
(root / "pixel-change.json").write_text(json.dumps(results, indent=2) + "\n")
print(json.dumps(results))

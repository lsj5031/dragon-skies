"""Actual-game PNG integration and ordered differences, not an art-acceptance gate."""
import hashlib
import json
from pathlib import Path
import sys
from PIL import Image, ImageChops, ImageDraw, ImageStat

out = Path(sys.argv[1]).resolve()
report = json.loads((out / "report.json").read_text())
assert report["status"] == "PASS"
records = {(c["mode"], c["name"]): c for c in report["captures"]}
metrics = {"acceptance": "REJECTED by personal pixel review; metrics are diagnostic, not quality thresholds", "pairs": [], "motion": [], "held": []}

def load(mode, name):
    r = records[mode, name]
    path = Path(r["path"])
    assert hashlib.sha256(path.read_bytes()).hexdigest() == r["sha256"]
    image = Image.open(path).convert("RGB")
    assert image.size == (1600, 900)
    return image

def difference(a, b):
    d = ImageChops.difference(a, b)
    hist = d.convert("L").histogram()
    return {"changedLumaPixels": sum(hist[1:]), "meanAbsoluteRGB": ImageStat.Stat(d).mean, "bounds": d.getbbox()}

for name in [c["name"] for c in report["captures"] if c["mode"] == "coverage"]:
    before, after = records["author-material", name], records["coverage", name]
    assert before["metadata"]["cameraSHA256"] == after["metadata"]["cameraSHA256"]
    a, b = load("author-material", name), load("coverage", name)
    delta = difference(a, b)
    assert delta["changedLumaPixels"] > 0, "Selector must change actual pixels, not only settings"
    metrics["pairs"].append({"name": name, "stateSHA256": before["metadata"]["cameraSHA256"], **delta})

for mode in ["author-material", "coverage"]:
    held = difference(load(mode, "whole"), load(mode, "whole-held"))
    assert held["bounds"] is None, "Held scene must remain pixel-identical"
    metrics["held"].append({"mode": mode, **held})
    for prefix in ["crown-motion", "flight"]:
        for i in range(3):
            a, b = load(mode, f"{prefix}-{i}"), load(mode, f"{prefix}-{i+1}")
            delta = difference(a, b)
            assert delta["bounds"] is not None, "Ordered real motion must change pixels"
            path = out / f"{mode}-{prefix}-difference-{i}-{i+1}.png"
            ImageChops.difference(a, b).save(path)
            metrics["motion"].append({"mode": mode, "from": f"{prefix}-{i}", "to": f"{prefix}-{i+1}", "path": str(path), **delta})
        sheet = Image.new("RGB", (1600, 950), "#202020")
        draw = ImageDraw.Draw(sheet)
        for i in range(4):
            x, y = (i % 2) * 800, (i // 2) * 475
            sheet.paste(load(mode, f"{prefix}-{i}").resize((800, 450)), (x, y+25))
            draw.text((x+8, y+6), f"{mode} {prefix}-{i} (ordered 0 -> 1 -> 2 -> 3)", fill="white")
        sheet.save(out / f"{mode}-{prefix}-ordered.png")

(out / "pixel-differences.json").write_text(json.dumps(metrics, indent=2) + "\n")
print(json.dumps({"status": "PASS", "matchedActualPixelPairs": len(metrics["pairs"]), "heldIdentical": len(metrics["held"]), "orderedMotionDifferences": len(metrics["motion"]), "quality": "REJECTED"}))

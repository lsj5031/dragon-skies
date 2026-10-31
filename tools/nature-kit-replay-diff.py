"""Strict original-PNG comparison using the already installed Pillow, no tolerance."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

left, right, output = map(Path, sys.argv[1:4])
a = json.loads((left / "report.json").read_text())
b = json.loads((right / "report.json").read_text())
rows = []
for capture in a["captures"]:
    peer = next(c for c in b["captures"]
                if (c["mode"], c["name"]) == (capture["mode"], capture["name"]))
    p, q = left / Path(capture["path"]).name, right / Path(peer["path"]).name
    x, y = Image.open(p).convert("RGBA"), Image.open(q).convert("RGBA")
    assert x.size == y.size == (1600, 900)
    # RGB avoids Pillow's alpha-only RGBA bbox behavior.
    delta = ImageChops.difference(x.convert("RGB"), y.convert("RGB"))
    box, count, maximum, samples = delta.getbbox(), 0, 0, []
    if box:
        for v in range(box[1], box[3]):
            for u in range(box[0], box[2]):
                before, after = x.getpixel((u, v)), y.getpixel((u, v))
                if before != after:
                    count += 1
                    maximum = max(maximum, *(abs(c-d) for c, d in zip(before, after)))
                    if len(samples) < 12:
                        samples.append({"xy": [u, v], "before": before, "after": after})
    rows.append({"file": p.name, "stateEqual": capture["state"] == peer["state"],
                 "pngByteEqual": p.read_bytes() == q.read_bytes(),
                 "leftSHA256": hashlib.sha256(p.read_bytes()).hexdigest(),
                 "rightSHA256": hashlib.sha256(q.read_bytes()).hexdigest(),
                 "changedPixels": count, "bbox": box, "maxChannelDelta": maximum,
                 "samples": samples})
report = {"threshold": 0, "left": str(left), "right": str(right), "pairs": rows,
          "stateEqual": sum(r["stateEqual"] for r in rows),
          "pngByteEqual": sum(r["pngByteEqual"] for r in rows),
          "pixelExact": sum(r["changedPixels"] == 0 for r in rows)}
report["status"] = "PASS" if all(r["stateEqual"] and not r["changedPixels"] for r in rows) else "FAIL"
output.write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps({k: v for k, v in report.items() if k != "pairs"}))
sys.exit(0 if report["status"] == "PASS" else 1)

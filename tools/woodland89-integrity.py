"""Focused map provenance, final evidence and direct88 preservation checks."""
from pathlib import Path
import hashlib
import json
import struct
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
receipt = json.loads((out / "final89/captures.json").read_text())
assert receipt["pass"] and len(receipt["captures"]) == 6
report = {"checks": [], "sourceFiles": []}
sources = []
for asset in ["grass001", "grass_path_2"]:
    folder = root / "public/ground-trial" / asset
    source = json.loads((folder / "provenance.json").read_text())
    assert source["license"] == "CC0-1.0"
    for file in source["downloads"]:
        assert hashlib.sha256((folder / file["file"]).read_bytes()).hexdigest() == file["sha256"]
        report["sourceFiles"].append(file["file"])
    sources.append(source)
prior = out.parents[1] / "parent-20261102-2008/B"
for capture in receipt["captures"]:
    data = Path(capture["file"]).read_bytes()
    assert struct.unpack_from(">II", data, 16) == (1600, 900)
    assert hashlib.sha256(data).hexdigest() == capture["sha256"]
    if capture["name"].endswith("before88"):
        view = capture["name"].split("-")[0]
        old = prior / ("root88" if view == "root" else "final88") / (view + "-after88.png")
        assert data == old.read_bytes(), "Direct88 pixels changed: " + view
        report["checks"].append("direct88 byte-equal retained88 " + view)
life = json.loads((out / "lifecycle89/lifecycle.json").read_text())
assert life["pass"] and len(life["checks"]) == 16
report.update(pass_=True, finalOriginalPNGs=6, focusedLifecycleChecks=16)
target = root / "public/woodland89"
target.mkdir(exist_ok=True)
(target / "PROVENANCE.json").write_text(json.dumps({
    "trial": 89, "acquisition": "existing local CC0 maps only; no downloads",
    "sources": sources, "sourceMapsUnmodified": True,
    "coverage": "14 actual native crown bounds near eight retained trees,240 fern positions; generated256RGBA field",
    "scaleMeters": {"soil": 1, "grass": 1.4, "spatialSamplingCell": 6},
    "geometryChanges": "none", "shadows": "unchanged woodland88 owner"
}, indent=2))
(out / "integrity89.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))

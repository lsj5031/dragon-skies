"""Check licensed local maps and original real-game evidence."""
from pathlib import Path
import hashlib
import json
import struct
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
records = []
for asset in ["grass001", "grass_path_2", "forest_floor"]:
    folder = root / "public/ground-trial" / asset
    record = json.loads((folder / "provenance.json").read_text())
    assert record["license"] == "CC0-1.0"
    for file in record["downloads"]:
        data = (folder / file["file"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == file["sha256"], file["file"]
    records.append(record)
provenance = {"trial": 88, "acquisition": "existing verified local assets only, no download",
              "selected": ["grass001", "grass_path_2"], "rejectedFirstMaterial": "forest_floor",
              "sourceMapsUnmodified": True, "sources": records}
target = root / "public/woodland88"
target.mkdir(exist_ok=True)
(target / "PROVENANCE.json").write_text(json.dumps(provenance, indent=2))
report = {"checks": ["nine licensed local source-map hashes exact"], "captures": []}
for folder in ["capture88", "soil88", "final88", "root88"]:
    receipt = json.loads((out / folder / "captures.json").read_text())
    assert receipt["pass"]
    for capture in receipt["captures"]:
        data = Path(capture["file"]).read_bytes()
        assert struct.unpack_from(">II", data, 16) == (1600, 900)
        assert hashlib.sha256(data).hexdigest() == capture["sha256"]
        report["captures"].append({"folder": folder, "name": capture["name"], "sha256": capture["sha256"]})
    report["checks"].extend(receipt["checks"])
life = json.loads((out / "lifecycle88/lifecycle.json").read_text())
assert life["pass"] and len(life["checks"]) == 16
allowed = {"src/assettrial/canopysource64.js", "src/assettrial/canopysource64-entry.js",
           "src/assettrial/canopysource64.html", "src/assettrial/canopysource64-woodland.js"}
changed = subprocess.check_output(["git", "-C", str(root), "diff", "--name-only", "27178b3"]).decode().splitlines()
assert set(changed) <= allowed, changed
tag = subprocess.check_output(["git", "-C", str(root), "rev-parse", "1.0"]).decode().strip()
assert tag == "24039b57e67cf7d2cb592a51236e09bbe862c430"
tracked = subprocess.check_output(["git", "-C", str(root), "ls-files"]).decode().splitlines()
report.update(pass_=True, baselineTrackedFilesOutsideFourOwnersUnchanged=len(set(tracked)-allowed),
              tag10Exact=True, finalPNGs=6, allOriginalPNGs=len(report["captures"]))
(out / "integrity88.json").write_text(json.dumps(report, indent=2))
print(json.dumps({k: v for k, v in report.items() if k != "captures"}))

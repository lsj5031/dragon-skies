"""Verify source correspondence, paired evidence and bounded change ownership."""
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
source = out / "acquired/tree_small_02"
record = json.loads((root / "public/woodland87/PROVENANCE.json").read_text())
for file in record["files"]:
    data = (source / file["file"]).read_bytes()
    assert hashlib.sha256(data).hexdigest() == file["sha256"], file["file"]
glb = (root / "public/woodland87/tree_small_02.glb").read_bytes()
length = struct.unpack_from("<I", glb, 12)[0]
doc = json.loads(glb[20:20+length])
binary = glb[28+length:]
original = (source / "tree_small_02.bin").read_bytes()
assert binary[:len(original)] == original
assert hashlib.sha256(glb).hexdigest() == record["derivative"]["sha256"]
report = {"sourceGeometryExact": True, "fileHashes": len(record["files"]), "captures": []}
for folder in ["matched87", "roots87"]:
    receipt = json.loads((out / folder / "captures.json").read_text())
    assert receipt["pass"]
    for capture in receipt["captures"]:
        data = Path(capture["file"]).read_bytes()
        assert struct.unpack_from(">II", data, 16) == (1600, 900)
        assert hashlib.sha256(data).hexdigest() == capture["sha256"]
        report["captures"].append(capture["name"])
    reference = receipt["captures"][0]["asset"]
    for capture in receipt["captures"][1:]:
        asset = capture["asset"]
        # The sole extra coastal actor differs; all earlier placements match.
        assert asset["placements"][:-1] == reference["placements"][:-1]
        for key in reference:
            if key.startswith("woodland") and int(key[8:]) <= 79:
                assert asset[key] == reference[key], key
report["originalPNGs"] = len(report["captures"])
allowed = {"src/assettrial/canopysource64.js", "src/assettrial/canopysource64-entry.js",
           "src/assettrial/canopysource64.html", "src/assettrial/islandcollision86.js"}
changed = subprocess.check_output(["git", "-C", str(root), "diff", "--name-only", "0e7f17f"]).decode().splitlines()
assert set(changed) <= allowed, changed
tracked = subprocess.check_output(["git", "-C", str(root), "ls-files"]).decode().splitlines()
report["baselineTrackedFilesOutsideFourOwnersUnchanged"] = len(set(tracked) - allowed)
report["pass"] = True
(out / "integrity87.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))

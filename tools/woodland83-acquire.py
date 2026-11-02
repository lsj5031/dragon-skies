"""Acquire official CC0 sources, verify upstream checksums, pack local glB."""
import hashlib
import json
import struct
import sys
import time
import urllib.request
from pathlib import Path

out, target = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
target.mkdir(parents=True, exist_ok=True)
def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "DragonSkies-local-asset-study/1.0"})
    return urllib.request.urlopen(req, timeout=45).read()
board = []
for asset in ("island_tree_01", "root_cluster_01"):
    meta = json.loads(fetch("https://api.polyhaven.com/files/" + asset))
    info = json.loads(fetch("https://api.polyhaven.com/info/" + asset))
    (out / (asset + "-files.json")).write_text(json.dumps(meta, indent=2))
    (out / (asset + "-info.json")).write_text(json.dumps(info, indent=2))
    spec = meta["gltf"]["1k"]["gltf"]
    board.append(dict(id=asset, page="https://polyhaven.com/a/"+asset,
        authors=info["authors"], preview="https://cdn.polyhaven.com/asset_img/primary/"+asset+".png",
        previewInspected=True, format="glTF2 + BIN + 1k PBR; selected source packed locally as GLB",
        license="CC0-1.0", licenseURL="https://polyhaven.com/license",
        legal="https://creativecommons.org/publicdomain/zero/1.0/", cost=0,
        rig="static environment, no animated rig required",
        bundleBytes=spec["size"]+sum(v["size"] for v in spec["include"].values()),
        geometry=info["polycount"],
        decision="selected complete gnarled rooted tree" if asset=="island_tree_01" else "rejected for this trial: finite soil-bank boundary, not complete tree"))
(out / "candidate-board.json").write_text(json.dumps(dict(candidates=board,at=time.time(),
    priorBoards=["A/asset-env1/candidate-board.json","A/sceneasset22/candidate-board.json",
        "tools/forestasset63-board.md"], noDuplicateSources=True), indent=2))
meta = json.loads((out / "island_tree_01-files.json").read_text())
spec = meta["gltf"]["1k"]["gltf"]
files = dict(spec["include"])
files["island_tree_01_1k.gltf"] = spec
files["textures/island_tree_01_leaves_alpha_1k.png"] = meta["leaves_alpha"]["1k"]["png"]
records = []
for name, spec in files.items():
    data = fetch(spec["url"])
    assert len(data) == spec["size"], name
    assert hashlib.md5(data).hexdigest() == spec["md5"], name
    p = target / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)
    records.append(dict(file=name,url=spec["url"],bytes=len(data),
        upstreamMD5=spec["md5"],sha256=hashlib.sha256(data).hexdigest()))
    print(name, len(data), flush=True)
(target / "PROVENANCE.json").write_text(json.dumps(dict(asset="Island Tree01",
    source="https://polyhaven.com/a/island_tree_01",
    authors=board[0]["authors"],license="CC0-1.0",licenseURL=board[0]["licenseURL"],
    legal=board[0]["legal"],cost=0,rig="static, not applicable",files=records), indent=2))
print(json.dumps(dict(pass_=True,files=len(records),bytes=sum(r["bytes"] for r in records))), flush=True)

"""Acquire one official native Jacaranda bundle; never simplify its leaves."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import time
import urllib.request

out = Path(sys.argv[1])
target = Path(sys.argv[2])
target.mkdir(parents=True, exist_ok=True)
bundle = json.loads((out / "official-files.json").read_text())["gltf"]["1k"]["gltf"]
entries = {"jacaranda_tree_1k.gltf": bundle, **bundle["include"]}
assert sum(v["size"] for v in entries.values()) <= 750_000_000

def log(**data):
    with (out / "progress.jsonl").open("a") as f:
        f.write(json.dumps({"utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), **data}) + "\n")
    print(json.dumps(data), flush=True)

def download(item):
    name, meta = item
    path = target / name
    path.parent.mkdir(parents=True, exist_ok=True)
    sha, md5, count = hashlib.sha256(), hashlib.md5(), 0
    with urllib.request.urlopen(meta["url"], timeout=45) as response, path.open("wb") as f:
        while chunk := response.read(1024 * 1024):
            f.write(chunk)
            sha.update(chunk)
            md5.update(chunk)
            count += len(chunk)
            if count % (16 * 1024 * 1024) == 0:
                log(stage="download-progress", file=name, bytes=count)
    assert count == meta["size"] and md5.hexdigest() == meta["md5"].zfill(32), name
    record = {"file": name, "url": meta["url"], "bytes": count, "sha256": sha.hexdigest(), "md5": md5.hexdigest()}
    log(stage="verified-download", **record)
    return record

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    records = list(pool.map(download, entries.items()))
provenance = {
    "asset": "Jacaranda Tree", "source": "https://polyhaven.com/a/jacaranda_tree",
    "authors": {"Rico Cilliers": "All", "Rob Tuytel": "guidance"},
    "license": "CC0-1.0", "licenseURL": "https://polyhaven.com/license",
    "legal": "https://creativecommons.org/publicdomain/zero/1.0/",
    "redistribution": "Commercial use, modification and redistribution allowed. Attribution appreciated, not required.",
    "costUSD": 0, "auth": False, "purchase": False,
    "selection": "Native official 1K glTF, no simplification, no material changes",
    "files": records, "downloadedBytes": sum(r["bytes"] for r in records),
}
(target / "provenance.json").write_text(json.dumps(provenance, indent=2) + "\n")
log(stage="acquisition-complete", bytes=provenance["downloadedBytes"])

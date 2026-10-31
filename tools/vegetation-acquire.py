"""Retain the official smallest complete glTF bundle, with incremental evidence."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import time
import urllib.request

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
source = out / "acquired"
source.mkdir(exist_ok=True)
log = out / "progress.jsonl"

def record(**data):
    line = json.dumps({"utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), **data})
    with log.open("a") as f:
        f.write(line + "\n")
    print(line, flush=True)

api = "https://api.polyhaven.com/files/fir_tree_01"
request = lambda url: urllib.request.Request(url, headers={"User-Agent": "DragonSkies-local-asset-study/1.0"})
raw = (out / "official-files.json").read_bytes() if (out / "official-files.json").exists() else urllib.request.urlopen(request(api), timeout=45).read()
(out / "official-files.json").write_bytes(raw)
files = json.loads(raw)
bundle = files["gltf"]["1k"]["gltf"]
entries = {"fir_tree_01_1k.gltf": bundle, **bundle["include"]}
total = sum(v["size"] for v in entries.values())
assert total <= 750_000_000, total
record(stage="acquisition-start", expectedBytes=total, files=len(entries), api=api)

def download(item):
    name, meta = item
    target = source / name
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix(target.suffix + ".partial")
    count = 0
    milestone = 0
    sha = hashlib.sha256()
    md5 = hashlib.md5()
    record(stage="download-start", file=name, url=meta["url"], expectedBytes=meta["size"])
    with urllib.request.urlopen(request(meta["url"]), timeout=45) as response, partial.open("wb") as f:
        while chunk := response.read(1024 * 1024):
            f.write(chunk)
            sha.update(chunk)
            md5.update(chunk)
            count += len(chunk)
            if count - milestone >= 16 * 1024 * 1024:
                milestone = count
                record(stage="download-progress", file=name, bytes=count, url=meta["url"])
    assert count == meta["size"], (name, count, meta["size"])
    assert md5.hexdigest() == meta["md5"], name
    partial.rename(target)
    result = {"file": name, "url": meta["url"], "bytes": count, "sha256": sha.hexdigest(),
              "md5": md5.hexdigest(), "officialMD5": meta["md5"]}
    record(stage="download-verified", **result)
    return result

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    records = list(pool.map(download, entries.items()))
provenance = {"asset": "Fir Tree 01", "source": "https://polyhaven.com/a/fir_tree_01",
              "license": "CC0-1.0", "licenseURL": "https://polyhaven.com/license",
              "authors": {"Rico Cilliers": "Modeling", "Rob Tuytel": "Photography"},
              "selectedVariant": "Official glTF 1k, smallest complete texture tier",
              "files": records, "totalDownloadedBytes": total}
(out / "acquisition.json").write_text(json.dumps(provenance, indent=2) + "\n")
record(stage="acquisition-complete", bytes=total)

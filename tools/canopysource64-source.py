"""Acquire and hash one official CC0 author source, using preserved receipts."""
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
receipt = json.loads((out.parent / "forestasset63/fir-official-files.json").read_text())
files = json.loads(receipt["results"][0]["text"]["children"][0]["text"])
source = files["blend"]["1k"]["blend"]
items = {"fir_tree_01_1k.blend": source}
if "--textures" in sys.argv:
    items = source["include"]
records = []
for name, item in items.items():
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        with urllib.request.urlopen(item["url"], timeout=60) as response:
            target.write_bytes(response.read())
    data = target.read_bytes()
    assert len(data) == item["size"], name
    assert hashlib.md5(data).hexdigest() == item["md5"], name
    records.append(dict(file=name, url=item["url"], bytes=len(data),
                        md5=item["md5"], sha256=hashlib.sha256(data).hexdigest()))
    print(name, len(data), flush=True)
(out / ("texture-acquisition.json" if "--textures" in sys.argv else "source-acquisition.json")).write_text(
    json.dumps(dict(asset="Fir Tree 01", authors=["Rico Cilliers", "Rob Tuytel"],
                    source="https://polyhaven.com/a/fir_tree_01",
                    license="CC0-1.0", rights="https://polyhaven.com/license",
                    files=records), indent=2))

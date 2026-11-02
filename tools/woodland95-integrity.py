import hashlib,json,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
source=root/"public/woodland94/forrest_ground_03"
provenance=json.loads((source/"PROVENANCE.json").read_text())
for item in provenance["files"]:
    data=(source/item["file"]).read_bytes()
    assert sha(data)==item["sha256"] and len(data)==item["bytes"]
height=(source/"height129.u16").read_bytes()
assert sha(height)=="962f8fd5773ad5bcb7ee30bc9b1acdad90ac98edac1b45b3d480ba34c179f829"
cpu=json.loads((out/"cpu95.json").read_text());assert cpu["pass"]
life=json.loads((out/"lifecycle95/lifecycle.json").read_text())
resources=json.loads((out/"resources95/resources.json").read_text())
capture=json.loads((out/"direct95/captures.json").read_text())
assert life["pass"] and len(life["checks"])==16 and not life["errors"]
assert resources["pass"] and not resources["liveAfterDispose"]
assert capture["pass"] and len(capture["captures"])==6 and len(capture["checks"])==3
prior=out.parents[1]/"parent-20261102-2308/B/direct94";images=[]
for item in capture["captures"]:
    p=Path(item["file"]);data=p.read_bytes()
    assert data[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II",data,16)==(1600,900)
    if item["name"].endswith("before94"):assert data==(prior/p.name.replace("before94","after94")).read_bytes()
    images.append({"name":item["name"],"sha256":sha(data)})
assert (out/"lifecycle95/whole-final95.png").read_bytes()==(out/"direct95/whole-after95.png").read_bytes()
report={"pass":True,"originalFiveSourceFilesUnchanged":True,"height129SourceSHA256":sha(height),
 "sourceOriginalPNGDecoderProof":"retained94independentPNG16proof; sourcehash unchanged, not rerun",
 "cpuConformingTiltedTerrain":cpu,"lifecycleChecks":16,"runtimeSource":life["owner"]["source"],
 "resources":{k:resources[k] for k in ["afterDispose","liveAfterDispose","pass"]},
 "originalPNGs":images,"threeBaseline94PNGsExact":True,"finalWholeParity":True,
 "nativeGPUFPS":"unknown","aestheticAcceptance":False,"releaseReady":False}
(out/"integrity95.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))

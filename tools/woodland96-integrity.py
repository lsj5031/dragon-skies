import hashlib,json,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
source=root/"public/woodland94/forrest_ground_03"
provenance=json.loads((source/"PROVENANCE.json").read_text())
for item in provenance["files"]:
    data=(source/item["file"]).read_bytes()
    assert sha(data)==item["sha256"] and len(data)==item["bytes"]
cpu=json.loads((out/"cpu96.json").read_text());assert cpu["pass"]
life=json.loads((out/"lifecycle96/lifecycle.json").read_text())
resources=json.loads((out/"resources96/resources.json").read_text())
capture=json.loads((out/"direct96/captures.json").read_text())
assert life["pass"] and len(life["checks"])==16 and not life["errors"]
assert resources["pass"] and not resources["liveAfterDispose"]
assert capture["pass"] and len(capture["captures"])==6 and len(capture["checks"])==3
prior=out.parents[1]/"parent-20261102-2338/B/direct95";images=[]
for item in capture["captures"]:
    p=Path(item["file"]);data=p.read_bytes()
    assert data[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II",data,16)==(1600,900)
    if item["name"].endswith("before95"):assert data==(prior/p.name.replace("before95","after95")).read_bytes()
    images.append({"name":item["name"],"sha256":sha(data)})
assert (out/"lifecycle96/whole-final96.png").read_bytes()==(out/"direct96/whole-after96.png").read_bytes()
report={"pass":True,"originalFiveSourceFilesUnchanged":True,"cpu":cpu,"lifecycleChecks":16,
 "runtimeSource":life["owner"]["source"],"resources":{k:resources[k] for k in ["afterDispose","liveAfterDispose","pass"]},
 "originalPNGs":images,"threeBaseline95PNGsExact":True,"finalWholeParity":True,
 "nativeGPUFPS":"unknown","aestheticAcceptance":False,"releaseReady":False}
(out/"integrity96.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))

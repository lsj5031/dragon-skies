import hashlib,json,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
sources=[]
for relative in ["woodland97/shrub_02","woodland94/forrest_ground_03"]:
    folder=root/"public"/relative;provenance=json.loads((folder/"PROVENANCE.json").read_text())
    for item in provenance["files"]:
        data=(folder/item["file"]).read_bytes()
        assert len(data)==item["bytes"] and sha(data)==item["sha256"]
        sources.append({"file":relative+"/"+item["file"],"bytes":len(data),"sha256":sha(data)})
cpu=json.loads((out/"cpu97.json").read_text());assert cpu["pass"]
life=json.loads((out/"lifecycle97/lifecycle.json").read_text())
resources=json.loads((out/"resources97/resources.json").read_text())
capture=json.loads((out/"direct97/captures.json").read_text())
assert life["pass"] and len(life["checks"])==16 and not life["errors"]
assert resources["pass"] and not resources["liveAfterDispose"]
assert capture["pass"] and len(capture["captures"])==6 and len(capture["checks"])==3
images=[];prior=out.parents[1]/"parent-20261103-0008/B/direct96"
for item in capture["captures"]:
    p=Path(item["file"]);data=p.read_bytes()
    assert data[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II",data,16)==(1600,900)
    if item["name"].endswith("before96"):assert data==(prior/p.name.replace("before96","after96")).read_bytes()
    images.append({"name":item["name"],"sha256":sha(data)})
assert (out/"lifecycle97/whole-final97.png").read_bytes()==(out/"direct97/whole-after97.png").read_bytes()
state=life["owner"]["source"]["state"]
report={"pass":True,"sourceFiles":sources,"cpu":cpu,"lifecycleChecks":16,
 "newUnderstory":{k:v for k,v in state.items() if k!="placements"},"originalPNGs":images,
 "threeBaseline96PNGsExact":True,"finalWholeParity":True,
 "resources":{"frames":[{"variant":f["variant"],"memory":f["memory"]} for f in resources["frames"]],"afterDispose":resources["afterDispose"],"liveAfterDispose":resources["liveAfterDispose"]},
 "aestheticAcceptance":False,"releaseReady":False,"nativeGPUFPS":"unknown"}
(out/"integrity97.json").write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k not in ["sourceFiles","originalPNGs"]}))

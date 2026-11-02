import hashlib,json,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
folder=root/"public/woodland98/searsia_lucida"
provenance=json.loads((folder/"PROVENANCE.json").read_text());sources=[]
for item in provenance["files"]:
    data=(folder/item["file"]).read_bytes();assert len(data)==item["bytes"] and sha(data)==item["sha256"]
    sources.append({"file":item["file"],"bytes":len(data),"sha256":sha(data)})
lod=json.loads((folder/"LOD.json").read_text());assert sha((folder/lod["file"]).read_bytes())==lod["sha256"]
partition=json.loads((folder/"MATERIALS.json").read_text())
assert partition["geometryGLBSHA256"]==lod["sha256"]
assert partition["sourceBlendSHA256"]==next(f["sha256"] for f in sources if f["file"].endswith(".blend"))
assert all(p["sourceTrianglePositionSHA256"]==p["exportTrianglePositionSHA256"] for v in partition["variants"].values() for p in v["primitives"])
cpu=json.loads((out/"cpu98.json").read_text());assert cpu["pass"] and cpu["sourceMaterialPartitionsExact"]
life=json.loads((out/"lifecycle98/lifecycle.json").read_text())
resources=json.loads((out/"resources98/resources.json").read_text())
capture=json.loads((out/"direct98/captures.json").read_text())
assert life["pass"] and len(life["checks"])==16 and not life["errors"]
assert resources["pass"] and not resources["liveAfterDispose"]
assert capture["pass"] and len(capture["captures"])==6 and len(capture["checks"])==3 and not capture["errors"]
state=life["owner"]["source"]["state"]
assert state["plants"]==192 and state["clusters"]==48 and state["addedTriangles"]==cpu["addedTriangles"]==6840868
assert state["alphaTriangles"]==cpu["alphaTriangles"] and state["triangleDeltaFrom97"]==-1880412
assert state["maximumAbsoluteContactGap"]<=.00005 and state["newSolidObstacles"]==0
images=[];prior=out.parents[1]/"parent-20261103-0038/B/direct97"
for item in capture["captures"]:
    p=Path(item["file"]);data=p.read_bytes()
    assert data[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II",data,16)==(1600,900)
    if item["name"].endswith("before97"):assert data==(prior/p.name.replace("before97","after97")).read_bytes()
    images.append({"name":item["name"],"sha256":sha(data)})
assert (out/"lifecycle98/whole-final98.png").read_bytes()==(out/"direct98/whole-after98.png").read_bytes()
report={"pass":True,"originalSourceFiles":sources,"derivedGeometry":lod["sha256"],"materialPartitionSHA256":sha((folder/"MATERIALS.json").read_bytes()),
 "cpu":cpu,"lifecycleChecks":16,"state":{k:v for k,v in state.items() if k!="placements"},"originalPNGs":images,
 "threeBaseline97PNGsExact":True,"finalWholeParity":True,
 "resources":{"frames":[{"variant":f["variant"],"memory":f["memory"]} for f in resources["frames"]],"afterDispose":resources["afterDispose"],"liveAfterDispose":resources["liveAfterDispose"]},
 "visualAcceptance":False,"releaseReady":False,"nativeGPUFPS":"unknown","screenAlphaOverdraw":"unmeasured; report alpha-bearing triangle count and source foliage area only"}
(out/"integrity98.json").write_text(json.dumps(report,indent=2))
print(json.dumps({k:v for k,v in report.items() if k not in ["originalSourceFiles","originalPNGs"]}))

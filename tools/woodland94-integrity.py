import hashlib, json, struct, sys, zlib
from pathlib import Path

root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve()
folder=root/"public/woodland94/forrest_ground_03"
sha=lambda b:hashlib.sha256(b).hexdigest()
provenance=json.loads((folder/"PROVENANCE.json").read_text())
for item in provenance["files"]:
    data=(folder/item["file"]).read_bytes()
    assert len(data)==item["bytes"] and sha(data)==item["sha256"]
    assert hashlib.md5(data).hexdigest()==item["md5"]

# Independent stdlib PNG16 reconstruction, not Blender's image decoder.
png=(folder/"forrest_ground_03_disp_1k.png").read_bytes()
offset=8;compressed=b""
while offset<len(png):
    length=struct.unpack_from(">I",png,offset)[0]
    kind=png[offset+4:offset+8];body=png[offset+8:offset+8+length]
    if kind==b"IHDR":width,height,depth,color,_,_,interlace=struct.unpack(">IIBBBBB",body)
    if kind==b"IDAT":compressed+=body
    offset+=12+length
assert depth==16 and color in (0,2,4,6) and interlace==0
bpp={0:2,2:6,4:4,6:8}[color];stride=width*bpp
decoded=zlib.decompress(compressed);previous=bytearray(stride);rows=[]
for y in range(height):
    start=y*(stride+1);filter_type=decoded[start];row=bytearray(decoded[start+1:start+1+stride])
    for x in range(stride):
        a=row[x-bpp] if x>=bpp else 0;b=previous[x];c=previous[x-bpp] if x>=bpp else 0
        if filter_type==1:predict=a
        elif filter_type==2:predict=b
        elif filter_type==3:predict=(a+b)//2
        elif filter_type==4:
            p=a+b-c;pa=abs(p-a);pb=abs(p-b);pc=abs(p-c)
            predict=a if pa<=pb and pa<=pc else b if pb<=pc else c
        else:assert filter_type==0;predict=0
        row[x]=(row[x]+predict)&255
    rows.append(row);previous=row
expected=[struct.unpack_from(">H",rows[height-1-round(v*(height-1)/128)],round(u*(width-1)/128)*bpp)[0]
          for v in range(129) for u in range(129)]
binary=(folder/"height129.u16").read_bytes()
actual=struct.unpack("<"+"H"*(129*129),binary)
assert list(actual)==expected
meta=json.loads((folder/"height129.json").read_text())
assert sha(binary)==meta["sha256"] and min(actual)==meta["minimum"] and max(actual)==meta["maximum"]
life=json.loads((out/"lifecycle94/lifecycle.json").read_text())
resources=json.loads((out/"resources94/resources.json").read_text())
capture=json.loads((out/"direct94/captures.json").read_text())
assert life["pass"] and len(life["checks"])==16
assert resources["pass"] and not resources["liveAfterDispose"]
assert capture["pass"] and len(capture["checks"])==3 and len(capture["captures"])==6
pngs=[]
prior=out.parents[1]/"parent-20261102-2238/B/direct93"
for entry in capture["captures"]:
    path=Path(entry["file"]);data=path.read_bytes()
    assert data[:8]==b"\x89PNG\r\n\x1a\n" and len(data)>100000
    assert struct.unpack_from(">II",data,16)==(1600,900)
    if entry["name"].endswith("before93"):
        assert data==(prior/path.name.replace("before93","after93")).read_bytes()
    pngs.append({"name":entry["name"],"sha256":sha(data)})
assert (out/"lifecycle94/whole-final94.png").read_bytes()==(out/"direct94/whole-after94.png").read_bytes()
report={"pass":True,"originalSourceFiles":5,"upstreamMD5AndLocalSHA256Exact":True,
        "independentOriginalPNG16SamplesExact":True,"heightSamples":len(actual),"heightSHA256":sha(binary),
        "nativeTileMeters":2,"authoredScaleMeters":.035,"sourceReliefMeters":meta["maximumSourceReliefMeters"],
        "runtimeUVHeightGroundErrorMax":life["owner"]["source"]["maximumError"],
        "runtimeMaximumClearance":life["owner"]["source"]["maximum"],"runtimeSource":life["owner"]["source"],
        "lifecycleChecks":16,"resourcePass":True,"originalPNGs":pngs,
        "threeBaseline93OriginalPNGsExact":True,"finalWholeParity":True,
        "nativeGPUFPS":"unknown","aestheticAcceptance":False,"releaseReady":False}
(out/"integrity94.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report))

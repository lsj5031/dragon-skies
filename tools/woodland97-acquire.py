import concurrent.futures,hashlib,json,time,urllib.request
from pathlib import Path
root=Path(__file__).resolve().parents[1]
base=root/"public/woodland97/shrub_02"
files=[
 ("shrub_02_1k.gltf","gltf/1k/shrub_02/shrub_02_1k.gltf",8083,"8f7254d279c0c49c0b3edfe260aa5c86"),
 ("shrub_02.bin","gltf/4k/shrub_02/shrub_02.bin",758692,"683b5475238310899eac1458520903e6"),
 ("textures/shrub_02_arm_1k.jpg","jpg/1k/shrub_02/shrub_02_arm_1k.jpg",313715,"28c218aeb7cab930d99ee16578984241"),
 ("textures/shrub_02_nor_gl_1k.jpg","jpg/1k/shrub_02/shrub_02_nor_gl_1k.jpg",490815,"51a7f2db7e06a207171fd725585241d5"),
 ("textures/shrub_02_diff_1k.jpg","jpg/1k/shrub_02/shrub_02_diff_1k.jpg",395120,"3f4ae281928de030c7d4e41ad5b88a8b"),
 ("textures/shrub_02_alpha_1k.png","png/1k/shrub_02/shrub_02_alpha_1k.png",91741,"64a1f609d80ea076b43412498a3d2db5")]
def acquire(item):
    name,relative,size,md5=item;url="https://dl.polyhaven.org/file/ph-assets/Models/"+relative
    path=base/name
    data=path.read_bytes() if path.exists() else urllib.request.urlopen(url,timeout=35).read()
    assert len(data)==size and hashlib.md5(data).hexdigest()==md5,(name,len(data))
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
    return {"file":name,"url":url,"bytes":len(data),"md5":md5,"sha256":hashlib.sha256(data).hexdigest()}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool: records=list(pool.map(acquire,files))
report={"asset":"Shrub 02","author":"Rico Cilliers","source":"https://polyhaven.com/a/shrub_02",
 "info":"https://api.polyhaven.com/info/shrub_02","filesAPI":"https://api.polyhaven.com/files/shrub_02",
 "license":"CC0-1.0","licenseURL":"https://polyhaven.com/license",
 "rights":"Official license explicitly permits modification, commercial use and redistribution without acceptance/payment/account.",
 "files":records,"originalsUnmodified":True,"completedAt":time.time(),
 "scope":"Official coherent physical understory shrub variants; native glTF geometry/PBR; no website previews deployed."}
(base/"PROVENANCE.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))

"""Extract the author's complete wing lobes, not a procedural replacement."""
import collections
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/dragon32-cethiel/dragon.dae"
OUT = ROOT / "public/authoredwing50"
r = ET.parse(SOURCE).getroot()
ns = {"c": r.tag.split("}")[0][1:]}
def find(q):
    return r.find(q, ns)
def values(q, cast=float):
    return list(map(cast, find(q).text.split()))
positions = values(".//c:source[@id='dragon-mesh-positions']/c:float_array")
normals = values(".//c:source[@id='dragon-mesh-normals']/c:float_array")
uv = values(".//c:source[@id='dragon-mesh-map-0']/c:float_array")
joints = find(".//c:Name_array").text.split()
skin = find(".//c:skin")
vw = skin.find("c:vertex_weights", ns)
weight_source = next(i.attrib["source"][1:] for i in vw.findall("c:input", ns)
                     if i.attrib["semantic"] == "WEIGHT")
weights = values(f".//c:source[@id='{weight_source}']/c:float_array")
v = list(map(int, vw.find("c:v", ns).text.split()))
counts = list(map(int, vw.find("c:vcount", ns).text.split()))
vertex_weights, offset = [], 0
for count in counts:
    vertex_weights.append({joints[v[offset+2*k]]: weights[v[offset+2*k+1]]
                           for k in range(count)})
    offset += count*2
tri = find(".//c:triangles")
assert [(i.attrib["semantic"], i.attrib["offset"]) for i in tri.findall("c:input", ns)] == [
    ("VERTEX", "0"), ("NORMAL", "1"), ("TEXCOORD", "2")]
indices = list(map(int, tri.find("c:p", ns).text.split()))
faces = [indices[i:i+9] for i in range(0, len(indices), 9)]
result = {"license": "CC0-1.0", "author": "Cethiel / Drummyfish",
          "source": "../dragon32-cethiel/dragon.dae",
          "sourceSHA256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
          "texture": "../dragon32-cethiel/dragon.png",
          "textureSHA256": hashlib.sha256((SOURCE.parent/"dragon.png").read_bytes()).hexdigest(),
          "coordinates": "Original author mesh, Z-up. Runtime maps (x,y,z) to (x,z,-y).",
          "method": "All three vertices must have >0.5 summed weight on this side's authored wing joints. No source face changed. One root triangle cap added per wing.",
          "wings": []}
for side in ("L", "R"):
    selected = {i for i, w in enumerate(vertex_weights)
                if sum(a for j, a in w.items() if j.startswith("wing_") and j.endswith(side)) > .5}
    chosen = [(i, f) for i, f in enumerate(faces) if all(v in selected for v in f[::3])]
    edges = collections.Counter(tuple(sorted((f[k*3], f[((k+1)%3)*3])))
                                for _, f in chosen for k in range(3))
    boundary = [e for e, count in edges.items() if count == 1]
    assert len(selected) == 23 and len(chosen) == 41 and len(boundary) == 3
    assert max(edges.values()) == 2
    seam = sorted({i for edge in boundary for i in edge})
    assert len(seam) == 3
    # Reverse the existing boundary direction to close the attachment opening.
    directed = [(f[k*3], f[((k+1)%3)*3]) for _, f in chosen for k in range(3)
                if edges[tuple(sorted((f[k*3], f[((k+1)%3)*3]))) ] == 1]
    a, b = directed[0]
    c = next(i for i in seam if i not in (a, b))
    cap = [b, a, c]
    final = [f[::3] for _, f in chosen] + [cap]
    closed = collections.Counter(tuple(sorted((f[k], f[(k+1)%3]))) for f in final for k in range(3))
    assert all(n == 2 for n in closed.values())
    assert len(selected) - len(closed) + len(final) == 2
    corners = []
    for _, f in chosen:
        for k in range(3):
            p, n, t = f[k*3:k*3+3]
            corners.append({"p": positions[p*3:p*3+3], "n": normals[n*3:n*3+3],
                            "uv": uv[t*2:t*2+2], "sourceVertex": p,
                            "weights": vertex_weights[p]})
    for p in cap:
        corner = next(x for x in corners if x["sourceVertex"] == p)
        corners.append(dict(corner))
    root = [sum(positions[i*3+k] for i in seam)/3 for k in range(3)]
    result["wings"].append({"side": side, "sourceFaces": [i for i, _ in chosen],
        "root": root, "rootSeam": seam, "addedCap": cap, "corners": corners,
        "topology": {"vertices": 23, "sourceTriangles": 41, "capTriangles": 1,
                     "edges": len(closed), "boundaryEdges": 0, "nonManifoldEdges": 0, "euler": 2}})
OUT.mkdir(exist_ok=True)
output = OUT / "wings.json"
output.write_text(json.dumps(result, indent=2)+"\n")
print(output, hashlib.sha256(output.read_bytes()).hexdigest())

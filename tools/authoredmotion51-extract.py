"""Add genuine COLLADA bind matrices/hierarchy to the unchanged acquired lobes."""
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
source = ROOT / "public/dragon32-cethiel/dragon.dae"
data = json.loads((ROOT / "public/authoredwing50/wings.json").read_text())
r = ET.parse(source).getroot()
ns = {"c": r.tag.split("}")[0][1:]}
skin = r.find(".//c:skin", ns)
names = skin.find(".//c:Name_array", ns).text.split()
binds = list(map(float, skin.find("c:source[@id='Armature_dragon-skin-bind_poses']/c:float_array", ns).text.split()))
parents = {}
def walk(node, parent=None):
    name = node.attrib.get("sid") if node.attrib.get("type") == "JOINT" else None
    if name:
        parents[name] = parent
    for child in node.findall("c:node", ns):
        walk(child, name or parent)
for node in r.findall(".//c:visual_scene/c:node", ns):
    walk(node)
data["extractedWingSHA256"] = hashlib.sha256((ROOT / "public/authoredwing50/wings.json").read_bytes()).hexdigest()
data["bindShapeRowMajor"] = list(map(float, skin.find("c:bind_shape_matrix", ns).text.split()))
data["joints"] = [{"name": name, "parent": parents[name],
                   "inverseBindRowMajor": binds[i*16:(i+1)*16]}
                  for i, name in enumerate(names)]
data["contract"] = {
    "rest": "Author bind rest = inverse(inverseBindRowMajor), NOT the posed visual_scene. COLLADA matrices are row-major.",
    "axes": "F maps author Z-up (x,y,z) to game (12*x,12*z,-12*y), translated by each original extracted seam root.",
    "drive": "Author wing_lower_L/R -> live shoulder, aim author bind +Y at shoulder->elbow; wing_upper_L/R -> live elbow, aim bind +Y at elbow->wrist. Shortest-arc swing, author bind roll retained. No digit mapping exists: author has only two wing joints per side.",
    "remaining": "All original influences, including opposite-wing and neck/back, retained. Non-wing bind frames translate with the lobe shoulder; no invented digit weights.",
    "safety": "EXPERIMENTAL / NO SAFETY ACCEPTANCE. No imported-surface collision adapter."
}
out = ROOT / "public/authoredmotion51"
out.mkdir(exist_ok=True)
path = out / "wings.json"
path.write_text(json.dumps(data, indent=2)+"\n")
print(path, hashlib.sha256(path.read_bytes()).hexdigest())

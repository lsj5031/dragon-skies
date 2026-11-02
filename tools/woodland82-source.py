"""Inspect acquired complete variants, then export native A LOD1 without rendering."""
import bpy
import hashlib
import json
import sys
from pathlib import Path

evidence, acquired, target = map(Path, sys.argv[sys.argv.index("--") + 1:])
evidence.mkdir(parents=True, exist_ok=True)
report = []
for variant in "abc":
    for lod in range(3):
        o = bpy.data.objects[f"fir_tree_01_{variant}_LOD{lod}"]
        m = o.data
        lower = [v.co for v in m.vertices if v.co.z < .6]
        uv = m.attributes.get("UVMap")
        record = dict(object=o.name, vertices=len(m.vertices),
            materials=[a.name if a else None for a in m.materials],
            nativeBounds=[[min(v.co[k] for v in m.vertices),max(v.co[k] for v in m.vertices)] for k in range(3)],
            lowerFootprint=[[min(v[k] for v in lower),max(v[k] for v in lower)] for k in (0,1)],
            uvAttribute=dict(domain=uv.domain,type=uv.data_type,count=len(uv.data)) if uv else None)
        if lod:
            m.calc_loop_triangles()
            record["triangles"] = len(m.loop_triangles)
        report.append(record)
(evidence / "inspected-variants.json").write_text(json.dumps(report, indent=2))
source = Path(__file__).with_name("canopysource64-export.py").read_text()
source = source.replace('["fir_tree_01_b_LOD1"]','["fir_tree_01_a_LOD1"]')
source = source.replace("fir_tree_01_trunk_b","fir_tree_01_trunk_a").replace("fir_b_author_lod1","fir_a_author_lod1")
source = source.replace("bpy.ops.render.render(write_still=True)","pass # no render; actual game comparison owns lighting proof")
sys.argv = [__file__, "--", str(acquired), str(target)]
exec(compile(source, str(Path(__file__).with_name("canopysource64-export.py")), "exec"))
record = json.loads((target / "correspondence.json").read_text())
record["variantInspection"] = report
record["rig"] = "not applicable, static authored tree"
record["newAcquisitions"] = 0
record["sourceSHA256"] = hashlib.sha256((acquired / "fir_tree_01_1k.blend").read_bytes()).hexdigest()
(target / "correspondence.json").write_text(json.dumps(record, indent=2))

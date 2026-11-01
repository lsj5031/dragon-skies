"""Run with existing Blender --background --disable-autoexec --python."""
import bpy
import json
from pathlib import Path
import sys

out = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
report = {"objects": [], "materials": []}
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    report["objects"].append(dict(name=o.name, vertices=len(o.data.vertices),
        polygons=len(o.data.polygons), uv=[u.name for u in o.data.uv_layers],
        materials=[m.name if m else None for m in o.data.materials],
        modifiers=[dict(name=m.name, type=m.type) for m in o.modifiers],
        attributes=[dict(name=a.name, domain=a.domain, type=a.data_type,
                         count=len(a.data)) for a in o.data.attributes],
        collections=[c.name for c in o.users_collection]))
for m in bpy.data.materials:
    nodes = m.node_tree.nodes if m.node_tree else []
    report["materials"].append(dict(name=m.name,
        render_method=m.surface_render_method,
        nodes=[dict(name=n.name, type=n.type,
            attribute=getattr(n, "attribute_name", None),
            defaults={i.name: (list(i.default_value) if hasattr(i.default_value, "__len__")
                               and not isinstance(i.default_value, str) else i.default_value)
                      for i in n.inputs if hasattr(i, "default_value") and not i.is_linked
                      and isinstance(i.default_value, (int, float, str, tuple))
                      or hasattr(i, "default_value") and not i.is_linked
                      and type(i.default_value).__name__ in ("bpy_prop_array", "Color", "Vector")},
            image=n.image.filepath if n.type == "TEX_IMAGE" and n.image else None)
            for n in nodes],
        links=[dict(source=l.from_node.name, output=l.from_socket.name,
                    target=l.to_node.name, input=l.to_socket.name)
               for l in m.node_tree.links] if m.node_tree else []))
(out / "author-inspection.json").write_text(json.dumps(report, indent=2))
print(json.dumps(report))

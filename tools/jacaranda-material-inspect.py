"""Read only the trusted author's material nodes in background Blender."""
import bpy
import json
from pathlib import Path
import sys

report = {}
for material in bpy.data.materials:
    if not material.name.startswith("jacaranda_tree"):
        continue
    nodes = []
    for n in material.node_tree.nodes:
        nodes.append({"name": n.name, "type": n.bl_idname,
                      "image": n.image.name if hasattr(n, "image") and n.image else None,
                      "imageChannels": n.image.channels if hasattr(n, "image") and n.image else None,
                      "inputs": [{"name": s.name, "linked": s.is_linked,
                                  "value": str(getattr(s, "default_value", None))} for s in n.inputs]})
    report[material.name] = {"nodes": nodes, "links": [
        [l.from_node.name, l.from_socket.name, l.to_node.name, l.to_socket.name]
        for l in material.node_tree.links]}
Path(sys.argv[sys.argv.index("--") + 1]).write_text(json.dumps(report, indent=2) + "\n")

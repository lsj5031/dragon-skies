import bpy, json, sys
from pathlib import Path
out = {}
for m in bpy.data.materials:
    if not m.name.startswith("jacaranda_tree"): continue
    out[m.name] = {k: getattr(m,k,None) for k in ["blend_method","surface_render_method","alpha_threshold","use_transparent_shadow","use_transparency_overlap","show_transparent_back","use_backface_culling"]}
    out[m.name]["groups"] = {n.node_tree.name: {"nodes":[{"name":x.name,"type":x.bl_idname,"operation":getattr(x,"operation",None),"inputs":[[s.name,str(getattr(s,"default_value",None)),s.is_linked] for s in x.inputs]} for x in n.node_tree.nodes], "links":[[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name] for l in n.node_tree.links]} for n in m.node_tree.nodes if n.type == "GROUP"}
Path(sys.argv[sys.argv.index("--")+1]).write_text(json.dumps(out,indent=2)+"\n")

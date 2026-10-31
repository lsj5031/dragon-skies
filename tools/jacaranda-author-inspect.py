"""Background Blender inventory. Never execute asset scripts or simplify meshes."""
import bpy
import json
from pathlib import Path
import sys

out = Path(sys.argv[sys.argv.index('--') + 1])
def value(v, depth=0):
    if isinstance(v, (str, int, float, bool)) or v is None:
        return v
    if hasattr(v, 'bl_rna') and not isinstance(v, bpy.types.ID) and depth < 3:
        return {p.identifier: value(getattr(v, p.identifier), depth + 1) for p in v.bl_rna.properties if p.identifier not in {'rna_type', 'id_data'}}
    if hasattr(v, 'name'):
        return {'data': v.name}
    try:
        return list(v)
    except TypeError:
        return str(v)

report = {'blender': bpy.app.version_string, 'source': bpy.data.filepath,
          'collections': [], 'objects': [], 'nodeGroups': [], 'images': []}
for c in bpy.data.collections:
    report['collections'].append({'name': c.name, 'objects': [o.name for o in c.objects], 'children': [v.name for v in c.children], 'hideRender': c.hide_render, 'hideViewport': c.hide_viewport})
for o in bpy.data.objects:
    item = {'name': o.name, 'type': o.type, 'collections': [c.name for c in o.users_collection],
            'location': list(o.location), 'scale': list(o.scale), 'dimensions': list(o.dimensions),
            'hideRender': o.hide_render, 'hideViewport': o.hide_viewport,
            'properties': {k: value(o[k]) for k in o.keys()}, 'modifiers': []}
    if o.type == 'MESH':
        item['mesh'] = {'name': o.data.name, 'vertices': len(o.data.vertices), 'polygons': len(o.data.polygons), 'materials': [m.name if m else None for m in o.data.materials]}
    for m in o.modifiers:
        mod = {'name': m.name, 'type': m.type, 'showRender': m.show_render, 'showViewport': m.show_viewport}
        if m.type == 'NODES':
            try:
                inputs = {k: value(m[k]) for k in m.keys()}
            except TypeError:
                props = m.properties
                inputs = {p.identifier: value(getattr(props.inputs, p.identifier)) for p in props.inputs.bl_rna.properties if p.identifier != 'rna_type'}
            mod.update(group=m.node_group.name if m.node_group else None, inputs=inputs)
        if m.type == 'DECIMATE':
            mod.update(ratio=m.ratio, decimateType=m.decimate_type)
        item['modifiers'].append(mod)
    report['objects'].append(item)
for g in bpy.data.node_groups:
    group = {'name': g.name, 'type': g.bl_idname, 'nodes': [], 'links': []}
    if hasattr(g, 'interface'):
        group['interface'] = [{'name': i.name, 'identifier': getattr(i, 'identifier', None), 'inOut': getattr(i, 'in_out', None), 'default': value(getattr(i, 'default_value', None)), 'description': i.description} for i in g.interface.items_tree]
    for n in g.nodes:
        group['nodes'].append({'name': n.name, 'label': n.label, 'type': n.bl_idname,
                               'group': n.node_tree.name if hasattr(n, 'node_tree') and n.node_tree else None,
                               'inputs': [{'name': s.name, 'linked': s.is_linked, 'default': value(getattr(s, 'default_value', None))} for s in n.inputs]})
    group['links'] = [[l.from_node.name, l.from_socket.name, l.to_node.name, l.to_socket.name] for l in g.links]
    report['nodeGroups'].append(group)
for i in bpy.data.images:
    report['images'].append({'name': i.name, 'path': i.filepath, 'packed': bool(i.packed_file), 'size': list(i.size)})
(out / 'authored-inspection.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({'collections': report['collections'], 'objects': report['objects'], 'nodeGroups': [{'name': g['name'], 'interface': g.get('interface'), 'nodes': len(g['nodes'])} for g in report['nodeGroups']]}), flush=True)

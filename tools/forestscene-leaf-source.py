"""Inspect original leaf/wood shader semantics; never save or execute source scripts."""
import bpy, json, sys, struct
from pathlib import Path

out, glb = map(Path, sys.argv[sys.argv.index('--') + 1:])
out.mkdir(parents=True, exist_ok=True)

def value(v):
    if isinstance(v, (str, int, float, bool, type(None))):
        return v
    try:
        return list(v)
    except TypeError:
        return getattr(v, 'name', str(v))

images = {}
def graph(tree, seen):
    if not tree or tree.name in seen:
        return {'reference': tree.name if tree else None}
    seen.add(tree.name)
    nodes = []
    for n in tree.nodes:
        row = {'name': n.name, 'type': n.bl_idname,
               'inputs': [{'name': s.name, 'value': value(getattr(s, 'default_value', None)),
                           'linked': s.is_linked} for s in n.inputs]}
        for prop in ['operation', 'blend_type', 'interpolation', 'attribute_name']:
            if hasattr(n, prop):
                row[prop] = value(getattr(n, prop))
        if n.bl_idname == 'ShaderNodeTexImage' and n.image:
            im = n.image
            row['image'] = im.name
            if im.name not in images:
                images[im.name] = {'path': bpy.path.abspath(im.filepath),
                    'size': list(im.size), 'channels': im.channels,
                    'colorSpace': im.colorspace_settings.name, 'alphaMode': im.alpha_mode}
        if n.bl_idname == 'ShaderNodeGroup':
            row['group'] = graph(n.node_tree, seen)
        if n.bl_idname == 'ShaderNodeValToRGB':
            row['ramp'] = [{'position': e.position, 'color': list(e.color)}
                           for e in n.color_ramp.elements]
        nodes.append(row)
    return {'name': tree.name, 'nodes': nodes,
            'links': [{'from': l.from_node.name, 'output': l.from_socket.name,
                       'to': l.to_node.name, 'input': l.to_socket.name} for l in tree.links]}

names = ['pine_twig', 'fir_twig', 'pine_bark', 'fir_bark', 'fir_sapling_branches']
materials = [{'name': name, 'diffuseColor': list(bpy.data.materials[name].diffuse_color),
              'backfaceCulling': bpy.data.materials[name].use_backface_culling,
              'graph': graph(bpy.data.materials[name].node_tree, set())} for name in names]
with glb.open('rb') as f:
    header = f.read(20)
    asset = json.loads(f.read(struct.unpack_from('<I', header, 12)[0]))
report = {'source': bpy.data.filepath,
          'sourceAutoExecute': bpy.context.preferences.filepaths.use_scripts_auto_execute,
          'materials': materials, 'images': images,
          'exportedMaterials': [m for m in asset['materials'] if m.get('name') in names],
          'exportedImages': asset.get('images'), 'exportedTextures': asset.get('textures'),
          'exportedSamplers': asset.get('samplers')}
(out / 'leaf-source-semantics.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({'materials': names, 'images': images,
                  'exportedMaterials': report['exportedMaterials']}))

"""Faithful native B LOD2 through the unchanged source64 exporter."""
from pathlib import Path
source = Path(__file__).with_name('canopysource64-export.py').read_text()
assert source.count('b_LOD1') == 1
assert source.count('bpy.ops.render.render(write_still=True)') == 1
source = source.replace('b_LOD1', 'b_LOD2').replace('lod1', 'lod2').replace('LOD1', 'LOD2')
# This export needs no second expensive author-reference render.
source = source.replace('bpy.ops.render.render(write_still=True)', 'pass # export only; preserved original author reference')
exec(compile(source, __file__, 'exec'))

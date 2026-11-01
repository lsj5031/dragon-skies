"""Separate native LOD2 gate, never relax the original LOD1 gate."""
from pathlib import Path
source = Path(__file__).with_name('canopysource64-correspondence.py').read_text()
assert source.count('b_LOD1') == 1
source = source.replace('b_LOD1', 'b_LOD2').replace('lod1', 'lod2')
source = source.replace('evidence / "textures/', 'evidence.parent / "canopysource64/textures/')
source = source.replace('evidence / "fir_tree_01_1k.blend"', 'evidence.parent / "canopysource64/fir_tree_01_1k.blend"')
exec(compile(source, __file__, 'exec'))

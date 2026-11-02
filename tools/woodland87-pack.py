"""Pack the complete supplier geometry and original leaf alpha, without mesh edits."""
from pathlib import Path
import sys

# Reuse the lossless source packer, not a second geometry pipeline.
code = Path(__file__).with_name("woodland83-pack.py").read_text()
code = code.replace("island_tree_01", "tree_small_02")
exec(compile(code, __file__, "exec"))

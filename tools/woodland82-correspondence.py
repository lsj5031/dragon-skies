"""Run the existing source roundtrip gates, redirecting every receipt to this attempt."""
from pathlib import Path
import sys
fresh,acquired,asset=map(Path,sys.argv[sys.argv.index("--")+1:])
source=Path(__file__).with_name("canopysource64-correspondence.py").read_text()
source=source.replace("fir_tree_01_b_LOD1","fir_tree_01_a_LOD1").replace("fir_b_author_lod1","fir_a_author_lod1")
source=source.replace('(evidence / "roundtrip','(fresh / "roundtrip')
sys.argv=[__file__,"--",str(acquired),str(asset)]
exec(compile(source,__file__,"exec"))

"""Original fixed-region comparison, not a quality/acceptance gate."""
from pathlib import Path
source = Path(__file__).with_name("woodlanddepth68-pixels.py").read_text()
source = source.replace("before67", "before68").replace("after68", "after69")
exec(compile(source, __file__, "exec"))

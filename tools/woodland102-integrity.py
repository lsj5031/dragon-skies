from pathlib import Path
source=Path(__file__).with_name('woodland101-integrity.py').read_text()
for old,new in [
 ("cpu101.json","cpu102.json"),("lifecycle101/","lifecycle102/"),("resources101/","resources102/"),("direct101/","direct102/"),
 ("whole-final101.png","whole-final102.png"),("whole-after101.png","whole-after102.png"),
 ("parent-20261103-0238/B/direct100","parent-20261103-0308/B/recovery101/direct101"),
 ("before100","before101"),("after100","after101"),("Baseline100","Baseline101"),("Parent100","Parent101"),
 ("<=2037781","<=1334252"),("<=1350000","<=1009452"),
 ("m['plants']<=17","m['plants']<=13"),("(m,2.8,6)","(m,3.2,6)"),("integrity101.json","integrity102.json")
]:source=source.replace(old,new)
extra="""
assert c['plants']<=720 and len(set(p['cluster'] for p in c['placements']))>=5
for i,a in enumerate(c['placements']):
 for b in c['placements'][:i]:assert math.hypot(a['x']-b['x'],a['z']-b['z'])+0.0001>=(a['spacing']+b['spacing'])/2
"""
source=source.replace("prior=out.parents",extra+"\nprior=out.parents")
exec(compile(source,str(Path(__file__)), 'exec'))

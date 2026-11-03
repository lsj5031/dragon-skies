"""Validate actual acquired texture derivatives, including 16-bit channel normalization."""
import sys,json,hashlib
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]);m=json.loads((root/'ground-material.json').read_text());checks=[]
def mean(im):return sum(im.getdata())/(im.width*im.height)
for entry in m['files']:
 p=root/entry['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==entry['sha256']
 for s in entry['sources']:assert hashlib.sha256(Path(s['file']).read_bytes()).hexdigest()==s['sha256']
 if 'normal-rough' in entry['file']:
  original=Image.open(entry['sources'][1]['file']);expected=mean(original)/(257 if original.mode.startswith('I;16') or original.mode=='I' else 1);actual=mean(Image.open(p).getchannel('A'));assert abs(expected-actual)<1.5,(entry['file'],expected,actual);checks.append({'file':entry['file'],'expectedMean':expected,'actualMean':actual})
 if entry['file']=='forest-leaves-height.png':
  original=Image.open(entry['sources'][0]['file']);expected=mean(original)/257;im=Image.open(p);actual=mean(im);lo,hi=im.getextrema();assert hi-lo>64 and abs(expected-actual)<1.5;(checks.append({'file':entry['file'],'range':[lo,hi],'expectedMean':expected,'actualMean':actual}))
assert len(checks)==3
print(json.dumps({'pass':True,'hashVerifiedFiles':len(m['files']),'normalizedChannels':checks,'authoredScales':[n['scale'] for n in m['layers']]}))

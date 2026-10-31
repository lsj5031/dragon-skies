"""Matched real-game pixel diagnostics. Numbers are not art-acceptance gates."""
import hashlib
import json
from pathlib import Path
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat

out = Path(sys.argv[1]).resolve()
report = json.loads((out / 'report.json').read_text())
assert report['status'] == 'PASS', report.get('failure')
modes = ['author-material', 'coverage', 'coverage-opaque']
records = {(c['mode'], c['name']): c for c in report['captures']}
metrics = {'acceptance': 'Diagnostic only; requires personal image review', 'pairs': [], 'grain': [], 'held': []}
for capture in report['captures']:
    assert capture['metadata']['cameraSHA256'] == records[modes[0], capture['name']]['metadata']['cameraSHA256']
    assert hashlib.sha256(Path(capture['path']).read_bytes()).hexdigest() == capture['sha256']
metrics['allMatchedStateAndVerifiedPNGs'] = len(report['captures'])

def load(mode, name):
    record = records[mode, name]
    path = Path(record['path'])
    assert hashlib.sha256(path.read_bytes()).hexdigest() == record['sha256']
    image = Image.open(path).convert('RGB')
    assert image.size == (1600, 900)
    return image

for name in [c['name'] for c in report['captures'] if c['mode'] == modes[0]]:
    state = records[modes[0], name]['metadata']['cameraSHA256']
    for mode in modes[1:]:
        assert records[mode, name]['metadata']['cameraSHA256'] == state
        delta = ImageChops.difference(load(modes[0], name), load(mode, name))
        metrics['pairs'].append({'mode': mode, 'name': name, 'stateSHA256': state,
                                 'meanAbsoluteRGB': ImageStat.Stat(delta).mean, 'bounds': delta.getbbox()})

for mode in modes:
    assert ImageChops.difference(load(mode, 'whole'), load(mode, 'whole-held')).getbbox() is None
    metrics['held'].append(mode)
    # Fixed same crown ROI, includes leaf gaps. High-pass is a diagnostic only.
    crop = load(mode, 'whole').crop((560, 290, 850, 540))
    gray = crop.convert('L')
    highpass = ImageChops.difference(gray, gray.filter(ImageFilter.GaussianBlur(1)))
    metrics['grain'].append({'mode': mode, 'roi': [560, 290, 850, 540],
                             'meanRGB': ImageStat.Stat(crop).mean, 'meanAbsHighpassLuma': ImageStat.Stat(highpass).mean[0]})
    for prefix in ['crown-motion', 'flight']:
        sheet = Image.new('RGB', (1600, 950), '#202020')
        draw = ImageDraw.Draw(sheet)
        for i in range(4):
            x, y = i % 2 * 800, i // 2 * 475
            sheet.paste(load(mode, f'{prefix}-{i}').resize((800, 450)), (x, y + 25))
            draw.text((x + 8, y + 6), f'{mode} {prefix}-{i}, order 0 -> 1 -> 2 -> 3', fill='white')
            if i:
                assert ImageChops.difference(load(mode, f'{prefix}-{i-1}'), load(mode, f'{prefix}-{i}')).getbbox()
        sheet.save(out / f'{mode}-{prefix}-ordered.png')
    histogram = records[mode, 'whole']['metadata']['framebuffer']['alphaHistogram']
    metrics.setdefault('framebuffer', []).append({'mode': mode, 'partialAlphaPixels': sum(histogram[1:255]), 'opaquePixels': histogram[255]})

(out / 'pixel-differences.json').write_text(json.dumps(metrics, indent=2) + '\n')
print(json.dumps(metrics))

"""Compare local warm parsing of the original Paper I frame and its replacement.
Run after a preview build. Excludes browser paint, I/O and network overhead.
"""
from pathlib import Path
import json, statistics, time, os
from lxml import html
root = Path(__file__).parent
legacy = (root.parent/'theory.html').read_bytes()
current = (Path(os.getenv('NOTES_ROOT',root.parent))/'theory.html').read_bytes()
pages = json.loads((root/'.private/reader.json').read_text())['pages']
asset = next(body.encode() for key,body in pages.items() if key.startswith('pages/1-ch1-LAQ-'))
def page():
    parsed = json.loads(asset)
    return html.fromstring('<div>'+''.join(q['answer'] for q in parsed['questions'])+parsed['references']+'</div>')
def measure(label, data, parse):
    samples=[]
    for n in range(105):
        start=time.perf_counter_ns()
        doc=parse()
        assert doc is not None
        if n>=5:
            samples.append((time.perf_counter_ns()-start)/1e6)
    print(f'{label}: {len(data):,} bytes, median {statistics.median(samples):.3f} ms, p95 {sorted(samples)[94]:.3f} ms')
measure('Old frame',legacy,lambda:html.fromstring(legacy))
measure('Latest source in old frame',current,lambda:html.fromstring(current))
measure('Continuous Shock LAQs',asset,page)

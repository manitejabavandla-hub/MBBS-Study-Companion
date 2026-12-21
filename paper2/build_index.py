"""Build the static Paper II directory from the chapter summaries, without copying answers."""
from pathlib import Path
import re
from html import escape, unescape
from collections import defaultdict

root = Path(__file__).resolve().parent
template = (root / 'thyroid.html').read_text()
head = template.split('</style>')[0].replace('Thyroid surgery · Paper II', 'Surgery · Paper II')
license_text = template[template.index('<!-- Copyright 2014'):]
chapters = {}
total = 0
for path in sorted(root.glob('*.html')):
    if path.name == 'index.html':
        continue
    source = path.read_text()
    match = re.search(r'<span>CHAPTER (\d+) · (.*?)</span>(.*?)</div></summary>', source)
    if not match:
        raise ValueError(f'Missing chapter heading in {path}')
    number, page, name = match.groups()
    groups = defaultdict(list)
    entries = re.findall(r'<details class="entry" id="([\w-]+)"><summary><div><span>(.*?)</span>(.*?)</div></summary>', source)
    if not entries or len(entries) != source.count('class="entry"') or len(set(e[0] for e in entries)) != len(entries):
        raise ValueError(f'Check question IDs in {path}')
    shared = {}
    for key, body in re.findall(r'<details class="entry" id="([\w-]+)">(.*?)</article>', source, re.S):
        link = re.search(r'<a class="reuse" href="([^"]+)">', body)
        if link:
            page_name, fragment = link[1].split('#')
            target = root / (page_name or path.name)
            if target.parent != root or f'class="entry" id="{fragment}"' not in target.read_text():
                raise ValueError(f'Invalid shared answer in {path}: {key}')
            shared[key] = f'{target.name}#{fragment}'
    for anchor, label, question in entries:
        kind = {'L':'LAQs', 'S':'SAQs', 'V':'VSAQs'}[anchor[0]]
        label = label.split(' · ')[0]
        if anchor.endswith('-r'):
            label += ' (ii)'
        title = escape(unescape(re.sub('<[^>]+>', '', question)))
        href = shared.get(anchor, f'{path.name}#{anchor}')
        groups[kind].append(f'<a class="answer" href="{href}"><b>{label}</b> {title}</a>')
    if int(number) in chapters:
        raise ValueError('Duplicate chapter number')
    total += len(entries) - len(shared)
    counts = ' · '.join(f'{len(items)} {kind if len(items)>1 else kind[:-1]}' for kind,items in groups.items())
    body = ''.join(f'<div class="set"><h3>{kind}</h3>{"".join(items)}</div>' for kind,items in groups.items())
    chapters[int(number)] = f'''<details class="chapter"><summary><div><span>{number} · {page} · {counts}</span>{name}</div></summary>
    <article><a class="read" href="{path.name}">Open chapter →</a>{body}</article></details>'''

style = """
.chapter summary div{min-width:0;overflow-wrap:anywhere}
.chapter summary span{display:block;font:600 13px system-ui;color:#526483;margin-bottom:5px}
.chapter summary{font-weight:700}
a.answer{border-top:1px solid #d5e0ee;line-height:1.35;padding:10px 0;color:#173870;text-decoration:none}
.answer b{display:inline-block;min-width:4em;color:#9b293c}
a.answer:hover,a.answer:focus-visible{background:#fff2bd;text-decoration:underline}
a[hidden],.set[hidden]{display:none}
.read{font-weight:bold;color:#173870}
section article h3{margin-top:8px}
#status{margin:6px 0 16px;color:#465571;font:15px system-ui}
#finder{margin-top:18px}
"""
script = """
const input=document.querySelector('#finder'), statusLine=document.querySelector('#status');
const original=statusLine.textContent;
const normal=s=>s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function search(){
 const words=normal(input.value).split(' ').filter(Boolean);
 let found=0;
 for(const chapter of document.querySelectorAll('.chapter')){
  const title=chapter.querySelector('summary div').lastChild.textContent;
  for(const group of chapter.querySelectorAll('.set')){
   for(const link of group.querySelectorAll('.answer')){
    const text=normal(title+' '+link.textContent);
    link.hidden=!words.every(word=>text.includes(word));
    if(!link.hidden)found++;
   }
   group.hidden=!group.querySelector('.answer:not([hidden])');
  }
  chapter.hidden=!chapter.querySelector('.set:not([hidden])');
  chapter.open=!!words.length&&!chapter.hidden;
 }
 statusLine.textContent=words.length?(found?found+' matching answer'+(found===1?'':'s'):'No matches. Try a different topic.'):original;
}
input.addEventListener('input',search);
if(input.value)search();
"""
output = head + style + '''</style></head><body>
<header><small>FINAL MBBS · SURGERY</small><h1>Paper II</h1>
<p>Student revision notes pending faculty review</p></header>
<input id="finder" type="search" aria-label="Find a chapter or question" placeholder="Search chapters or questions">
''' + f'<p id="status" role="status">{len(chapters)} chapters · {total} answers</p><section>' + ''.join(chapters[i] for i in sorted(chapters)) + '</section><footer>Combined SAQ and VSAQ lists use SAQ depth. Choose handwritten or hybrid inside each chapter.</footer><script>' + script + '</script>' + license_text
(root / 'index.html').write_text(output)
print(len(chapters), total)

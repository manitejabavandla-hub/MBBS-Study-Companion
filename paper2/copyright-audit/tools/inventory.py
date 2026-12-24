#!/usr/bin/env python3
"""Read-only Paper II inventory. No protected source text or medical answer text emitted."""
from pathlib import Path
from collections import Counter,defaultdict
from lxml import html,etree
import re,sys,csv,hashlib,subprocess,json
src=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(exist_ok=True,parents=True)
commit=subprocess.check_output(['git','-C',str(src),'rev-parse','HEAD'],text=True).strip()
def cls(c):return f'contains(concat(" ",normalize-space(@class)," ")," {c} ")'
def sha(x):return hashlib.sha256(x).hexdigest()
rows=[];assets=defaultdict(list);dupes=defaultdict(list);chapters=[]
for p in (src/'paper2').glob('*.html'):
 if p.stem=='index':continue
 d=html.parse(str(p));h=d.xpath(f'//details[{cls("chapter")}]/summary')[0];n=re.search(r'CHAPTER (\d+)',h.text_content())[1];counts=Counter()
 for q in d.xpath(f'//details[{cls("entry")}]'):
  a=q.find('article');ask=a.xpath(f'.//*[{cls("ask")}]');ask=ask[0] if ask else None
  sn=q.find('summary');label=sn.find('div/span').text_content();kind=label.split()[0];ref=a.xpath('./small[1]');ref=ref[0].text_content().strip() if ref else ''
  reuse=a.xpath(f'.//a[{cls("reuse")}]/@href');key=p.name+'#'+q.get('id');target=reuse[0] if reuse else key
  if target.startswith('#'):target=p.name+target
  out={'chapter':n,'file':p.name,'anchor':q.get('id'),'id':ask.get('data-question-id','') if ask is not None else '', 'category':ask.get('data-category',kind) if ask is not None else kind,'answer_marks':ask.get('data-answer-marks','') if ask is not None else '', 'canonical_target':target,'reference':ref,'svg':len(a.xpath('.//svg')),'figure':len(a.xpath('.//figure')),'raster_img':len(a.xpath('.//img|.//image|.//picture|.//canvas')),'table':len(a.xpath('.//table')),'flow':len(a.xpath(f'.//*[{cls("flow")}]')),'classification':len(a.xpath(f'.//*[{cls("classification")}]')),'other_embed':len(a.xpath('.//iframe|.//object|.//embed|.//video')),'article_sha256':sha(etree.tostring(a,method='html')),'file_sha256':sha(p.read_bytes()),'commit':commit}
  rows.append(out);counts['entries']+=1;counts[out['category']]+=1
  for k in ['svg','figure','raster_img','table','flow','classification','other_embed']:counts[k]+=out[k]
  if reuse:counts['reused']+=1
  else:
   body=' '.join(' '.join(x.itertext()) for x in a.xpath('./ul|./p|./h3|./h4|./div[not('+cls("ask")+')]|./table'))
   dupes[sha(re.sub(r'\W+',' ',body.lower()).strip().encode())].append(key)
  for tag in a.xpath('.//svg|.//figure|.//table|.//img|.//image|.//object|.//embed|.//iframe|.//canvas|.//video|.//*['+cls('flow')+' or '+cls('classification')+']'):
   assets[sha(etree.tostring(tag,method='html',with_tail=False))].append(f'{key}/{tag.tag}.{tag.get("class","")}')
 chapters.append((n,p.name,dict(counts)))
rows.sort(key=lambda r:int(r['chapter']))
with (dest/'inventory.tsv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=rows[0],delimiter='\t');w.writeheader();w.writerows(rows)
with (dest/'inventory-summary.json').open('w') as f:json.dump({'commit':commit,'chapters':sorted(chapters),'totals':dict(Counter(r['category'] for r in rows)), 'reused':[{k:r[k] for k in ['file','anchor','canonical_target']} for r in rows if r['canonical_target']!=r['file']+'#'+r['anchor']], 'exact_normalized_body_duplicates':[v for v in dupes.values() if len(v)>1], 'exact_asset_markup_duplicates':[v for v in assets.values() if len(v)>1]},f,indent=2)
print('entries',len(rows),'canonical',len(set(r['canonical_target'] for r in rows)),'categories',Counter(r['category'] for r in rows));print('assets',{k:sum(r[k] for r in rows) for k in ['svg','figure','raster_img','table','flow','classification','other_embed']});print('duplicates',[(v) for v in dupes.values() if len(v)>1]);print('shared',[r['file']+'#'+r['anchor']+'→'+r['canonical_target'] for r in rows if r['canonical_target']!=r['file']+'#'+r['anchor']])

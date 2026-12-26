#!/usr/bin/env python3
"""Candidate locator, not an originality determination. Requires local authorised PDFs.
Writes lengths and page locators only. All source extraction remains in memory."""
import sys,re,csv,collections,functools,hashlib,json
from pathlib import Path
from lxml import html
import fitz
src=Path(sys.argv[1]);pdf_dir=Path(sys.argv[2]);report=Path(sys.argv[3])
sources={'SRB':(fitz.open(pdf_dir/"SRB's Manual of Surgery 6th Ed.pdf"),12),'Maheshwari':(fitz.open(pdf_dir/'5th 5th ES F ORTHO MAH.pdf'),17)}
def words(s):return re.findall(r"[a-z0-9]+",re.sub(r'(?<=\w)-\s*\n\s*(?=\w)','',s.lower()))
def grams(t,k):return set(zip(*(t[i:] for i in range(k)))) if len(t)>=k else set()
@functools.lru_cache(maxsize=512)
def page(book,p):
 d,off=sources[book]
 if book=="Maheshwari":
  if p==342: raise ValueError("printed 342 absent in supplied PDF")
  if p>=343:off=16
 t=d[p+off-1].get_text(sort=False);b=words(t)
 idx=collections.defaultdict(list)
 for i in range(len(b)-3):idx[tuple(b[i:i+4])].append(i)
 return b,idx
def longest(a,b,idx):
 best=0
 for i in range(len(a)-3):
  for j in idx.get(tuple(a[i:i+4]),()):
   n=4
   while i+n<len(a) and j+n<len(b) and a[i+n]==b[j+n]:n+=1
   best=max(best,n)
 return best
records=[]
for p in sorted((src/'paper2').glob('*.html')):
 if p.stem=='index':continue
 d=html.parse(str(p))
 for q in d.xpath('//details[@class="entry"]'):
  a=q.find('article');r=a.xpath('./small[1]');ref=r[0].text_content() if r else ''
  b=next((b for b in sources if b in ref),None);ss=re.search(r'\bp{1,2}\.\s*([0-9,;\s–\-]+)',ref)
  pages=set()
  if b and ss:
   for m in re.finditer(r'(\d+)(?:\s*[–-]\s*(\d+))?',ss[1]):
    x,y=int(m[1]),int(m[2] or m[1])
    if y-x<=80:pages.update(range(x,y+1))
  seg=[(i,words(x.text_content())) for i,x in enumerate(a.xpath('.//li[not(ancestor::small)]|./p|.//h3|.//h4|.//div[@class="flow"]/div|.//div[@class="classification"]//span[@class="node"]'))]
  ps=[];maxes=[];over=[]
  for pn in sorted(pages):
   try:t,idx=page(b,pn)
   except Exception:continue
   ps.append(pn)
   pg2=grams(t,2)
   for i,w in seg:
    n=longest(w,t,idx)
    if n>=7:maxes.append((n,pn,i))
    if len(w)>=12:
     g=grams(w,2);share=len(g & pg2)/len(g)
     if share>=0.35:over.append((round(share,3),pn,i,len(w)))
  records.append({'file':p.name,'anchor':q.get('id'),'source':b or '', 'printed_pages_screened':','.join(map(str,ps)),'pdf_offset':('17 through p341;16 from p343; p342 absent' if b=='Maheshwari' and any(p>=342 for p in pages) else sources[b][1]) if b else '', 'segments':len(seg),'longest_exact_run':max((m[0] for m in maxes),default=0),'exact_candidates':';'.join(f'{n}w:p{pn}:s{i}' for n,pn,i in sorted(maxes,reverse=True)[:10]),'near_candidates':';'.join(f'{n}:p{pn}:s{i}:len{l}' for n,pn,i,l in sorted(over,reverse=True)[:8]),'status':'screened only' if ps else 'unverified — no parsed textbook locator'})
with report.open('w') as f:
 w=csv.DictWriter(f,fieldnames=records[0],delimiter='\t');w.writeheader();w.writerows(records)
print('records',len(records),'screened',sum(bool(r['printed_pages_screened']) for r in records),'exact candidates ≥7 words',sum(bool(r['exact_candidates']) for r in records),'near candidates',sum(bool(r['near_candidates']) for r in records))

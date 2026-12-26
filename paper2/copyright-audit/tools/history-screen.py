#!/usr/bin/env python3
"""Screen retained historical versions against cited pages. Outputs no protected source text."""
import csv,sys,re,subprocess,hashlib,collections,functools
from pathlib import Path
from lxml import html,etree
import fitz
repo=Path(sys.argv[1]); reports=Path(sys.argv[2]); pdf_dir=Path(sys.argv[3]); chapters=set(sys.argv[4:])
src=fitz.open(pdf_dir/"SRB's Manual of Surgery 6th Ed.pdf")
def git(*a):return subprocess.check_output(['git','-C',str(repo),*a])
def words(s):return re.findall(r'[a-z0-9]+',re.sub(r'(?<=\w)-\s*\n\s*(?=\w)','',s.lower()))
def grams(t,k):return set(zip(*(t[i:] for i in range(k)))) if len(t)>=k else set()
@functools.lru_cache(maxsize=256)
def source(p):
    t=words(src[p+11].get_text(sort=False));g=grams(t,2);idx=collections.defaultdict(list)
    for i in range(len(t)-3):idx[tuple(t[i:i+4])].append(i)
    return t,g,idx
def longest(a,b,idx):
    best=0
    for i in range(len(a)-3):
        for j in idx.get(tuple(a[i:i+4]),()):
            n=4
            while i+n<len(a) and j+n<len(b) and a[i+n]==b[j+n]:n+=1
            best=max(best,n)
    return best
def article(tree,anchor):return tree.xpath('//details[@id=$id]/article',id=anchor)[0]
def body(a):
    copy=html.fromstring(etree.tostring(a,method='html'))
    for tag in copy.xpath('.//small|.//*[contains(concat(" ",normalize-space(@class)," "), " ask ")]|.//svg|.//figure'):
        if tag.getparent() is not None:tag.getparent().remove(tag)
    return copy
def segments(a):
    # Leaf paragraphs, list items, headings and leaf divs/spans nodes; do not duplicate nested list text.
    return [' '.join(x.text_content().split()) for x in a.xpath('.//li[not(.//li)]|.//p|.//h2|.//h3|.//h4|.//div[not(.//div|.//p|.//li|.//h3|.//h4)]|.//span[contains(concat(" ",normalize-space(@class)," "), " node ")]') if x.text_content().strip()]
def pages(ref):
    m=re.search(r'\bp{1,2}\.\s*([0-9,;\s–\-]+)',ref)
    p=set()
    if m:
        for x in re.finditer(r'(\d+)(?:\s*[–-]\s*(\d+))?',m[1]):
            a,b=int(x[1]),int(x[2] or x[1])
            if 0<=b-a<=80:p.update(range(a,b+1))
    return sorted(p)
for chapter in chapters:
    path='paper2/'+chapter+'.html';current=html.fromstring((repo/path).read_bytes())
    rec=[]
    for r in csv.DictReader((reports/'history-body-variants.tsv').open(),delimiter='\t'):
        if r['path']!=path:continue
        a=article(html.fromstring(git('cat-file','blob',r['git_blob'])),r['anchor'])
        c=body(a);norm=' '.join(c.text_content().split())
        if hashlib.sha256(norm.encode()).hexdigest()!=r['sha256']:raise ValueError('hash mismatch '+r['sha256'])
        s=segments(c);oldref=a.xpath('./small[1]');ref=oldref[0].text_content() if oldref else ''
        ps=pages(ref) if 'SRB' in ref else []
        cur=segments(body(article(current,r['anchor'])));curset={tuple(words(x)) for x in cur}
        diff=[i for i,x in enumerate(s) if tuple(words(x)) not in curset]
        exact=[];near=[]
        for pn in ps:
            t,g,idx=source(pn)
            for i,x in enumerate(s):
                w=words(x);n=longest(w,t,idx)
                if n>=7:exact.append((n,pn,i))
                if len(w)>=12:
                    bg=grams(w,2);score=len(bg&g)/len(bg)
                    if score>=0.35:near.append((round(score,3),pn,i))
        rec.append(dict(path=path,anchor=r['anchor'],sha256=r['sha256'],representative_commit=r['representative_commit'],git_blob=r['git_blob'],printed_pages=','.join(map(str,ps)),pdf_pages=','.join(str(p+12) for p in ps),segments=len(s),differing_segments=len(diff),exact_candidates=';'.join(f'{n}w:p{p}:s{i}' for n,p,i in sorted(exact,reverse=True)),near_candidates=';'.join(f'{n}:p{p}:s{i}' for n,p,i in sorted(near,reverse=True)),status='Screening only — manual review separate'))
        # optional private scratch, never commit text or source pages
        if 'HISTORY_PRIVATE_DIR' in __import__('os').environ:
            out=Path(__import__('os').environ['HISTORY_PRIVATE_DIR']);out.mkdir(exist_ok=True)
            with (out/(chapter+'-diff.txt')).open('a') as f:
                f.write('\n'+r['anchor']+' '+r['sha256'][:12]+' printed '+','.join(map(str,ps))+' exact '+str(exact)+' near '+str(near)+'\n')
                for i in diff:f.write(f's{i}: {s[i]}\n')
                f.write('ORDER: '+' | '.join(x[:65] for x in s)+'\n')
    with (reports/('history-screen-'+chapter+'.tsv')).open('w') as f:
        w=csv.DictWriter(f,fieldnames=rec[0],delimiter='\t');w.writeheader();w.writerows(rec)
    print(chapter,'versions',len(rec),'exact hits',sum(bool(r['exact_candidates']) for r in rec),'near hits',sum(bool(r['near_candidates']) for r in rec))

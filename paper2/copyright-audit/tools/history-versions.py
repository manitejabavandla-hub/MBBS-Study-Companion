#!/usr/bin/env python3
"""Read-only history inventory of differing body/asset versions. No content exported."""
import collections, csv, hashlib, json, subprocess, sys
from pathlib import Path
from lxml import html, etree
repo=Path(sys.argv[1]); dest=Path(sys.argv[2]); dest.mkdir(parents=True,exist_ok=True)
def git(*args):
    return subprocess.check_output(['git','-C',str(repo),*args])
def digest(s):
    return hashlib.sha256(s).hexdigest()
def cls(c):
    return 'contains(concat(" ",normalize-space(@class)," ")," '+c+' ")'
def elements(content):
    tree=html.fromstring(content)
    for q in tree.xpath('//details['+cls('entry')+']'):
        a=q.find('article')
        if a is None: continue
        anchor=q.get('id',''); copy=html.fromstring(etree.tostring(a,method='html'))
        for tag in copy.xpath('.//small|.//*['+cls('ask')+']|.//svg|.//figure'):
            if tag.getparent() is not None: tag.getparent().remove(tag)
        normalized=' '.join(copy.text_content().split())
        if normalized:
            yield anchor,'body',0,digest(normalized.encode())
        for kind,expr in [('svg','.//svg'),('flow','.//*['+cls('flow')+']'),('classification','.//*['+cls('classification')+']'),('table','.//table'),('raster','.//img|.//image|.//picture|.//canvas'),('embed','.//object|.//embed|.//iframe|.//video')]:
            for i,tag in enumerate(a.xpath(expr),1):
                yield anchor,kind,i,digest(etree.tostring(tag,method='html',with_tail=False))
def blobs(commit):
    for line in git('ls-tree','-r',commit,'--','paper2').decode().splitlines():
        meta,path=line.split('\t',1)
        if path.endswith('.html') and not path.endswith('/index.html'):
            yield path,meta.split()[2]
snapshot=git('rev-parse','HEAD').decode().strip()
cur=set()
for path,blob in blobs(snapshot):
    for anchor,kind,ordinal,h in elements(git('cat-file','blob',blob)):
        cur.add((path,anchor,kind,ordinal,h))
seen=set(); versions={}
commits=git('log','--format=%H',snapshot,'--','paper2').decode().splitlines()
for commit in commits:
    for path,blob in blobs(commit):
        if (path,blob) in seen: continue
        seen.add((path,blob))
        for anchor,kind,ordinal,h in elements(git('cat-file','blob',blob)):
            key=(path,anchor,kind,ordinal,h)
            if key not in versions:
                versions[key]=(commit,blob)
older=[(k,*v) for k,v in versions.items() if k not in cur]
counts=collections.Counter(k[2] for k,*_ in older)
total=collections.Counter(k[2] for k in versions)
present=collections.Counter(k[2] for k in cur)
row_fields=['path','anchor','kind','ordinal','sha256','representative_commit','git_blob','status']
for category in ('body','visual'):
    with (dest/f'history-{category}-variants.tsv').open('w',newline='') as f:
        w=csv.writer(f,delimiter='\t');w.writerow(row_fields)
        for k,c,b in sorted(older):
            if (k[2]=='body')!=(category=='body'):continue
            w.writerow([*k,c,b,'Unverified — differs from current answer or asset'])
summary={'snapshot':snapshot,'changing_commits':len(commits),'unique_path_blob_pairs':len(seen),'current_version_keys':dict(present),'all_reachable_version_keys':dict(total),'historical_noncurrent_version_keys':dict(counts),'method':'Within path/anchor/type/ordinal, compare body whitespace-normalized text excluding question, references, SVGs/figures; compare exact HTML markup hash for each asset. Ordinal shifts and formatting may produce candidate differences. No visual or semantic clearance implied.'}
(dest/'history-versions-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))

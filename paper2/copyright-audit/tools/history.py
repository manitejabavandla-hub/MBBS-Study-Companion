"""Scan all distinct Paper II blobs reachable from snapshot main; metadata only."""
import sys,subprocess,re,collections,csv,hashlib
from pathlib import Path
from lxml import html,etree
src=Path(sys.argv[1]);dest=Path(sys.argv[2])
def git(*args):return subprocess.check_output(['git','-C',str(src),*args])
commits=git('log','--format=%H','HEAD','--','paper2').decode().splitlines()
seen={};body=collections.defaultdict(set);potential=[];attachments=[]
for sha in commits:
 for l in git('ls-tree','-r',sha,'--','paper2').decode().splitlines():
  meta,path=l.split('\t',1);typ,oid=meta.split()[1:]
  if oid in seen:continue
  seen[oid]=(sha,path)
  if not path.lower().endswith('.html'):
   if Path(path).suffix.lower() not in ('.md','.py','.txt','.json','.tsv'):attachments.append((sha,path,oid))
   continue
  d=git('cat-file','blob',oid)
  imgs=len(re.findall(br'<(?:img|image|picture|object|embed|iframe|canvas)\b',d,re.I));data=len(re.findall(br'data:image/',d,re.I));remote=len(re.findall(br'<(?:img|image|source)\b[^>]+(?:https?:|//)',d,re.I));pdf=len(re.findall(br'data:application/pdf',d,re.I))
  if imgs or data or remote or pdf:potential.append([sha,path,oid,imgs,data,remote,pdf])
  if path.endswith('/index.html'):continue
  t=html.fromstring(d)
  for q in t.xpath('//details[@class="entry"]'):
   a=q.find('article')
   if a is None:continue
   copy=html.fromstring(etree.tostring(a,method='html'))
   for tag in copy.xpath('.//small|.//*[@class="ask"]|.//svg|.//figure'):
    if tag.getparent() is not None:tag.getparent().remove(tag)
   txt=' '.join(copy.text_content().split());h=hashlib.sha256(txt.encode()).hexdigest();body[(path,q.get('id'))].add(h)
with dest.open('w') as f:
 w=csv.writer(f,delimiter='\t');w.writerow(['commit','path','blob','media_elements','data_image','remote_image','embedded_pdf']);w.writerows(potential)
print('Paper II commits',len(commits),'unique accessed blobs',len(seen),'historical answer identities',len(body),'unique text versions',sum(map(len,body.values())),'historical changed answer identities',sum(len(v)>1 for v in body.values()),'media candidates',len(potential),'nonstandard attachment candidates',attachments)

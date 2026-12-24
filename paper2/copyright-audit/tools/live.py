from pathlib import Path
import concurrent.futures as cf,subprocess,sys,hashlib,csv
src=Path(sys.argv[1]);report=Path(sys.argv[2])
commit=subprocess.check_output(['git','-C',str(src),'rev-parse','HEAD'],text=True).strip()
base='https://manitejabavandla-hub.github.io/MBBS-Study-Companion/'
paths=[p.relative_to(src) for p in (src/'paper2').glob('*.html')]+[Path(p) for p in ['index.html','theory.html','surgery.html','staging/index.html','staging/dashboard.js']]
def get(p):
 expect=(src/p).read_bytes();status='';b=b''
 for q in [commit[:12],commit]:
  try:
   r=subprocess.run(['curl','-ksSL','--max-time','25','-w','\n%{http_code}',base+str(p)+'?v='+q],capture_output=True)
   b,status=r.stdout.rsplit(b'\n',1)
   if b==expect:break
  except Exception: pass
 return [str(p),status.decode() if isinstance(status,bytes) else status,hashlib.sha256(expect).hexdigest(),hashlib.sha256(b).hexdigest(),str(expect==b)]
with cf.ThreadPoolExecutor(max_workers=4) as e:rows=list(e.map(get,paths))
with report.open('w') as f:
 w=csv.writer(f,delimiter='\t');w.writerow(['path','http','repository_sha256','live_sha256','byte_match']);w.writerows(rows)
print('live matched',sum(x[-1]=='True' for x in rows),'/',len(rows));print('unmatched',[x[0] for x in rows if x[-1]!='True'])

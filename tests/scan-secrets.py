"""Local/offline pattern checks. Never emit secret values, fragments or filenames."""
import collections
from pathlib import Path
import re
import subprocess
import sys

patterns = {
    'private-key': rb'-----BEGIN (?:RSA |EC |DSA |ENCRYPTED |OPENSSH )?PRIVATE KEY-----',
    'github': rb'(?:gh[pousr]_[a-zA-Z0-9]{35,}|github_pat_[a-zA-Z0-9_]{40,})',
    'cloud': rb'(?:AKIA|ASIA)[A-Z0-9]{16}|ya29\.[A-Za-z0-9_.-]{30,}|GOCSPX-[A-Za-z0-9_-]{22,}',
    'payment': rb'(?:sk_live_|whsec_|rk_live_)[a-zA-Z0-9]{16,}',
    'account-json': rb'"type"\s*:\s*"service_account"|"private_key_id"\s*:\s*"[a-fA-F0-9]{30,}"',
    'inline-secret': rb'''(?i)(?<![a-z0-9_-])(?:client_secret|secret_access_key|api_secret|webhook_secret|refresh_token|password|cloudflare_api_token)["']?\s*[:=]\s*["'][^"'\s]{12,}["']''',
    'bearer': rb'Bearer eyJ[a-zA-Z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{12,}',
    'database-uri': rb'(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?)://[^ :/]+:[^ @/]{6,}@',
}
checks = [(name,re.compile(pattern)) for name,pattern in patterns.items()]
hits = collections.Counter()
def inspect(content):
    for name,pattern in checks:
        if pattern.search(content):
            hits[name] += 1

git = subprocess.Popen(['git','cat-file','--batch-all-objects','--batch'],stdout=subprocess.PIPE)
blobs = commits = files = 0
for header in git.stdout:
    _,kind,size = header.split()
    body = git.stdout.read(int(size))
    if git.stdout.read(1) != b'\n':
        raise RuntimeError('Incomplete object')
    if kind in (b'blob', b'commit', b'tag'):
        inspect(body)
        commits += kind == b'commit'
        blobs += kind == b'blob'
if git.wait() or not blobs:
    raise RuntimeError('Incomplete scan')
for arg in sys.argv[1:]:
    root = Path(arg)
    if not root.is_dir():
        raise RuntimeError('Missing build')
    for file in root.rglob('*'):
        if file.is_file():
            inspect(file.read_bytes())
            files += 1
print('Pattern scan:',commits,'commits,',blobs,'blobs,',files,'build files. Categories:',dict(hits))
sys.exit(bool(hits))

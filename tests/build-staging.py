"""Build the notes-free staging entry from the account panel and controller."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
index = (root / "index.html").read_text()
html = index[:index.index('<details><summary>Privacy')]
assert "const seed" not in html and '<a class="surg"' not in html
html = html.replace('<title>', '<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Staging · ')
html = html.replace('<section id="mbbs-account"', '''<p style="color:#94293b"><strong>Sign-in testing</strong> · Real accounts and emails. Use a dedicated test address. No study materials or analytics.</p>
<section id="mbbs-account"''')
html = html.replace('Study pages are public. Flashcard progress stays in this browser.', 'Sign out when you finish testing on a shared device.')
html += '''<input hidden disabled type="checkbox" id="account-analytics"><span hidden id="account-analytics-status"></span>
</section>
<section id="tools" hidden style="overflow-wrap:anywhere">
<h2>Firestore test</h2>
<p>Optional. After database setup, save your test name and update time for the administrator. Your account ID identifies the record.</p>
<button id="save">Save test profile</button> <button id="remove">Remove test profile</button>
<hr><button id="list">Open admin dashboard</button>
<p role="status" id="result"></p>
<hr><h2>Private annotation transfer</h2>
<p>Use a backup from the reader's Pen → My notes. Save a copy to your account, then download it on another device and restore it in the reader. This is manual transfer, not background sync. Firebase stores the file in your account; it is not end-to-end encrypted. Keep a local backup.</p>
<label for="cloud-file">Choose annotation backup (up to 200 KB)</label>
<input type="file" id="cloud-file" accept=".json,application/json">
<button id="cloud-upload">Save to my account</button>
<button id="cloud-download">Download my backup</button>
<button id="cloud-remove">Delete cloud backup</button>
<p role="status" id="cloud-result"></p>
<div id="directory" hidden><h2>Test profiles</h2><small>Most recent first · 25 per page. Open the dashboard again to refresh.</small>
<ol id="profiles"></ol><button id="more">Next page</button></div>
</section><script type="module" src="./account.js"></script></html>
'''
src = (root / "account.mjs").read_text()
assert "const ANALYTICS_APPROVED = false" in src
src = 'import {showTools, observeTools} from "./dashboard.js";\n' + src
src = src.replace("F.initializeApp(config)", 'F.initializeApp(config, "mbbs-staging")')
src = src.replace("auth = A.getAuth(app);", "auth = A.getAuth(app); observeTools(auth, sdk);")
src = src.replace("function render(user) {", "function render(user) {\n  showTools(user, auth, sdk);")
assert 'observeTools(auth' in src and 'showTools(user' in src and 'mbbs-staging' in src
(root / "staging/index.html").write_text(html)
(root / "staging/account.js").write_text(src)

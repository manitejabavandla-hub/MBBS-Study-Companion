// Private-mode account module reuses the tested Auth controller.
export function adminLanding(html,enabled,betaEnabled=false){
  html=html.replace('data-host="private"','data-host="private" data-reader="/app/"');
  if(!enabled)return html;
  const before='<script type="module" src="/account.mjs"></script>';
  if(html.split(before).length!==2)throw Error("Check account template");
  const shell=html.replace(before,"<section id=\"native-admin\" hidden><h2>Private reader administration</h2><p>Current reader registrations, not total Firebase sign-ups. No personal annotations are included.</p><p id=\"native-admin-result\" role=\"status\"></p><dl><dt>Accounts with registered browsers</dt><dd id=\"native-admin-accounts\"></dd><dt>Registered browsers</dt><dd id=\"native-admin-browsers\"></dd><dt>Active reading browsers</dt><dd id=\"native-admin-active\"></dd><dt>Accounts with cloud profiles</dt><dd id=\"native-admin-profiles\"></dd></dl><button id=\"native-admin-refresh\">Refresh counts</button><hr><label for=\"native-admin-target\">Student UID (from Firebase Console)</label><input id=\"native-admin-target\" type=\"text\" maxlength=\"128\" autocomplete=\"off\" spellcheck=\"false\"><button id=\"native-admin-reset\">Remove this student's reader registrations</button><p>Reset requires a recent administrator sign-in. It does not delete notes or the Firebase account. Disable accounts in Firebase Authentication.</p></section><script type=\"module\" src=\"/native-account.mjs\"></script>");
  if(!betaEnabled)return shell;
  const beta=`<hr><div id="native-admin-beta"><h3>Private beta access</h3><p>Test grants only. No subscription or payment is created.</p>
<label for="native-admin-beta-target">Student UID</label><input id="native-admin-beta-target" type="text" maxlength="128" autocomplete="off" spellcheck="false">
<button id="native-admin-beta-read" type="button">Review access</button><p id="native-admin-beta-state" role="status"></p>
<label for="native-admin-beta-scope">Grant scope</label><select id="native-admin-beta-scope"><option value="surgery">General Surgery</option><option value="all">All subjects</option></select>
<label for="native-admin-beta-days">Days of beta access (1–90)</label><input id="native-admin-beta-days" type="number" min="1" max="90" step="1" value="7" inputmode="numeric">
<button id="native-admin-beta-grant" type="button" disabled>Grant or renew beta access</button><button id="native-admin-beta-revoke" type="button" disabled>Revoke beta access</button>
<p id="native-admin-beta-result" role="status"></p></div>`;
  const marker='</section><script type="module" src="/native-account.mjs">';
  if(shell.split(marker).length!==2)throw Error("Check beta admin template");
  return shell.replace(marker,beta+marker);
}
export function adminAccount(source){
  for(const marker of ["function render(user) {","auth = A.getAuth(app);"])if(source.split(marker).length!==2)throw Error("Check account controller");
  return 'import {renderAdmin,observeAdmin} from "/native-admin.js";\n'+source
    .replace("function render(user) {","function render(user) {\n  renderAdmin(user,auth,A);")
    .replace("auth = A.getAuth(app);","auth = A.getAuth(app); observeAdmin(auth,A);");
}

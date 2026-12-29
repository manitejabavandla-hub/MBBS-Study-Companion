const config = {
  apiKey: "AIzaSyBPTbK4v1M5yIPCjo6AFvMFIuibGquTNrM",
  authDomain: "mbbs-study-companion.firebaseapp.com",
  projectId: "mbbs-study-companion",
  storageBucket: "mbbs-study-companion.firebasestorage.app",
  messagingSenderId: "906537966410",
  appId: "1:906537966410:web:5f3e1aec12069c739dffb3",
  measurementId: "G-64QXZTLDQK"
};
const sdk = "https://www.gstatic.com/firebasejs/13.5.1/";
const $ = id => document.getElementById("account-" + id);
const status = (message, error = false) => {
  $("status").textContent = message;
  $("status").dataset.error = String(error);
};
const errorMessages = {
  "auth/invalid-verification-code": "Incorrect authenticator code. Sign in again with a fresh code.",
  "auth/multi-factor-auth-required": "An enrolled authenticator app is required for this sign-in.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/invalid-credential": "Email or password is incorrect. Use your MBBS app password or choose Continue with Google if you joined with Google.",
  "auth/wrong-password": "Email or password is incorrect. Use your MBBS app password or choose Continue with Google if you joined with Google.",
  "auth/user-not-found": "Email or password is incorrect. Use your MBBS app password or choose Continue with Google if you joined with Google.",
  "auth/email-already-in-use": "Unable to create an account with these details. Try signing in or resetting your password.",
  "auth/weak-password": "Choose a stronger password (at least 8 characters).",
  "auth/password-does-not-meet-requirements": "Choose a password that meets the account password requirements.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/network-request-failed": "Network connection failed. Check your internet and try again.",
  "auth/popup-blocked": "Allow pop-ups for this website or use email sign-in. On iPhone or iPad, open the site directly in Safari.",
  "auth/popup-closed-by-user": "Google sign-in was closed. You can try again.",
  "auth/cancelled-popup-request": "Another Google sign-in attempt is open.",
  "auth/account-exists-with-different-credential": "Sign in with your original method. Account linking is not available yet.",
  "auth/unauthorized-domain": `Google sign-in is unavailable. Ask support to authorize ${location.hostname} in Firebase, or use email sign-in.`,
  "auth/operation-not-allowed": "This sign-in method is not enabled. Contact the administrator.",
  "auth/web-storage-unsupported": "Browser storage is unavailable. Open the site in a regular browser tab and allow storage.",
  "auth/user-disabled": "This account is unavailable. Contact the administrator.",
  "auth/requires-recent-login": "Please sign out and sign in again to continue."
};
const friendly = error => Object.hasOwn(errorMessages, error?.code) ? errorMessages[error.code] : "Something went wrong. Please try again.";

let busy = false, registering = false, ready = false;
let auth, A, app;
const cooldown = new Map();
let verificationOutcome = null;
// Render fixed messages and allowlisted codes only, never error.message,
// customData, raw responses, email addresses, credentials or action links.
const verificationErrors = {
  "auth/too-many-requests": "Firebase is limiting requests. Wait before trying again.",
  "auth/quota-exceeded": "The project's sending quota may be exhausted. Contact the administrator.",
  "auth/network-request-failed": "Connection interrupted. Check your inbox before requesting another message.",
  "auth/invalid-verification-code": "Incorrect authenticator code. Sign in again with a fresh code.",
  "auth/multi-factor-auth-required": "An enrolled authenticator app is required for this sign-in.",
  "auth/invalid-email": "Check the email address shown in your profile.",
  "auth/invalid-recipient-email": "Check the email address shown in your profile.",
  "auth/missing-email": "This account has no email address. Sign out and use your correct address.",
  "auth/invalid-sender": "The administrator needs to check the verification email sender.",
  "auth/invalid-message-payload": "The administrator needs to check the verification email template.",
  "auth/unauthorized-domain": "The administrator needs to check the authorized domains.",
  "auth/unauthorized-continue-uri": "The administrator needs to check the email action URL and authorized domains.",
  "auth/invalid-continue-uri": "The administrator needs to check the email action URL.",
  "auth/invalid-api-key": "The administrator needs to check the existing Firebase web configuration.",
  "auth/app-not-authorized": "The administrator needs to check Firebase app authorization.",
  "auth/operation-not-allowed": "The administrator needs to check the enabled authentication provider.",
  "auth/user-token-expired": "Sign out and sign in again before retrying.",
  "auth/invalid-user-token": "Sign out and sign in again before retrying.",
  "auth/user-disabled": "This account is unavailable. Contact the administrator.",
  "auth/user-not-found": "This account is unavailable. Sign in again or contact the administrator.",
  "auth/internal-error": "Firebase could not confirm the request. Contact the administrator if this persists."
};
function verificationFailure(error) {
  const code = error?.code;
  if (typeof code === "string" && Object.hasOwn(verificationErrors, code))
    return "Verification email request could not be confirmed. " + verificationErrors[code] + " (" + code + ")";
  return "Verification email request could not be confirmed. Check your connection or contact the administrator. (unclassified)";
}
async function requestVerification(user) {
  if (!user || user.emailVerified || auth.currentUser !== user) return null;
  let message, failed = false;
  try {
    // Keep the existing Firebase-hosted action handler; no custom mail service.
    await A.sendEmailVerification(user);
    message = "Firebase accepted the verification email request. Inbox delivery is not confirmed. Check the address above, Spam and All Mail. Open the newest link.";
  } catch (error) {
    failed = true;
    message = verificationFailure(error);
  }
  if (auth.currentUser !== user) return null;
  verificationOutcome = {user, message, failed};
  pauseButton("resend");
  return verificationOutcome;
}
function pendingVerification(user, prefix = "Email not verified yet.") {
  if (verificationOutcome?.user === user)
    return prefix + " " + verificationOutcome.message;
  return prefix + " Check your inbox and spam folder or request a verification email.";
}
function pauseButton(id) {
  const button = $(id);
  const end = Date.now() + 30000;
  cooldown.set(id, end);
  const label = id === "resend" ? "Resend verification email" : "Forgot password?";
  const tick = () => {
    if (!document.getElementById("entry") || cooldown.get(id) !== end) return;
    const left = Math.ceil((end - Date.now()) / 1000);
    button.textContent = left > 0 ? label + " (" + left + "s)" : label;
    if (left > 0) {
      button.disabled = true;
      setTimeout(tick, 1000);
    } else {
      cooldown.delete(id);
      control();
    }
  };
  tick();
}
const control = () => {
  document.querySelectorAll("#mbbs-account button,#account-form input,#account-edit input").forEach(el => {el.disabled = busy || !ready || cooldown.has(el.id.slice(8));});
};
let revealTimer;
function hidePassword() {
  clearTimeout(revealTimer);
  if (!$("password") || !$("show")) return;
  $("show").setAttribute("aria-label","Show password");
  $("password").type = "password";
  $("show").textContent = "Show";
}
function togglePassword() {
  if ($("password").type === "text") return hidePassword();
  $("password").type = "text";
  $("show").textContent = "Hide";
  $("show").setAttribute("aria-label","Hide password");
  revealTimer = setTimeout(hidePassword,15000);
}
function clearSignInFields(){
  hidePassword();
  for(const id of ["password","otp"]){
    const field=$(id);
    if(field)field.value="";
  }
}
function pasteCode(event){
  const code=event.clipboardData?.getData("text/plain").replace(/\s/g,"");
  if(!code)return;
  event.preventDefault();
  const field=event.currentTarget;
  field.value=/^[0-9]{6}$/.test(code)?code:"";
  if(!field.value)field.reportValidity();
}
function mode(value) {
  hidePassword();
  $("hint").hidden = !value;
  $("reset").hidden = value;
  registering = value;
  $("title").textContent = value ? "Create account" : "Sign in";
  $("password").value = "";
  $("name-wrap").hidden = !value;
  $("name").required = value;
  $("password").autocomplete = value ? "new-password" : "current-password";
  $("password").minLength = value ? 8 : 1;
  $("submit").textContent = value ? "Register" : "Sign in";
  $("switch").textContent = value ? "Sign in" : "Create an account";
}
function render(user) {
  if (verificationOutcome?.user !== user || user?.emailVerified) verificationOutcome = null;
  hidePassword();
  $("switch").hidden = !!user || !ready;
  $("recover").hidden=true;
  $("open").hidden = !user?.emailVerified;
  $("guest").hidden = !!user;
  $("user").hidden = !user;
  $("password").value = "";
  $("photo").hidden = true;
  $("photo").removeAttribute("src");
  $("display").textContent = "";
  $("address").textContent = "";
  $("identifier").open=false;
  $("identifier").hidden=!user?.emailVerified;
  $("uid").value=user?.emailVerified?user.uid:"";
  $("copy").onclick=async()=>{
    if(!user?.emailVerified||user!==auth.currentUser)return;
    try{await navigator.clipboard.writeText(user.uid);status("Account ID copied.")}
    catch{$("uid").select();status("Select Copy to copy your account ID.")}
  };
  $("edit-name").value = "";
  $("verification").textContent = "";
  if (user) {
    $("title").textContent = "Student account";
    $("email").value = "";
    $("name").value = "";
    $("display").textContent = user.displayName || "Student";
    $("address").textContent = user.email || "";
    $("edit-name").value = user.displayName || "";
    $("verification").textContent = user.emailVerified ? "Email verified" : "Email not yet verified";
    $("verify-actions").hidden = user.emailVerified;
    $("edit").hidden = !user.emailVerified;
    // Accept HTTPS Google profile images only; never insert profile values as HTML.
    try {
      const photo = new URL(user.photoURL);
      if (photo.protocol === "https:" && (photo.hostname === "googleusercontent.com" || photo.hostname.endsWith(".googleusercontent.com"))) {
        $("photo").src = photo.href;
        $("photo").hidden = false;
      }
    } catch {}
  } else {
    $("verify-actions").hidden = true;
    $("edit").hidden = true;
    mode(false);
  }
  control();
}
async function act(message, task) {
  if (!ready || busy) return;
  hidePassword(); busy = true; control(); status(message);
  try { await task(); }
  catch (error) { if(!document.getElementById("entry"))return lock(); $("password").value = ""; status(friendly(error), true); }
  finally { busy = false; if(document.getElementById("entry"))control(); }
}
async function accountScope(uid){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('mbbs-native-profile:'+uid));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}
function removeLocalScope(prefix){
  const keys=[];
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(prefix))keys.push(key);
  }
  for(const key of keys)localStorage.removeItem(key);
}
let pendingDelete=null;
function cancelDelete(){
  pendingDelete=null;
  $("delete-address").textContent="";
  if($("confirm").open)$("confirm").close();
}
// One navigation to account controls or a lock screen must not reopen the reader.
const accountOnly=location.hash.startsWith('#manage/');
if(accountOnly)history.replaceState(null,'',location.pathname+location.search+location.hash.slice(8));
function manageAccount(){
  history.replaceState(null,'','#manage/'+location.hash);
  location.reload();
}
async function completeFactor(error){
  if(error.code!=='auth/multi-factor-auth-required')throw error;
  const resolver=A.getMultiFactorResolver(auth,error);
  const factors=resolver.hints.filter(h=>h.factorId===A.TotpMultiFactorGenerator.FACTOR_ID);
  if(!factors.length)throw error;
  const dialog=$('factor'),input=$('otp'),select=$('factor-choice');
  select.replaceChildren(...factors.map((factor,i)=>new Option(factor.displayName||'Authenticator '+(i+1),String(i))));
  select.hidden=factors.length===1;
  $('password').value='';
  dialog.returnValue='';
  await new Promise(resolve=>{
    dialog.addEventListener('close',resolve,{once:true});
    dialog.showModal();
    input.focus();
  });
  const code=input.value;
  input.value='';
  if(dialog.returnValue!=='verify')return null;
  const assertion=A.TotpMultiFactorGenerator.assertionForSignIn(factors[select.selectedIndex].uid,code);
  return resolver.resolveSignIn(assertion);
}
async function resumeReader(){
  $('guest').hidden=true;
  $('user').hidden=true;
  status('Opening your library…');
  await openReader();
}
async function start() {
  const privacy=document.getElementById("privacy");
  document.getElementById("privacyLink").onclick=e=>{e.preventDefault();privacy.showModal()};
  document.getElementById("closePrivacy").onclick=()=>privacy.close();
  $("retry").onclick = () => location.reload();
  const unavailable = message => {
    status(message, true);
    $("retry").hidden = false;
    $("retry").disabled = false;
  };
  const watchdog = setTimeout(() => {
    if (!ready) unavailable("Sign-in is taking longer than usual. Check your connection or reload.");
  }, 15000);
  try {
    const [F, authModule] = await Promise.all([import(sdk + "firebase-app.js"), import(sdk + "firebase-auth.js")]);
    A = authModule;
    app = F.initializeApp(config);
    // Default browser Auth persistence uses local IndexedDB/storage with supported fallbacks.
    auth = A.getAuth(app);
    $("photo").addEventListener("error", () => { $("photo").hidden = true; });
    $("show").onclick = togglePassword;
    $("otp").addEventListener("paste",pasteCode);
    window.addEventListener("pagehide",clearSignInFields);
    $("recover").onclick=()=>act("Checking recent sign-in…",async()=>{
      const user=auth.currentUser;
      if(!user?.emailVerified||!confirm("Release both browser slots and end reader access on all devices? Synced work will be kept. You will need to sign in again."))return;
      const token=await A.getIdToken(user,true);
      if(user!==auth.currentUser)return;
      const r=await fetch('/reader/reset-browsers',{method:'POST',headers:{Authorization:'Bearer '+token},
        cache:'no-store',credentials:'omit',mode:'same-origin',referrerPolicy:'origin',redirect:'error',signal:AbortSignal.timeout(10000)});
      if(user!==auth.currentUser)return;
      if(r.status!==204){status('Sign out, sign back in and retry the reset within five minutes.',true);return}
      await A.signOut(auth);
      status('Browser slots released. Sign in again to read.');
    });
    $("open").onclick=()=>act("Checking your account…",openReader);
    $("email").oninput = $("password").oninput = () => { if (!busy) status(""); };
    $("switch").onclick = () => { mode(!registering); status(registering ? "Create your student account." : "Use Google or your email address."); };
    const embedded=/Instagram|WhatsApp|FBAN|FBAV|; wv\)/i.test(navigator.userAgent);
    const help=document.createElement('p'),copy=document.createElement('button');
    const cleanURL=new URL('/app/',location.origin).href;
    help.textContent='Open this link directly in Safari or Chrome. Start sign-in there and finish in the same browser. If a Google window shows a missing state error, close it and retry here.';
    copy.type='button';
    copy.textContent='Copy app link';
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(cleanURL);copy.textContent='Link copied'}
      catch{help.textContent='Copy this address into Safari or Chrome and sign in there: '+cleanURL}
    };
    $('google').after(help,copy);
    const guide=()=>{copy.hidden=help.hidden=false};
    copy.hidden=help.hidden=!embedded;
    if(embedded)$('google').hidden=true;
    $('google').onclick = () => act("Opening Google sign-in…", async () => {
      if(embedded){guide();return status('Use your browser for Google sign-in.',true)}
      // Never hand off an OAuth callback or its state between browsers.
      // Probe synchronously to keep the popup in the original user gesture.
      try{
        const key='mbbs-probe-'+crypto.randomUUID();
        sessionStorage.setItem(key,'1');
        const ok=sessionStorage.getItem(key)==='1';
        sessionStorage.removeItem(key);
        if(!ok)throw Error();
      }catch{
        guide();$('google').textContent='Retry Google sign-in';
        return status('This tab cannot keep sign-in information. Open the app directly in Safari or Chrome.',true);
      }
      let credential;
      try{
        credential=await A.signInWithPopup(auth,new A.GoogleAuthProvider()).catch(completeFactor);
      }catch(error){
        guide();$('google').textContent='Retry Google sign-in';
        if(/missing initial state/i.test(error?.message)||['auth/missing-initial-state','auth/web-storage-unsupported','auth/popup-closed-by-user','auth/popup-blocked','auth/cancelled-popup-request'].includes(error?.code))
          return status('Google sign-in did not finish. Close the Google window and retry, or use your existing email login.',true);
        throw error;
      }
      if(!credential)return status("Sign-in cancelled.");
      if (auth.currentUser?.uid !== credential.user.uid) return;
      render(credential.user); status("Signed in with Google.");
      if(credential.user.emailVerified)await resumeReader();
    });
    $("form").onsubmit = e => {
      e.preventDefault();
      const email = $("email").value.trim(), password = $("password").value, name = $("name").value.trim();
      const isRegistration = registering;
      if (isRegistration && !name) { status("Enter your full name.", true); return; }
      act(isRegistration ? "Creating account…" : "Signing in…", async () => {
        if (!isRegistration) {
          const result = await A.signInWithEmailAndPassword(auth,email,password).catch(completeFactor);
          if(!result)return status("Sign-in cancelled.");
          if (auth.currentUser?.uid !== result.user.uid) return;
          render(result.user);
          status(result.user.emailVerified ? "Signed in." : pendingVerification(result.user));
          if(result.user.emailVerified)await resumeReader();
          return;
        }
        const {user} = await A.createUserWithEmailAndPassword(auth,email,password);
        if (auth.currentUser?.uid !== user.uid) return;

        let profileSaved = true;
        try { await A.updateProfile(user,{displayName:name}); } catch { profileSaved = false; }
        if (auth.currentUser !== user) return;
        const outcome = await requestVerification(user);
        if (!outcome || auth.currentUser !== user) return;
        render(user);
        status("Account created. " + outcome.message + (profileSaved ? "" : " You can edit your name after verification."), outcome.failed || !profileSaved);
      });
    };
    $("reset").onclick = () => {
      $("password").value = ""; hidePassword();
      const email = $("email").value.trim();
      if (!email || !$("email").checkValidity()) {status("Enter your email address above first.",true);$("email").focus();return;}
      act("Requesting password reset…",async () => {
        try { await A.sendPasswordResetEmail(auth,email); } catch (error) { if (error.code !== "auth/user-not-found") throw error; }
        if (auth.currentUser) return;
        pauseButton("reset");
        status("If an account exists for that email, a reset link will be sent. Check your inbox and spam folder.");
      });
    };
    $("resend").onclick = () => {
      if (cooldown.has("resend")) return;
      return act("Requesting verification email…", async () => {
        const user = auth.currentUser;
        const outcome = await requestVerification(user);
        if (outcome && auth.currentUser === user) status(outcome.message, outcome.failed);
      });
    };
    $("refresh").onclick = () => act("Checking verification…", async () => {
      const user=auth.currentUser; if (!user) return;
      await A.reload(user);
      if (auth.currentUser !== user) return;
      await A.getIdToken(user,true);
      if (auth.currentUser?.uid !== user.uid) return;
      render(user); status(user.emailVerified ? "Email verified. Welcome!" : pendingVerification(user), !user.emailVerified);
    });
    $("edit").onsubmit = e => {
      e.preventDefault(); const name=$("edit-name").value.trim();
      if (!name) {status("Enter your name.",true);return;}
      act("Saving profile…", async () => {
        const user=auth.currentUser;if (!user?.emailVerified) return;
        await A.updateProfile(user,{displayName:name});
        if (auth.currentUser?.uid === user.uid) { render(user); status("Profile saved."); }
      });
    };
    document.addEventListener("visibilitychange", () => {
      if (owner||!document.getElementById("entry"))return;
      if (document.hidden) hidePassword();
      else if (ready && !busy && auth.currentUser && !auth.currentUser.emailVerified) $("refresh").onclick();
    });
    $("delete").onclick=()=>{
      pendingDelete=auth.currentUser;
      if(!pendingDelete)return;
      $("delete-address").textContent=pendingDelete.email||"Current account";
      $("confirm").showModal();
    };
    $("cancel").onclick=cancelDelete;
    $("confirm").oncancel=cancelDelete;
    $("erase").onclick=()=>{
      const user=pendingDelete;
      cancelDelete();
      if(!user||auth.currentUser!==user)return;
      act("Checking recent sign-in…",async()=>{
        const result=await A.getIdTokenResult(user,true);
        const age=Date.now()/1000-result.claims.auth_time;
        if(!Number.isFinite(age)||age< -60||age>300){
          status("Sign out and sign in again before deleting your account.",true);return;
        }
        const prefix="mbbs-account-"+await accountScope(user.uid)+"-";
        if(auth.currentUser!==user)return;
        if(user.emailVerified){
          const response=await fetch('/reader/erase-progress',{method:'POST',headers:{Authorization:'Bearer '+result.token},
            cache:'no-store',credentials:'omit',mode:'same-origin',referrerPolicy:'origin',redirect:'error',signal:AbortSignal.timeout(10000)});
          if(response.status!==204||auth.currentUser!==user){status('Could not clear cloud progress. Sign in again and retry.',true);return}
        }
        await A.deleteUser(user);
        try{removeLocalScope(prefix)}
        catch{status("Sign-in deleted. Could not clear all local data. Check this browser’s site data.",true);return}
        status("Account deleted. Other devices and separate pilots may still hold data.");
      });
    };
    $("logout").onclick = () => act("Signing out…", async () => {
      await A.signOut(auth);
      if(!auth.currentUser){render(null);status("Signed out.")}
    });
    A.onAuthStateChanged(auth, user => {
      if(pendingDelete&&pendingDelete!==user)cancelDelete();
      if(owner&&user?.uid!==owner)return lock();
      if(!document.getElementById("entry"))return;
      clearTimeout(watchdog); $("retry").hidden = true;
      const initial=!ready;
      ready = true;
      if(initial&&!accountOnly&&user?.emailVerified&&!busy){
        void act('Opening your library…',resumeReader);
        return;
      }
      render(user);
      if (!busy || !user) status(user ? (user.emailVerified ? "Signed in." : pendingVerification(user)) : "Use Google or your email address.");
    }, () => {clearTimeout(watchdog); ready=false; render(null); $("guest").hidden=true; control(); unavailable("Could not restore your session. Reload and try again.");});

  } catch { clearTimeout(watchdog); unavailable("Sign-in could not load. Check your internet connection or browser settings and reload."); }
}

// Only a server-verified response can supply the catalog or any answer.
// No credentials are put into links, browser caches or student backups.
let owner=null,ended=false,checking=false,validUntil=0;
function lock(){
  if(ended)return;
  ended=true;
  document.documentElement.dataset.ended='';
  document.body.replaceChildren();
  manageAccount();
}
const readerHelp=new Map([
  ['session','Sign out, then sign in again to refresh your session.'],
  ['reset','This reader session was reset. Sign out and sign back in.'],
  ['account','This Google account is not on the staging access list. Check the selected account.'],
  ['storage','Allow site storage in this browser and reload the reader.'],
  ['origin','The browser did not send the expected site origin. Open the staging link directly in Safari.'],
  ['reader-slots','Two browsers are already registered. Release a slot from Profile on one of them.'],
  ['overlap-ended','The 30-minute shared reading period ended. Close the newer reader and wait 90 seconds before switching back.'],
  ['rate','Too many requests. Wait one minute before retrying.'],
  ['network','The reader request did not complete. Check your connection and retry.'],
  ['refresh','Firebase could not refresh your sign-in. Sign out and sign back in.'],
  ['record','The server could not confirm the Firebase account record.'],
  ['claims','The server could not confirm this session. Sign out and sign back in.'],
  ...['host','body','encoding','limits','lookup','lookup-transport','lookup-timeout','lookup-403','lookup-429','lookup-5xx','lookup-http','lookup-json','lookup-users','database','lease','catalog','request'].map(code=>[code,'Staging could not open the reader. Report this code to the developer.'])
]);
async function request(key,payload){
  const user=auth.currentUser;
  if(!user?.emailVerified||user.uid!==owner||ended)throw Error('Sign in again');
  const token=await A.getIdToken(user);
  if(auth.currentUser!==user||ended)throw Error('Account changed');
  let installation;
  try{
    installation=localStorage.getItem('mbbs-installation');
    if(!installation){installation=crypto.randomUUID();localStorage.setItem('mbbs-installation',installation)}
  }catch{}
  const sample=key==='pulse'&&globalThis.studyApi?.insights&&globalThis.readingSample?.();
  const response=await fetch('/reader/'+key,{
    method:'POST',body:payload?JSON.stringify(payload):undefined,headers:{...(sample?{'X-Reading':sample}:{}),Authorization:'Bearer '+token,'X-Installation':installation||'',...(payload?{'Content-Type':'application/json'}:{})},cache:'no-store',
    credentials:'omit',mode:'same-origin',referrerPolicy:'origin',redirect:'error',
    signal:AbortSignal.timeout(10000)
  });
  if(response.status===403&&response.headers.get('X-Reader-Status')==='overlap-ended'){
    if(key!=='open'&&auth.currentUser===user){
      document.documentElement.dataset.locked='';
      try{await A.signOut(auth)}finally{lock()}
    }
    throw Error('overlap-ended');
  }
  if(key==='open'&&response.status===403&&response.headers.get('X-Reader-Recovery')==='available')throw Error('reader-slots');
  if(ended||user!==auth.currentUser||user.uid!==owner||!user.emailVerified)throw Error('session');
  if(!response.ok){
    const code=response.headers.get('X-Reader-Status');
    throw Error(readerHelp.has(code)?code:response.status===429?'rate':response.status===401?'session':'request');
  }
  return response;
}
// An expired browser lease needs a new authorized open. Keep the current route.
function resumeOnline(){
  if(ended)return;
  ended=true;
  document.documentElement.dataset.ended='';
  document.body.replaceChildren();
  const reload=()=>location.reload();
  if(navigator.onLine)return reload();
  document.documentElement.removeAttribute('data-locked');
  const message=document.createElement('p'),retry=document.createElement('button');
  message.textContent='Reading paused. Your notes will reopen when you reconnect.';
  message.setAttribute('role','status');
  retry.textContent='Retry';retry.onclick=reload;
  document.body.append(message,retry);
  addEventListener('online',reload,{once:true});
}
async function pulse(){
  if(!owner||ended||checking||document.hidden)return;
  if(!navigator.onLine||Date.now()>=validUntil)return resumeOnline();
  checking=true;
  try{
    if((await request('pulse')).status!==204)throw Error();
    validUntil=Date.now()+90000;
    if(!document.hidden)document.documentElement.removeAttribute('data-locked');
  }catch{if(!navigator.onLine)resumeOnline();else lock()}finally{checking=false}
}
async function openReader(){
  const user=auth.currentUser;
  if(!user?.emailVerified||owner||ended)return;
  owner=user.uid;
  let catalog,stage="refresh";
  try{
    // Preload only static interface scripts. Execution waits for authorization.
    for(const tag of document.getElementById('reader').content.querySelectorAll('script[src]')){
      const src=new URL(tag.getAttribute('src'),location.href);
      if(document.head.querySelector('link[rel="preload"][href="'+tag.getAttribute('src')+'"]'))continue;
      if(src.origin!==location.origin||document.head.querySelector('link[rel="preload"][href="'+src.href+'"]'))continue;
      const link=document.createElement('link');
      link.rel='preload';link.as='script';link.href=src.href;link.integrity=tag.integrity;
      document.head.append(link);
    }
    // SDK refreshes expired tokens. Worker still checks Firebase on each open.
    stage='network';
    let response;
    try{response=await request('open')}
    catch(error){
      if(error.message!=='session'||auth.currentUser!==user||ended)throw error;
      await A.getIdToken(user,true);
      response=await request('open');
    }
    stage='catalog';
    catalog=await response.json();
    if(response.headers.get('X-Leases')==='enabled'){
      globalThis.dualReading=response.headers.get('X-Overlap')==='1800';
      globalThis.releaseBrowser=async()=>{await request('release-browser');lock()};
    }
    const mode=response.headers.get('X-Study');
    if(mode==='founder-locked'&&A.multiFactor){
      const multi=A.multiFactor(user);
      // Token refresh must never count as a new login. Use the last actual
      // authentication, including a recent successful reauthentication.
      const google=user.providerData?.some(p=>p.providerId==='google.com');
      let verifiedAt=0;
      if(google){
        try{verifiedAt=(await A.getIdTokenResult(user)).claims.auth_time*1000}catch{}
      }
      globalThis.founderSetup=multi.enrolledFactors.length?'reauth':async panel=>{
        const valid=()=>panel.isConnected&&!ended&&auth.currentUser===user;
        const age=Date.now()-verifiedAt;
        if(google&&!(age>=0&&age<240000)){
          panel.textContent='Confirm your Google account in the pop-up.';
          await A.reauthenticateWithPopup(user,new A.GoogleAuthProvider());
          if(!valid())return;
          verifiedAt=(await A.getIdTokenResult(user,true)).claims.auth_time*1000;
          if(!valid())return;
          panel.textContent='Contacting Firebase…';
        }
        const session=await multi.getSession();
        if(!valid())return;
        const generator=A.TotpMultiFactorGenerator;
        const secret=await generator.generateSecret(session);
        if(!valid())return;
        const key=document.createElement('code'),code=document.createElement('input'),done=document.createElement('button'),message=document.createElement('p');
        key.textContent=secret.secretKey;
        code.placeholder='Six-digit authenticator code';code.setAttribute('aria-label',code.placeholder);
        code.inputMode='numeric';code.maxLength=6;code.autocomplete='one-time-code';
        done.textContent='Enable authenticator';
        panel.replaceChildren('1. In your authenticator app, add a time-based account using this private setup key. Never share it.',key,'2. Return here and enter the current six digits.',code,done,message);
        const expiry=setTimeout(()=>{
          if(valid())panel.textContent='Setup expired. Close and start again.';
        },120000);
        done.onclick=async()=>{
          if(!valid())return;
          if(!/^\d{6}$/.test(code.value)){message.textContent='Enter all six digits.';code.focus();return}
          done.disabled=true;message.textContent='Verifying…';
          try{
            await multi.enroll(generator.assertionForEnrollment(secret,code.value),'MBBS Companion');
            clearTimeout(expiry);
            if(valid())panel.textContent='Enabled. Sign out and back in with your authenticator.';
          }catch(error){
            if(!valid())return;
            if(error.code==='auth/invalid-verification-code'){
              message.textContent='Incorrect code. Enter the next six digits.';done.disabled=false;code.value='';return;
            }
            panel.textContent='Setup failed. Sign in again and restart setup.';
          }
        };
      };
    }
    if(mode)globalThis.studyApi={locked:mode==='founder-locked',insights:response.headers.get('X-Insights')==='optional',friends:response.headers.get('X-Friends')==='enabled',founder:mode==='founder',call:async(key,payload)=>(await request(key,payload)).json()};
    if(!catalog?.chapters?.length&&!(catalog?.planner===true&&catalog.ref==='planner-only-v1'&&Array.isArray(catalog.chapters)))throw Error();
  }catch(err){
    owner=null;
    render(auth.currentUser);
    if(err.message==='reader-slots'&&auth.currentUser===user)$('recover').hidden=false;
    const reason=readerHelp.has(err.message)?err.message:stage;
    status(readerHelp.get(reason)+' ['+reason+']',true);
    return;
  }
  const scope=await accountScope(owner);
  if(ended||auth.currentUser!==user)return lock();
  globalThis.notesCatalog=catalog;
  globalThis.studentName=user.displayName||"Student";
  globalThis.readerScope=scope;
  globalThis.readerPrefix='mbbs-account-'+scope+'-';
  globalThis.readCategory=async key=>{
    if(!/^pages\/[\w-]+\.json$/.test(key))throw Error();
    try{return await request(key)}catch(error){
      if(!navigator.onLine)resumeOnline();
      else if(!['TimeoutError','TypeError'].includes(error.name)||Date.now()>=validUntil)lock();
      throw error;
    }
  };
  const meta=document.createElement('meta');
  meta.name='reader-scope';meta.content=scope;document.head.append(meta);
  const fragment=document.getElementById('reader').content.cloneNode(true);
  const scripts=[...fragment.querySelectorAll('script')];
  for(const tag of scripts)tag.remove();
  document.body.replaceChildren(fragment);
  globalThis.manageAccount=manageAccount;
  document.getElementById('profile').onclick=manageAccount;
  const hide=()=>document.documentElement.dataset.locked='';
  addEventListener('offline',resumeOnline);
  addEventListener('pagehide',hide);
  addEventListener('pageshow',pulse);
  document.addEventListener('visibilitychange',()=>document.hidden?hide():pulse());
  validUntil=Date.now()+90000;
  setInterval(()=>{
    if(ended||document.hidden)return;
    if(Date.now()>validUntil)return resumeOnline();
    if(Date.now()>validUntil-30000)pulse();
  },5000);
  try{
    for(const tag of scripts){
      if(ended)return;
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.onload=resolve;script.onerror=reject;
        script.integrity=tag.integrity;script.src=tag.getAttribute('src');
        document.head.append(script);
      });
    }
  }catch{lock()}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
void start();

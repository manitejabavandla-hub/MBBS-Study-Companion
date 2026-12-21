// Account integration for the existing static home page. Not a content access control.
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
const homeURL = new URL("./", import.meta.url).href;
const ANALYTICS_APPROVED = false; // Enable only after privacy validation.
const $ = id => document.getElementById("account-" + id);
const status = (message, error = false) => {
  $("status").textContent = message;
  $("status").dataset.error = String(error);
};
const errorMessages = {
  "auth/invalid-email": "Enter a valid email address.",
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/wrong-password": "Email or password is incorrect.",
  "auth/user-not-found": "Email or password is incorrect.",
  "auth/email-already-in-use": "Unable to create an account with these details. Try signing in or resetting your password.",
  "auth/weak-password": "Choose a stronger password (at least 8 characters).",
  "auth/password-does-not-meet-requirements": "Choose a password that meets the account password requirements.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/network-request-failed": "Network connection failed. Check your internet and try again.",
  "auth/popup-blocked": "Allow pop-ups for this website or use email sign-in. On iPhone or iPad, open the site directly in Safari.",
  "auth/popup-closed-by-user": "Google sign-in was closed. You can try again.",
  "auth/cancelled-popup-request": "Another Google sign-in attempt is open.",
  "auth/account-exists-with-different-credential": "Sign in with your original method. Account linking is not available yet.",
  "auth/unauthorized-domain": "This website is not authorised for sign-in. Contact the administrator.",
  "auth/operation-not-allowed": "This sign-in method is not enabled. Contact the administrator.",
  "auth/web-storage-unsupported": "Browser storage is unavailable. Open the site in a regular browser tab and allow storage.",
  "auth/user-disabled": "This account is unavailable. Contact the administrator.",
  "auth/requires-recent-login": "Please sign out and sign in again to continue."
};
const friendly = error => errorMessages[error?.code] || "Something went wrong. Please try again.";
const privateHost = $("notice").dataset.host === "private";
let busy = false, registering = false, ready = false;
let auth, A, app, analytics, analyticsAPI, analyticsBusy = false, optedIn = false;
const cooldown = new Map();
function pauseButton(id) {
  const button = $(id);
  const end = Date.now() + 30000;
  cooldown.set(id, end);
  const label = id === "resend" ? "Resend verification email" : "Forgot password?";
  const tick = () => {
    if (cooldown.get(id) !== end) return;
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
function hidePassword() {
  $("password").type = "password";
  $("show").textContent = "Show";
}
function mode(value) {
  hidePassword();
  $("hint").hidden = !value;
  $("reset").hidden = value;
  registering = value;
  $("password").value = "";
  $("name-wrap").hidden = !value;
  $("name").required = value;
  $("password").autocomplete = value ? "new-password" : "current-password";
  $("password").minLength = value ? 8 : 1;
  $("submit").textContent = value ? "Register" : "Sign in";
  $("switch").textContent = value ? "Already registered? Sign in" : "Create an account";
}
function render(user) {
  hidePassword();
  $("switch").hidden = !!user || !ready;
  $("clear").hidden = true;
  $("open").hidden = !privateHost || !user?.emailVerified;
  $("guest").hidden = !!user;
  $("user").hidden = !user;
  $("password").value = "";
  $("photo").hidden = true;
  $("photo").removeAttribute("src");
  $("display").textContent = "";
  $("address").textContent = "";
  $("edit-name").value = "";
  $("verification").textContent = "";
  if (user) {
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
  catch (error) { $("password").value = ""; status(friendly(error), true); }
  finally { busy = false; control(); }
}
function report(event) {
  if (!optedIn || !analytics || !analyticsAPI) return;
  if (!["login_success","registration_success","account_page_view"].includes(event)) return;
  try { analyticsAPI.logEvent(analytics, event, {page_location: homeURL, page_title:"MBBS Study Companion"}); } catch {}
}
async function setAnalytics(value) {
  if (!ANALYTICS_APPROVED || analyticsBusy) return;
  analyticsBusy = true; optedIn = value;
  $("analytics").disabled = true;
  try {
    if (!value) {
      localStorage.removeItem("mbbs-analytics-consent");
      if (analytics) {
        analyticsAPI.setAnalyticsCollectionEnabled(analytics, false);
        analyticsAPI.setConsent({analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      }
      $("analytics-status").textContent = "Analytics disabled.";
      return;
    }
    // Fail closed on action links or unexpected query strings that could contain personal data.
    if (location.search || location.hash) throw Error("Unexpected URL");
    analyticsAPI ||= await import(sdk + "firebase-analytics.js");
    if (!await analyticsAPI.isSupported()) throw Error("Unsupported analytics");
    analyticsAPI.setConsent({analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    analytics ||= analyticsAPI.initializeAnalytics(app, {config:{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:homeURL,page_title:"MBBS Study Companion",page_referrer:""}});
    analyticsAPI.setAnalyticsCollectionEnabled(analytics, true);
    localStorage.setItem("mbbs-analytics-consent", "yes");
    $("analytics-status").textContent = "Optional analytics enabled.";
    report("account_page_view");
  } catch {
    optedIn = false; $("analytics").checked = false;
    try { localStorage.removeItem("mbbs-analytics-consent"); } catch {}
    try { if (analytics) analyticsAPI.setAnalyticsCollectionEnabled(analytics,false); } catch {}
    $("analytics-status").textContent = "Analytics unavailable; sign-in is unaffected.";
  } finally { analyticsBusy = false; $("analytics").disabled = false; }
}
function lockReaders() {
  if (typeof BroadcastChannel !== "function") return;
  const channel = new BroadcastChannel("mbbs-lease");
  channel.postMessage("lock");
  channel.close();
}
async function readerRequest(path, token) {
  const response = await fetch("/session/" + path, {
    method:"POST", credentials:"same-origin", cache:"no-store",
    headers: token ? {Authorization:"Bearer " + token} : {},
    signal: AbortSignal.timeout(10000)
  });
  return response;
}

async function start() {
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
    const F = await import(sdk + "firebase-app.js");
    A = await import(sdk + "firebase-auth.js");
    app = F.initializeApp(config);
    // Default browser Auth persistence uses local IndexedDB/storage with supported fallbacks.
    auth = A.getAuth(app);
    $("photo").addEventListener("error", () => { $("photo").hidden = true; });
    $("show").onclick = () => {
      if ($("password").type === "text") return hidePassword();
      $("password").type = "text";
      $("show").textContent = "Hide";
    };
    if (privateHost) {
      $("clear").onclick = () => {
        if (!confirm("End reading and remove both registered browsers? You can register again by opening the reader.")) return;
        return act("Removing registered browsers…", async () => {
          const user = auth.currentUser;
          if (!user?.emailVerified) return;
          const response = await readerRequest("clear", await A.getIdToken(user, true));
          if (response.status === 401) return status("Sign out, sign in again and retry within five minutes.", true);
          if (!response.ok) throw Error("Reader unavailable");
          lockReaders();
          $("clear").hidden = true;
          status("Browsers removed. Open the reader to register this browser.");
        });
      };
      $("open").onclick = () => act("Opening your study materials…", async () => {
        const user = auth.currentUser;
        if (!user?.emailVerified) return;
        const token = await A.getIdToken(user, true);
        if (user !== auth.currentUser) return;
        const response = await readerRequest("open", token);
        if (user !== auth.currentUser) return;
        if (response.status === 409) return status("Another device is reading. End that session or wait a minute and try again.", true);
        if (response.status === 403) {
          $("clear").hidden = false;
          return status("Two browsers are already registered. Sign out on one or remove both with a recent sign-in.", true);
        }
        if (response.status === 401) return status("Please verify your email and sign in again.", true);
        if (!response.ok) throw Error("Reader unavailable");
        const next = new URLSearchParams(location.search).get("next");
        const path = /^\/(?:paper2\/)?[a-z0-9-]+\.html$/.test(next) ? next : "/study.html";
        location.replace(path + location.hash);
      });
    }
    $("switch").onclick = () => { mode(!registering); status(registering ? "Create your student account." : "Sign in to your account."); };
    $("google").onclick = () => act("Opening Google sign-in…", async () => {
      // Call popup directly from a user gesture. Do not use cross-site redirect on GitHub Pages.
      const credential = await A.signInWithPopup(auth, new A.GoogleAuthProvider());
      if (auth.currentUser?.uid !== credential.user.uid) return;
      render(credential.user); report("login_success"); status("Signed in with Google.");
    });
    $("form").onsubmit = e => {
      e.preventDefault();
      const email = $("email").value.trim(), password = $("password").value, name = $("name").value.trim();
      const isRegistration = registering;
      if (isRegistration && !name) { status("Enter your full name.", true); return; }
      act(isRegistration ? "Creating account…" : "Signing in…", async () => {
        if (!isRegistration) {
          const result = await A.signInWithEmailAndPassword(auth,email,password);
          if (auth.currentUser?.uid !== result.user.uid) return;
          render(result.user); report("login_success");
          status(result.user.emailVerified ? "Signed in." : "Check your inbox to verify your email.");
          return;
        }
        const {user} = await A.createUserWithEmailAndPassword(auth,email,password);
        if (auth.currentUser?.uid !== user.uid) return;
        report("registration_success");
        let profileSaved = true, emailSent = true;
        try { await A.updateProfile(user,{displayName:name}); } catch { profileSaved = false; }
        if (auth.currentUser?.uid !== user.uid) return;
        try { await A.sendEmailVerification(user); } catch { emailSent = false; }
        if (auth.currentUser?.uid !== user.uid) return;
        render(user);
        status((emailSent ? "Account created. Check your inbox and spam folder to verify your email." : "Account created, but verification email could not be sent. Use Resend verification email.") + (profileSaved ? "" : " You can edit your name after verification."), !emailSent || !profileSaved);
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
    $("resend").onclick = () => act("Sending verification email…", async () => {
      const user = auth.currentUser;
      if (!user || user.emailVerified) return;
      await A.sendEmailVerification(user);
      if (auth.currentUser !== user) return;
      pauseButton("resend"); status("Verification email sent. Check your inbox and spam folder.");
    });
    $("refresh").onclick = () => act("Checking verification…", async () => {
      const user=auth.currentUser; if (!user) return;
      await A.reload(user);
      if (auth.currentUser !== user) return;
      await A.getIdToken(user,true);
      if (auth.currentUser?.uid !== user.uid) return;
      render(user); status(user.emailVerified ? "Email verified. Welcome!" : "Email not verified yet. Open the link in your email.", !user.emailVerified);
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
      if (document.hidden) hidePassword();
      else if (ready && !busy && auth.currentUser && !auth.currentUser.emailVerified) $("refresh").onclick();
    });
    $("logout").onclick = () => act("Signing out…", async () => {
      let cleared = true;
      if (privateHost) {
        lockReaders();
        try { cleared = (await readerRequest("logout")).ok; } catch { cleared = false; }
      }
      await A.signOut(auth);
      if (auth.currentUser) return;
      render(null);
      status(cleared ? "Signed out." : "Signed out here. The server could not be reached. The reader will lock within a minute.", !cleared);
    });
    A.onAuthStateChanged(auth, user => {
      clearTimeout(watchdog); $("retry").hidden = true;
      ready = true; render(user);
      if (!busy || !user) status(user ? (user.emailVerified ? "Signed in." : "Please verify your email.") : "Sign in or create a student account.");
    }, () => {clearTimeout(watchdog); ready=false; render(null); $("guest").hidden=true; control(); unavailable("Could not restore your session. Reload and try again.");});
    if (ANALYTICS_APPROVED) {
      $("analytics").disabled = false;
      $("analytics").onchange = () => { void setAnalytics($("analytics").checked); };
      try { if (localStorage.getItem("mbbs-analytics-consent") === "yes") { $("analytics").checked = true; void setAnalytics(true); } } catch {}
    } else {
      $("analytics").checked = false;
      $("analytics").disabled = true;
      $("analytics-status").textContent = "Analytics is disabled pending privacy validation.";
      try { localStorage.removeItem("mbbs-analytics-consent"); } catch {}
    }
  } catch { clearTimeout(watchdog); unavailable("Sign-in could not load. Check your internet connection or browser settings and reload."); }
}
void start();

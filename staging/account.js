import {showTools, observeTools} from "./dashboard.js";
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
const METRICS_ORIGIN = "https://mbbs-study-companion.web.app";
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
const friendly = error => Object.hasOwn(errorMessages, error?.code) ? errorMessages[error.code] : "Something went wrong. Please try again.";
const privateHost = $("notice").dataset.host === "private";
let busy = false, registering = false, ready = false;
let auth, A, app, analyticsFrame, analyticsTimer, optedIn = false;
const cooldown = new Map();
let verificationOutcome = null;
// Render fixed messages and allowlisted codes only, never error.message,
// customData, raw responses, email addresses, credentials or action links.
const verificationErrors = {
  "auth/too-many-requests": "Firebase is limiting requests. Wait before trying again.",
  "auth/quota-exceeded": "The project's sending quota may be exhausted. Contact the administrator.",
  "auth/network-request-failed": "Connection interrupted. Check your inbox before requesting another message.",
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
    message = "Firebase accepted the verification email request; inbox delivery is not confirmed. Check the address above, Spam and All Mail. Open the newest link.";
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
  showTools(user, auth, sdk);
  if (verificationOutcome?.user !== user || user?.emailVerified) verificationOutcome = null;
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
  catch (error) { $("password").value = ""; status(friendly(error), true); }
  finally { busy = false; control(); }
}
function report(event) {
  if (!optedIn || !analyticsFrame) return;
  if (!["login_success","registration_success","account_page_view"].includes(event)) return;
  // Only a fixed event name may cross to the separate measurement origin.
  analyticsFrame.contentWindow.postMessage(event, METRICS_ORIGIN);
}
function stopAnalytics(message) {
  clearTimeout(analyticsTimer);
  optedIn = false;
  analyticsFrame?.remove();
  analyticsFrame = undefined;
  $("analytics").checked = false;
  $("analytics-status").textContent = message;
}
function enableAnalytics() {
  if (!ANALYTICS_APPROVED || privateHost) return;
  if (location.origin !== "https://manitejabavandla-hub.github.io" || location.search || location.hash) return stopAnalytics("Analytics stays off on pages with link parameters.");
  $("analytics-status").textContent = "Connecting to optional analytics…";
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.title = "Optional analytics";
  frame.sandbox = "allow-scripts allow-same-origin";
  frame.referrerPolicy = "no-referrer";
  frame.src = METRICS_ORIGIN + "/analytics.html";
  analyticsFrame = frame;
  analyticsTimer = setTimeout(() => stopAnalytics("Analytics unavailable. Sign-in is unaffected."), 15000);
  document.body.append(frame);
}
function setupAnalytics() {
  try { localStorage.removeItem("mbbs-analytics-consent"); } catch {}
  $("analytics").checked = false;
  $("analytics").disabled = !ANALYTICS_APPROVED || privateHost;
  if ($("analytics").disabled) {
    $("analytics-status").textContent = privateHost ? "Off in the private reader." : "Off pending privacy validation.";
    return;
  }
  window.addEventListener("message", e => {
    if (!analyticsFrame || e.source !== analyticsFrame.contentWindow || e.origin !== METRICS_ORIGIN) return;
    if (e.data === "metrics-frame" && $("analytics").checked) {
      e.source.postMessage("enable-metrics", METRICS_ORIGIN);
      return;
    }
    if (e.data === "analytics-unavailable") return stopAnalytics("Analytics unavailable. Sign-in is unaffected.");
    if (e.data !== "analytics-ready" || optedIn) return;
    clearTimeout(analyticsTimer);
    optedIn = true;
    $("analytics-status").textContent = "Analytics is on for this visit. Untick to stop.";
    report("account_page_view");
  });
  $("analytics").onchange = () => $("analytics").checked ? enableAnalytics() : stopAnalytics("Analytics off.");
  window.addEventListener("pagehide", () => stopAnalytics("Analytics off."));
  window.addEventListener("hashchange", () => stopAnalytics("Analytics off."));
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
    app = F.initializeApp(config, "mbbs-staging");
    // Default browser Auth persistence uses local IndexedDB/storage with supported fallbacks.
    auth = A.getAuth(app); observeTools(auth, sdk);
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
        const path = $("notice").dataset.reader==="/app/" ? "/app/" : /^\/(?:paper2\/)?[a-z0-9-]+\.html$/.test(next) ? next : "/study.html";
        location.replace(path + location.hash);
      });
    }
    $("switch").onclick = () => { mode(!registering); status(registering ? "Create your student account." : "Use Google or your email address."); };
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
          status(result.user.emailVerified ? "Signed in." : pendingVerification(result.user));
          return;
        }
        const {user} = await A.createUserWithEmailAndPassword(auth,email,password);
        if (auth.currentUser?.uid !== user.uid) return;
        report("registration_success");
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
      if (!busy || !user) status(user ? (user.emailVerified ? "Signed in." : pendingVerification(user)) : "Use Google or your email address.");
    }, () => {clearTimeout(watchdog); ready=false; render(null); $("guest").hidden=true; control(); unavailable("Could not restore your session. Reload and try again.");});
    setupAnalytics();
  } catch { clearTimeout(watchdog); unavailable("Sign-in could not load. Check your internet connection or browser settings and reload."); }
}
void start();

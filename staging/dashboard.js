import {normalizeBackup,nextBackup,maxBackupBytes} from "./backup.js";
// Only the rules authorize access. Never trust client-side visibility for permissions.
let revision = 0, cloudRevision = 0, directoryTimer;
const element = id => document.getElementById(id);
function clear() {
  revision++; cloudRevision++; clearTimeout(directoryTimer);
  element("cloud-file").value = "";
  element("cloud-result").textContent = "";
  element("directory").hidden = true;
  element("profiles").replaceChildren();
  element("result").textContent = "";
  element("tools").hidden = true;
}
export function showTools(user, auth, sdk) {
  clear();
  if (!user?.emailVerified) return;
  const valid = () => auth.currentUser === user && user.emailVerified && !document.hidden;
  if (!valid()) return;
  element("tools").hidden = false;
  const execute = async (action, cursor) => {
    if (!valid()) return;
    const version = ++revision;
    const current = () => version === revision && valid();
    const status = element("result");
    status.textContent = "Connecting to Firestore…";
    element("directory").hidden = true;
    element("profiles").replaceChildren();
    try {
      const F = await import(sdk + "firebase-firestore-lite.js");
      if (!current()) return;
      const db = F.getFirestore(auth.app);
      const profile = F.doc(db, "mbbsTestProfiles", user.uid);
      if (action === "save") {
        await F.setDoc(profile, {name:user.displayName?.trim() || "Student", updatedAt:F.serverTimestamp()});
        if (current()) status.textContent = "Test profile saved.";
      } else if (action === "remove") {
        await F.deleteDoc(profile);
        if (current()) status.textContent = "Test profile removed. Your sign-in still works.";
      } else {
        const role = await F.getDoc(F.doc(db, "mbbsAdmins", user.uid));
        if (!current()) return;
        if (role.data()?.enabled !== true) {
          status.textContent = "Administrator access required.";
          return;
        }
        const query = F.query(F.collection(db, "mbbsTestProfiles"), F.orderBy("updatedAt","desc"),
          ...(cursor ? [F.startAfter(cursor)] : []), F.limit(25));
        const page = await F.getDocs(query);
        if (!current()) return;
        const freshRole = await F.getDoc(F.doc(db, "mbbsAdmins", user.uid));
        if (!current()) return;
        if (freshRole.data()?.enabled !== true) {
          status.textContent = "Administrator access required.";
          return;
        }
        clearTimeout(directoryTimer);
        directoryTimer = setTimeout(() => {
          if (!current()) return;
          revision++;
          element("directory").hidden = true;
          element("profiles").replaceChildren();
          status.textContent = "Dashboard closed for privacy. Open again to refresh.";
        }, 60000);
        for (const doc of page.docs) {
          const row = document.createElement("li");
          row.textContent = doc.data().name + " · " + doc.data().updatedAt.toDate().toLocaleString();
          element("profiles").append(row);
        }
        element("more").hidden = page.size !== 25;
        element("more").onclick = () => execute("list", page.docs.at(-1));
        element("directory").hidden = false;
        status.textContent = page.size ? "Showing " + page.size + " test profiles." : "No more test profiles.";
      }
    } catch {
      if (current()) status.textContent = "Firestore unavailable or access denied. Check the database, rules and connection.";
    }
  };
  for (const id of ["save", "remove", "list"]) element(id).onclick = () => execute(id);
  for (const action of ["upload","download","remove"]) element("cloud-"+action).onclick = async () => {
    if (!valid()) return;
    const ticket = ++cloudRevision;
    const current = () => ticket === cloudRevision && valid();
    const status = element("cloud-result");
    status.textContent = "Connecting to your private backup…";
    try {
      const F = await import(sdk + "firebase-firestore-lite.js");
      if (!current()) return;
      const doc = F.doc(F.getFirestore(auth.app), "mbbsAnnotationBackups", user.uid);
      const snapshot = await F.getDoc(doc);
      if (!current()) return;
      const remote = snapshot.data();
      if (action === "upload") {
        const file = element("cloud-file").files[0];
        if (!file || file.size > maxBackupBytes) {status.textContent="Choose a reader backup up to 200 KB.";return;}
        const raw = JSON.parse(await file.text());
        if (!current()) return;
        const data = nextBackup(raw, remote);
        if (!data.count) {status.textContent="This backup contains no annotations.";return;}
        if (!confirm("Save "+data.count+" annotations to this account? "+(remote?"This replaces the previous cloud snapshot. Keep a local copy.":""))) {status.textContent="Cancelled.";return;}
        if (!current()) return;
        await F.setDoc(doc,{format:"mbbs-annotations-v1",payload:data.payload,version:data.version,updatedAt:F.serverTimestamp()});
        if (current()) {element("cloud-file").value="";status.textContent="Cloud backup saved. Download it on another device signed into this account.";}
      } else if (!remote) {
        status.textContent = "No cloud backup found.";
      } else if (action === "download") {
        const data = normalizeBackup(JSON.parse(remote.payload));
        const url = URL.createObjectURL(new Blob([data.payload],{type:"application/json"}));
        const a = document.createElement("a");
        a.href=url; a.download="MBBS-annotations-cloud.json";
        document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        status.textContent="Save the file privately, then restore it in the reader.";
      } else if (confirm("Delete your cloud backup? Local reader annotations are not affected.")) {
        if (!current()) return;
        await F.deleteDoc(doc);
        if(current())status.textContent="Cloud backup deleted.";
      } else status.textContent="Cancelled.";
    } catch {
      if (current()) status.textContent="Backup not completed. Check your file, connection, rules or concurrent changes. Download the current backup before retrying.";
    }
  };
}
export function observeTools(auth, sdk) {
  document.addEventListener("visibilitychange", () => showTools(auth.currentUser, auth, sdk));
  window.addEventListener("offline", clear);
  window.addEventListener("online", () => showTools(auth.currentUser, auth, sdk));
  window.addEventListener("pagehide", clear);
  window.addEventListener("pageshow", () => showTools(auth.currentUser, auth, sdk));
}

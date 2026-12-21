// Only the rules authorize access. Never trust client-side visibility for permissions.
let revision = 0;
const element = id => document.getElementById(id);
function clear() {
  revision++;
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
}
export function observeTools(auth, sdk) {
  document.addEventListener("visibilitychange", () => showTools(auth.currentUser, auth, sdk));
  window.addEventListener("offline", clear);
  window.addEventListener("online", () => showTools(auth.currentUser, auth, sdk));
  window.addEventListener("pagehide", clear);
  window.addEventListener("pageshow", () => showTools(auth.currentUser, auth, sdk));
}

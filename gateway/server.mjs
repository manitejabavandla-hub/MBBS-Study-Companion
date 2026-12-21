import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { buildServer } from "./http.mjs";
import { sessions } from "./sessions.mjs";
import { isAbsolute } from "node:path";
import { loadNative } from "./native.mjs";

process.umask(0o077);
const local = process.argv.includes("--local-emulator");
const env = process.env;
if (local && env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099") {
  throw Error("Local mode requires the loopback Auth emulator.");
}
if (!local && (env.FIREBASE_AUTH_EMULATOR_HOST || !isAbsolute(env.SESSION_DB || ""))) {
  throw Error("Production requires an absolute SESSION_DB path and no emulator.");
}
const port = local ? 8812 : 8810;
const origin = local ? "http://127.0.0.1:8812" : env.PUBLIC_ORIGIN;
if (!origin || new URL(origin).origin !== origin || (!local && !origin.startsWith("https://"))) {
  throw Error("Set PUBLIC_ORIGIN to the dedicated HTTPS origin without a trailing slash.");
}
const auth = getAuth(initializeApp({projectId: local ? "demo-mbbs-local" : "mbbs-study-companion"}));
const db = sessions(local ? ":memory:" : env.SESSION_DB);
const native=env.NATIVE_READER_ROOT?loadNative(env.NATIVE_READER_ROOT):null;
const server = buildServer({
  origin, db, local, native, adminUid:env.MBBS_ADMIN_UID||"",
  async verify(token) {
    try { return await auth.verifyIdToken(token, true); }
    catch (e) {
      if (["auth/argument-error", "auth/id-token-expired", "auth/id-token-revoked", "auth/user-disabled",
           "auth/user-not-found", "auth/invalid-id-token"].includes(e.code)) return null;
      throw e;
    }
  },
  async stillValid({uid, authTime}) {
    const user = await auth.getUser(uid);
    return !user.disabled && user.emailVerified && Date.parse(user.tokensValidAfterTime) <= authTime * 1000;
  }
});
server.listen(port, "127.0.0.1", () => console.log("Reader listening on loopback port " + port));

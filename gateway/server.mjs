import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { buildServer } from "./http.mjs";
import { sessions } from "./sessions.mjs";
import {fileURLToPath} from "node:url";
import {productionConfig,reviewedBeta} from "./production-config.mjs";
import { loadNative } from "./native.mjs";

process.umask(0o077);
const local = process.argv.includes("--local-emulator");
const env = process.env;
if (local && env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099") {
  throw Error("Local mode requires the loopback Auth emulator.");
}
const config=local?null:productionConfig(env,fileURLToPath(new URL("../",import.meta.url)));
const port=local?8812:8810;
const origin=local?"http://127.0.0.1:8812":config.origin;
const native=local?(env.NATIVE_READER_ROOT?loadNative(env.NATIVE_READER_ROOT):null):loadNative(config.nativeRoot);
const releaseAccess=local?null:reviewedBeta(native,config.reviewPath);
// Initialize identity and personal-data storage only after release review succeeds.
const auth = getAuth(initializeApp({projectId: local ? "demo-mbbs-local" : "mbbs-study-companion"}));
const db = sessions(local ? ":memory:" : config.dbPath);
const server = buildServer({
  origin, db, local, native, releaseAccess, adminUid:env.MBBS_ADMIN_UID||"",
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

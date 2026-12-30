import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes } from "node:crypto";

export const lifetime = 7 * 86400;
const lease = 60;
const hash = value => createHash("sha256").update(value).digest("hex");

export function sessions(path, clock = () => Math.floor(Date.now() / 1000)) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY, uid TEXT NOT NULL, expires INTEGER NOT NULL,
      activeUntil INTEGER NOT NULL DEFAULT 0, authTime INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS devices_uid ON devices(uid);
    CREATE TABLE IF NOT EXISTS personal_profile (uid TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT) STRICT;
  `);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  function atomic(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn(clock());
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return {
    // No awaits between checking both limits and recording the new owner.
    open(cookie, { uid, auth_time }) {
      return atomic(now => {
        run("DELETE FROM devices WHERE expires <= ?", now);
        const previous = get("SELECT * FROM devices WHERE id = ?", hash(cookie));
        const count = get("SELECT count(*) AS n FROM devices WHERE uid = ?", uid).n;
        if (previous?.uid !== uid && count >= 2) return { status: 403 };
        if (previous) run("DELETE FROM devices WHERE id = ?", previous.id);
        const other = get("SELECT 1 FROM devices WHERE uid = ? AND activeUntil > ?", uid, now);
        const token = randomBytes(32).toString("base64url");
        run("INSERT INTO devices(id,uid,expires,activeUntil,authTime) VALUES (?,?,?,?,?)",
          hash(token), uid, now + lifetime, other ? 0 : now + lease, auth_time);
        return { status: other ? 409 : 204, token };
      });
    },
    active(cookie) {
      const now = clock();
      return get("SELECT uid,authTime FROM devices WHERE id=? AND activeUntil>? AND expires>?",
        hash(cookie), now, now);
    },
    renew(cookie) {
      const now = clock();
      return run("UPDATE devices SET activeUntil=? WHERE id=? AND activeUntil>? AND expires>?",
        now + lease, hash(cookie), now, now).changes === 1;
    },
    stop(cookie) { run("UPDATE devices SET activeUntil=0 WHERE id=?", hash(cookie)); },
    logout(cookie) { run("DELETE FROM devices WHERE id=?", hash(cookie)); },
    clear(uid) { run("DELETE FROM devices WHERE uid=?", uid); },
    summary() {
      const now=clock(),counts=get("SELECT count(*) AS browsers,count(DISTINCT uid) AS accounts,coalesce(sum(CASE WHEN activeUntil>? THEN 1 ELSE 0 END),0) AS active FROM devices WHERE expires>?",now,now);
      return {...counts,profiles:get("SELECT count(*) AS n FROM personal_profile WHERE payload IS NOT NULL").n};
    },
    profile(uid) {
      const row=get("SELECT version,payload FROM personal_profile WHERE uid=?",uid);
      return row?{version:row.version,payload:row.payload===null?null:JSON.parse(row.payload)}:{version:0,payload:null};
    },
    saveProfile(uid,expected,payload) {
      return atomic(()=>{
        const row=get("SELECT version,payload FROM personal_profile WHERE uid=?",uid);
        const version=row?.version||0;
        if(version!==expected||version>=2147483647)return null;
        // A stale reader with the original profile schema cannot accidentally
        // erase synced drawings merely by omitting the optional extension.
        // An explicit null cloud deletion and an explicit empty array are valid.
        if(payload!==null&&row?.payload){
          const prior=JSON.parse(row.payload);
          if(Object.hasOwn(prior.annotations||{},"freehand")&&!Object.hasOwn(payload.annotations||{},"freehand"))return null;
          if(Object.hasOwn(prior,"study")&&!Object.hasOwn(payload,"study"))return null;
        }
        run("INSERT INTO personal_profile(uid,version,payload) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET version=excluded.version,payload=excluded.payload",
          uid,version+1,payload===null?null:JSON.stringify(payload));
        return version+1;
      });
    },
    close() { db.close(); }
  };
}

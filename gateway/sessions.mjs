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
    close() { db.close(); }
  };
}

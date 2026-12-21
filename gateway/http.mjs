import { createServer } from "node:http";
import { landing, notes, renderPage, scripts } from "./pages.mjs";
import { lifetime } from "./sessions.mjs";

export function buildServer({ origin, db, verify, stillValid, local = false }) {
  const cookieName = local ? "local_mbbs" : "__Host-mbbs";
  const cookiePattern = new RegExp("(?:^|; *)" + cookieName + "=([a-zA-Z0-9_-]{43})(?:;|$)");
  const cookieHeader = value => cookieName + "=" + value + "; HttpOnly; Path=/; SameSite=Strict; Max-Age="
    + (value ? lifetime : 0) + (local ? "" : "; Secure");
  const counters = new Map();
  let minute = 0;
  function limited(key, max) {
    const current = Math.floor(Date.now() / 60000);
    if (current !== minute) { counters.clear(); minute = current; }
    const n = (counters.get(key) || 0) + 1;
    counters.set(key, n);
    return n > max;
  }
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-Robots-Tag", "noindex, noarchive");
    res.setHeader("Content-Security-Policy", "base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'");
    const finish = (status, body = "", type = "text/plain") => {
      res.writeHead(status, { "Content-Type": type + "; charset=utf-8" });
      res.end(body);
    };
    try {
      const path = req.url.split("?")[0];
      const cookie = cookiePattern.exec(req.headers.cookie || "")?.[1] || "";
      if (req.method === "GET") {
        if (path === "/" || path === "/index.html") return finish(200, landing, "text/html");
        if (scripts.has(path)) return finish(200, scripts.get(path), "text/javascript");
        const page = path === "/paper2/" ? "/paper2/index.html" : path;
        if (!notes.has(page)) return finish(404);
        const active = db.active(cookie);
        if (!active) {
          res.setHeader("Location", "/?next=" + encodeURIComponent(page));
          return finish(303);
        }
        if (limited("pages:" + active.uid, 40)) return finish(429, "Too many pages. Try again in a minute.");
        if (!await stillValid(active) || !db.active(cookie)) {
          db.logout(cookie);
          return finish(401, "Your session has ended. Sign in again.");
        }
        return finish(200, renderPage(page, active.uid), "text/html");
      }
      if (req.method !== "POST") return finish(405);
      if (req.headers.origin !== origin || req.headers["transfer-encoding"] ||
          Number(req.headers["content-length"] || 0) !== 0) return finish(403);
      if (path === "/session/logout") {
        db.logout(cookie);
        res.setHeader("Set-Cookie", cookieHeader(""));
        return finish(204);
      }
      if (path === "/session/stop") {
        db.stop(cookie);
        return finish(204);
      }
      if (path === "/session/pulse") {
        const active = db.active(cookie);
        if (!active) return finish(401);
        if (limited("pulse:" + active.uid, 90)) return finish(429);
        if (!await stillValid(active)) {
          db.logout(cookie);
          return finish(401);
        }
        return finish(db.renew(cookie) ? 204 : 401);
      }
      if (path !== "/session/open" && path !== "/session/clear") return finish(404);
      const auth = /^Bearer (\S+)$/.exec(req.headers.authorization || "");
      if (!auth) return finish(401);
      if (limited("open", 400)) return finish(429);
      const claims = await verify(auth[1]);
      if (!claims?.uid || claims.email_verified !== true || !Number.isInteger(claims.auth_time) ||
          !["password", "google.com"].includes(claims.firebase?.sign_in_provider)) return finish(401);
      if (limited("join:" + claims.uid, 15)) return finish(429);
      if (path === "/session/clear") {
        if (Math.floor(Date.now() / 1000) - claims.auth_time > 300) return finish(401);
        db.clear(claims.uid);
        res.setHeader("Set-Cookie", cookieHeader(""));
        return finish(204);
      }
      const result = db.open(cookie, claims);
      if (result.token) res.setHeader("Set-Cookie", cookieHeader(result.token));
      return finish(result.status);
    } catch {
      // Do not expose credentials or database details in errors or logs.
      return finish(503, "The reader is unavailable. Try again later.");
    }
  });
}

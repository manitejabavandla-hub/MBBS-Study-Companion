import test from "node:test";
import assert from "node:assert/strict";
import { sessions } from "./sessions.mjs";
import { buildServer } from "./http.mjs";
import { landing, notes } from "./pages.mjs";
import { readdirSync } from "node:fs";

const origin = "https://reader.example.invalid";
const student = { uid: "one", email_verified: true, auth_time: Math.floor(Date.now()/1000),
  firebase: { sign_in_provider: "password" } };

async function setup(t) {
  let now = student.auth_time;
  const db = sessions(":memory:", () => now);
  const profiles = {
    valid: student, other: {...student, uid: "two"},
    old: {...student, auth_time: now - 3600},
    unverified: {...student, email_verified: false},
    unexpected: {...student, firebase: { sign_in_provider: "anonymous" }}
  };
  let allowed = true;
  const server = buildServer({origin, db, verify: async token => profiles[token],
    stillValid: async () => allowed});
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.close(); db.close(); });
  const get = (path, cookie = "", options = {}) => fetch("http://127.0.0.1:" + server.address().port + path,
    {headers: {cookie}, redirect:"manual", ...options});
  const post = async (path, cookie = "", token = "", from = origin) => {
    const r = await get("/session/" + path, cookie, {method:"POST",
      headers:{cookie, origin:from, authorization: token ? "Bearer " + token : ""}});
    const header = r.headers.get("set-cookie") || "";
    if (header) assert.match(header, /^__Host-mbbs=.*HttpOnly; Path=\/; SameSite=Strict; Max-Age=\d+; Secure$/);
    return {status:r.status, cookie:header.split(";")[0]};
  };
  return {get,post, advance:seconds=>{now+=seconds;}, revoke:()=>{allowed=false;}};
}

test("all study files are gated and the public shell contains no answers", async t => {
  const {get} = await setup(t);
  const files = ["", "paper2/"].flatMap(folder => readdirSync(new URL("../"+folder,import.meta.url))
    .filter(f=>f.endsWith(".html")).map(f => "/" + folder + f));
  assert.deepEqual([...notes.keys()].sort(), files.map(f=>f==="/index.html"?"/study.html":f).sort());
  assert.ok(!landing.includes("const seed") && !landing.includes("surg\" href="));
  for (const [path,html] of notes) {
    const res = await get(path);
    assert.equal(res.status,303);
    assert.equal(await res.text(),"");
    assert.match(res.headers.get("cache-control"),/no-store/);
    assert.match(html,/src="\/reader.js"/);
    assert.ok(!html.includes("manitejabavandla-hub.github.io/MBBS-Study-Companion/"));
  }
  for (const path of ["/.git/config", "/PAPER1.md", "/gateway/server.mjs", "/paper2/PAPER2.md", "/.env"]) {
    assert.equal((await get(path)).status,404);
  }
});

test("reject invalid identity, unverified email, wrong provider and wrong origin", async t => {
  const {post} = await setup(t);
  for (const token of ["", "bad", "unverified", "unexpected"]) {
    assert.equal((await post("open","",token)).status,401);
  }
  assert.equal((await post("open","","valid","https://other.invalid")).status,403);
});

test("three concurrent registrations yield one reader, one waiting browser and one refusal", async t => {
  const {get,post} = await setup(t);
  const results = await Promise.all(Array.from({length:3},()=>post("open","","valid")));
  assert.deepEqual(results.map(r=>r.status).sort(),[204,403,409]);
  const owner = results.find(r=>r.status===204).cookie;
  const waiting = results.find(r=>r.status===409).cookie;
  assert.equal((await get("/theory.html",owner)).status,200);
  assert.equal((await get("/theory.html",waiting)).status,303);
  assert.equal((await post("pulse",waiting)).status,401);
  assert.equal((await post("open","","other")).status,204);
  assert.equal((await post("stop",owner)).status,204);
  const moved = await post("open",waiting,"valid");
  assert.equal(moved.status,204);
  assert.equal((await get("/study.html",owner)).status,303);
  assert.equal((await get("/study.html",waiting)).status,303);
  assert.equal((await get("/study.html",moved.cookie)).status,200);
});

test("only a current lease can renew, expiry and logout close access", async t => {
  const {post,get,advance} = await setup(t);
  const {cookie} = await post("open","","valid");
  advance(45);
  assert.equal((await post("pulse",cookie)).status,204);
  advance(45);
  assert.equal((await get("/paper2/index.html",cookie)).status,200);
  advance(15);
  assert.equal((await post("pulse",cookie)).status,401);
  assert.equal((await get("/paper2/index.html",cookie)).status,303);
  const again = await post("open",cookie,"valid");
  assert.equal((await post("logout",again.cookie)).status,204);
  assert.equal((await get("/theory.html",again.cookie)).status,303);
});

test("recent login is required for account-scoped browser removal", async t => {
  const {post,get} = await setup(t);
  const {cookie} = await post("open","","valid");
  assert.equal((await post("clear","","old")).status,401);
  assert.equal((await post("clear","","other")).status,204);
  assert.equal((await get("/study.html",cookie)).status,200);
  assert.equal((await post("clear","","valid")).status,204);
  assert.equal((await get("/study.html",cookie)).status,303);
});

test("revocation invalidates session on the next document request", async t => {
  const {post,get,revoke} = await setup(t);
  const {cookie} = await post("open","","valid");
  revoke();
  assert.equal((await get("/study.html",cookie)).status,401);
  assert.equal((await post("pulse",cookie)).status,401);
});

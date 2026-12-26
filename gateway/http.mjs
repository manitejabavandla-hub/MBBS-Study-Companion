import {privacyNotice} from "./launch.mjs";
import { createServer } from "node:http";
import { landing, notes, renderPage, scripts, loadLegacy } from "./pages.mjs";
import { lifetime } from "./sessions.mjs";
import { readerScope, membershipRevision } from "./native.mjs";
import {adminLanding,adminAccount} from "./admin.mjs";
import {readFileSync} from "node:fs";
import {normalizeProfile,maxProfileBytes} from "./profile-codec.mjs";
import {createAccessPolicy} from "./chapter-access.mjs";

export function buildServer({ origin, db, verify, stillValid, local = false, native = null, adminUid = "", testMembership = null, testBeta = null, releaseAccess = null }) {
  if(!native)loadLegacy();
  if(adminUid&&!/^[A-Za-z0-9_-]{1,128}$/.test(adminUid))throw Error("Invalid administrator configuration");
  // Separate synthetic payment and private-beta fixtures; neither is enabled by the real entrypoint.
  if(testBeta!==null&&(testMembership!==null||!adminUid||typeof testBeta.targetExists!=="function"||
    !["read","lookup","grant","revoke"].every(k=>typeof testBeta.store?.[k]==="function")))throw Error("Invalid beta fixture");
  const fixture=testBeta===null?testMembership:testBeta.store;
  if(!local&&native?.releaseInventory&&!releaseAccess)throw Error("Reviewed beta plan required");
  if(releaseAccess&&(local||!native||fixture!==null||new URL(origin).protocol!=="https:"||
    typeof releaseAccess.invited!=="function"||typeof releaseAccess.lookup!=="function"||
    typeof releaseAccess.policy?.decide!=="function"))throw Error("Invalid release policy");
  const membershipSource=releaseAccess??fixture;
  if(fixture!==null&&(!local||!native||typeof membershipSource.lookup!=="function"||
    typeof native.chapterForAsset!=="function"||new URL(origin).protocol!=="http:"||
    new URL(origin).hostname!=="127.0.0.1"))
    throw Error("Membership experiment requires a local native fixture");
  const membershipPolicy=releaseAccess?.policy??(fixture===null?null:createAccessPolicy(native.chapterKeys));
  const invited=uid=>!releaseAccess||releaseAccess.invited(uid);
  const valid=async active=>await stillValid(active)&&invited(active.uid);
  const betaScopes=new Set(testBeta===null?[]:["all",...native.chapterKeys.map(k=>k.split("/")[0])]);
  async function membershipSnapshot(uid){
    if(!membershipPolicy)return null;
    const entitlement=await membershipSource.lookup(uid),now=Date.now();
    return Object.fromEntries(native.chapterKeys.map(key=>[key,membershipPolicy.decide(key,{verified:true,activeReader:true,uid,entitlement},now)]));
  }
  const adminEnabled=!!(native&&adminUid);
  let accountPage=native?adminLanding(landing,adminEnabled,testBeta!==null):landing;
  let accountSource=adminEnabled?adminAccount(scripts.get("/account.mjs")):scripts.get("/account.mjs");
  if(releaseAccess){
    accountPage=accountPage.replace('</section>', '<p>Private beta · Invitation required. <a href="/privacy">Privacy and account help</a></p></section>');
    const marker="if (response.status === 403) {";
    if(accountSource.split(marker).length!==2)throw Error("Check private account template");
    accountSource=accountSource.replace(marker,marker+`
          if (response.headers.get("X-MBBS-Invitation")==="required") return status("Reader access requires a current beta invitation. See Privacy and account help.",true);`);
  }
  const adminSource=adminEnabled?readFileSync(new URL("./native-admin.js",import.meta.url),"utf8"):"";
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
    if(!local)res.setHeader("Strict-Transport-Security","max-age=31536000");
    res.setHeader("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=(), usb=()");
    res.setHeader("Cross-Origin-Resource-Policy","same-origin");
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
      if(native&&path==="/session/profile"){
        if(!["GET","POST"].includes(req.method))return finish(405);
        if(req.method==="POST"&&(req.headers.origin!==origin||req.headers["content-type"]!=="application/json"))return finish(403);
        const active=db.active(cookie);
        if(!active)return finish(401);
        if(req.headers["x-mbbs-reader-scope"]!==readerScope(active.uid))return finish(403);
        // Profile reads and writes have separate budgets. A sync checks the
        // remote version before a write, and a browser handover adds reads.
        const reading=req.method==="GET";
        if(limited("profile:"+(reading?"read:":"write:")+active.uid,reading?40:12)){
          res.setHeader("Retry-After",String(60-Math.floor(Date.now()/1000)%60));
          return finish(429,"Too many sync requests. Try again shortly.");
        }
        if(!await valid(active)||!db.active(cookie)){db.logout(cookie);return finish(401);}
        if(req.method==="GET")return finish(200,JSON.stringify(db.profile(active.uid)),"application/json");
        const length=Number(req.headers["content-length"]);
        if(!Number.isSafeInteger(length)||length<2||length>maxProfileBytes||req.headers["transfer-encoding"])return finish(413);
        let input,clean;
        try{
          const chunks=[];let total=0;
          for await(const chunk of req){total+=chunk.length;if(total>maxProfileBytes)throw Error("Too large");chunks.push(chunk);}
          if(total!==length)throw Error("Bad length");
          input=JSON.parse(Buffer.concat(chunks).toString("utf8"));
          if(!Number.isSafeInteger(input.expected)||input.expected<0||input.expected>=2147483647||
            !Object.hasOwn(input,"payload")||Object.keys(input).some(k=>!["expected","payload"].includes(k)))throw Error("Invalid envelope");
          clean=input.payload===null?null:normalizeProfile(input.payload);
        }catch{return finish(400,"Invalid profile data");}
        if(!db.active(cookie)||!await valid(active)||!db.active(cookie))return finish(401);
        const version=db.saveProfile(active.uid,input.expected,clean);
        return version===null?finish(409,"Profile changed on another browser"):finish(200,JSON.stringify({version}),"application/json");
      }
      if (req.method === "GET") {
        if(releaseAccess&&path==="/privacy")return finish(200,privacyNotice(releaseAccess.contact));
        if(releaseAccess&&path==="/account.mjs")return finish(200,adminEnabled?scripts.get(path):accountSource,"text/javascript");
        if (path === "/" || path === "/index.html") return finish(200, accountPage, "text/html");
        if(native&&(path==="/app"||path==="/app/index.html")){
          res.setHeader("Location","/app/");return finish(303);
        }
        if(native&&path.startsWith("/app/")){
          if(!native.has(path))return finish(404);
          const active=db.active(cookie);
          if(!active){
            if(path==="/app/"){res.setHeader("Location","/?next=%2Fapp%2F");return finish(303)}
            return finish(401);
          }
          if(path.startsWith("/app/pages/")&&req.headers["x-mbbs-reader-scope"]!==readerScope(active.uid))return finish(403);
          if(limited("native:"+active.uid,120))return finish(429);
          if(!await valid(active)||!db.active(cookie)){db.logout(cookie);return finish(401);}
          if(membershipPolicy&&path.startsWith("/app/pages/")){
            const key=native.chapterForAsset(path);
            const entitlement=membershipPolicy.tier(key)==="premium"?await membershipSource.lookup(active.uid):null;
            const current=db.active(cookie);
            if(!current||current.uid!==active.uid||!invited(active.uid))return finish(401);
            const decision=membershipPolicy.decide(key,{verified:true,activeReader:true,uid:active.uid,entitlement});
            if(decision!=="free"&&decision!=="premium")return finish(decision==="locked"?402:404,
              decision==="locked"?"Premium chapter. Subscription access required.":"Chapter unavailable.");
          }
          let membership=null;
          if(membershipPolicy&&path==="/app/"){
            membership=await membershipSnapshot(active.uid);
            const current=db.active(cookie);
            if(!current||current.uid!==active.uid||!invited(active.uid))return finish(401);
          }
          const asset=native.response(path,active.uid,membership);
          if(!asset)return finish(404);
          return finish(200,asset.body,asset.type);
        }
        if(adminEnabled&&path==="/native-account.mjs")return finish(200,accountSource,"text/javascript");
        if(adminEnabled&&path==="/native-admin.js")return finish(200,adminSource,"text/javascript");
        if (scripts.has(path)) return finish(200, scripts.get(path), "text/javascript");
        if(native)return finish(404); // Do not expose the legacy reader in native mode.
        const page = path === "/paper2/" ? "/paper2/index.html" : path;
        if (!notes.has(page)) return finish(404);
        const active = db.active(cookie);
        if (!active) {
          res.setHeader("Location", "/?next=" + encodeURIComponent(page));
          return finish(303);
        }
        if (limited("pages:" + active.uid, 40)) return finish(429, "Too many pages. Try again in a minute.");
        if (!await valid(active) || !db.active(cookie)) {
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
        if(native&&(!db.active(cookie)||req.headers["x-mbbs-reader-scope"]!==readerScope(db.active(cookie).uid)))return finish(403);
        db.stop(cookie);
        return finish(204);
      }
      if (path === "/session/pulse") {
        const active = db.active(cookie);
        if (!active) return finish(401);
        if(native&&req.headers["x-mbbs-reader-scope"]!==readerScope(active.uid))return finish(403);
        if (limited("pulse:" + active.uid, 90)) return finish(429);
        if (!await valid(active)) {
          db.logout(cookie);
          return finish(401);
        }
        // Re-evaluate the server-derived display snapshot even when the student
        // stays on an already delivered answer. A changed revision causes the
        // stock reader to discard its DOM and request a fresh authorized shell.
        const revision=native?membershipRevision(await membershipSnapshot(active.uid)):null;
        if(!invited(active.uid)||!db.renew(cookie))return finish(401);
        if(revision!==null)res.setHeader("X-MBBS-Membership-Revision",revision);
        return finish(204);
      }
      const betaAction=(["read","grant","revoke"].find(action=>path==="/admin/beta/"+action));
      if(path==="/admin/summary"||path==="/admin/reset"||betaAction){
        if(!adminEnabled||(betaAction&&testBeta===null))return finish(404);
        if(!local){
          // Never log the token, student UID, query, request body or cookies.
          res.once("finish",()=>console.info(JSON.stringify({event:"reader_admin",at:new Date().toISOString(),
            operation:betaAction|| (path==="/admin/reset"?"reset":"summary"),status:res.statusCode})));
        }
        if(limited("admin-lookup",60))return finish(429);
        const match=/^Bearer (\S+)$/.exec(req.headers.authorization||"");
        if(!match)return finish(401);
        const claims=await verify(match[1]);
        if(!claims?.uid||claims.email_verified!==true||!["password","google.com"].includes(claims.firebase?.sign_in_provider))return finish(401);
        if(claims.uid!==adminUid)return finish(403);
        // Emulator-only fixtures exercise the existing beta dashboard. Real
        // deployments require a privileged claim AND an MFA-authenticated token.
        if(!local&&(claims.mbbsAdmin!==true||claims.firebase.tenant||
           !["totp","phone"].includes(claims.firebase.sign_in_second_factor)))return finish(403);
        if(limited("admin:"+claims.uid,20))return finish(429);

        const age=Math.floor(Date.now()/1000)-claims.auth_time;
        if(!Number.isInteger(claims.auth_time)||age>300||age< -60)return finish(401);
        if(path==="/admin/summary")return finish(200,JSON.stringify(db.summary()),"application/json");
        const target=req.headers["x-mbbs-target-uid"];
        if(typeof target!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(target))return finish(400);
        if(betaAction){
          const store=testBeta.store;
          // Grant only to a known verified fixture identity. Revocation remains
          // possible even if that target has subsequently been disabled/deleted.
          if(betaAction==="grant"&&!await testBeta.targetExists(target))return finish(404);
          if(betaAction==="read"){
            const existing=store.read(target);
            if(!existing.revision&&!await testBeta.targetExists(target))return finish(404);
            return finish(200,JSON.stringify(existing),"application/json");
          }
          const raw=req.headers["x-mbbs-beta-revision"];
          if(typeof raw!=="string"||!/^(?:0|[1-9][0-9]{0,9})$/.test(raw)||Number(raw)>=2147483647)return finish(400);
          const input={uid:target,actor:claims.uid,expected:Number(raw)};
          if(betaAction==="grant"){
            const scope=req.headers["x-mbbs-beta-scope"],days=req.headers["x-mbbs-beta-days"];
            if(!betaScopes.has(scope)||typeof days!=="string"||!/^[1-9][0-9]?$/.test(days)||Number(days)>90)return finish(400);
            Object.assign(input,{scope,days:Number(days)});
          }
          const changed=store[betaAction](input);
          return changed===null?finish(409,"Grant changed or is not active. Review the current state."):finish(200,JSON.stringify(changed),"application/json");
        }
        db.clear(target);
        return finish(204);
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
      if(!invited(claims.uid)){
        res.setHeader("X-MBBS-Invitation","required");
        return finish(403);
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

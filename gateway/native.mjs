import {createHash} from "node:crypto";
import {readFileSync, readdirSync} from "node:fs";
import {isAbsolute, join} from "node:path";

export const readerScope=uid=>createHash("sha256").update("mbbs-native-profile:"+uid).digest("hex");
const sha=value=>createHash("sha256").update(value).digest("hex");
function once(s, before, after) {
  if (s.split(before).length!==2) throw Error("Native reader template changed");
  return s.replace(before,after);
}
export function onlineController(s) {
  s=once(s,"const read=key=>{try{return localStorage.getItem('mbbs-'+key)}catch{return null}};",
    "const read=key=>{try{return localStorage.getItem('mbbs-account-'+globalThis.readerScope+'-'+key)}catch{return null}};");
  s=once(s,"localStorage.setItem('mbbs-'+key,value)","localStorage.setItem('mbbs-account-'+globalThis.readerScope+'-'+key,value)");
  s=once(s,"el('h1',paperName(r.paper)),paperControl(r.paper)","el('h1',paperName(r.paper))");
  const from=s.indexOf("async function fetchPage(c,g){"),to=s.indexOf("function loadPage(c,g){");
  if(from<0||to<=from||!s.slice(from,to).includes("caches.open(pageCache)"))throw Error("Check reader fetch template");
  s=s.slice(0,from)+`async function fetchPage(c,g){
    if(!navigator.onLine)throw Error('Online reading required');
    const response=await fetch(g.asset,{cache:'no-store',headers:{'X-MBBS-Reader-Scope':globalThis.readerScope}});
    if(response.status===402)throw Error('membership-locked');
    if(!response.ok)throw Error('Notes unavailable');
    const bytes=await response.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    if(!g.asset.endsWith('-'+hash.slice(0,16)+'.json')||(g.sha256&&g.sha256!==hash))throw Error('Wrong edition');
    const data=JSON.parse(new TextDecoder().decode(bytes));
    if(data.key!==readingKey(c,g)||data.questions.length!==g.count||
      data.questions.some((q,i)=>q.id!==g.anchors[i]||q.uid!==g.ids[i]||q.type!==g.type))throw Error('Wrong edition');
    readyPages.add(g.asset);return data;
  }
`+s.slice(to);
  s=once(s,"if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});","");
  // Inert metadata works under the pinned reader's script-src 'self' policy.
  s="globalThis.membershipPreview=JSON.parse(decodeURIComponent(document.querySelector('meta[name=\\\"membership-preview\\\"]').content));\n"+s;
  // The snapshot only supplies display labels. The gateway still authorizes bytes.
  s=once(s,"function menu(r){",`function membershipStatus(c){
    const map=globalThis.membershipPreview;
    return map?map[chapterKey(c)]||'locked':null;
  }
  function membershipLabel(c){
    return ({free:'Free chapter',premium:'Premium · unlocked',locked:'Premium · locked'})[membershipStatus(c)]||'';
  }
  function showMembershipLock(r){
    view.append(el('h1',r.c.title),el('p','Premium chapter'));
    view.append(el('p','Read the first five Surgery chapters for free. Full access requires a membership. Payments are not available in this test edition.'));
    const refresh=el('button','Refresh membership');refresh.onclick=()=>location.reload();
    view.append(refresh);
  }
  function menu(r){`);
  s=once(s,"grid.append(row(chapterKey(c),c.title,'',c.number))","grid.append(row(chapterKey(c),c.title,membershipLabel(c),c.number))");
  s=once(s,"else if(r.group)reader(r,where,version);","else if(r.c&&membershipStatus(r.c)==='locked')showMembershipLock(r);\n  else if(r.group)reader(r,where,version);");
  s=once(s,"function loadPage(c,g){","function loadPage(c,g){\n  if(globalThis.membershipPreview)return fetchPage(c,g);");
  s=once(s,"function warm(c,g){fontReady();loadPage(c,g).catch(()=>{})}","function warm(c,g){if(globalThis.membershipPreview)return;fontReady();loadPage(c,g).catch(()=>{})}");
  s=once(s,"}catch{\n    if(version!==revision)return;","}catch(error){\n    if(version!==revision)return;");
  s=once(s,"if(version!==revision)return;\n    loading.textContent=navigator.onLine","if(version!==revision)return;\n    if(error?.message==='membership-locked'){view.replaceChildren();showMembershipLock(r);return;}\n    loading.textContent=navigator.onLine");
  s=once(s,"function remember(){","function remember(){\n  if(Object.hasOwn(document.documentElement.dataset,'ended'))return;");
  s=once(s,"const home=r.key==='subjects';","const home=r.key==='subjects';\n  $('readerAccount').hidden=!home;");
  s=once(s,"These notes aren’t stored on this device yet. Connect to the internet and retry.","Connect to the internet to read.");
  if(/caches\.|serviceWorker\.register|paperControl\(/.test(s))throw Error("Unexpected offline behavior");
  return s;
}
export function scopedAnnotations(s) {
  const original="'mbbs-ink-v1-'";
  if(s.split(original).length!==3)throw Error("Check annotation storage template");
  return s.replaceAll(original,"('mbbs-account-'+globalThis.readerScope+'-ink-v1-')");
}
export function onlineIndex(s,offlineFile) {
  s=once(s,'<link rel="manifest" href="manifest.webmanifest">','');
  s=once(s,'<script defer src="'+offlineFile+'"></script>','');
  s=once(s,'<title>','<meta name="reader-scope" content="__READER_SCOPE__"><style>html:not([data-reading]) body{visibility:hidden!important}</style><script defer src="native-session.js"></script><title>');
  s=once(s,'<button id="theme"','<button id="readerAccount" hidden aria-label="Open profile">Profile</button><button id="theme"');
  s=once(s,"</body>","<dialog id=\"profileSheet\" aria-labelledby=\"profileTitle\"><div class=\"sheetHead\"><h2 id=\"profileTitle\">Profile</h2><button id=\"profileClose\">Done</button></div>\n<p>Optional cloud sync keeps your reading location, preferences and annotations on your account. The server stores this data; it is not end-to-end encrypted. Do not include patient details. Your guest notes on the old app remain separate. Annotations up to 200 KB can sync; export larger collections.</p><p><a href=\"font-license.txt\" target=\"_blank\" rel=\"noopener\">Font license</a> · <a href=\"software-license.txt\" target=\"_blank\" rel=\"noopener\">Software license</a></p>\n<p id=\"profileStatus\" role=\"status\">Cloud sync is off.</p>\n<button id=\"profileEnable\">Enable cloud sync</button> <button id=\"profileSync\" hidden>Sync now</button> <button id=\"profileOff\" hidden>Pause sync on this browser</button>\n<div id=\"profileConflict\" hidden><p>Choose which copy to keep. Export annotations first to avoid losing edits.</p><button id=\"profileExportLocal\">Export this device</button> <button id=\"profileExportCloud\">Export cloud annotations</button><button id=\"profilePull\">Use cloud copy</button> <button id=\"profilePush\">Use this device's copy</button></div>\n<p><button id=\"profileErase\">Delete cloud copy</button></p><button id=\"readerEnd\">End reading and open account</button></dialog><script type=\"module\" src=\"native-sync.js\"></script></body>");
  return s;
}
const safeFile=/^(?:app|catalog|offline|notes)-[a-f0-9]{16}\.(?:css|js)$/;
export function loadNative(root) {
  if(!isAbsolute(root))throw Error("NATIVE_READER_ROOT must be absolute");
  const read=f=>readFileSync(join(root,f));
  const files=readdirSync(root),index=read("index.html").toString("utf8");
  const find=(name,ext)=> {
    const candidates=files.filter(f=>new RegExp("^"+name+"-[a-f0-9]{16}\\."+ext+"$").test(f));
    if(candidates.length!==1)throw Error("Missing or duplicate "+name);
    const file=candidates[0],body=read(file);
    if(!file.includes("-"+sha(body).slice(0,16)+"."))throw Error("Invalid asset fingerprint");
    return {file,body};
  };
  const controller=find("app","js"),style=find("app","css"),catalog=find("catalog","js"),
    notes=find("notes","js"),offline=find("offline","js"),font=find("notes","ttf");
  for(const f of [controller,style,catalog,notes,offline])if(!safeFile.test(f.file)||!index.includes('"'+f.file+'"'))throw Error("Unexpected shell");
  const c=catalog.body.toString("utf8");
  if(!c.startsWith("globalThis.notesCatalog=")||!c.endsWith(";"))throw Error("Unexpected catalog");
  const data=JSON.parse(c.slice("globalThis.notesCatalog=".length,-1));
  if(data.font!==font.file||!Array.isArray(data.chapters)||!data.chapters.length)throw Error("Incomplete release");
  const assets=new Map(),chapterByAsset=new Map();
  const chapterKeys=data.chapters.map(c=>"surgery/"+c.paper+"/"+c.id);
  const put=(path,type,body)=>assets.set("/app/"+path,{type,body});
  for(const chapter of data.chapters)for(const group of chapter.groups) {
    const path=group.asset;
    if(!/^pages\/[a-zA-Z0-9-]+-[a-f0-9]{16}\.json$/.test(path)||assets.has("/app/"+path))throw Error("Unexpected category path");
    const body=read(path),hash=sha(body);
    if(!path.endsWith("-"+hash.slice(0,16)+".json")||(group.sha256&&group.sha256!==hash))throw Error("Invalid category fingerprint");
    put(path,"application/json",body);
    chapterByAsset.set("/app/"+path,"surgery/"+chapter.paper+"/"+chapter.id);
  }
  put(controller.file,"text/javascript",onlineController(controller.body.toString("utf8")));
  put(notes.file,"text/javascript",scopedAnnotations(notes.body.toString("utf8")));
  put(catalog.file,"text/javascript",catalog.body);
  put(style.file,"text/css",style.body);
  put(font.file,"font/ttf",font.body);
  const fontLicense=read("font-license.txt");
  if(!fontLicense.toString("utf8").includes("SIL OPEN FONT LICENSE"))throw Error("Missing font notice");
  put("font-license.txt","text/plain",fontLicense);
  put("software-license.txt","text/plain",readFileSync(new URL("../LICENSE",import.meta.url)));
  for(const file of ["native-session.js","native-sync.js","profile-plan.mjs"])put(file,"text/javascript",readFileSync(new URL("./"+file,import.meta.url)));
  for(const [file,type] of [["icon.svg","image/svg+xml"],["180.png","image/png"]])put(file,type,read(file));
  const html=onlineIndex(index,offline.file);
  return {
    has:path=>path==="/app/"||assets.has(path),
    chapterKeys:Object.freeze(chapterKeys),
    chapterForAsset:path=>chapterByAsset.get(path),
    response(path,uid,membership=null){
      if(path==="/app/"){
        const encoded=encodeURIComponent(JSON.stringify(membership));
        return {type:"text/html",body:html.replace("__READER_SCOPE__",readerScope(uid)).replace("<title>",'<meta name="membership-preview" content="'+encoded+'"><title>')};
      }
      return assets.get(path);
    }
  };
}

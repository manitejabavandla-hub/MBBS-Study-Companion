// Build only five pinned, nonmedical reader shell files and the practice page.
// No clinical sources, compiled medical packs, service worker or trial fixtures.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {landing,scripts} from "../pages.mjs";
import {adminLanding} from "../admin.mjs";
import {onlineController,onlineIndex,scopedAnnotations,membershipRevision} from "../native.mjs";

const pin="6656e19efd3a36c9133f067afbefce558fa7d0d6";
const hashes={
  "app.js":"379f015e50d49964af91693fbc18a6eca305732bbf8a6173d41580340ff1090d",
  "notes.js":"ed0cec2a8079c113e62f9c5b9551140021a92c5fbeee4434561e42fe0eefba91",
  "app.css":"6a48c95cfcb61584843c1514eb158fe99d1e79a9b97d5a2405e716905cc933f3",
  "icon.svg":"4436c4a0d3c468fd671b95e741fa86e4ce679470785f123f27bc2d694f16128b",
  "index.html":"fe2c29b9fd51bcf1830dd8916fe2cb7246a86eda3ede3647b7429d77723a5a5c"
};
const sha=body=>createHash("sha256").update(body).digest("hex");
const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
// Only Workers Builds may label the bundle as a release. Local CI uses the
// same assets, but its fixture has a separate loopback-only entry point.
export function pilotRelease(env){
  const {WORKERS_CI:ci,WORKERS_CI_BRANCH:branch,WORKERS_CI_COMMIT_SHA:sha,PILOT_RELEASE_SHA:pin}=env;
  if([ci,branch,sha,pin].every(value=>value===undefined))return null;
  if(ci!=="1"||branch!=="dev/firebase-auth"||!/^([a-f0-9]{40})$/.test(sha)||sha!==pin)
    throw Error("Pilot build requires dev/firebase-auth and a matching 40-character release pin");
  return sha;
}
function once(source,from,to){
  if(source.split(from).length!==2)throw Error("Check pilot template");
  return source.replace(from,()=>to);
}
async function shell(file,root){
  let body;
  if(root)body=readFileSync(join(root,file));
  else{
    const url="https://raw.githubusercontent.com/manitejabavandla-hub/MBBS-Study-Companion/"+pin+"/app/"+file;
    const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error("Reader shell unavailable");
    body=Buffer.from(await response.arrayBuffer());
  }
  if(sha(body)!==hashes[file])throw Error("Wrong pilot reader shell revision: "+file);
  return body.toString("utf8");
}
const key="surgery/1/practice/LAQ";
const questions=[
  ["Make a mark","Select the words <strong>blue notebook</strong> and add a highlight or a short test note. Then tap Draw and draw a small circle below. Use test data only."],
  ["Switch devices","Return to the test home and open Profile. Enable cloud sync and wait for <strong>Synced</strong>. Then tap End reading and open account."],
  ["Check the second device","Sign in with the same account and enable sync. Your note should appear on this page. The stroke count on the test home confirms whether the drawing arrived, even on a different screen."],
  ["Send an edit back","Change the test note, sync and end reading. Reopen the first device and check that your edit is there. Keep personal and patient information out of this test."]
].map(([title,text],i)=>({title,id:"practice-"+(i+1),uid:"pilot-practice-"+(i+1),type:"LAQ",
  label:"Step "+(i+1),answer:"<article><p>"+text+"</p></article>"}));
const practice=JSON.stringify({key,questions,references:"<p>Practice marks can be deleted from Profile. Local copies remain on each device.</p>"});
const hash=sha(practice);
const group={type:"LAQ",marks:"1",count:questions.length,sha256:hash,asset:"pages/practice-"+hash.slice(0,16)+".json",
  ids:questions.map(q=>q.uid),anchors:questions.map(q=>q.id),legacy:questions.map(q=>sha(q.uid).slice(0,16))};
const catalog={subject:"General Surgery",ref:pin,chapters:[{id:"practice",number:"1",paper:1,title:"Practice page",file:"theory.html",groups:[group]}]};

function practiceController(source,release){
  let s=onlineController(source);
  const start=s.indexOf("function subjectsView(){"),end=s.indexOf("function membershipStatus(c){");
  if(start<0||end<start)throw Error("Check pilot home template");
  s=s.slice(0,start)+`function subjectsView(){
    view.append(el('h1','Device sync test'));
    const recent=lastReading();
    const practice=row('surgery/1/practice/LAQ',recent?'Resume practice page':'Open practice page','Try a highlight, a note and a drawing.');
    practice.prepend(subjectIcon(0));
    if(recent)practice.onclick=()=>{resumeTarget=recent};
    view.append(practice);
    const block=el('section','','pilotStatus');
    block.append(el('h2','On this device'));
    try{
      const data=backupData();
      const marks=data.entries.reduce((n,e)=>n+e.marks.length,0);
      const strokes=(data.freehand||[]).reduce((n,e)=>n+e.records.reduce((m,r)=>m+r.strokes.length,0),0);
      block.append(el('strong',marks+' text '+(marks===1?'mark':'marks')+' · '+strokes+' '+(strokes===1?'stroke':'strokes')));
    }catch{block.append(el('p','Could not read local annotations. Keep your backup.'))}
    block.append(el('p','Drawings stay hidden on different page layouts. Check the stroke count on both devices.'));
    const hint=el('p',$('profileStatus').textContent);
    hint.id='pilotSyncHint';hint.setAttribute('role','status');
    block.append(hint);
    const profile=el('button','Open sync settings');
    profile.onclick=()=>$('readerAccount').click();
    block.append(profile);
    view.append(block,el('p','Use your test account only. Sync is optional. End reading here before opening the other device.','privacy'));
    view.append(el('small','Build ${release?.slice(0,12)??"local"}','pilotBuild'));
    dispatchEvent(new Event('mbbs-pilot-home'));
  }
`+s.slice(end);
  s=once(s,"$('back').href='#'+(r.group?chapterKey(r.c):r.c?'surgery/'+r.paper:r.paper?'surgery':'subjects');","$('back').href='#subjects';");
  s=once(s,"$('backLabel').textContent=r.group?r.c.title:r.c?paperName(r.paper):r.paper?surgery:'Subjects';","$('backLabel').textContent='Sync test';");
  s=once(s,"view.append(el('small',paperName(r.paper)+' · '+r.group.type+'s','context'),title,loading);","view.append(el('small','Device sync test','context'),title,loading);");
  s=once(s,"el('h2','References')","el('h2','After testing')");
  s=once(s,"else if(r.group)reader(r,where,version);\n  else menu(r);","else if(r.group)reader(r,where,version);\n  else subjectsView();");
  return s+`
new MutationObserver(()=>{
    const hint=document.getElementById('pilotSyncHint');
    if(hint)hint.textContent=document.getElementById('profileStatus').textContent;
  }).observe(document.getElementById('profileStatus'),{childList:true});`;
}
export async function makePilot(root,env=process.env){
  const release=pilotRelease(env);
  const entries=await Promise.all(Object.keys(hashes).map(async file=>[file,await shell(file,root)]));
  const source=Object.fromEntries(entries);
  const files={},revision=membershipRevision(null);
  const put=(path,body,type="text/javascript")=>{files[path]={type,body};};
  let account=scripts.get("/account.mjs");
  const config=account.match(/const config = (\{[\s\S]*?\});/)?.[1];
  const sdk=account.match(/const sdk = ("https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/");/)?.[1];
  const apiKey=config?.match(/apiKey: "([\w-]+)"/)?.[1];
  if(!apiKey||!sdk||!config.includes('projectId: "mbbs-study-companion"'))throw Error("Check Firebase web configuration");
  account=once(account,'$("switch").hidden = !!user || !ready;','$("switch").hidden = true;');
  account=once(account,'location.replace(path + location.hash);','location.replace(path);');
  account=once(account,'if (response.status === 409) return status(', 'if (response.headers.get("X-MBBS-Pilot")==="restricted") return status("This test is limited to invited accounts.", true);\n        if (response.status === 409) return status(');
  const login=adminLanding(landing,false).replace('Open study companion','Open device sync test')
    .replace('<h1>MBBS Study Companion</h1>','<h1>MBBS Companion</h1><p>Device sync test · Invited accounts only</p>')
    .replace('Verify your email to open the online reader.','Use a verified test account. No medical answers are included.')
    .replace('<details><summary>Privacy','<details hidden><summary>Privacy');
  if(!login.includes('data-reader="/app/"')||login.includes('const seed')||login.includes('href="theory.html"'))throw Error("Unexpected account template");
  put("/",login,"text/html");put("/account.mjs",account);
  let html=onlineIndex(source["index.html"],"offline.js");
  html=once(html,'<title>','<meta name="membership-preview" content="null"><meta name="membership-revision" content="'+revision+'"><title>');
  html=once(html,'<script defer src="native-session.js">','<script defer src="reader-auth.js"></script><script defer src="native-session.js">');
  html=once(html,"script-src 'self';","script-src 'self' https://www.gstatic.com https://apis.google.com; connect-src 'self' https://*.googleapis.com https://mbbs-study-companion.firebaseapp.com; frame-src https://mbbs-study-companion.firebaseapp.com https://accounts.google.com;");
  html=once(html,'<link rel="apple-touch-icon" href="180.png">','');
  html=once(html,'<a href="font-license.txt" target="_blank" rel="noopener">Font license</a> · ','');
  html=once(html,'Saved in this browser only. Clearing site data erases your annotations.','Enable sync in Profile to share test annotations between your devices.');
  html=once(html,'<button id="pickBackup"','<button hidden id="pickBackup"');
  html=once(html,'Back up or restore all annotations','Export test annotations');
  put("/app/",html,"text/html");
  put("/app/app.js",practiceController(source["app.js"],release));
  put("/app/notes.js",scopedAnnotations(source["notes.js"]));
  put("/app/catalog.js","globalThis.notesCatalog="+JSON.stringify(catalog)+";");
  put("/app/"+group.asset,practice,"application/json");
  put("/app/icon.svg",source["icon.svg"],"image/svg+xml");
  put("/app/software-license.txt",read("../../LICENSE"),"text/plain");
  put("/app/app.css",source["app.css"].replace(/^@font-face[^}]+}/,"")+
    "\n.pilotStatus{margin-top:24px;padding:18px;background:var(--paper);border-radius:18px}.pilotStatus h2{margin:0 0 10px}.pilotStatus p{color:var(--muted)}.pilotStatus button{border-radius:13px;background:var(--tint);padding:12px 16px}#readerAccount{font-size:15px;min-width:56px}#profileSheet button{padding:8px 10px;min-height:44px}#profileStatus{font-weight:600;color:var(--blue)}.answers{--hand:500 clamp(18px,3vw,22px)/1.55 system-ui,sans-serif}","text/css");
  put("/app/reader-auth.js",once(read("reader-auth.js"),"WEB_CONFIG",config));
  files["/app/reader-auth.js"].body=files["/app/reader-auth.js"].body.replaceAll("SDK_BASE",sdk);
  // The deferred session script can finish before pageshow. Use a single
  // initial check so pageshow cannot hide the reader mid-way through a pull.
  let session=once(read("../native-session.js"),'await fetch("/session/pulse",','await globalThis.pilotRequest("/session/pulse",');
  session=once(session,"let checking=false","let shown=false,checking=false");
  session=once(session,"if(checking||ended||stopping||document.hidden)","if(!shown||checking||ended||stopping||document.hidden)");
  session=once(session,'addEventListener("pagehide",hide);','addEventListener("pagehide",()=>{shown=false;hide()});');
  session=once(session,'addEventListener("pageshow",()=>{hide();pulse()});','addEventListener("pageshow",()=>{shown=true;hide();pulse()});');
  session=once(session,"  pulse();\n})();","})();");
  put("/app/native-session.js",session);
  put("/app/native-sync.js",once(read("../native-sync.js"),'await fetch("/session/profile",','await globalThis.pilotRequest("/session/profile",')
    .replaceAll("Return to Subjects","Return to the sync test home")+
    '\naddEventListener("mbbs-pilot-home",()=>{if(available()&&meta().enabled&&!blocked)sync()});');
  for(const file of ["profile-plan.mjs","freehand-codec.mjs"])put("/app/"+file,read("../"+file));
  return {files,revision,apiKey,release};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=new URL("generated.mjs",import.meta.url);
  rmSync(out,{force:true});
  const bundle=await makePilot(process.env.PILOT_SHELL_ROOT);
  writeFileSync(out,"export const bundle="+JSON.stringify(bundle)+";\n",{mode:0o600});
  console.log("Device pilot ready with "+Object.keys(bundle.files).length+" resources and one practice page.");
}

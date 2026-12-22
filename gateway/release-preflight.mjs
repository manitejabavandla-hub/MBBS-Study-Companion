// Run only with a privately generated build and private review record.
import {createHash} from "node:crypto";
import {readFileSync,readdirSync} from "node:fs";
import {join,resolve} from "node:path";
import {reviewRelease} from "./release-review.mjs";
const hash=v=>createHash("sha256").update(v).digest("hex");
const [rootArg,recordPath]=process.argv.slice(2);
if(!rootArg||!recordPath)throw Error("Usage: node gateway/release-preflight.mjs <compiled-app-directory> <private-review.json>");
const root=resolve(rootArg);
const catalogs=readdirSync(root).filter(f=>/^catalog-[a-f0-9]{16}\.js$/.test(f));
if(catalogs.length!==1)throw Error("Expected one catalog");
const source=readFileSync(join(root,catalogs[0]),"utf8");
if(!source.startsWith("globalThis.notesCatalog=")||!source.endsWith(";")||!catalogs[0].includes("-"+hash(source).slice(0,16)+"."))throw Error("Invalid catalog");
const catalog=JSON.parse(source.slice("globalThis.notesCatalog=".length,-1));
const chapters=catalog.chapters.map(c=>{
  if(!Array.isArray(c.groups)||!c.groups.length)throw Error("Empty chapter");
  const assets=c.groups.map(g=>{
    if(!/^pages\/[a-zA-Z0-9-]+-[a-f0-9]{16}\.json$/.test(g.asset))throw Error("Invalid asset path");
    const digest=hash(readFileSync(join(root,g.asset)));
    if(!g.asset.endsWith("-"+digest.slice(0,16)+".json")||(g.sha256&&g.sha256!==digest))throw Error("Asset mismatch");
    return [g.type,digest];
  });
  return {key:"surgery/"+c.paper+"/"+c.id,fingerprint:hash(JSON.stringify([c.title,c.number,assets]))};
});
const inventory={sourceRef:catalog.ref,chapters};
const record=JSON.parse(readFileSync(recordPath,"utf8"));
const outcome=reviewRelease(inventory,record);
console.log(JSON.stringify({inventory,...outcome},null,2));
if(!outcome.ready)process.exitCode=1;

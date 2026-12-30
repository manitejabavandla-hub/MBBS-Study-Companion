// Run only with a privately generated build and private review record.
// Use the same loaded byte snapshot as the actual server.
import {readFileSync,writeFileSync,realpathSync} from "node:fs";
import {resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {loadNative} from "./native.mjs";
import {reviewRelease,pendingReview} from "./release-review.mjs";
import {betaAccess} from "./launch.mjs";
import {pathInPrivateDirectory,privateFile} from "./production-config.mjs";

const [rootArg,recordPath,mode,...extra]=process.argv.slice(2);
if(!rootArg||!recordPath||extra.length||(mode!==undefined&&mode!=="--prepare"))
  throw Error("Usage: node gateway/release-preflight.mjs <compiled-app-directory> <absolute-private-review.json> [--prepare]");
const native=loadNative(resolve(rootArg)),inventory=native.releaseInventory;
const path=pathInPrivateDirectory(recordPath);
for(const dir of [realpathSync(rootArg),realpathSync(fileURLToPath(new URL("../",import.meta.url)))])
  if(path.startsWith(dir+sep))throw Error("Keep private reviews outside the build and source tree");
if(mode==="--prepare"){
  // Exclusive creation protects prior evidence. Do not write a marked-up
  // copy of a previous record or print student/operator data in logs.
  writeFileSync(path,JSON.stringify(pendingReview(inventory),null,2)+"\n",{flag:"wx",mode:0o600});
  console.log("Pending worksheet created. No release approval.");
}else{
  privateFile(path);
  let record;
  try{record=JSON.parse(readFileSync(path,"utf8"))}catch{throw Error("Review record unreadable")}
  const outcome=reviewRelease(inventory,record);
  try{betaAccess(native.chapterKeys,record.beta)}
  catch{outcome.ready=false;outcome.blockers.push("private-beta-plan-missing-or-invalid")}
  console.log(JSON.stringify({inventory,...outcome},null,2));
  if(!outcome.ready)process.exitCode=1;
}

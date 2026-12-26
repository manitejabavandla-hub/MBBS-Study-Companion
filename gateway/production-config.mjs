import {betaAccess} from "./launch.mjs";
// Fail-closed production config. Local emulator setup is deliberately separate.
import {lstatSync,readFileSync,realpathSync} from "node:fs";
import {dirname,isAbsolute,join,relative,sep} from "node:path";
import {reviewRelease} from "./release-review.mjs";

const inside=(root,path)=>{
  const part=relative(root,path);
  return part===""||(!isAbsolute(part)&&part!==".."&&!part.startsWith(".."+sep));
};
const ownedPrivate=stat=>(stat.mode&0o077)===0&&
  (typeof process.getuid!=="function"||stat.uid===process.getuid());
function absolute(value) {
  if(typeof value!=="string"||!isAbsolute(value))throw Error("Absolute private paths required");
  return value;
}
function privateDirectory(path) {
  const resolved=realpathSync(absolute(path)),stat=lstatSync(resolved);
  if(!stat.isDirectory()||!ownedPrivate(stat))throw Error("Private service-owned directory required (0700)");
  return resolved;
}
export function privateFile(path,{optional=false}={}) {
  try {
    const stat=lstatSync(path);
    if(!stat.isFile()||stat.nlink!==1||!ownedPrivate(stat))
      throw Error("Private service-owned regular file required (0600)");
  } catch(error) {
    if(optional&&error.code==="ENOENT")return;
    throw error;
  }
}
export function pathInPrivateDirectory(path) {
  absolute(path);
  return join(privateDirectory(dirname(path)),path.split(sep).at(-1));
}
export function productionConfig(env,sourceRoot) {
  if(env.FIREBASE_AUTH_EMULATOR_HOST)throw Error("No Auth emulator in production");
  let origin;
  try{origin=new URL(env.PUBLIC_ORIGIN);}catch{throw Error("Dedicated HTTPS origin required");}
  if(origin.protocol!=="https:"||origin.origin!==env.PUBLIC_ORIGIN)throw Error("Dedicated HTTPS origin required");
  const checkout=realpathSync(absolute(sourceRoot));
  const nativeRoot=privateDirectory(env.NATIVE_READER_ROOT);
  const dbPath=pathInPrivateDirectory(env.SESSION_DB);
  const reviewPath=pathInPrivateDirectory(env.RELEASE_REVIEW_FILE);
  if(inside(checkout,nativeRoot)||inside(nativeRoot,checkout)||
     [dbPath,reviewPath].some(path=>inside(checkout,path)||inside(nativeRoot,path))||
     dbPath===reviewPath||["-journal","-wal","-shm"].some(s=>dbPath+s===reviewPath))
    throw Error("Separate private build, review and database paths required outside the checkout");
  if(["-journal","-wal","-shm"].some(suffix=>dbPath.endsWith(suffix)))throw Error("Database path cannot be a SQLite sidecar");
  privateFile(dbPath,{optional:true});
  for(const suffix of ["-journal","-wal","-shm"])privateFile(dbPath+suffix,{optional:true});
  privateFile(reviewPath);
  return Object.freeze({origin:origin.origin,nativeRoot,dbPath,reviewPath});
}
export function ensureReviewedRelease(native,reviewPath) {
  // No evidence, reviewer identifiers, study materials or file paths in errors.
  let outcome,record;
  try {
    record=JSON.parse(readFileSync(reviewPath,"utf8"));
    outcome=reviewRelease(native.releaseInventory,record);
  }catch{throw Error("Protected release review is invalid. Run private release preflight.");}
  if(!outcome.ready)throw Error("Protected release review is incomplete or stale. Run private release preflight.");
  return record;
}
// A changed, missing or insecure plan suspends the whole cohort until a
// reviewed restart. Do not silently keep serving an old invitation list.
export function reviewedBeta(native,path){
  const revision=()=>{
    privateFile(path);
    const {dev,ino,ctimeNs,size}=lstatSync(path,{bigint:true});
    return [dev,ino,ctimeNs,size].join("/");
  };
  const stamp=revision();
  const record=ensureReviewedRelease(native,path);
  const current=()=>{try{return revision()===stamp}catch{return false}};
  if(!current())throw Error("Private release changed during startup");
  return betaAccess(native.chapterKeys,record.beta,current);
}

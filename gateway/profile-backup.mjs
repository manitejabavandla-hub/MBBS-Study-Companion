// Operator-only backup of the private session/profile database. Never an HTTP route.
// No real user data is printed; archived personal data still needs encryption/retention.
import {DatabaseSync,backup} from "node:sqlite";
import {closeSync,fsyncSync,linkSync,lstatSync,mkdtempSync,openSync,realpathSync,rmSync} from "node:fs";
import {dirname,isAbsolute,join,relative,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {pathInPrivateDirectory,privateFile} from "./production-config.mjs";

function checkIntegrity(db){
  const result=db.prepare("PRAGMA integrity_check").all();
  if(result.length!==1||result[0].integrity_check!=="ok")throw Error("Database integrity check failed");
}
function checkSchema(db){
  // Do not accidentally archive a different database or future tables that have
  // not been reviewed for backup. All existing profile versions/tombstones survive.
  const rows=db.prepare("SELECT type,name FROM sqlite_schema WHERE type IN ('table','trigger','view') AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
  if(JSON.stringify(rows.map(row=>row.type+":"+row.name))!==JSON.stringify(["table:devices","table:personal_profile"]))throw Error("Unexpected profile database schema");
  db.prepare("SELECT id,uid,expires,activeUntil,authTime FROM devices LIMIT 0").all();
  db.prepare("SELECT uid,version,payload FROM personal_profile LIMIT 0").all();
}
function requireAbsent(path){
  try{lstatSync(path);}catch(error){if(error.code==="ENOENT")return;throw error;}
  throw Error("Backup target already exists");
}
function flush(path){
  const handle=openSync(path,"r");
  try{fsyncSync(handle);}finally{closeSync(handle);}
}
export async function backupProfiles(sourceArg,targetArg){
  const source=pathInPrivateDirectory(sourceArg),target=pathInPrivateDirectory(targetArg);
  const checkout=realpathSync(fileURLToPath(new URL("../",import.meta.url)));
  for(const path of [source,target]){
    const rel=relative(checkout,path);
    if(rel===""||(!isAbsolute(rel)&&rel!==".."&&!rel.startsWith(".."+sep)))throw Error("Backup paths must be outside source checkout");
  }
  // Never publish into a SQLite sidecar name, including an absent sidecar
  // belonging to the live source, or alongside abandoned destination sidecars.
  const sidecars=["-journal","-wal","-shm"];
  if(sidecars.some(suffix=>target.endsWith(suffix)))throw Error("Backup target cannot be a SQLite sidecar");
  privateFile(source);
  for(const suffix of sidecars)privateFile(source+suffix,{optional:true});
  requireAbsent(target);
  for(const suffix of sidecars)requireAbsent(target+suffix);
  // Stage in the destination directory so the final hard link is atomic and
  // refuses an existing destination even if a second process races us.
  const dir=mkdtempSync(join(dirname(target),".mbbs-profile-backup-"));
  const temp=join(dir,"snapshot.sqlite");
  let from,to;
  try{
    closeSync(openSync(temp,"wx",0o600));
    from=new DatabaseSync(source,{readOnly:true});
    checkSchema(from);
    await backup(from,temp);
    from.close();from=null;
    to=new DatabaseSync(temp);
    checkSchema(to);checkIntegrity(to);
    // Do not restore old bearer-cookie hashes or active reading leases.
    to.exec("PRAGMA secure_delete=ON; DELETE FROM devices; VACUUM;");
    checkIntegrity(to);
    to.close();to=null;
    privateFile(temp);
    flush(temp);
    linkSync(temp,target);
    // The final directory entry must not replace any existing snapshot.
    flush(dirname(target));
  }finally{
    if(to)to.close();
    if(from)from.close();
    rmSync(dir,{recursive:true,force:true});
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  process.umask(0o077);
  const args=process.argv.slice(2);
  if(args.length!==2){
    console.error("Usage: node gateway/profile-backup.mjs <absolute-private-session-db> <new-absolute-private-backup-file>");
    process.exitCode=1;
  }else{
    try{
      await backupProfiles(...args);
      console.log("Private profile snapshot created. No active reader sessions included.");
    }catch{
      console.error("Backup failed. Check private paths, database schema, integrity and available storage.");
      process.exitCode=1;
    }
  }
}

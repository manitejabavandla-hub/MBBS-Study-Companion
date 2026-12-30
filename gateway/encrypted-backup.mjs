// Offline operator tool. Passphrase from a protected pipe, never CLI args or logs.
// Use an encrypted volume for scratch files. Restore only into a NEW database.
import {createCipheriv,createDecipheriv,randomBytes,scryptSync} from 'node:crypto';
import {readFileSync,writeFileSync,statSync,closeSync,fsyncSync,linkSync,mkdtempSync,openSync,realpathSync,rmSync} from 'node:fs';
import {dirname,join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {backupProfiles} from './profile-backup.mjs';
import {privateFile,pathInPrivateDirectory} from './production-config.mjs';

export async function encryptedSnapshot(mode,input,output,secret){
  if(!['backup','restore'].includes(mode)||!Buffer.isBuffer(secret)||secret.length<24||secret.length>1024||
      secret.includes(0)||secret.includes(10)||secret.includes(13))throw Error('Invalid backup parameters');
  const source=pathInPrivateDirectory(input),target=pathInPrivateDirectory(output);
  privateFile(source);
  const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)))+sep;
  if(source.startsWith(root)||target.startsWith(root)||/-(wal|shm|journal)$/.test(target))throw Error('Unsafe backup path');
  const temp=mkdtempSync(join(dirname(target),'.private-snapshot-'));
  const db=join(temp,'clean.sqlite'),archive=join(temp,'sealed.enc');
  try{
    const writing=mode==='backup';
    if(writing)await backupProfiles(source,db);
    // Bound memory for this small pilot. Never fall back to plaintext on failure.
    const inputFile=writing?db:source;
    if(statSync(inputFile).size>64*1024*1024+(writing?0:52))throw Error('Archive size limit');
    const data=readFileSync(inputFile);
    const format=Buffer.from('MBBSBA01');
    if(!writing&&(data.length<52||!data.subarray(0,8).equals(format)))throw Error('Unknown backup');
    const header=writing?Buffer.concat([format,randomBytes(16),randomBytes(12)]):data.subarray(0,36);
    const key=scryptSync(secret,header.subarray(8,24),32,{N:131072,r:8,p:1,maxmem:256*1024*1024});
    try{
      const cipher=(writing?createCipheriv:createDecipheriv)('aes-256-gcm',key,header.subarray(24),{authTagLength:16});
      cipher.setAAD(header);
      if(!writing)cipher.setAuthTag(data.subarray(-16));
      const result=Buffer.concat([cipher.update(writing?data:data.subarray(36,-16)),cipher.final()]);
      try{
        writeFileSync(writing?archive:db,writing?Buffer.concat([header,result,cipher.getAuthTag()]):result,
          {flag:'wx',mode:0o600,flush:true});
      }finally{result.fill(0)}
    }finally{key.fill(0);data.fill(0)}
    if(writing){
      privateFile(archive);
      const fd=openSync(archive,'r');
      try{fsyncSync(fd)}finally{closeSync(fd)}
      linkSync(archive,target);
      const dir=openSync(dirname(target),'r');
      try{fsyncSync(dir)}finally{closeSync(dir)}
    }else{
      // Re-run integrity, schema, non-overwrite and session stripping checks.
      await backupProfiles(db,target);
    }
  }finally{rmSync(temp,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  process.umask(0o077);
  let secret;
  try{
    if(process.stdin.isTTY||process.argv.length!==5)throw Error();
    const chunks=[];let size=0;
    for await(const chunk of process.stdin){
      size+=chunk.length;if(size>1025)throw Error();
      chunks.push(chunk);
    }
    secret=Buffer.concat(chunks);
    for(const chunk of chunks)chunk.fill(0);
    if(secret.at(-1)===10)secret=secret.subarray(0,-1);
    await encryptedSnapshot(process.argv[2],process.argv[3],process.argv[4],secret);
  }catch{console.error('Private snapshot operation failed. Check mode, paths and protected input.');process.exitCode=1}
  finally{secret?.fill(0)}
}

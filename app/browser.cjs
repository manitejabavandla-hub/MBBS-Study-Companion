// Run after building, with the loopback Firebase Auth emulator running.
const {spawnSync}=require('node:child_process');
const result=spawnSync('python',[__dirname+'/login-browser.py'],{stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;

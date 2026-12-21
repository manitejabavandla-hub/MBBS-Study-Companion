// Build a static, public preview without publishing the sandbox or tests.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(__dirname, '.preview-dist');
const shell = ['index.html','app.css','app.js','sw.js','manifest.webmanifest','icon.svg','180.png','192.png','512.png'].map(name => 'app/'+name);
const notes = ['index','theory','nutrition','misc','wounds','infections','ulcer','arteries','veins','lymph','skin','burns','neoplasms','surgery'].map(name => name+'.html');
const paper2 = ['index','thyroid','parathyroid','breast','uppergi','intestine','obstruction','appendix','rectum'].map(name => 'paper2/'+name+'.html');
const files = [...shell,...notes,...paper2];
if (process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'web-app') {
  throw new Error('Preview deployment is restricted to web-app');
}
// Validate every source before replacing the generated output.
for (const file of files) {
  if (!fs.lstatSync(path.join(root,file)).isFile()) throw new Error('Not a regular file: '+file);
}
fs.rmSync(output,{recursive:true,force:true});
for (const file of files) {
  const target = path.join(output,file);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(root,file),target);
}
console.log('Public preview: '+files.length+' files. Open /app/.');

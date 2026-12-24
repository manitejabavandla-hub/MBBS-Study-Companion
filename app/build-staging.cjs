// Standalone synthetic build. Never read private notes, preview assets or production configuration.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const digest=v=>createHash('sha256').update(v).digest('hex');
function build(){
  const out=path.join(__dirname,'.synthetic'),assets=path.join(out,'public','app');
  fs.rmSync(out,{recursive:true,force:true});
  fs.mkdirSync(assets,{recursive:true});
  const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
  for(const name of ['180.png','192.png','512.png','icon.svg','sw.js','manifest.webmanifest'])
    fs.copyFileSync(path.join(__dirname,name),path.join(assets,name));
  fs.copyFileSync(path.join(__dirname,'_headers'),path.join(out,'public','_headers'));
  fs.writeFileSync(path.join(out,'public','index.html'),'<a href="/app/">Open synthetic staging</a>');
  let index=read('index.html').replace('id="account-delete"','id="account-delete" hidden disabled').replace('id="account-edit"','id="account-edit" inert').replace('<body>','<body><p>Private staging · synthetic data only · use a dedicated test account</p>');
  if(!index.includes('Private staging'))throw Error('Missing staging label');
  for(const name of ['account.js','workspace.js','app.js','offline.js','notes.js','app.css']){
    const body=read(name).replace(/^@font-face.*$/m,'');
    const hashed=name.replace('.','-'+digest(body).slice(0,16)+'.');
    const integrity=createHash('sha384').update(body).digest('base64');
    fs.writeFileSync(path.join(assets,hashed),body);
    index=index.replace('"'+name+'"','"'+hashed+'" integrity="sha384-'+integrity+'"');
  }
  fs.writeFileSync(path.join(assets,'index.html'),index);
  const apiKey=read('account.js').match(/apiKey: "([A-Za-z0-9_-]+)"/)[1];
  const pages={},chapters=[];
  for(const paper of [1,2]){
    const id='demo'+paper,groups=[];
    for(const [type,marks] of [['LAQ',10],['SAQ',5],['VSAQ',2]]){
      const key='surgery/'+paper+'/'+id+'/'+type;
      const questions=[1,2].map(order=>({id:type+order,uid:id+'-'+type+order,type,marks,order,label:type+' '+order,
        title:'Practice workspace '+paper+' · '+type+' '+order,stars:0,legacy:null,
        answer:'<p>Use this synthetic page to test bookmarking and handwriting.</p>'.repeat(12)}));
      const body=JSON.stringify({key,questions,references:'<p>Demonstration only</p>'});
      const sha256=digest(body),asset='pages/demo-'+sha256.slice(0,16)+'.json';
      pages[asset]=body;
      groups.push({type,marks,count:2,asset,sha256,ids:questions.map(q=>q.uid),anchors:questions.map(q=>q.id),titles:questions.map(q=>q.title),legacy:[]});
    }
    chapters.push({id,paper,number:1,title:'Demo chapter '+paper,groups});
  }
  const pack={apiKey,catalog:{subject:'General Surgery',ref:'synthetic',chapters},pages};
  fs.writeFileSync(path.join(out,'fixture.json'),JSON.stringify(pack));
  return pack;
}
if(require.main===module)build();
module.exports=build;

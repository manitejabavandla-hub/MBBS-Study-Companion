// Release the exact published notes snapshot that was built and tested.
// The public reader remains separate from the private Firebase development branch.
const release=require('./notes-release.json');
const check=(ok,message)=>{if(!ok)throw Error('Notes release: '+message)};
function selectSource(env){
  check(/^[a-f0-9]{40}$/.test(release.ref),'invalid source pin');
  const hosted=Boolean(env.WORKERS_CI_BRANCH||env.CF_PAGES_BRANCH);
  if(hosted){
    check(!env.NOTES_ROOT,'local sources are not permitted on the hosted builder');
    check(!env.NOTES_REF||env.NOTES_REF===release.ref,'hosted source override differs from tested release');
  }
  return {local:env.NOTES_ROOT,ref:env.NOTES_REF||(env.NOTES_ROOT?undefined:release.ref)};
}
function verifyRelease(input,catalog,expected=release){
  check(input.ref===expected.ref&&catalog.ref===expected.ref,'wrong source revision');
  for(const paper of [1,2]){
    const chapters=catalog.chapters.filter(c=>c.paper===paper);
    check(chapters.length===expected.papers[paper].chapters,'incomplete Paper '+paper+' chapter inventory');
    check(chapters.reduce((n,c)=>n+c.groups.reduce((m,g)=>m+g.count,0),0)===expected.papers[paper].entries,'incomplete Paper '+paper+' entry inventory');
  }
  check(input.entRef===expected.entRef&&catalog.entRef===expected.entRef,'wrong ENT source revision');
  check(input.ophRef===expected.ophRef&&catalog.ophRef===expected.ophRef,'wrong Ophthalmology source revision');
  const oph=catalog.chapters.filter(c=>c.paper==='oph').map(c=>[c.id,...c.groups.flatMap(g=>g.ids)]);
  check(JSON.stringify(oph)===JSON.stringify(expected.oph||[]),'unexpected Ophthalmology inventory');
  const ent=catalog.chapters.filter(c=>c.paper==='ent');
  const inventory=ent.map(c=>[c.id,...c.groups.flatMap(g=>g.ids)]);
  check(JSON.stringify(inventory)===JSON.stringify(expected.ent||[]),'unreviewed ENT inventory');
  const chapters=catalog.chapters.filter(c=>c.paper===2);
  // Every published index link must resolve to the real native question anchor.
  // Reused links must not produce extra copied answers or new storage IDs.
  const links=[...input.directory.matchAll(/href="(?:\.\/)?([\w-]+\.html)#([\w-]+)"/g)].map(m=>'paper2/'+m[1]+'#'+m[2]);
  const targets=new Set(chapters.flatMap(c=>c.groups.flatMap(g=>g.anchors.map(id=>c.file+'#'+id))));
  check(links.length===expected.papers[2].indexLinks,'missing Paper II index links');
  check(new Set(links).size===expected.papers[2].distinctTargets,'changed Paper II index destinations');
  for(const target of links)check(targets.has(target),'unresolved Paper II target '+target);
  const indexChapters=[...new Set([...input.directory.matchAll(/href="(?:\.\/)?([\w-]+\.html)"/g)].map(m=>'paper2/'+m[1]).filter(f=>f!=='paper2/index.html'))];
  check(JSON.stringify(indexChapters)===JSON.stringify(chapters.map(c=>c.file)),'Paper II order differs from published index');
}
module.exports={release,selectSource,verifyRelease};

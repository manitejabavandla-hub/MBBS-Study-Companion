import assert from "node:assert/strict";
import {normalizeBackup,nextBackup} from "../staging/backup.js";
import {paperRoutes} from "../gateway/routes.mjs";
export function runChecks(assert, normalizeBackup, nextBackup, paperRoutes) {
  const id="01234567-89ab-cdef-0123-456789abcdef";
  const mark={id,version:id,start:0,quote:"test passage",left:"",right:"",style:"yellow",body:"<b>literal</b>",lines:[[1,2,3,4]]};
  const sample={format:"mbbs-annotations-v1",entries:[{uid:"p1-ch1-q1",marks:[mark]}]};
  const clone=()=>JSON.parse(JSON.stringify(sample));
  const checks=[];
  const check=(name,fn)=>{fn();checks.push(name)};
  check("round trip preserves ink and literal notes",()=>{const b=normalizeBackup(sample);assert.equal(b.count,1);assert.deepEqual(JSON.parse(b.payload),sample)});
  check("unknown fields are stripped",()=>{const b=clone();b.entries[0].marks[0].email="private";assert.ok(!normalizeBackup(b).payload.includes("private"))});
  check("reject malformed or oversized input",()=>{for(const patch of [{quote:""},{start:-1},{lines:[[1]]},{lines:[[1,"2"]]},{style:"other"},{body:"a".repeat(2401)},{version:"bad"}]){const b=clone();Object.assign(b.entries[0].marks[0],patch);assert.throws(()=>normalizeBackup(b))}const b=clone();b.entries=Array.from({length:100},(_,i)=>({uid:"q-"+i,marks:[{...mark,body:"a".repeat(2400)}]}));assert.throws(()=>normalizeBackup(b))});
  check("duplicate marks and questions rejected",()=>{let b=clone();b.entries.push(b.entries[0]);assert.throws(()=>normalizeBackup(b));b=clone();b.entries[0].marks.push(mark);assert.throws(()=>normalizeBackup(b))});
  check("cloud version increases without accepting malformed state",()=>{assert.equal(nextBackup(sample,null).version,1);assert.equal(nextBackup(sample,{version:3}).version,4);for(const version of [-1,0,1.5,2147483647,"3"])assert.throws(()=>nextBackup(sample,{version}))});
  check("new chapters discovered in order, duplicate links deduplicated",()=>{assert.deepEqual(paperRoutes('<a href="a.html#q">A</a><a href="a.html">A</a><a href="new.html">New</a>',["index.html","new.html","a.html"]),["paper2/index","paper2/a","paper2/new"])});
  check("missing, unlisted, malformed or traversal-only routes fail closed",()=>{for(const [index,files] of [['<a href="a.html">',["index.html","b.html"]],['<a href="a.html">',["index.html","a.html","b.html"]],['<a href="../a.html">',["index.html","a.html"]],['<a href="a.html">',["a.html"]],['<a href="a.html">',["index.html","a.html","X.html"]]])assert.throws(()=>paperRoutes(index,files))});
  return checks;
}
console.log(runChecks(assert,normalizeBackup,nextBackup,paperRoutes).join("\n"));

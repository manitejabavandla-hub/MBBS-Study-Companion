import test from "node:test";
import assert from "node:assert/strict";
import {reviewRelease} from "./release-review.mjs";
export function runReviewChecks(assert,reviewRelease){
  const ref="a".repeat(40),fingerprint="b".repeat(64);
  const chapter={key:"surgery/1/ch1",fingerprint},inventory={sourceRef:ref,chapters:[chapter]};
  const approval={status:"approved",evidence:"private-review-record-1",reviewer:"reviewer-1"};
  const row={...chapter,checks:Object.fromEntries(["answers","illustrations","questionBank","otherAssets","clinicalReview"].map(k=>[k,{...approval}]))};
  const record={sourceRef:ref,chapters:[row]},checks=[];
  const check=(name,fn)=>{fn();checks.push(name)};
  check("complete matching record passes",()=>assert.equal(reviewRelease(inventory,record).ready,true));
  check("no record or wrong source revision blocks",()=>{assert.equal(reviewRelease(inventory,null).ready,false);assert.equal(reviewRelease(inventory,{...record,sourceRef:"c".repeat(40)}).ready,false)});
  check("changed content invalidates review",()=>assert.equal(reviewRelease({...inventory,chapters:[{...chapter,fingerprint:"d".repeat(64)}]},record).ready,false));
  check("new chapters require review",()=>assert.equal(reviewRelease({...inventory,chapters:[chapter,{key:"surgery/1/ch2",fingerprint}]},record).ready,false));
  check("every review category needs explicit reviewer and evidence",()=>{for(const category of Object.keys(row.checks))for(const patch of [{status:"pending"},{evidence:" "},{reviewer:""}])assert.equal(reviewRelease(inventory,{...record,chapters:[{...row,checks:{...row.checks,[category]:{...approval,...patch}}}]}).ready,false)});
  check("duplicates and unknown reviews rejected",()=>{assert.equal(reviewRelease(inventory,{...record,chapters:[row,row]}).ready,false);assert.equal(reviewRelease(inventory,{...record,chapters:[row,{...row,key:"surgery/1/unknown"}]}).ready,false)});
  check("invalid inventories fail closed",()=>{assert.throws(()=>reviewRelease({...inventory,chapters:[chapter,chapter]},record));assert.throws(()=>reviewRelease({...inventory,sourceRef:"main"},record));assert.throws(()=>reviewRelease({...inventory,chapters:[{...chapter,fingerprint:"bad"}]},record))});
  check("private evidence omitted",()=>assert.ok(!JSON.stringify(reviewRelease(inventory,record)).includes(approval.evidence)));
  return checks;
}
test("commercial release review record",()=>runReviewChecks(assert,reviewRelease));

test("new review worksheets cannot authorize anything or reuse evidence",async()=>{
  const {pendingReview}=await import("./release-review.mjs");
  const inventory={sourceRef:"a".repeat(40),chapters:["ent/1/ch1","ent/1/ch2"].map(key=>({key,fingerprint:"b".repeat(64)}))};
  const sheet=pendingReview(inventory);
  assert.deepEqual(sheet.beta.invites,[]);
  assert.deepEqual(sheet.beta.preview,{});
  assert.equal(sheet.beta.checks.privacy.status,"pending");
  sheet.chapters[0].checks.answers.status="approved";
  assert.equal(sheet.chapters[1].checks.answers.status,"pending");
  assert.equal(reviewRelease(inventory,sheet).blockers.length,10);
});

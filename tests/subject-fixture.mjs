// Only used in an isolated, disposable loopback reader.
import {mkdtempSync,cpSync,writeFileSync,rmSync} from "node:fs";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {loadNative} from "../gateway/native.mjs";
import assert from "node:assert/strict";

export function fixture(root){
  const temp=mkdtempSync(join(tmpdir(),"mbbs-subjects-"));
  try{
    const base=loadNative(root);
    cpSync(root,temp,{recursive:true});
    const chapters=["ent","ophthalmology"].map((slug,i)=>{
      const uid=slug+"-demo-1",paper=i+1;
      const body=JSON.stringify({key:slug+"/"+paper+"/ch1/LAQ",questions:[{
        id:"L1",uid,title:slug+" example",label:"Example",type:"LAQ",stars:[],
        answer:"<article><p>Practice only</p></article>"
      }],references:"<p>Test fixture</p>"});
      const sha256=createHash("sha256").update(body).digest("hex");
      const asset="pages/"+slug+"-demo-"+sha256.slice(0,16)+".json";
      writeFileSync(join(temp,asset),body,{flag:"wx"});
      return {id:"ch1",subjectId:slug,number:"01",paper,title:slug+" practice",file:"subjects/"+slug+"/demo.html",
        groups:[{type:"LAQ",asset,sha256,marks:"10",count:1,ids:[uid],anchors:["L1"],legacy:[sha256.slice(-16)]}]};
    });
    writeFileSync(join(temp,"subjects.json"),JSON.stringify({format:"mbbs-subjects-v1",ref:base.releaseInventory.sourceRef,chapters}),{flag:"wx"});
    const combined=loadNative(temp);
    assert.equal(combined.has("/app/subjects.json"),false);
    assert.deepEqual(combined.releaseInventory.chapters.slice(0,-2),base.releaseInventory.chapters);
    assert.deepEqual(combined.chapterKeys.slice(-2),["ent/1/ch1","ophthalmology/2/ch1"]);
    return combined;
  }finally{rmSync(temp,{recursive:true,force:true})}
}

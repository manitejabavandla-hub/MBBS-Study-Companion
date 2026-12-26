import test from 'node:test';
import assert from 'node:assert/strict';
import {sessions,lifetime} from './sessions.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('250 independent accounts: two registered slots, one active browser, safe transfer and expiry',()=>{
  let now=1800000000;
  const db=sessions(':memory:',()=>now);
  try {
    const students=Array.from({length:250},(_,i)=>({uid:'test-'+i,auth_time:now}));
    const slots=students.map(student=>{
      const first=db.open('',student),second=db.open('',student),third=db.open('',student);
      assert.equal(first.status,204);assert.equal(second.status,409);assert.equal(third.status,403);
      assert.equal(db.active(first.token).uid,student.uid);assert.equal(db.active(second.token),undefined);
      return {first,second,student};
    });
    now+=25;
    for(const {first,second} of slots){assert.equal(db.renew(first.token),true);assert.equal(db.renew(second.token),false);}
    for(const {first,second,student} of slots){
      db.stop(first.token);const move=db.open(second.token,student);assert.equal(move.status,204);
      assert.equal(db.active(first.token),undefined);assert.equal(db.active(second.token),undefined);
      assert.equal(db.active(move.token).uid,student.uid);db.logout(move.token);
    }
    now+=lifetime;
    for(const student of students)assert.equal(db.open('',student).status,204);
  }finally{db.close();}
});

test('persistent SQLite restart retains slots and active lease, reset is account-scoped',()=>{
  const dir=mkdtempSync(join(tmpdir(),'mbbs-lease-'));
  let now=1800000000;
  const path=join(dir,'sessions.sqlite');
  let db=sessions(path,()=>now);
  try {
    const student={uid:'first',auth_time:now},other={uid:'second',auth_time:now};
    const first=db.open('',student),second=db.open('',student),unrelated=db.open('',other);
    db.close();db=sessions(path,()=>now);
    assert.equal(db.open('',student).status,403);assert.equal(db.active(first.token).uid,'first');
    now+=60;assert.equal(db.active(first.token),undefined);
    const move=db.open(second.token,student);assert.equal(move.status,204);
    db.clear(student.uid);assert.equal(db.active(move.token),undefined);
    // Other account remains registered even though its active lease expired.
    assert.equal(db.open(unrelated.token,other).status,204);
  }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});

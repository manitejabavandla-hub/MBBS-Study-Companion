import test from "node:test";
import assert from "node:assert/strict";
import {testSubscriptions} from "./test-subscriptions.mjs";
import {createAccessPolicy,previewChapters} from "./chapter-access.mjs";
test("synthetic subscription binding, replay, ordering and expiry",()=>{
  const db=testSubscriptions(":memory:");
  try{
    const now=1800000000000;
    const policy=createAccessPolicy([...previewChapters.surgery,"surgery/1/ch6"]);
    const decide=(uid,time=now)=>policy.decide("surgery/1/ch6",{uid,verified:true,activeReader:true,entitlement:db.lookup(uid)},time);
    db.bind("contract","student","all");
    db.bind("contract","student","all");
    assert.throws(()=>db.bind("contract","other","all"));
    assert.throws(()=>db.bind("different","student","all"));
    assert.equal(decide("student"),"locked");
    const first={eventId:"event1",contract:"contract",seq:1,status:"active",validUntil:now+10000};
    assert.throws(()=>db.apply({...first,contract:"missing"}));
    assert.equal(db.apply(first),"applied");
    assert.equal(db.apply(first),"duplicate");
    assert.throws(()=>db.apply({...first,validUntil:now+20000}));
    assert.equal(decide("student"),"premium");
    assert.equal(decide("other"),"locked");
    assert.equal(decide("student",now+10000),"locked");
    const refund={...first,eventId:"event3",seq:3,status:"refunded"};
    assert.equal(db.apply(refund),"applied");
    assert.equal(decide("student"),"locked");
    assert.equal(db.apply({...first,eventId:"event2",seq:2}),"stale");
    assert.equal(decide("student"),"locked");
    assert.throws(()=>db.apply({...first,eventId:"collision",seq:3}));
    assert.equal(db.apply({...first,eventId:"event4",seq:4,validUntil:now+50000}),"applied");
    assert.equal(decide("student"),"premium");
  }finally{db.close()}
});

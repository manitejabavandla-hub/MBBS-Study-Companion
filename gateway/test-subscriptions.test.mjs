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

import {receiveFixture} from './sandbox-payment.mjs';
import {createHmac,randomBytes} from 'node:crypto';
test('sandbox checks exact bytes, fresh event, independent order and capture, replay and refund',async t=>{
  const ledger=testSubscriptions(':memory:'),secret=randomBytes(32),now=1800000000000;
  t.after(()=>ledger.close());
  ledger.bind('test_order','student','surgery');
  const order={mode:'sandbox',id:'test_order',currency:'INR',amount:100,until:now+86400000};
  const paid={mode:'sandbox',id:'test_pay',order:order.id,currency:'INR',amount:100,state:'captured',refunded:0};
  const event={mode:'sandbox',kind:'capture',order:order.id,payment:paid.id,at:now};
  const raw=Buffer.from(JSON.stringify(event));
  const sign=body=>createHmac('sha256',secret).update(body).digest('hex');
  const args={ledger,secret,now,orderFor:async()=>order,paymentFor:async()=>paid};
  const deliver=(changes={})=>receiveFixture(raw,sign(raw),{...args,...changes});
  await assert.rejects(receiveFixture(Buffer.concat([raw,Buffer.from(' ')]),sign(raw),args));
  await assert.rejects(deliver({now:now+300001}));
  for(const change of [{mode:'live'},{state:'authorized'},{amount:1},{refunded:1},{currency:'USD'},{order:'test_else'}])
    await assert.rejects(deliver({paymentFor:async()=>({...paid,...change})}));
  assert.equal(await deliver(),'applied');
  assert.equal(await deliver(),'duplicate');
  ledger.apply({eventId:'test_refund',contract:order.id,seq:2,status:'refunded',validUntil:0});
  assert.equal(await deliver(),'duplicate');
  assert.equal(ledger.lookup('student').status,'refunded');
});

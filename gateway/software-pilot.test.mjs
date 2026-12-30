import test from 'node:test';
import assert from 'node:assert/strict';
import {testSubscriptions} from './test-subscriptions.mjs';
import {softwarePilot} from './software-pilot.mjs';
test('software sandbox stays separate from medical content and browser flags',()=>{
  const ledger=testSubscriptions(':memory:');
  const who={uid:'test_one',verified:true,activeReader:true,premium:true};
  const deny={extendedTrends:false,customPalettes:false};
  const decide=(overrides={},now=100)=>softwarePilot({...who,...overrides},ledger,now);
  try{
    assert.deepEqual(decide(),deny);
    ledger.bind('test_order',who.uid,'software-pilot');
    const event={eventId:'test_payment',contract:'test_order',seq:1,status:'active',validUntil:200};
    ledger.apply(event);
    assert.deepEqual(decide(),{extendedTrends:true,customPalettes:true});
    assert.deepEqual(decide({uid:'test_other'}),deny);
    assert.deepEqual(decide({activeReader:false}),deny);
    assert.deepEqual(decide({},200),deny);
    ledger.apply({...event,eventId:'test_refund',seq:2,status:'refunded'});
    assert.deepEqual(decide(),deny);
  }finally{ledger.close()}
});

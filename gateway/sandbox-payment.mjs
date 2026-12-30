// Synthetic webhook boundary, no HTTP endpoint, live provider or real payments.
// Independent lookups belong to the trusted test harness and never use client URLs.
import {createHmac,timingSafeEqual} from 'node:crypto';
export async function receiveFixture(raw,signature,{secret,orderFor,paymentFor,ledger,now}){
  const deny=()=>{throw Error('Unverified sandbox payment')};
  if(!Buffer.isBuffer(raw)||raw.length>16384||!Buffer.isBuffer(secret)||secret.length<32||
     typeof signature!=='string'||!/^[0-9a-f]{64}$/.test(signature))deny();
  const expected=createHmac('sha256',secret).update(raw).digest();
  if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))deny();
  let event;
  try{event=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(raw))}catch{deny()}
  const id=x=>typeof x==='string'&&/^test_[a-zA-Z0-9_-]{1,80}$/.test(x);
  if(event?.mode!=='sandbox'||event.kind!=='capture'||!id(event.payment)||!id(event.order)||
    !Number.isSafeInteger(now)||!Number.isSafeInteger(event.at)||Math.abs(now-event.at)>300000)deny();
  const order=await orderFor(event.order);
  if(order?.id!==event.order||order.mode!=='sandbox'||order.currency!=='INR'||
    !Number.isSafeInteger(order.amount)||order.amount<1||!Number.isSafeInteger(order.until)||order.until<=now)deny();
  const paid=await paymentFor(event.payment);
  if(paid?.mode!=='sandbox'||paid.id!==event.payment||paid.order!==order.id||
    paid.state!=='captured'||paid.refunded!==0||paid.currency!==order.currency||paid.amount!==order.amount)deny();
  // One server-bound order per synthetic contract. Payment ID deduplicates
  // deliveries. Sequence 1 cannot override subsequent revocation/refund.
  return ledger.apply({eventId:paid.id,contract:order.id,seq:1,status:'active',validUntil:order.until});
}

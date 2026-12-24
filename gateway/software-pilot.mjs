// Synthetic software-only evaluation. No HTTP handler, checkout, price or content grant.
// The trusted caller supplies a verified identity and a server-owned test ledger.
export function softwarePilot(identity,ledger,now){
  const denied={extendedTrends:false,customPalettes:false};
  if(!identity?.verified||identity.verified!==true||identity.activeReader!==true||
     typeof identity.uid!=='string'||!identity.uid.startsWith('test_')||!Number.isSafeInteger(now))return denied;
  const row=ledger.lookup(identity.uid);
  if(!row||row.uid!==identity.uid||row.scope!=='software-pilot'||row.status!=='active'||
    !Number.isSafeInteger(row.validUntil)||row.validUntil<=now)return denied;
  return {extendedTrends:true,customPalettes:true};
}

// A rating is one review, including a ten-minute retry. Per-installation day
// counters can be merged repeatedly without adding a paired device twice.
const activityKey=/^\d{1,7}:[a-f0-9-]{36}$/;
function validCount(key,count){
  return activityKey.test(key)&&Number.isSafeInteger(count)&&count>0&&count<=100000;
}
const activity=Object.fromEntries(Object.entries(records('activity')).filter(([k,v])=>validCount(k,v)));
let installation=read('installation');
function logReview(now){
  if(!installation||!activityKey.test('0:'+installation)){
    installation=crypto.randomUUID();
    write('installation',installation);
  }
  const key=dayOf(now)+':'+installation;
  combineActivity(records('activity'));
  activity[key]=(activity[key]||0)+1;
  write('activity',JSON.stringify(activity));
}
function combineActivity(other){
  for(const [key,value] of Object.entries(other)){
    if(validCount(key,value))activity[key]=Math.max(activity[key]||0,value);
  }
}
function activitySummary(now){
  const today=dayOf(now),counts=new Map();
  for(const [key,total] of Object.entries(activity)){
    const day=Number(key.split(':')[0]);
    counts.set(day,(counts.get(day)||0)+total);
  }
  const week=Array.from({length:7},(_,i)=>counts.get(today-6+i)||0);
  let streak=0;
  for(let i=counts.has(today)?today:today-1;counts.has(i);i--)streak++;
  return {today,count:week[6],streak,week,total:week.reduce((a,b)=>a+b,0)};
}

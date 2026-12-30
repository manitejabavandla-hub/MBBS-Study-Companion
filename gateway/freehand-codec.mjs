// Optional direct-page ink extension to the existing versioned profile.
// No medical answer HTML or unreviewed storage keys enter the profile.
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
const identifier=v=>typeof v==="string"&&/^[-\w]{1,240}$/.test(v);
const layout=v=>typeof v==="string"&&v.length<=400&&/^pages\/[a-zA-Z0-9-]+-[a-f0-9]{16}\.json\|[1-9]\d{0,5}\|[1-9]\d{0,5}\|\d+(?:\.\d+)?\|(?:standard|hand|fallback)\|\d{1,10}$/.test(v);
const color=v=>["blue","red","green","graphite","gold"].includes(v);
const check=ok=>{if(!ok)throw Error("Invalid page drawings")};
export function normalizeFreehand(entries){
  check(Array.isArray(entries)&&entries.length<=1000);
  const seen=new Set();
  return entries.map(entry=>{
    const {uid,records}=entry||{};
    check(identifier(uid)&&!seen.has(uid)&&Array.isArray(records)&&records.length<=30);
    seen.add(uid);
    const layouts=new Set(),ids=new Set();
    return {uid,records:records.map(record=>{
      const {layout:key,strokes}=record||{};
      check(layout(key)&&!layouts.has(key)&&Array.isArray(strokes)&&strokes.length<=500);
      layouts.add(key);
      return {layout:key,strokes:strokes.map(stroke=>{
        const {id,tool,color:ink,width,points}=stroke||{};
        check(uuid(id)&&!ids.has(id)&&ids.size<500&&["pen","highlight"].includes(tool)&&color(ink)&&Number.isInteger(width)&&
          (tool==="pen"?width>=1&&width<=12:width>=8&&width<=40)&&Array.isArray(points)&&points.length>=2&&
          points.length<=8000&&points.length%2===0&&points.every(p=>Number.isFinite(p)&&p>=0&&p<=200000));
        ids.add(id);
        return {id,tool,color:ink,width,points};
      })};
    }).filter(r=>r.strokes.length)};
  }).filter(e=>e.records.length).sort((a,b)=>a.uid.localeCompare(b.uid));
}

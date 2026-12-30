// Portable backup validation shared by the cloud transfer UI and tests.
// No HTML is evaluated; the reader's original backup format is preserved.
export const maxBackupBytes = 200000;
export function normalizeBackup(value) {
  const check = (condition) => { if (!condition) throw Error("Invalid annotation backup"); };
  const str = (v,n) => typeof v === "string" && v.length <= n;
  const uuid = v => typeof v === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
  check(value?.format === "mbbs-annotations-v1" && Array.isArray(value.entries));
  const seen = new Set();
  const entries = value.entries.map(entry => {
    const {uid,marks} = entry || {};
    check(typeof uid === "string" && /^[-\w]{1,240}$/.test(uid) && !seen.has(uid) && Array.isArray(marks));
    seen.add(uid);
    const ids = new Set();
    return {uid,marks:marks.map(mark => {
      const {id,version,start,quote,left,right,style,body,lines} = mark || {};
      check(uuid(id) && uuid(version) && !ids.has(id) && Number.isSafeInteger(start) && start >= 0 &&
        str(quote,4000) && quote.trim() && str(left,24) && str(right,24) &&
        ["under","yellow","noteOnly"].includes(style) && str(body,2400) &&
        Array.isArray(lines) && lines.every(line => Array.isArray(line) &&
          line.length >= 2 && line.length % 2 === 0 && line.every(Number.isSafeInteger)) &&
        (style !== "noteOnly" || body.trim() || lines.length));
      ids.add(id);
      return {id,version,start,quote,left,right,style,body,lines};
    })};
  });
  const payload = JSON.stringify({format:"mbbs-annotations-v1",entries});
  check(new TextEncoder().encode(payload).length <= maxBackupBytes);
  return {payload,count:entries.reduce((n,e)=>n+e.marks.length,0)};
}
export function nextBackup(value, remote) {
  const data = normalizeBackup(value);
  const current = remote?.version ?? 0;
  if (!Number.isSafeInteger(current) || current < 0 || current >= 2147483647 ||
      (remote && current === 0)) throw Error("Invalid cloud version");
  return {...data,version:current+1};
}

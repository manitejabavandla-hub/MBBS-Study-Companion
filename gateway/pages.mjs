import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { paperRoutes } from "./routes.mjs";

// An optional private, pinned medical checkout preserves the latest authors' files.
// The account shell and scripts always come from this development release.
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const index = read("index.html");
const start = index.indexOf('<section id="mbbs-account"');
const end = index.indexOf('</section><a class="surg"');
if (start < 0 || end < start || index.indexOf('<script>') < end) throw Error("Check home template");
export const landing = index.slice(0, end)
  .replace(/id="account-notice">[^<]+/, 'id="account-notice" data-host="private">Verify your email to open the online reader. Two registered browsers can share an account. Only one can read at a time.')
  + '</section><script type="module" src="/account.mjs"></script></html>';
// Store scheduling data and the student's own cards only. Fail the private build if
// the source format changes, so a later edit cannot silently persist supplied answers.
function replaceOnce(html, match, replacement) {
  if (html.split(match).length !== 2) throw Error("Check flashcard storage template");
  return html.replace(match, replacement);
}
// Native deployments do not need the legacy medical source tree at all.
export const notes = new Map();
export function loadLegacy() {
  if (notes.size) return;
  const contentRoot = process.env.NOTES_ROOT;
  if (contentRoot && !isAbsolute(contentRoot)) throw Error("NOTES_ROOT must be absolute");
  const readNote = path => contentRoot ? readFileSync(join(contentRoot,path),"utf8") : read(path);
  const listPaper = contentRoot ? readdirSync(join(contentRoot,"paper2")) : readdirSync(new URL("../paper2/",import.meta.url));
  const chapters = [
    "arteries", "bladder", "burns", "genitalia", "infections", "kidneys", "lymph", "misc",
    "neck", "neoplasms", "nutrition", "oral-cavity", "prostate", "salivary", "skin",
    "surgery", "swellings", "theory", "ulcer", "veins", "wounds",
    ...paperRoutes(readNote("paper2/index.html"),listPaper)
  ];
  let study = index.slice(0, start) + index.slice(end + "</section>".length)
    .replace('<script type="module" src="./account.mjs"></script>', '');
  study = replaceOnce(study, "if(saved)cards=JSON.parse(saved)", `
    if(saved){
      const progress=JSON.parse(saved);
      cards.forEach((card,i)=>{if(Number.isFinite(progress.due?.[i]))card.due=progress.due[i]});
      if(Array.isArray(progress.custom))cards.push(...progress.custom.filter(c=>
        c && typeof c.q==="string" && typeof c.a==="string" &&
        typeof c.s==="string" && Number.isFinite(c.due)));
    }`);
  study = replaceOnce(study, "JSON.stringify(cards)",
    "JSON.stringify({due:cards.slice(0,seed.length).map(c=>c.due),custom:cards.slice(seed.length)})");
  const guard = '<style>html:not([data-reading]) body{display:none!important}</style><script defer src="/reader.js"></script>';
  function protect(html) {
    const result = html.replace(/<title>/i, guard + "<title>")
      .replaceAll("https://manitejabavandla-hub.github.io/MBBS-Study-Companion/", "/")
      .replaceAll('href="./#cards"', 'href="/study.html#cards"')
      .replaceAll('href="./"', 'href="/study.html"');
    if (!result.includes(guard)) throw Error("Reader script missing");
    return result;
  }
  const loaded = new Map([["/study.html", protect(study)]]);
  for (const name of chapters) loaded.set("/" + name + ".html", protect(readNote(name + ".html")));
  for(const [path,html] of loaded) notes.set(path,html);
}
export const scripts = new Map([
  ["/account.mjs", read("account.mjs")],
  ["/reader.js", read("gateway/reader.js")]
]);

export function renderPage(page, uid) {
  const html = notes.get(page);
  if (page !== "/study.html" && page !== "/surgery.html") return html;
  // Namespace progress on shared browsers. This does not encrypt local user data.
  const suffix = createHash("sha256").update("mbbs-local-progress:" + uid).digest("hex");
  return html.replaceAll("mbbs-v1", "mbbs-v1-" + suffix)
    .replaceAll("mbbs-surgery-v2", "mbbs-surgery-v2-" + suffix);
}

import { readFileSync } from "node:fs";

const chapters = [
  "arteries", "bladder", "burns", "genitalia", "infections", "kidneys", "lymph", "misc",
  "neck", "neoplasms", "nutrition", "oral-cavity", "prostate", "salivary", "skin",
  "surgery", "swellings", "theory", "ulcer", "veins", "wounds",
  ...["appendix", "biliary", "boneinfection", "breast", "congenital", "fractures",
    "hernia", "index", "intestine", "liver", "lowerlimb", "miscellaneous", "nerves",
    "obstruction", "operative", "parathyroid", "peritoneum", "rectum", "spleen",
    "thyroid", "uppergi", "upperlimb"].map(name => "paper2/" + name)
];
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const index = read("index.html");
const start = index.indexOf('<section id="mbbs-account"');
const end = index.indexOf('</section><a class="surg"');
if (start < 0 || end < start || index.indexOf('<script>') < end) throw Error("Check home template");
export const landing = index.slice(0, end)
  .replace(/id="account-notice">[^<]+/, 'id="account-notice" data-host="private">Verify your email to open the online reader. Two registered browsers can share an account. Only one can read at a time.')
  + '</section><script type="module" src="/account.mjs"></script></html>';
const study = index.slice(0, start) + index.slice(end + "</section>".length)
  .replace('<script type="module" src="./account.mjs"></script>', '');
const guard = '<style>html:not([data-reading]) body{display:none!important}</style><script defer src="/reader.js"></script>';
function protect(html) {
  const result = html.replace(/<title>/i, guard + "<title>")
    .replaceAll("https://manitejabavandla-hub.github.io/MBBS-Study-Companion/", "/")
    .replaceAll('href="./#cards"', 'href="/study.html#cards"')
    .replaceAll('href="./"', 'href="/study.html"');
  if (!result.includes(guard)) throw Error("Reader script missing");
  return result;
}
export const notes = new Map([["/study.html", protect(study)]]);
for (const name of chapters) notes.set("/" + name + ".html", protect(read(name + ".html")));
export const scripts = new Map([
  ["/account.mjs", read("account.mjs")],
  ["/reader.js", read("gateway/reader.js")]
]);

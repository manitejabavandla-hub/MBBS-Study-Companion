# Historical shared urology — reachable main review

26 December 2026 IST. Read only: `kidneys.html`, `bladder.html`, `prostate.html`, `genitalia.html` are Paper I-owned shared destinations, in scope only because Paper II maps to them. Main refreshed at `0a9be01a2b89cf3d3d4e2062eb9459b0dc7aecf3`. Compared prior reviewed current-file Git blobs against current main tree: all four unchanged; all 33 dedicated Paper II HTML files and all 78 previously inventoried dedicated Paper II path-changing commit SHAs unchanged. [42 published bytes matched latest main](live-2026-12-26-1741.tsv) (not a render check). No history edited.

## Exact historical inventory and method

Queried GitHub REST commits collection at the immutable main SHA with each of the four file paths, `per_page=100`; each returned fewer than 100. Retrieved corresponding tree/actual file bytes from local Git objects, previously verified live files or GitHub at the immutable commit; all 15 file revisions independently matched Git blob SHA and byte count. The existing five local historical commits were supplemented with newer reachable revisions, not inferred from commit messages. [Revision inventory with SHA](shared-history-blobs.tsv), [body variants](shared-history-body-variants.tsv), [visual variants](shared-history-visual-variants.tsv), [summary](shared-history-summary.json). All recorded current and historical versions retained the same 33 stable answer IDs.

| Shared file | Distinct historical+current file revisions | Noncurrent body versions compared | Historical chart variant records reviewed |
|---|---:|---:|---:|
| Kidneys | 3 | 9 | 0 |
| Bladder | 5 | 10 | 2 |
| Prostate | 4 | 5 | 1 |
| Genitalia | 3 | 10 | 4 |
| Total | 15 | 34 | 7 |

Historical body keys = path, anchor, SHA-256 of whitespace-normalized answer text without small/source or figure/caption markup. Every older full-body difference was screened against its mapped pages, then the actual changed statements/order were manually compared to current versions and the book. Reuse of unchanged segments is based on normalized text equality to the already substantively compared answer, not inference from file-level hash alone. Seven asset records are exact DOM markup/ordinal candidates, of which two are *identical* to a current chart at a later position (inserted spread tree shifts order), five actual differing chart designs/contents. No noncurrent SVG variant: the older SVGs are a subset of the current seven, byte-identical markup at the same positions. No raster/image tag, media embed, PDF or data-image URL across all 15 complete HTML blobs (not just article bodies). Figures already compared to source for current markup; no new historical illustration to compare. No broader search of Paper I documents, unrelated files, forks, deleted/unreachable objects or non-main branches performed.

Screened 34/34 full historical bodies against SRB sixth edition mapped printed and PDF page numbers ([screen with locators](shared-history-text-screen.tsv)), PDF SHA256 `f8f0bf8cc593f9d7d998d986047c7bbda4b56973f38b729d9f829d9698505b6a`; +12 one-based PDF mapping directly seen in source folios, as in current shared reports. Zero 7+ normalized consecutive word candidates; five bodies had near matches (9 candidate segment/page locators including repeated versions; raw TSV controls counts). Fuzzy 2-gram screen is candidate triage, not proof of originality. All seven historical chart records were rendered privately from exact DOM nodes and displayed side-by-side with relevant source pages, comparing topology and labels and source context, not screenshots of historic browser CSS.

## Answer-level findings

Full identity and version hash recorded in the TSV; SHA prefixes here disambiguate.

### Kidneys — 9 body versions, no distinct older charts

- LAQ3 `9b5edd3c4fcd`, `ac0514f958a7`: printed 1005–1012 / PDF 1017–1024. Earlier urinalysis/antibiotic culture wording and selected flexible ureteroscopy option, earlier less-specific metabolic collection advice. Compare source calculus staging/clinical features/operative descriptions and older recurrence advice; successive versions add modern sepsis, lower-pole treatment and metabolic criteria rather than inherit source expression/order.
- LAQ4 `18eabd5edc41`: printed 986–988 and 1000–1004 / PDF 998–1000 and 1012–1016. Heading-only change; substantive diagnostic/repair material matches previously reviewed answer.
- SAQ1 `4b5798632bdd`, `aca8bc9789be`: printed 994–995 / PDF 1006–1007. Earlier ultrasound wording initially generic, then two age bands stated as bullets; current three-band tree extends familial diagnostic criteria. SRB cystic disease taxonomy/classic findings differ; criteria are modern external clinical facts. No copied source layout; KDIGO licence/provenance caveat remains.
- SAQ2 `7e36d73e83c1`: printed 993–994 / PDF 1005–1006. Earlier combined CT and functional scan line vs separate explicit findings; source horseshoe fusion and imaging concepts common, no distinctive copied text.
- SAQ5 `99328d44e74d`: printed 998–1000 / PDF 1010–1012. Earlier renal function context embedded with CT urography; current dosing/contrast rationale separated; conventional testing facts against source clinical and investigation section.
- SAQ6 `c6e414f204d4`: printed 1012–1013 / PDF 1024–1025. Earlier preoperative test cluster, now purpose-based individual tests. Does not reproduce book histology, staging or treatment layout.
- SAQ7 `e1067b852bdf`: printed 1013–1017 / PDF 1025–1029. Earlier three labs in one bullet and biopsy qualification; later explanation of clinical purposes. Shared factual concepts, different expression and selection from book tumour tables.

### Bladder — 10 body versions, 2 differing charts

- SAQ1 `56222a6bff79`: printed 1019–1021 / PDF 1031–1033. Earlier flow/renal assessment grouped, observation/infection/removal in fewer bullets; current purpose and treatment separation. Source aetiology/types and operations not reproduced.
- SAQ2 `170654cb5d47`, `937e6b1f3b4f`: printed 1023–1026 / PDF 1035–1038. Older low-risk intravesical recommendation less specific; newest adds timing and leak/bleeding caution, as well as modern perioperative agent option not in SRB. External EAU/FDA selection provenance remains; no substantial SRB expression.
- SAQ4A `326e31565142`, `7e6b8afb9c5d`: printed 1026–1027 / PDF 1038–1039. Prior shorter repair indications and incomplete active-fill protocol, now additions of exact clinical details. Conventional rupture types and anatomy rather than copied source description; older safety qualifications superseded.
- SAQ4B `4de5387585a0`, `f714996ab96f`: printed 1040–1042 / PDF 1052–1054. Earlier anatomy/endoscopy and male delay information less specific; newest separate female repair timing and test route. Not the source table arrangement.
- SAQ5 `38bfb8ba87b2`: printed 1042–1044 / PDF 1054–1056. Older urine/renal test line and procedure tree differ in qualifiers. Historical chart `fe9712733eff`: side-by-side p1043/PDF1055, modern indication-first three-branch logic vs book instrument photos and ordered procedural explanation. No copied visual expression; modern threshold and choice provenance remain.
- VSAQ3A `5f577d04d838`: printed 1029–1030 / PDF 1041–1042. Prior compressed imaging, observe/operate/complication selection, current distinct sections. Common clinical indications. No reproduction of detailed textbook classification/image.
- VSAQ6 `45cefe4e3e80`: printed 1044–1045 / PDF 1056–1057. Earlier tree `0eb059d7822f` combines two pairs of meatal sites; newer separates. Side-by-side p1044/PDF1056: standard anatomical categories arranged by distal/middle/proximal, not textbook five-item box or anatomical figure 26.129.

### Prostate — 5 body versions, 1 differing chart

- SAQ1B `0d2e762fcba0`, `59b25339b7cc`: printed 1033–1036 / PDF 1045–1048. Earlier no numeric IPSS tree and less segmented management; shared current diagnostic and clinical concepts with separately structured treatment. Source LUTS table uses two groupings; answer uses three symptom categories and later score bands. No copy of IPSS questions; AUA adaptation/attribution review remains.
- SAQ2 `602c816077a9`, `f15bb12d7e3c`: printed 1033–1036 / PDF 1045–1048. Earlier culture, preoperative checks, flow interpretation, drugs and surgery less explicit. Historical tree `04faf9e0ecab` compared visually with p1034/PDF1046 LUTS table and treatment text: size-first branch selection, unlike book; earlier lacked small-gland numerical cutoff. EAU guideline decision-selection rights remain.
- VSAQ3 `aaa285cbfd55`: printed 1032–1033, 1037–1038 / PDF 1044–1045, 1049–1050. Earlier qualitative finasteride effect on PSA; current specific magnitude/time. Shared general PSA physiology and observational fact, no distinctive expression.

### Genitalia — 10 body versions, 4 chart records (2 true differences, 2 shifts)

- LAQ8 `33b8ed4deffe`, `da9bec7ed3f5`: printed 1070–1074 / PDF 1082–1086. Near candidates p1071:s26 concern lymphatic drainage along gonadal vessels and distinction from skin drainage. Source includes detailed mediastinal anatomy, side-specific landing nodes and later spread; old three sentences summarize conventional local/lymphatic/distant routes, distinct arrangement and no extended extraction. Prior marker test and adjuvant wording less specific; current adds route tree and clarifies treatment. Chart `219a40b867c7` (marker tree) and `2a4c15f66e33` (stage-directed care) are identical to current ordinals 3 and 4 respectively. Historical `3bacd73409a3` is genuinely different, prior stage I wording. Side-by-side p1072–1073/PDF1084–1085: marker role tree vs book numerical serum-stage table; care tree vs torso staging art/old radiotherapy recommendation; no expressive reproduction of either. External modern guideline rights remain.
- SAQ1 `7364f608d8dc`: printed 1048–1049 / PDF 1060–1061. Earlier one combined investigation sentence vs separate urine culture/glucose rationale. Standard clinical facts.
- SAQ2B `4dd6df50c342`: printed 1051–1055 / PDF 1063–1067. Earlier generic topical option vs named drug, no copied source paragraph or cancer figure.
- SAQ4 `81fb2e5721a6`: printed 1057–1061 / PDF 1069–1073. Near p1057:s0 is conventional collection-of-fluid definition, not distinctive expression. Earlier infant observation and secondary causes grouped; current adds risk-oriented referral. Book contains broader sac taxonomy/operative photographs not reproduced.
- SAQ6 `2e8ad0a06bea`, `eefc0532737c`: printed 1063–1065 / PDF 1075–1077. Near p1063:s0 and p1063–64:s4 are common pampiniform venous anatomy and characteristic clinical sign, directly compared to source. Older adolescent threshold and serial exam less explicit, latest EAU-based interval qualifies selection; not source copying.
- SAQ7 `0f692551d606`: printed 1068–1070 / PDF 1080–1082. Historical flow `4a468419a248`: one linear short conventional sequence vs current two steps. Side-by-side p1069/PDF1081 torsion drawing and mechanism/treatment prose; no matching layout or tracing; ischemia pathway is standard biology.
- SAQ9 `921fd9c9138f`: printed 1056–1057 / PDF 1068–1069. Earlier broader labs/antimicrobial category and early surgery unchanged; later lab purposes and one example regimen. No book passage copied; external antimicrobial guidance rights open.
- SAQ10 `e907cc6daf0c`: printed 1074–1075 / PDF 1086–1087. Combined urine test line vs separated pathogen/urinary culture and STI testing. Conventional diagnostic facts and modern CDC selection; no reproduced book artwork/table.

## Rights and disposition

All 15 historical/current shared HTML blobs use exact same embedded Caveat static binary hash and normalized full OFL notice as dedicated Paper II font review. This extends notice evidence to the shared destinations, not app-level packaging or precise upstream binary origin. No distinct older font or non-font media candidate.

**Low apparent risk for examined SRB expression and historic chart designs; Requires further review overall.** No substantial exact or distinctively paraphrased SRB passage, textbook photo or traced illustration identified in the reviewed reachable shared file versions. The 34 noncurrent bodies and seven noncurrent positional chart records are now manually compared, including five truly differing charts. No newly identified historical high-concern replacement. Earlier safety qualifiers/prior medical detail should not be republished; existing content-specific guidance rights/proposals recorded in shared current chapter reports. User/other owner controls shared content and any correction publication. HAQ compiler permission, font/source provenance, restrictive supplementary guidance, app bundling/render and legal/commercial sign-off remain. No absolute clearance. No protected source text, screenshots or images committed.

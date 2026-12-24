# Surgery Paper II — copyright and originality audit

**Status: in progress.** Incremental reviews 24 December 2026 (IST). Dedicated audit-only branch; no changes to live answers, Paper I, global licence, navigation, application or history. This is not legal clearance, a plagiarism certificate or faculty sign-off.

## Snapshot and verified inventory

Reviewed main at `ee22459f613809544fcd1c1b967fc8fe381895a0`. [Main snapshot](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/tree/ee22459f613809544fcd1c1b967fc8fe381895a0/paper2) · [Live Paper II](https://manitejabavandla-hub.github.io/MBBS-Study-Companion/paper2/). Rechecked during the latest review: retrieved 38 live documents (32 chapters, index, three root pages and two staging files): HTTP 200 and byte-for-byte matches to snapshot, recorded in [live.tsv](live.tsv). This verifies publication of those documents, not all routes in the redesign or legal rights.

| Metric | Inventory | Manually reviewed against cited sources |
|---|---:|---:|
| Dedicated chapters | 32 | 10 current-body reviews |
| Question links | 367 | 142 distinct bodies |
| Distinct canonical answers | 363 | 142 |
| LAQ links | 18 | 10 |
| SAQ links | 336 | 130 |
| VSAQ links | 13 | 2 |
| SVG figures | 132 | 59 |
| Sequential flows | 214 | 104 |
| Branching classifications | 240 | 83 |
| HTML tables in answer articles | 0 | 0 |
| Raster images or other embeds in answer articles | 0 | 0 |

Category denotes stored question category; answer depth is tracked separately in inventory, including combined SAQ/VSAQ sections. Four cross-links reuse SAQs instead of duplicating them (rectum S8 and S13, lowerlimb S3B, metabolic S4). Canonical counts: 18 LAQs, 332 SAQs, 13 VSAQs. Zero exact normalized answer-body duplicates in the defined DOM comparison; one identical internal classification markup in hernia L1/S4A. This is not exhaustive conceptual similarity detection. Shared urology: [33 canonical Paper I destinations](shared-urology.tsv) mapping HAQs pp.11–12, additional to above, read-only and unverified for copyright. Coordinate any shared corrections with their owner. Eight AETCOM practice answers are included in the 363 (not official HAQs).

## Current findings and checkpoints

- [Chapter status](chapter-status.tsv) — one row per chapter, counts, source locators, flags and immutable source links.
- [Question/asset inventory](inventory.tsv) and [summary](inventory-summary.json): stable IDs, fragments, source page locators, canonical links and SHA-256 evidence.
- [01 Thyroid](01-thyroid.md) — 13 bodies, three figures, 17 charts; low apparent risk against reviewed textbook pages. Overall **Requires further review** (rights chain, HAQ and historical issues).
- [02 Parathyroid/adrenals](02-parathyroid.md) — six bodies, two figures, nine charts; low apparent risk against reviewed textbook pages. Overall **Requires further review** for the same reasons.
- [03 Breast](03-breast.md) — 21 bodies, seven figures, 25 charts; no substantial expressive SRB copying found. **Requires further review**: AJCC full staging scheme, ACR BI-RADS summary, ASCO selection criteria arrangement; [independent proposed framing](03-breast-proposals.md) staged for owner/faculty review only.
- [04 Upper GI](04-uppergi.md) — 30 bodies, 12 figures, 36 charts; two exact normalized candidates concern standard facts, one limited close factual arrangement in S12; full AJCC stage mapping and external guideline rights open. [Independent S12 proposal](04-uppergi-proposals.md) staged only. **Requires further review**.
- [05 Small and large intestine](05-intestine.md) — 11 bodies, five figures, 13 charts; source similarities involve conventional facts, no substantial expressive copying or apparent tracing identified. **Requires further review** for broader rights and historical issues.
- [06 Intestinal obstruction](06-obstruction.md) — 12 bodies, six figures, 21 charts; one exact eight-word anatomy candidate and two near matches are factual. WSES open-licence attribution follow-up and broader rights remain. **Requires further review**.
- [07 Appendix](07-appendix.md) — four bodies, four figures, eight charts; one exact anatomical candidate factual. Limited factual arrangement in S3/S4; [independent grouping proposals](07-appendix-proposals.md) staged only. **Requires further review**.
- [08 Rectum and anal canal](08-rectum.md) — 15 bodies, nine figures, 29 charts; two internal reuse links verified without duplicate counting. AJCC major stage-group rights and ASCO clinical decision framing [proposal](08-rectum-proposals.md). **Requires further review**.
- [09 Hernia](09-hernia.md) — 21 bodies, nine SVGs and 20 charts; two exact candidates anatomical, 22 near locators conventional. Restrictive guideline terms identified and [clarification/attribution proposals](09-hernia-proposals.md) staged only. **Requires further review**.
- [10 Abdominal wall, peritoneum and mesentery](10-peritoneum.md) — nine bodies, two SVGs and nine charts; limited factual arrangement and BSG/BASL noncommercial licence concern; [proposals](10-peritoneum-proposals.md) staged only. **Requires further review**.
- **Next: Chapter 11 Gallbladder and pancreas, start with first HAQ.** Refresh main and branch head first; recheck reviewed rows if article/file hashes change, and preserve concurrent work. Then continue in HAQ order. No chapter is declared copyright-safe or fully cleared.
- Current manual review: no substantial copied SRB passages or traced figures located in 142 reviewed bodies/59 figures/187 charts. Limited close factual arrangements in Upper GI, Appendix and Peritoneum, and the earlier external guideline eligibility arrangement in Breast flagged; standardized AJCC and BI-RADS mappings and guideline rights remain unresolved. No live medical content changed. Remaining 221 canonical dedicated bodies, 73 SVGs and 267 charts require manual review; shared urology separate.

## Method and automated screening

Read cited printed pages locally using the user-supplied SRB 6th ed., Maheshwari 5th ed. and checklist. Actual PDF page offset confirmed by printed page: SRB +12, Maheshwari +17. Source files, extracted passages, visual contact sheets and textbook figures must never enter the repository. [screening.tsv](screening.tsv) retains only counts and locator records, not textbook text. Initial screen: 358/367 entry rows have parsable primary textbook locators; 9 without (8 AETCOM and lowerlimb S3D using MRC). Ten rows have a normalized contiguous candidate of at least seven words; 81 rows have at least one near-match locator (>=0.35 bigram overlap, segment >=12 words). These are triage signals, **not** copied sentences or plagiarism findings. Standard terminology, conventional definitions, classification, clinical algorithms and established facts are not flagged merely for similarity.

Manually examine relevant full pages, a sufficient context for every result and all answer sections, including subparts, tables or diagram text; review supplemental citations even if not parsed. Compare visual figures directly against book images: subject matter, composition, outlines, labels, distinctive geometry and photographic content. Log independently authored repairs only when justified, with appropriate clinical source checks, existing IDs, marks and diagram QA preserved. Nothing unreviewed should be published. Source metadata and figure references in individual notes; visual comparison is not proof of origin or licence. AETCOM and MRC require separate source rights/expression review. Future review should inspect non-answer assets and style-linked resources too.

## Licensing and historical publication — open issues

- Root [MIT licence](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/blob/ee22459f613809544fcd1c1b967fc8fe381895a0/LICENSE) covers software and associated documentation under its terms, as far as the licensor has rights. It does not grant rights in third-party textbook prose, figures, questions or other material. Attribution alone does not create permission. Do not modify the root licence without owner approval.
- HAQ 2025 checklist identifies itself as a compiled question resource; no reuse licence was established from its introductory material. Short standard medical question titles and facts differ from expressive question wording, selection and arrangement. The site retains question order, subparts and stars. The source and permission for cumulative compilation and any original wording must be clarified before commercialisation; do not copy the PDF. Consider independently authored question wording/selection only with owner coordination; preserve identifiers and exam mapping.
- Code-based figures are not presumed original; current inventory detected no raster/embedded media inside articles. Verify each SVG visually and reconstruct provenance from source/commit history; verify any external image licence including attribution, permitted modification and commercial use. Embedded Caveat font notices include SIL OFL; verify actual font binary licence and compliance separately.
- Textbook and guideline references aid medical traceability, not copyright permission. Establish authorship/right-to-license for contributed and AI-assisted material, and separate third-party notices if applicable. Consult qualified copyright counsel before public commercial distribution, especially on the Indian context and overseas distribution. [Indian Copyright Office handbook](https://copyright.gov.in/Documents/handbook.html) explains general protection; [Copyright Act 1957 (India Code)](https://www.indiacode.nic.in/handle/123456789/1367) is relevant, including s.52 exceptions. Do not assume private-study or teaching exceptions cover a public or commercial app. No legal opinion or clearance issued.
- [History scan](history-stat.txt) covers full reachable main ancestry at snapshot: 78 Paper II changing commits, 211 unique accessed blobs, 367 historical answer identities, 560 unique normalized text versions, 138 identities with changed answer bodies. [Media candidate scan](history-media.tsv) found no matching raster/embedded media or nonstandard attachments in that scope. Current review does not clear old versions, remote assets, unreachable Git objects, forks or other branches. Historical text and visual variants require review, including any material later deleted; do not rewrite history or conclude earlier content was never copied.

## Ongoing workflow

Dedicated hourly automation: Surgery Paper II Copyright Audit. At each run refresh main and audit branch, read this report and compare evidence with live bytes. Make incremental, narrowly scoped audit commits on this branch using expected SHA and never force. Review actual text and figures, not just similarity statistics. Risk labels: Low apparent risk, Requires further review, High concern — replacement recommended, Unverified. A low apparent risk assessment is bounded by the examined material; unreviewed remains Unverified. Keep checkpoint here; do not edit main or merge this branch to publish reports/corrections without coordination. Pause when all applicable checks are completed or a concrete blocker prevents further progress. Consolidated report only after full scope is accounted for.

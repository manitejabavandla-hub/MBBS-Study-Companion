# Surgery content rights audit — preliminary, not legal clearance

22 December 2026. Pinned medical main d6ec900ccea27340fe4e86da97c7a3ff2b23c457. No paid publication approved by this record.

## Structural inspection
All 32 canonical answer files (theory.html and 31 Paper II files linked from paper2/index.html) fetched through GitHub. Counted answer wrappers, article media tags and reference sections. Inspected representative Shock, Thyroid and Fracture markup.

| Collection | Chapters | Answer entries | Inline SVG elements |
|---|---:|---:|---:|
| Paper I | 23 | 176 | 38 |
| Paper II | 31 | 359 | 131 |
| Total | 54 | 535 | 169 |

No img, SVG image, iframe, object, embed, audio or video tags detected in article bodies. Simple caption keyword scan found no textbook adaptation/attribution hints. SVGs consist of inline geometry and labels; that does not establish visual independence. CSS, outside-article assets and visual similarity were not exhaustively audited. No full-text comparison with a lawfully accessible textbook or author prompt audit was performed. 54 reference sections; 41 mention SRB/Sriram Bhat, the others cite Maheshwari. The 2025 MBBS Final Year HAQs question bank supplies wording, ordering and stars. Citation is not permission. Some references explicitly await faculty review. No chapter is certified cleared.

## Commercial review requirements
- Answers: independently express medical facts. Compare with lawfully accessed cited editions, flag distinctive wording or close adaptations; refer medical revisions to the authors and preserve stable IDs. Cosmetic synonym changes are insufficient.
- Diagrams: compare each vector with source figures used, retain creation records and permissions, independently draw from anatomy or obtain rights for adaptations. Avoid unlicensed scans and patient imagery.
- HAQs: verify rights in question wording, selection/order and star rankings. Generic topics may be independently compiled; do not assume exam papers or a commercial question bank are public domain. Obtain permission or have authors create independent question prompts and priorities.
- References and external assets: link and cite; check each actual license and attribution. CC BY-NC is not a commercial license; ND restricts adaptations. Check embedded third-party figures separately.
- Caveat font copyright 2014 The Caveat Project Authors; SIL OFL 1.1 notice embedded in theory.html. Commercial bundling is allowed subject to OFL terms; preserve notices and do not sell the font alone.
- MIT root LICENSE allows commercial use and redistribution of covered software and associated documentation subject to notices. README describes open source. Establish whether notes were included; do not retroactively assume software-only scope. Preserve prior rights and notices; MIT cannot grant others' copyright. Private future content workflow requires owner and author coordination. Existing copies cannot be recalled.
- OpenAI output ownership as between user and OpenAI, to extent permitted by law, does not guarantee uniqueness or third-party clearance.
- Before sale: Indian IP lawyer review, independent medical/faculty review, clear subscription/refund/privacy and consumer terms, no guarantee of marks, permitted private commercial hosting. Keep evidence privately; never publish private textbook material or reviewer identifiers in this repository.

## Sources
- Indian Copyright Act ss. 14 and 52: https://ipindia.gov.in/acts/copyright-act-1957/section-14-5 and https://www.ipindia.gov.in/acts/copyright-act-1957/section-52-2
- R.G. Anand v. Delux Films (1978): https://www.advocatekhoj.com/library/judgments/index.php?go=1978%2Faugust%2Fr-g-anand-vs-m-s-delux-films-ors-insc-140-18-august-1978-22
- OpenAI terms: https://openai.com/policies/row-terms-of-use/
- MIT: https://opensource.org/license/mit
- SIL OFL: https://openfontlicense.org/ofl-faq/
- CC: https://creativecommons.org/cc-licenses/
- Jaypee publisher contact: https://jaypeebrothers.com/contact-us

## Private development preflight
Run node gateway/release-preflight.mjs /absolute/private/build/app /absolute/private/review.json . It verifies catalog and category file fingerprints, constructs a Surgery-specific chapter inventory, and checks explicit review status for answers, illustrations, questionBank, otherAssets and clinicalReview. Missing, changed, duplicate or incomplete records block the command. Evidence and reviewer fields must correspond to real review, not placeholder approvals. This is a procedural check, not proof of legal compliance. The protected production entrypoint now enforces this same review on the loaded byte snapshot before initializing Firebase or opening SQLite. No record has been approved; no payment integration or live deploy exists. Additional subjects require extension.

Record format: top-level sourceRef (40-character pinned medical SHA) and chapters array. Each row has key (e.g. surgery/1/ch1), fingerprint (64-character hash printed by the preflight), and checks object containing the five named review categories; each has status, evidence (private record identifier), reviewer (private reviewer identifier). Start with empty chapters and pinned sourceRef to obtain inventory and missing-review blockers. No real approvals have been created. Never publish the private record. Apply the same review to future ENT, Ophthalmology and every free or premium chapter.

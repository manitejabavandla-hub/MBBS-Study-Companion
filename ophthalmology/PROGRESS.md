# Ophthalmology progress

Student revision notes. Faculty review pending.

## 30 December 2026 IST

Branch content/ophthalmology-theory from main d02f6489b676979e8aa37f87a232336c9beba363. Reconciled register 9ba09aa21bbf60880a365a5641c5b9699ef91cf7. Chapter references 6577477c269ddd64db9770cff09d58e2a9b6d255. Latest content 689c74427c494302e63ab96d2c2742ce82343d1b.

24 source chapters. One authored and structurally self-checked, 23 pending authoring. No faculty reviews, integration approvals or publications. Next is Chapter 2, refraction and accommodation. Retrospective review of the entire syllabus remains due after authoring.

338 source prompts including six additions. 292 canonical answers planned after grouping repeats and separating alternatives. Completed for authoring 16/292 (5.48%), remaining 276. LAQ 0/14, SAQ 13/132, standalone VSAQ 3/146. The 13 quick responses are included within SAQs. Thirteen MCQ-only source occurrences map to nine IDs. One such ID covered so far (corneal anatomy, three occurrences). No separate MCQ questions added.

| No. | Chapter | Stage | LAQ | SAQ | VSAQ | MCQ | Figures | Flows | Tables | References | Medical | Scoring | Originality | Usability | Technical | Content SHA | Completion date | Outstanding |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

| 1 | How the eye forms, focuses and sees | Structurally validated in isolation | 0 | 13 | 3 | 1 | 10 | 7 | 6 | K and P checked | Self-checked | Self-checked | Self-checked | Desk review | Parser passed | 689c74427c494302e63ab96d2c2742ce82343d1b | 2026-12-30 | See below |

## Chapter 1 audit

- All 15 first-unit prompts mapped. The choice between visual physiology and pathway has two answers. Explicit three-mark items and the added receptor comparison are standalone. Interpreted the apparent typo in the acuity question using its accompanying topic note. Recheck shared IDs against later prompts during each affected unit.
- Academic and originality self-review 16/16. Verified Khurana 6 and Parsons 23. See REFERENCES.md for chapter and page conventions. Kanski pending. No known open medical correction after this pass. Check the corneal plane convention, clinical test interpretation and diagrams at faculty review.
- Compared normalised ten-word sequences in the answers against extracted text of both supplied textbooks. No exact matches detected. This screen cannot assess all similarity or establish rights. Keep the source compilation, annotations, private mapping and books out of Git. Independent commercial rights review outstanding.
- All ten original figures rendered locally and visually inspected. Coats, corneal layers, ciliary body, aqueous routes, retinal layers, development, gaze, ganglion, visual pathway and paired fields. Corrected the lens vesicle and cup layout before commit. The seven text flows exclude the graphical aqueous route already counted as a figure.
- Passed balanced markup, UID and marks checks against inventory, and parsePage from dev/reader-login app/content.cjs with a local Ophthalmology input. No embedded external assets or internal links. The actual source loader and routing do not yet support this subject. Chromium executable unavailable. Full app, mobile, tablet, print, saved state and timed handwriting tests pending.

Track pending, in progress, drafted, self-checked and structurally validated separately from faculty reviewed, approved for integration and published. Record untested checks explicitly. Verify each content commit before recording its SHA in a subsequent register update. Recount against theory.html each run. After initial coverage, review from Chapter 1 and log findings before handover.

## Corrections and retrospective review

| Date | ID | Finding and evidence | Related questions checked | Resolution | Verified SHA |
|---|---|---|---|---|---|

## Reader integration notes

Inspected dev/firebase-auth handover 5be28b5963f8ca2af0c706f0b933b5b030997e50, dev/reader-login 72c618b7bd5352cf7a54e6a352eb22b21e2c548d and content/ent-theory f4d11511f4363509469c9610bda03588507c87cf. Reader pins ENT separately. Ophthalmology ingestion is pending.

- Use ophthalmology/theory.html fragments matching ENT chapter, group, entry, article and chapter reference structures. Inherit the reader font, notebook palette and spacing. Use only app/content.cjs allowed tags and attributes. Prefer explicit SVG paths or polygons for arrows. Include accessible labels and captions.
- Set explicit marks on every answer. The parser's label fallback misses 7. Keep IDs independent of group, marks, order and title. Validate unique anchors, internal references, ordered inventory and figures before release.
- Developer to add a separate immutable source pin and ordered inventory, compiler input and namespace check, Library and secure routes, search, revision, analytics and notebook support. Preserve existing subject pins. Test with production compiler and physical devices when supported.
- Bookmarks, completion, revision and ink use question UIDs. Reading routes include subject, paper, chapter, group and anchor. Preserve UID and anchor, log aliases for route changes and check resume positions. Edits can shift text selections and drawing coordinates. Test old annotations and saved links after corrections.
- Faculty review, source rights review and integration approval remain outstanding. No deployment from this branch.

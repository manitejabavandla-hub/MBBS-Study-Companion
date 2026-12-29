# Ophthalmology progress

Student revision notes. Faculty review pending.

## Baseline on 30 December 2026 IST

Branch content/ophthalmology-theory from main d02f6489b676979e8aa37f87a232336c9beba363. Inventory register created in 8aeb593f7aa47b957a4f3fce908c187d99fef4f9. Awaiting the Ophthalmology HAQ, twelve-year exam analysis and Khurana, Parsons and Kanski. No editions or printed pages verified. No answers or theory.html yet.

Completed chapters 0. Completed answers 0 (LAQ 0, SAQ 0, VSAQ 0). Additional MCQ topics 0. Original diagrams 0, flowcharts 0, comparison tables 0. Total and remaining chapters and questions and percentage covered are unknown until reconciliation.

| No. | Chapter | Stage | LAQ | SAQ | VSAQ | MCQ | Figures | Flows | Tables | References | Medical | Scoring | Originality | Usability | Technical | Content SHA | Completion date | Outstanding |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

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

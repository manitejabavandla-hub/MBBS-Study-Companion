# Ophthalmology theory · content/ophthalmology-theory

AI-assisted student revision notes — faculty review pending

## 2 January 2027 IST · Final draft checkpoint and developer handover

Current checkpoint. 339/339 answer targets from 338 source questions, zero remaining. 24/24 chapters drafted. 14 LAQs, 137 SAQs and 188 VSAQs by reader group. 325 SVG placements, 57 tables. Chapter 24 complete, 5/5. Next question and ID — none. Baseline 5c25470490dcc9f08aabdd78f6244436b622f3d1. Run e87c7f25-6608-8323-9f4b-79c498577f4c. The commit carrying this run ID is the candidate to review. Earlier checkpoints below are historical.

### Final question mapping

Ophthalmology-HAQ-12Year(3).pdf leaf 40, Miscellaneous, SAQs & VSAQs. Both entries have seven-mark depth and an explicit three-mark core. Ophthalmology-Coverage.csv zero-based rows 336–337 serve as a crosswalk. K and P below are PDF leaves of Khurana 6th edition and Parsons 23rd edition respectively.

| Item and permanent ID | K | P | Focus |
|---|---|---|---|
| 4 `oph-clinical-limbal-nodules` | Ch 5 and 7, 89, 92–93, 102–103, 150 | 402, 405–406, 415–417, 522 | Six causes, location and slit-lamp discriminators. Feb 2019 NTRUHS VSAQ. [Ocular surface squamous neoplasia](https://eyewiki.org/Ocular_Surface_Squamous_neoplasia). |
| 5 `oph-clinical-convex` | Ch 3 and 25, 38, 573–574, 595 | 137, 175–176, 190–191, 204, 297 | Six uses with optical basis. Jan 2015 NTRUHS VSAQ. Parallel rays converge at the image focus. |

### Academic audit · self-review complete, faculty review pending

- Re-extracted leaves 3–40 from the master. All 338 chapter, page, section and item tuples matched the crosswalk in order, including six additions. Chapter 1 item 9 has two separate OR answers. Repeated topics keep their own category-specific anchors. All 339 labels match their answer marks. Preserved Chapter 16 SAQ 4 at 3 marks, Chapter 17 VSAQ 7 at 5 and Chapter 20 VSAQ 3 at 3/5. All seven-mark answers in mixed groups have a short core.
- Reviewed all 14 LAQ heading sets and screened the corpus for command coverage, answer length, missing responses, references and placeholders. All 27 explicit classification prompts and all explicit pathogenesis prompts have an SVG. Reviewed the refractive error classification separately for its spherical and astigmatic branches. Median word counts including labels are 653, 282 and 92 for 15, 7 and 3 marks. Very short lists such as three demyelinating diseases follow the naming verb. These counts do not predict handwriting length.
- Risk-based checks on 2 January 2027 included [trachoma](https://www.who.int/news-room/questions-and-answers/item/trachoma), [neonatal gonococcal infection](https://www.cdc.gov/std/treatment-guidelines/STI-Guidelines-2021.pdf#page=81), [aciclovir](https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=69e5455e-d0be-4c2b-b9ab-458b5480ed57), [acute angle closure](https://www.rcophth.ac.uk/wp-content/uploads/2026/06/Management-of-Angle-Closure-Glaucoma.pdf#page=21), [fluorescein](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=19aea137-3f47-4b69-9884-3bff5f79b04a), [vitamin A treatment](https://cdn.who.int/media/docs/default-source/mca-documents/child/imci-integrated-management-of-childhood-illness/adaptation-guide/imci_adaptation_guide_2c.pdf#page=152), [open globe protection](https://eyewiki.aao.org/Pre-Ophthalmologist_Management_of_Eye_Trauma), [chemical irrigation](https://eyewiki.org/Chemical_%28Alkali_and_Acid%29_Injury_of_the_Conjunctiva_and_Cornea) and [retinal stroke triage](https://professional.heart.org/en/science-news/management-of-central-retinal-artery-occlusion/). Nine entries flagged by the numeric mg/mcg/µg/IU screen. Faculty should review dosing, contraindications, emergency pathways and local protocols before release. This screen does not validate every clinical statement or concentration.
- Specific review item — `oph-systemic-prophylaxis` gives 16–18 months for dose two per [Mission Indradhanush](https://nhm.gov.in/New_Updates_2018/NHM_Components/Immunization/Guildelines_for_immunization/Mission_Indradhanush_Guidelines.pdf#page=111). The [NHM programme FAQ](https://nhm.gov.in/New_Updates_2018/NHM_Components/Immunization/Guildelines_for_immunization/FAQ_on_Immunization_for_Program_Manager-English.pdf#page=56) gives a 16–24 month window. Confirm the applicable Telangana schedule and exam wording before publication. Kept the earlier answer intact.

### Originality audit · commercial review pending

Compared normalised answer text including diagram labels against the two supplied textbook text extracts and the ENT model. No exact 12-word or 18-word runs matched those three sources. No entire answer repeated. Within Ophthalmology, 124 distinct 12-word sequences recur, including shared figure labels. Of 325 SVG placements, 321 have distinct serialised markup. The four repeated figures illustrate hypermetropia, myopia, astigmatism and pannus in separate related answers. Keep each local to its question. All 57 tables have distinct markup. This screen cannot detect all close paraphrases, image similarity, extraction gaps or third-party rights. Review wording, HAQ permissions and illustration provenance before commercial use. No copyright clearance or faculty endorsement is implied.

### Technical audit and developer action

- Read-only reader `dev/reader-login` 32dd4d6c6257cf4df44334f56e418d089e596b1b. The isolated unmodified app/content.cjs parsed all 339 unique entries. All 337 prior parsed question objects and all 277 pinned questions were unchanged. ENT model `content/ent-theory` 88a08afe8070989e351b1afeb45e273bfba5005e parsed 200. Isolated compilation with a test font/licence fixture produced 24 Ophthalmology chapters and 50 group assets with references. This checks grouping and serialisation only. Production fonts, release gate, authentication and deployment were outside this test.
- Strict HTML fragment parse passed. All 363 chapter and question IDs are unique. One terminal reference section per chapter with both books and the faculty warning. All 323 link placements use HTTPS. Link syntax was checked across the corpus, availability only for selected sources. All 325 figures have responsive width, accessible names and text labels, rendered with librsvg and passed text-origin bounds checks. The two new renders were inspected visually. Test clipping, dark mode, narrow displays, highlighting, handwriting and Apple Pencil on real devices.
- Reader manifest at this revision pins `60c31c3c3cb9307ff15fa782d85fb46b9fcb4ae6` through Chapter 16, 277 answers. Existing grouped IDs match the candidate prefix. A separate authorised release must review the 62 additional IDs, including the remaining three Chapter 16 items, and regenerate the inventory and assets against the verified candidate SHA. Keep all other subject pins unchanged. No manifest or release change here.
- Preserve paper `oph`, route `oph/1`, group keys, anchors, legacy identifiers and annotation identities. The importer groups Chapter 1 by type, moving VSAQ 7 after the SAQs. For an HAQ-order view use the original parsed order and keep both item 9 alternatives. Smoke-test bookmarked and annotated older entries alongside new ones, search, revision, offline reload and the separate PYQ index 4. Verify all 339 entries after staging. Do not infer live availability from source completion.

## 2 January 2027 IST · Operative Ophthalmology and Miscellaneous

Earlier checkpoint. 337/339 draft answers from 338 source questions, 2 remaining. 14 LAQs, 135 SAQs and 188 VSAQ group entries. 323 SVGs and 56 tables. Chapters 1–23 drafted. Chapter 23 has 3/3 and Chapter 24 has 3/5. Baseline c5bf40df1dc072a597021179c6cf4d1c0b638059. Run a8e01807-610c-8323-9caa-d89f206b59f1.

Ophthalmology-HAQ-12Year(3).pdf leaves 39–40 control order. Ophthalmology-Coverage.csv indices 331–335 (zero-based) crosswalk only. Both groups are SAQs & VSAQs, 7 marks with a 3-mark core. K = Khurana 6th edition, P = Parsons 23rd edition. All numbers below are PDF leaves. Online checks linked in the chapter references.

| Leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 39 S2 `oph-operative-anaesthesia` | Ch 26, 598–600 | 1471–1475 | Enumerate techniques. NICE NG77 for adult cataract choices. |
| 39 S3 `oph-operative-anaesthetic-complications` | Ch 26, 599–600 | 1474–1475 | Six complications. Regional block review, EyeWiki compartment syndrome and ASRA toxicity checklist. |
| 40 S1 `oph-clinical-apex` | Ch 17, 422 | 1139 | Orbital cellulitis association only. Apex syndrome review and Indian Journal of Ophthalmology guidance on mucormycosis. |
| 40 S2 `oph-clinical-sebaceous` | Ch 15, 394 | 1090–1091 | Meibomian origin. EyeWiki on biopsy, surface spread and margin control. |
| 40 S3 `oph-clinical-hutchinson` | Ch 6, 130 | 479–482 (keratitis), 470–471 (zoster sign) | Congenital syphilis triad checked against PMC3139286. Jan 2015 and Feb 2017 NTRUHS relate to interstitial keratitis only. |

Academic self-check complete. No independent theory years assigned. Faculty review pending. Commercial review pending for original wording and illustrations. No clearance claimed.

Technical checks passed for Chapter 23 and first three Chapter 24 items. HAQ sequence, marks, reserved IDs, HTML, references and six rendered SVGs checked. Isolated dev/reader-login 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 337 unique entries with all prior 332 unchanged. Read-only ENT model f1d8951a7e73313614019ab9a856e42531d015ab imported 199. Mobile, dark mode and Apple Pencil device checks pending.

Next — Chapter 24, Miscellaneous, SAQs & VSAQs 4. Six causes of nodule at limbus. `oph-clinical-limbal-nodules` (7 marks with 3-mark core).

## 2 January 2027 IST · Dark Room Procedures and Operative Ophthalmology

Earlier checkpoint. 332/339 draft answers from 338 source questions, 7 remaining. 14 LAQs, 130 SAQs and 188 VSAQ group entries. 317 SVGs and 56 tables. Chapters 1–22 drafted. Chapter 22 has 4/4 and Chapter 23 has 1/3. Baseline b4000355bad8b2d88ca0b04f3b460059b9e2f79d. Run f4675598-eb4c-8323-ac4b-f8a64b99cf3a.

Ophthalmology-HAQ-12Year(3).pdf leaf 39 controls both chapters. Ophthalmology-Coverage.csv indices 326–330 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves. Online checks linked in the chapter references. MCQ associations do not establish theory years.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 22 S1 `oph-tests-gonioscopy` | Ch 25, 568–569 | 291–292 | Angle structures, Feb 2018 NTRUHS VSAQ core. EyeWiki on indentation. |
| 22 S2 `oph-tests-retinoscopy` | Ch 25, 571–573, 584 | 158, 164–165 | Jul/Aug 2017 NTRUHS prerequisites core. Jun 2025 supplementary instruments MCQ only. EyeWiki and [working distance](https://pmc.ncbi.nlm.nih.gov/articles/PMC8258124/). |
| 22 S3 `oph-tests-pinhole` | Ch 25, 578, 583 | 113–114, 238 | Principle and interpretation, vision loss review. Jun 2025 supplementary visual acuity topic only. |
| 22 S4 `oph-tests-ophthalmoscopy` | Ch 25, 586–588 | 296–297 | Direct versus binocular indirect advantages and limitations, EyeWiki. Jan 2024 KNRUHS direct instrument MCQ only. |
| 23 mixed 1 `oph-operative-iridotomy` | Ch 10, 245–247 | 706–707 | 7 marks with 3-mark core. Nov 2025 laser option only. RCOphth and Indian glaucoma guidance on indications, Moorfields and NHS on pressure checks and aftercare. |

Academic self-check complete. Faculty review pending. Commercial review pending for original text and figures. No clearance claimed.

Technical checks passed for Chapter 22 and the opening Chapter 23 item. HAQ sequence, groups, marks, reserved IDs, HTML, reference placement and five rendered SVGs checked. Isolated dev/reader-login 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 332 unique questions with all prior 327 unchanged. Read-only ENT model 8da6c1c88b35569bdbeb236c207da2a36b0a4f3c imported 197. Mobile, dark mode and Apple Pencil device checks pending.

Next — Chapter 23, Operative Ophthalmology, SAQs & VSAQs 2. Enumerate the types of anaesthesia for intraocular surgery. `oph-operative-anaesthesia` (7 marks with 3-mark core).

## 2 January 2027 IST · Clinical Methods VSAQs 9–13

Earlier checkpoint. 327/339 draft answers from 338 source questions, 12 remaining. 14 LAQs, 125 SAQs and 188 VSAQ group entries. 312 SVGs and 55 tables. Chapters 1–21 drafted. Chapter 21 has 17/17. Baseline 03ef99a28f6a186b084f65b9fb65aa642d93031d. Run b048c819-36d4-8323-b187-6f55e2404b8c.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 38–39 control order and numbering. Ophthalmology-Coverage.csv indices 321–325 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 38 V9 `oph-exam-mydriasis` | 504 | 351 | Definition and causes. NHS diplopia and EyeWiki third nerve warnings. No independent theory year assigned. |
| 38 V10 `oph-exam-cherry-red` | 525 | 768, 814 | Definition and causes. Aug 2015, Aug 2016 and Feb 2018 NTRUHS, Nov 2025 KNRUHS. GeneReviews NBK579484 and AHA emergency stroke guidance. |
| 38 V11 `oph-exam-cotton-wool` | 508, 525 | 743, 1262 | Soft exudate causes. Jul 2018 NTRUHS combined soft and hard exudates. PMC10672409. |
| 38 V12 `oph-exam-tonometers` | 509–510 | 286, 289 | Classification by principle, PMC4741114 and PMC5944656. Aug 2016 NTRUHS association concerns applanation only. |
| 39 V13 `oph-exam-ultrasound` | 521 | 318–320 | A-scan and B-scan comparison and indications. ACEP ocular emergency guidance. No independent year assigned. |

Commercial review pending. Original text, four new diagrams and one comparison table. No clearance claimed.

Technical checks passed. Chapter 21 checked against HAQ leaves 37–39 for all four SAQs and thirteen VSAQs, including both parts of S1 and all three definitions in V8. Reserved IDs, marks, references, HTML structure and all 14 chapter SVGs checked. 348 unique HTML IDs. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 327 unique questions with all 322 prior records unchanged. Read-only ENT model 22a642d2cf54053ebd81ae9a6bbde36c910de314 imported 193. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 22 Dark Room Procedures, SAQ 1, Add a note on gonioscopy (angle structures seen), `oph-tests-gonioscopy`. HAQ leaf 39. Retain SAQ placement with an extractable core for the Feb 2018 NTRUHS VSAQ association.

## 2 January 2027 IST · Clinical Methods VSAQs 4–8

Earlier checkpoint. 322/339 draft answers from 338 source questions, 17 remaining. 14 LAQs, 125 SAQs and 183 VSAQ group entries. 308 SVGs and 54 tables. Chapters 1–20 drafted. Chapter 21 has 12/17. Baseline b8eea2864ee775ff3223421075400b38045d811c. Run 3f517840-bba8-8323-b76c-9e76ff4770b3.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 38 controls order, numbering and categories. Ophthalmology-Coverage.csv indices 316–320 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| Item and ID | K | P | Scope and checks |
|---|---|---|---|
| V4 `oph-exam-diplopia` | 495 | 228, 621 | Monocular and binocular causes. NHS warning signs. Feb 2018 NTRUHS concerned paralytic squint only. |
| V5 `oph-exam-snellen` | 496–497 | 235 | Letter dimensions, testing and interpretation. Jun 2025 Suppl KNRUHS visual acuity association and Jan 2024 MCQ option only. |
| V6 `oph-exam-follicles` | 523 | 369, 380 | Causes of follicles, distinct from papillae. PMC5621260. No independent year assigned. |
| V7 `oph-exam-nodules` | 156, 504, 524 | 275, 540 | Inflammatory and other nodules. PMC3744777. No independent year assigned. |
| V8 `oph-exam-pupils` | 504, 544 | 96, 603, 911 | Three definitions under one ID. PMC8056339 and AAPOS. Jun 2025 Suppl, Nov 2025 and Apr 2026 Suppl Part I KNRUHS cluster concerns leukocoria. Anisocoria was an MCQ association only. |

Commercial review pending. Independent text and three original diagrams. No clearance claimed.

Technical checks passed. Chapter 21 through V8 checked for order, marks, reserved IDs, references, strict HTML and rendered SVG labels. 343 unique HTML IDs. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 322 unique questions, preserving all 317 prior records. Read-only ENT model 99d2935e27e0216b55bb0ba37a8c5e66c4efc5d7 imported 191. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 21 Clinical Methods in Ophthalmology, VSAQ 9, Mydriasis - define, causes, `oph-exam-mydriasis`. HAQ leaf 38. Continue inside the existing VSAQ group before references.

## 2 January 2027 IST · Clinical Methods in Ophthalmology

Earlier checkpoint. 317/339 draft answers from 338 source questions, 22 remaining. 14 LAQs, 125 SAQs and 178 VSAQ group entries. 305 SVGs and 54 tables. Chapters 1–20 drafted. Chapter 21 has 7/17. Baseline 11984dcc83016baeb4226e9551fc0e4eb0b7c5bc. Run a30cd6cc-c218-8323-a7cd-719446c20a98.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 37–38 control order, numbering and categories. Ophthalmology-Coverage.csv indices 311–315 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 37 S3 `oph-exam-tonometry` | 509–511 | 288–290 | Methods, Goldmann endpoint, errors and safety. NICE NG81, NBK582132, PMC5944656 and PMC4790161. Aug 2016 NTRUHS association concerns applanation only. |
| 37 S4 `oph-exam-perimetry` | 511–514 | 244–248 | Kinetic and static methods, reliability and interpretation. NICE NG81 and NBK585112. No independent year assigned. |
| 37 V1 `oph-exam-imbert-fick` | 510 | 288 | Separate principle and Goldmann application. Aug 2016 NTRUHS linked topic only. |
| 37 V2 `oph-exam-sudden` | 494 | 213, 768, 849 | Separate causes question retained alongside S1. Jul 2019 NTRUHS, Nov 2020 Suppl and Jan 2024 KNRUHS cluster. NHS and AHA retinal artery occlusion and TIA references. |
| 38 V3 `oph-exam-halos` | 495 | 225, 703 | Corneal, lens and surface causes. NHS acute glaucoma warnings. No independent year assigned. |

Commercial review pending. Independent text and five original diagrams. No clearance claimed.

Technical checks passed. Chapter 21 through V3 checked for order, marks, reserved IDs, references, HTML structure and rendered SVG labels. 338 unique HTML IDs. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 317 unique questions, preserving all 312 prior records. Read-only ENT model c84ada69e72b4f0a655bc579aae10b9a968ee763 imported 188. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 21 Clinical Methods in Ophthalmology, VSAQ 4, Diplopia - causes, `oph-exam-diplopia`. HAQ leaf 38. Continue in the existing VSAQ group before references.

## 2 January 2027 IST · Community Ophthalmology and Clinical Methods

Earlier checkpoint. 312/339 draft answers from 338 source questions, 27 remaining. 14 LAQs, 123 SAQs and 175 VSAQ group entries. 300 SVGs and 54 tables. Chapters 1–20 drafted. Chapter 21 has 2/17. Baseline ebc537d77dc04ac92a440b2cce2053d01f4f4bff. Run d7f9e682-4f70-8323-8bec-941e52fbe2eb.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 36–37 control order, numbering and scope. Ophthalmology-Coverage.csv indices 306–310 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 36 Ch20 V7 `oph-public-npcbvi` | 480–482 | 1386 | Programme objectives, NHM and NPCBVI references. Three-mark core and Nov 2020 Suppl NTRUHS SAQ coverage. |
| 37 Ch20 V8 `oph-public-childhood` | 479, 484 | 1396–1397 | Causes by timing and site. Three-mark core with Apr 2026 Suppl Part I KNRUHS SAQ coverage. |
| 37 Ch20 V9 `oph-public-donation` | 487–488 | 515–516 | Eye donation programme, NOTTO and PIB. Three-mark core and SAQ detail. Jul/Aug 2017 and Jul 2018 NTRUHS, Jun 2025 Suppl and Apr 2026 Part II KNRUHS cluster. |
| 37 Ch21 S1 `oph-exam-loss` | 494 | 213, 768, 849, 858 | One A/B question. A gradual (Nov 2025 VSAQ), B sudden (Jul 2019 NTRUHS, Nov 2020 Suppl and Jan 2024 KNRUHS cluster). NHS and AHA emergency guidance. Separate V2 remains reserved. |
| 37 Ch21 S2 `oph-exam-leukocoria` | 304–306, 544 | 819, 911–912 | Note and differential. Jun 2025 Suppl, Nov 2025 and Apr 2026 Suppl Part I KNRUHS cluster. AAPOS, NCI and PMC12953368 for urgent assessment and imaging. |

Commercial review pending. Independent text, two comparison tables and four original diagrams. No clearance claimed.

Technical checks passed. Chapter 20 (9/9) and Chapter 21 through S2 checked for order, marks including 3/5, reserved IDs, references, strict HTML structure and rendered SVG labels. 333 unique HTML IDs. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 312 unique questions and preserved all 307 prior records. Read-only ENT model 4195541abcbb4e41ba32cf45a570d0e29a077073 imported 185. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 21 Clinical Methods in Ophthalmology, SAQ 3, Tonometry, `oph-exam-tonometry`. HAQ leaf 37. Continue in the current SAQ group before references.

## 2 January 2027 IST · Community Ophthalmology VSAQs 2–6

Earlier checkpoint. 307/339 draft answers from 338 source questions, 32 remaining. 14 LAQs, 121 SAQs and 172 VSAQ group entries. 296 SVGs and 52 tables. Chapters 1–19 drafted. Chapter 20 has 6/9. Baseline 6cb9015c6e08a5bc93aa7439eb508451fcd99941. Run f10246c7-1918-8323-8bd2-a703a03ab4d0.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 36 controls order, numbering and marks. Ophthalmology-Coverage.csv indices 301–305 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| V2 `oph-public-vision-2020` | 478–480, 483–484 | 1386–1390 | Jul 2019 NTRUHS. Historical objectives, global priorities and Indian additions. WHO Africa compendium. |
| V3 `oph-cornea-eye-bank-vsaq-1` | 137, 487–488 | 515–516 | Printed 3/5 marks, three-mark core and SAQ extension. Jul/Aug 2017 and Jul 2018 NTRUHS, Jun 2025 Suppl and Apr 2026 Part II KNRUHS cluster. Preservation SAQ Jul 2018. Storage checks PMC11338426, PMC8292647 and PMC7154193. |
| V4 `oph-public-permanent` | 477–478, 484 | 1379, 1396 | Irreversible bilateral damage by site. No independent year assigned. |
| V5 `oph-public-preventable` | 476, 479, 485 | 1377, 1384, 1396–1397 | Preventable causes distinguished from curable blindness. WHO vision impairment fact sheet. No independent year assigned. |
| V6 `oph-public-trachoma` | 479, 483 | 1402 | WHO India 8 October 2024 and SAFE guidance. Apr 2026 Part II KNRUHS MCQ concerned treatment only. No independent programme year assigned. |

Commercial review pending. Independent wording and three original diagrams. No clearance claimed.

Technical checks passed. Chapter 20 sequence through V6, marks, reserved IDs, references, HTML and SVG rendering verified. 327 unique HTML IDs. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 307 unique questions with all 302 earlier records unchanged. Read-only ENT model ff66ae71cdb369cd771df4d1598b3c881594f9d3 imported 184. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 20 Community Ophthalmology, VSAQ 7, National program for control of blindness - Objectives, `oph-public-npcbvi`. HAQ leaf 36. Retain VSAQ position and cover Nov 2020 Suppl NTRUHS SAQ association.

## 2 January 2027 IST · Systemic and Community Ophthalmology

Earlier checkpoint. 302/339 draft answers from 338 source questions, 37 remaining. 14 LAQs, 121 SAQs and 167 VSAQ group entries. 293 SVGs and 52 tables. Chapters 1–19 drafted. Chapter 20 has 1/9. Baseline a54f6d1b71790a81ef9f2bd1ee54226241f66040. Run 9e76e8c3-d6fc-8323-bb07-43e4120ad8b4.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 35–36 control order and categories. Ophthalmology-Coverage.csv indices 296–300 (zero-based) crosswalk only. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 35 Ch19 V1 `oph-systemic-hiv` | 166, 470–471 | 1262–1263 | AIDS retinal lesions and other ocular signs. Jun 2025 Suppl KNRUHS MCQ association only. NIH CMV guidance. |
| 35 Ch19 V2 `oph-systemic-xerophthalmia-vsaq-1` | 467–469 | 1398–1399 | Separate WHO classification core plus SAQ interpretation. Aug 2016 and Feb 2019 NTRUHS, Jan 2024 and Nov 2025 KNRUHS cluster. PMC8980242 for X3B boundary. |
| 36 Ch19 V3 `oph-systemic-bitot` | 468–469 | 422, 1398–1399 | Clinical appearance, cause and treatment. MSF therapeutic retinol day 15 option. No independent theory year assigned. |
| 36 Ch19 VA1 `oph-systemic-prophylaxis` | 469–470 | 1399–1400 | HAQ added item, Apr 2026 Part II KNRUHS. NHM and MoHFW national schedule used for Indian prophylaxis. |
| 36 Ch20 V1 `oph-public-blindness` | 475–476 | 1377 | Indian statutory criteria per RPwD Act 2016 Schedule distinguished from Khurana’s historical bands. No independent theory year assigned. |

Commercial review pending. Independently written answers and three original diagrams. No clearance claimed.

Technical checks passed. Chapter 19 complete (5/5), including A1, separate SAQ and VSAQ identities, and all five rendered SVGs. Chapter 20 opened before its references. Order, marks, source mapping, strict HTML and 322 unique IDs checked. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 302 unique questions, preserving all 297 prior records. Read-only ENT model ca29901e774a9b0d72a8e49fc9f826ab2dff747a imported 182. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 20 Community Ophthalmology, VSAQ 2, Vision 2020 - objectives and Diseases targeted, `oph-public-vision-2020`. HAQ leaf 36. Continue inside the existing VSAQs group before references.

## 2 January 2027 IST · Chapters 17–19

Earlier checkpoint. 297/339 draft answers from 338 source questions, 42 remaining. 14 LAQs, 121 SAQs and 162 VSAQ group entries. 290 SVGs and 52 tables. Chapters 1–18 drafted. Chapter 19 has 1/5. Baseline 37f60bc21452732cadf07d3b735b1a03af059324. Run 83fccce3-21d4-8323-ae23-180010b82587.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 34–35 govern the sequence. Ophthalmology-Coverage.csv indices 291–295 (zero-based) used only for cross-checking. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 34 Ch17 V13 `oph-uvea-atropine-vsaq-2` | 159, 343, 584 | 165, 352 | Separate repeat of atropine uses. Nov 2020 Suppl NTRUHS, Jun 2025 Suppl and Apr 2026 Part II KNRUHS cluster. PMC7003594 and PMC10491088. |
| 35 Ch18 V1 `oph-energy-laser` | 461–462 | 357 | Definition, types and six uses. Nov 2020 Suppl NTRUHS, Jan 2024 KNRUHS. |
| 35 Ch18 V2 `oph-energy-yag` | 462 | 357 | Nd:YAG photodisruption and applications. University Hospitals Birmingham capsulotomy guidance. No independent year assigned. |
| 35 Ch18 V3 `oph-energy-cryotherapy` | 463 | 799, 916 | Indications including cryopexy and focal tumour therapy. NCI retinoblastoma PDQ. No independent year assigned. |
| 35 Ch19 S1 `oph-systemic-xerophthalmia` | 467–469 | 1398–1400 | Aug 2016 and Feb 2019 NTRUHS, Jan 2024 and Nov 2025 KNRUHS cluster. Three-mark WHO core plus manifestations and management. PMC8980242 for X3B including exactly one third. PMC3936687, MSF oral retinol (day 15 option), WHO IMCI eye protection and PMC6626930 for perforation. Separate V2 retained in plan. |

Commercial review pending. Independent prose and four new diagrams. No clearance claimed.

Technical checks passed. Chapters 17 (13/13) and 18 (3/3) checked against HAQ order, marks, references and reserved IDs, including five-mark Ch17 V7. Chapter 19 opened with one SAQ before references. Strict HTML parse, 316 unique IDs, rendered SVG labels checked across these chapters. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 297 unique questions and preserved all 292 prior records. Read-only ENT model 68e67eee864fd6bf2196a1668e651cf4ad3d0491 imported 178. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 19 Systemic Ophthalmology, VSAQ 1, AIDS - ocular manifestations (retinal lesions), `oph-systemic-hiv`. HAQ leaf 35, MCQ association only. Insert a VSAQs group after the existing SAQ group before references.

## 2 January 2027 IST · Ocular Pharmacology VSAQs 8–12

Earlier checkpoint. 292/339 draft answers from 338 source questions, 47 remaining. 14 LAQs, 120 SAQs and 158 VSAQ group entries. 286 SVGs and 51 tables. Chapters 1–16 drafted. Chapter 17 has 12/13. Baseline 812f9f93b07bc2f8342c154de806e271f1644099. Run fa0d5521-0fb8-8327-ac7b-8da46b7d6932.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 34 controls numbering, group and order. Ophthalmology-Coverage.csv indices 286–290 (zero-based) used only as a crosswalk. K = Khurana 6th edition printed pages. P = Parsons 23rd edition PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| V8 `oph-drugs-cycloplegics` | 159, 240, 584 | 165–166, 351–352 | Aug 2016 and Jul 2019 NTRUHS cluster. Three-mark core plus cyclopentolate SAQ. DailyMed cyclopentolate and Indian consensus PMC7003594. |
| V9 `oph-drugs-mydriatics` | 240 | 165–166, 351–352 | Mechanisms, examples and adverse effects. DailyMed phenylephrine and cyclopentolate. No independent year assigned. |
| V10 `oph-uvea-atropine-vsaq-1` | 159, 584 | 165, 351–352 | Uses only. Nov 2020 Suppl NTRUHS, Jun 2025 Suppl and Apr 2026 Part II KNRUHS cluster. PMC7003594, PMC4429848 and PMC10491088. V13 remains separate. |
| V11 `oph-drugs-miotics` | 449–450 | 706, 724 | Feb 2016 NTRUHS concerned pilocarpine only. DailyMed pilocarpine for acute angle closure sequence. |
| V12 `oph-drugs-fluorescein` | 459 | 315 | Topical applications and IV angiography. Seidel precautions NBK541019. No independent year assigned. |

Commercial review pending. Independently written text and three original SVGs. No clearance claimed.

Technical checks passed. Chapter 17 order through V12, marks, reserved IDs, references, structured HTML and SVG rendering checked. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 292 unique questions with all 287 prior entries unchanged. Read-only ENT model 70ba8180b8a7e7ae21ed2bd01c9f4e13ebee9375 imported 175. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next — Chapter 17 VSAQ 13, Atropine sulphate (Atropine Eye drops) - Uses in ophthalmology, `oph-uvea-atropine-vsaq-2`. Complete chapter checks at this boundary.

## 1 January 2027 IST · Ocular Pharmacology VSAQs 3–7

Earlier checkpoint. 287/339 draft answers from 338 source questions, 52 remaining. 14 LAQs, 120 SAQs and 153 VSAQ group entries. 283 SVGs and 51 tables. Chapters 1–16 drafted. Chapter 17 has 7/13. Baseline 1dc8601666a051e3a6e2ea76d9263a8d098f0b94. Run 4c9248eb-8e28-8327-b440-85f72ed737ab.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 33–34 control the sequence. Ophthalmology-Coverage.csv zero-based indices 281–285 used as a crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 33 V3 `oph-glaucoma-drugs-vsaq-1` | 10, 236–237 and 19, 449–453 | 16, 706 and 724 | Reserved repeat ID. Classification by action, including Rho kinase inhibitors. PMC8917547 for Indian context. Nov 2020 Suppl KNRUHS relates to POAG drugs. |
| 33 V4 `oph-drugs-prostaglandins` | 19, 453 | 16, 724 | Uses. PMC8917547, PMC4195175 and DailyMed bimatoprost eyelash indication. Jul 2018 NTRUHS refers to latanoprost. |
| 33 V5 `oph-drugs-pilocarpine` | 10, 237 and 19, 449–450 | 16, 706 and 724 | Feb 2016 NTRUHS. Mechanism, indications and ocular complications. DailyMed pilocarpine hydrochloride for acute pressure reduction sequence and retinal risk. |
| 34 V6 `oph-drugs-timolol` | 10, 237 and 19, 451 | 16, 724 | Mechanism, conventional adult ophthalmic solution dose, adverse effects and contraindications per DailyMed timolol maleate. Apr 2026 Suppl Part I KNRUHS MCQ association only. |
| 34 V7 `oph-drugs-steroids` | 19, 453–454 | 10, 347–349 | Retained VSAQ placement and printed 5 marks with three-mark core. Jan 2024 KNRUHS SAQ association. DailyMed prednisolone acetate and PMC9376221 for topical precautions and selected severe allergic disease. |

Commercial review pending. Original wording and two original diagrams. No clearance claimed.

Technical checks passed. Chapter 17 sequence through VSAQ 7, marks, reserved IDs, reference section, HTML structure and rendered diagrams checked. Isolated reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 287 unique questions including VSAQ 7 at 5 marks. All 282 earlier records unchanged. ENT model db4aa2f097d5b7bbd2140f662e0612bfbc1e5665 imported 171. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 17 VSAQ 8 · Cycloplegics · `oph-drugs-cycloplegics` · HAQ leaf 34. Mixed VSAQ/SAQ association warrants an extractable three-mark core and SAQ-level detail.

## 1 January 2027 IST · Ocular Injuries VSAQs 4–6 and Ocular Pharmacology VSAQs 1–2

Earlier checkpoint. 282/339 draft answers from 338 source questions, 57 remaining. 14 LAQs, 120 SAQs and 148 VSAQ group entries. 281 SVGs and 51 tables. Chapters 1–16 drafted. Chapter 16 has 14/14 and Chapter 17 has 2/13. Baseline 60c31c3c3cb9307ff15fa782d85fb46b9fcb4ae6. Run 71960041-4bc8-8327-844c-60fb0995b041.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 33 controls this batch. Full Chapter 16 sequence checked against leaves 31–33. Ophthalmology-Coverage.csv zero-based indices 276–280 used as a crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 16 V4 `oph-trauma-chalcosis` | 18, 434 | 28, 1310–1311 | Definition, ocular findings and management. PMC11402607 for CT, metallic foreign body precautions and urgent removal. |
| 16 V5 `oph-trauma-sympathetic-vsaq-1` | 18, 437 | 28, 1314–1316 | Clinical features only. Separate from SAQ 6. |
| 16 V6 `oph-trauma-chemical-vsaq-1` | 18, 439–440 | 28, 1278–1279 | Late complications only. PMC7002428 for cicatrisation. Feb 2018 NTRUHS relates to the parent SAQ. |
| 17 V1 `oph-drugs-routes` | 19, 443–444 | 10, 334–338 | Topical, periocular, intraocular and systemic routes. |
| 17 V2 `oph-drugs-antimicrobials` | 19, 446–448 | 10, 343–346 | Antivirals and antifungals by indication. EyeWiki HSV and zoster, NIH CMV guidance and PMC10788054 for fungal keratitis. |

Commercial review pending. Original text and three original SVGs. No clearance claimed.

Technical checks passed. Chapter 16 and opening Chapter 17 sequence, marks including the 3-mark SAQ 4, reserved repeat IDs, reference sections and HTML verified. Rendered all 11 diagrams across both chapters and inspected the three additions. Isolated importer from reader 32dd4d6c6257cf4df44334f56e418d089e596b1b imported 282 unique questions, preserving all 277 earlier records. ENT model 3a0c8d5a562caa80aee63ca2654e016bfbfd3f69 imported 167. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 17 VSAQ 3 · Antiglaucoma drugs — classification · `oph-glaucoma-drugs-vsaq-1` · HAQ leaf 33. Use the reserved repeat ID.

## 1 January 2027 IST · Ocular Injuries SAQs 7–8 and VSAQs 1–3

Earlier checkpoint. 277/339 draft answers from 338 source questions, 62 remaining. 14 LAQs, 120 SAQs and 143 VSAQ group entries. 278 SVGs and 51 tables. Chapters 1–15 drafted. Chapter 16 has 11/14. Baseline 93888332a048661a20828f0eb6cd79835542d935. Run 1c5afc52-86fc-8327-a320-7786ee6cf0b7.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 32 controls the batch. Ophthalmology-Coverage.csv zero-based indices 271–275 used as a crosswalk only. K = Khurana 6th edition, chapter 18 printed pages. P = Parsons 23rd edition, chapter 28 PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| S7 `oph-trauma-chemical` | 438–440 | 1276–1279 | Feb 2018 NTRUHS SAQ. Jun 2025 Suppl MCQ association. Roper–Hall grading, immediate irrigation, further management and complications. EyeWiki chemical injury and PMC9435439. |
| S8 `oph-trauma-globe` | 426–428, 432–433 | 1279–1280, 1283, 1302 | Eyewall depth, mechanism, examination and urgent management. PMC9379121 and EyeWiki blunt ocular trauma. |
| V1 `oph-trauma-foreign-body` | 427 | 1281–1282 | Superficial removal, penetration precautions and review per MSD Manual. |
| V2 `oph-trauma-rosette` | 430 | 1294–1295 | Morphology, course and visual significance. PMC6301517. Nov 2025 association is with the parent cataract topic. |
| V3 `oph-trauma-commotio-vsaq-1` | 431 | 1300 | Berlin’s oedema as a separate VSAQ using the reserved repeat ID. Apr 2026 Part II KNRUHS MCQ association. University of Iowa EyeRounds case 309. |

Commercial review pending. Independent wording, three original diagrams and one comparison table. No clearance claimed.

Technical checks passed. Chapter 16 sequence through VSAQ 3, marks including the three-mark SAQ 4, reserved IDs, reference section, HTML and SVG rendering checked. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 277 unique questions. All 272 earlier records unchanged. ENT model 6e8610674fde95857b79be9e8b865a51a008434a imported 164. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 16 VSAQ 4 · Chalcosis — definition, ocular manifestations and management · `oph-trauma-chalcosis` · HAQ leaf 33.

## 1 January 2027 IST · Ocular Injuries SAQs 2–6

Earlier checkpoint. 272/339 draft answers from 338 source questions, 67 remaining. 14 LAQs, 118 SAQs and 140 VSAQ group entries. 275 SVGs and 50 tables. Chapters 1–15 drafted. Chapter 16 has 6/14. Baseline e96e5c9b01857b49c9d3c141487ba0a1c64cbd46. Run 0ca8f2a5-e760-8327-a2eb-495b71d87168.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 31–32 control the sequence. Ophthalmology-Coverage.csv zero-based indices 266–270 used as a crosswalk only. K = Khurana 6th edition, chapter 18 printed pages. P = Parsons 23rd edition, chapter 28 PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 31 S2 `oph-trauma-hyphaema` | 429, 431 | 1292–1293 | SAQ with three-mark core for Jan 2024 KNRUHS VSAQ association. EyeWiki Hyphema and PMC10010597 for pressure, sickling risk, rebleeding and washout. |
| 32 S3 `oph-trauma-commotio` | 431 | 1300 | Definition and treatment only. Apr 2026 Part II KNRUHS MCQ association. University of Iowa EyeRounds case 309 for observation and OCT. |
| 32 S4 `oph-trauma-penetrating` | 432–433 | 1302–1303 | Explicit 3 marks retained within SAQs. PMC9379121 for immediate protection and repair. |
| 32 S5 `oph-trauma-siderosis` | 434 | 1307, 1309 | Etiopathogenesis and clinical features only. PMC8554538 for iron toxicity and progressive ERG changes. |
| 32 S6 `oph-trauma-sympathetic` | 437–438 | 1314–1318 | Clinical features and treatment. PMC9359263 and PMC10850007 for immunosuppression and uncertain benefit of eye removal after onset. |

Commercial review pending. Independent wording, three original diagrams and one table. No clearance claimed.

Technical checks passed. Chapter 16 sequence through SAQ 6, marks, reserved IDs, reference section, HTML structure and SVG rendering checked. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 272 unique questions including SAQ 4 at 3 marks. All 267 earlier records unchanged. ENT model c0387933cdac93a5db35558039852ff2b050cc98 imported 163. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 16 SAQ 7 · Chemical injuries / alkali burns to the eye — grading, management and complications · `oph-trauma-chemical` · HAQ leaf 32.

## 1 January 2027 IST · Orbit VSAQs 3–6 and Ocular Injuries SAQ 1

Earlier checkpoint. 267/339 draft answers from 338 source questions, 72 remaining. 14 LAQs, 113 SAQs and 140 VSAQ group entries. 272 SVGs and 49 tables. Chapters 1–15 drafted. Chapter 15 has 10/10 and Chapter 16 has 1/14. Baseline bca484b6d8be1d28a86b5282f6445e0ed523e48b. Run 626b25b8-d748-8327-8166-e391a75e4fed.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 31 controls this batch. Full Chapter 15 sequence checked against leaves 30–31. Ophthalmology-Coverage.csv zero-based indices 261–265 used as a crosswalk only. Reserved repeat IDs used for V4 and V6. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 15 V3 `oph-orbit-displacement` | 17, 404 and 406–407 | 25, 1132–1134 and 1171–1172 | Paired causes. Apparent enophthalmos distinguished from true posterior displacement. |
| 15 V4 `oph-orbit-cellulitis-vsaq-1` | 17, 409–410 | 25, 1140–1142 | Jan 2015 NTRUHS, Nov 2020 Suppl and Jan 2024 KNRUHS refer to the SAQ cluster. Royal Children’s Hospital guideline for urgent management. |
| 15 V5 `oph-orbit-lid-signs` | 17, 414 | 25, 1166 | Lid signs only. Jun 2025 Suppl KNRUHS applies to the broader thyroid eye disease SAQ. |
| 15 V6 `oph-orbit-blowout-vsaq-1` | 17, 422–423 | 25, 1171–1173 | Signs only, including paediatric entrapment per PMC8934817. Jun 2025 Suppl orbital injury MCQ association only. |
| 16 S1 `oph-trauma-blunt` | 18, 428–432 | 28, 1284, 1286, 1292 and 1300–1301 | Nov 2020 Suppl KNRUHS. Mechanical effects, complications and management. PMC9379121, PMC7936795, EyeWiki blunt trauma and hyphema, PMC6353164 for emergency priorities and follow-up. |

Commercial review pending. Independent wording, three original diagrams and two tables. No clearance claimed.

Technical checks passed. Chapter 15 and opening Chapter 16 order, marks, reserved IDs, reference sections and HTML structure verified. Rendered all ten SVGs across these chapters and inspected the three additions. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 267 unique questions with all 262 previous records unchanged. ENT model ce30f465449cad3cd7a3b5b456891b6d7ad7d82e imported 162. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 16 SAQ 2 · Traumatic hyphaema · `oph-trauma-hyphaema` · HAQ leaf 31. Preserve SAQ placement and provide a three-mark core for the Jan 2024 KNRUHS VSAQ association.

## 1 January 2027 IST · Diseases of Orbit SAQs 2–4 and VSAQs 1–2

Earlier checkpoint. 262/339 draft answers from 338 source questions, 77 remaining. 14 LAQs, 112 SAQs and 136 VSAQ group entries. 269 SVGs and 47 tables. Chapters 1–14 drafted. Chapter 15 has 6/10. Baseline 0e87407334fe52d7ee39474f32d6017962cecab3. Run 91034ff5-7d70-8327-b2d0-d154f550ef35.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 30–31 control this sequence. Ophthalmology-Coverage.csv zero-based indices 256–260 used as a crosswalk only. K = Khurana 6th edition, chapter 17 printed pages. P = Parsons 23rd edition, chapter 25 PDF leaves.

| HAQ leaf, item and ID | K | P | Scope and checks |
|---|---|---|---|
| 30 S2 `oph-orbit-cellulitis` | 409–410 | 1139–1142 | Jan 2015 NTRUHS, Nov 2020 Suppl and Jan 2024 KNRUHS. Aetiology, clinical features, management and complications. PMC5905312 and Royal Children’s Hospital for urgent care, antibiotics and drainage. |
| 30 S3 `oph-orbit-thyroid` | 414–415 | 1165–1168 | Jun 2025 Suppl KNRUHS. Both alternative stems retained. Ocular features and vision threats per ATA/ETA consensus PMC9807259. |
| 30 S4 `oph-orbit-blowout` | 422–423 | 1171–1173 | Short note. Jun 2025 Suppl orbital injury MCQ context only. PMC8604618 for trapdoor entrapment and repair. |
| 31 V1 `oph-orbit-medial-wall` | 401 | 1128–1130 | Orbital anatomy and relations. Four bone names and sequence checked against NBK531490. |
| 31 V2 `oph-orbit-proptosis-vsaq-1` | 403–406 | 1132–1136 | Separate short answer. Jun 2025 Suppl and Nov 2025 MCQ associations. PMC7204542 and PMC7936795 for assessment and emergency signs. |

Commercial review pending. Independent text and five original diagrams. No clearance claimed.

Technical checks passed. Chapter 15 sequence through VSAQ 2, marks, reserved IDs, reference section, HTML structure and diagram rendering checked. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 262 unique questions with all 257 previous records unchanged. ENT model 47a91d06e9c46ce4a726ed7dd21e99b85c08f78d imported 161. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 15 VSAQ 3 · Exophthalmos and enophthalmos — causes · `oph-orbit-displacement` · HAQ leaf 31.

## 1 January 2027 IST · Lacrimal Apparatus VSAQs 2–5 and Orbit SAQ 1

Earlier checkpoint. 257/339 draft answers from 338 source questions, 82 remaining. 14 LAQs, 109 SAQs and 134 VSAQ group entries. 264 SVGs and 47 tables. Chapters 1–14 drafted. Chapter 14 has 11/11 and Chapter 15 has 1/10. Baseline 4f57313f2c2eae000b2a4761714044c6c8d7dc6c. Run 75c6c1f4-3630-8327-a821-41368990af95.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 30 controls this batch. Chapter 14 checked across leaves 29–30. Ophthalmology-Coverage.csv zero-based indices 251–255 used as a crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 14 V2 `oph-lacrimal-tear-film` | 16, 387–388 | 24, 1104 | Nov 2025 KNRUHS. Classical layers, functions and mucoaqueous continuum per TFOS PMC6035753. |
| 14 V3 `oph-lacrimal-epiphora` | 16, 390–391 | 24, 1114 | Definition and exactly three drainage causes. |
| 14 V4 `oph-lacrimal-comparison` | 16, 393–396 | 24, 1111–1113 | Single bundled VSAQ. Feb 2017 NTRUHS, Nov 2020 Suppl, Jan 2024 and Apr 2026 Part II KNRUHS are cluster associations. AAPOS and EyeWiki for acute care. |
| 14 V5 `oph-lacrimal-dcr` | 16, 395–396 | 24, 1122–1124 | Apr 2026 Suppl Part I and Part II KNRUHS MCQ associations only. External steps, indications, complications and contraindications. EyeWiki, NBK557851 and PMC7609300 for early endoscopic exception. |
| 15 S1 `oph-orbit-proptosis` | 17, 403–406 | 25, 1132–1136 | Jun 2025 Suppl and Nov 2025 MCQ associations. Definition, classification, causes, investigations and management. PMC7204542, PMC7936795 and Royal Children’s Hospital guideline for orbital emergencies. |

Commercial review pending. Independent wording, four original diagrams and one comparison table. No clearance claimed.

Technical checks passed. Full Chapter 14 and opening Chapter 15 order, marks, reserved IDs, reference sections and strict HTML parsing checked. Rendered all 12 SVGs across both chapters and inspected the four additions. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 257 unique questions with all 252 earlier records unchanged. ENT model 474957a76f5f336e71e805bafc76d36be9dda788 imported 160. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 15 SAQ 2 · Orbital cellulitis — aetiology, clinical features, management and complications · `oph-orbit-cellulitis` · HAQ leaf 30.

## 1 January 2027 IST · Lacrimal Apparatus SAQs 2–5 and VSAQ 1

Earlier checkpoint. 252/339 draft answers from 338 source questions, 87 remaining. 14 LAQs, 108 SAQs and 130 VSAQ group entries. 260 SVGs and 46 tables. Chapters 1–13 drafted. Chapter 14 has 7/11. Baseline 00ef29853347a453fb757c92e7f59c09bf0c5418. Run 3d029947-41ac-8327-81f3-a6d61aa5f3e3.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaf 29 controls numbering and category. Ophthalmology-Coverage.csv zero-based indices 246–250 used as a crosswalk only. K = Khurana 6th edition, chapter 16 printed pages. P = Parsons 23rd edition, chapter 24 PDF leaves.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| S2 `oph-lacrimal-dry-eye` | 389–390 | 1107–1110 | Causes core, diagnosis and management. Feb 2016 and Jul/Aug 2017 NTRUHS mixed cluster. Indian Journal of Ophthalmology PMC10276701 and TFOS diagnostic report. |
| S3 `oph-lacrimal-schirmer` | 389–390 | 1107–1108 | Indication, procedure, interpretation. TFOS DEWS II diagnostic methodology. Cut-offs vary by protocol. |
| S4 `oph-lacrimal-congenital` | 392–393 | 1110–1112 | Aetiology, features, complications and treatment. Apr 2026 Part II KNRUHS MCQ association only. AAPOS for massage, timing of probing and emergency referral. |
| S5 `oph-lacrimal-acute` | 395–396 | 1112–1113 | Aug 2015 NTRUHS complications core and Apr 2026 Part II KNRUHS types and management cluster. EyeWiki, NHS Greater Glasgow and Clyde acute infection guidance and PMC7609300 for selected early DCR. |
| V1 `oph-lacrimal-dct` | 395 | 1121–1124 | Indications from K and PMC11395886. P provides drainage reconstruction context. Age alone excluded as a criterion. |

Commercial review pending. Independent prose, four new SVGs and one table. No clearance claimed.

Technical checks passed. Chapter 14 sequence to V1, marks, reserved IDs, references, strict HTML parsing and SVG rendering checked. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 252 unique questions. All 247 earlier records unchanged. ENT model 5cb68912fc43446668a82153ea1fb7d7bc95c795 imported 158. Physical device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 14 VSAQ 2 · Tear film — layers and functions · `oph-lacrimal-tear-film` · HAQ leaf 30.

## 1 January 2027 IST · Eyelids VSAQs 5–7 and Lacrimal Apparatus LAQ 1 and SAQ 1

Earlier checkpoint. 247/339 draft answers from 338 source questions, 92 remaining. 14 LAQs, 104 SAQs and 129 VSAQ group entries. 256 SVGs and 45 tables. Chapters 1–13 drafted, including all 14 eyelid answers. Chapter 14 has 2/11. Baseline dcebd3823d0912d9c808b7fe201ce9d0557c7796. Run 01faf731-ddc4-8327-87d8-fd09e0238615.

Academic self-check completed. Faculty review pending. Ophthalmology-HAQ-12Year(3).pdf leaves 28–29 control sequence and categories. Ophthalmology-Coverage.csv indices 241–245 (zero-based) crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Historical clusters do not change separate VSAQ targets.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 28 V5 `oph-lid-lagophthalmos-vsaq-1` | 15, 378 | 23, 1066–1067 | Aetiology and management. Nov 2020 Suppl KNRUHS SAQ cluster. EyeWiki exposure keratopathy for corneal protection. |
| 28 V6 `oph-lid-ptosis-vsaq-1` | 15, 378–382 | 23, 1067–1081 | Separate short note. NTRUHS mixed cluster Feb 2016, Feb 2017 and Nov 2020 Suppl. AAPOS and PMC8727561 for amblyopia and urgent assessment. |
| 28 V7 `oph-lid-horner` | 13, 317 and 15, 379 | 23, 1080 and 26, 1213 | Signs only. Nov 2025 KNRUHS MCQ association. PMC5398733 for anisocoria and lid signs. |
| 29 L1 `oph-lacrimal-chronic` | 16, 393–396 | 24, 1110–1113, 1118, 1121–1124 | A–D preserved. Feb 2017 NTRUHS, Nov 2020 Suppl and Jan 2024 KNRUHS, Apr 2026 Part II KNRUHS SAQ in cluster. PMC9907295 for ROPLAS sensitivity, EyeWiki and NBK470565 for acute care, PMC3729489, PMC6583760 and PMC11732574 for surgery. |
| 29 S1 `oph-lacrimal-anatomy` | 16, 386–388 | 24, 1102–1103 | Gland, drainage anatomy and pump. MCQ associations only. |

Commercial review pending. Independent text, five original illustrations and flowcharts, one comparison table. No clearance claimed.

Technical checks passed. Full Chapter 13 and opening Chapter 14 order, marks, IDs, references and HTML checked. Rendered 18 SVGs across these chapters and inspected the five additions. Isolated reader cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 247 unique questions with all 242 prior records unchanged. ENT model e0f58d974a098cbfc38bd02e8cf89d2330994ed4 imported 154. Device, Apple Pencil and release integration checks pending. No deployment.

Next · Chapter 14 SAQ 2 · Dry eye — causes, diagnosis and management · `oph-lacrimal-dry-eye` · HAQ leaf 29.

## 1 January 2027 IST · Diseases of Eyelids SAQ 7 and VSAQs 1–4

Earlier checkpoint. 242/339 draft answers from 338 source questions, 97 remaining. 13 LAQs, 103 SAQs and 126 VSAQ group entries. 251 SVGs and 44 tables. Chapters 1–12 drafted. Chapter 13 has 11/14. Baseline cc906d08d8656299d305616605416bd3f6edcb38.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 28 controls numbering and category. Ophthalmology-Coverage.csv indices 236–240 (zero-based) crosswalk only. V1 and V3 use the reserved repeat IDs to preserve separate SAQs. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 28 S7 `oph-lid-ptosis` | 15, 378–382 | 23, 1067–1081 | Definition, classification, causes and correction with a three-mark core. Mixed NTRUHS cluster Feb 2016, Feb 2017 and Nov 2020 Suppl. AAPOS, EyeWiki, PMC5338973, PMC8727561 and PMC10506494 for repair and acute neurological warnings. |
| 28 V1 `oph-lid-stye-vsaq-1` | 15, 367–368 | 23, 1046–1047 | Clinical features and management. MSD Manual and Royal Children’s Hospital for treatment and orbital red flags. |
| 28 V2 `oph-lid-internal` | 15, 370 | 23, 1047–1048 | Meibomian infection and management. MSD Manual for systemic therapy and drainage. |
| 28 V3 `oph-lid-trichiasis-vsaq-1` | 15, 370–371 | 23, 1051–1052 | Causes. Feb 2017 NTRUHS VSAQ. |
| 28 V4 `oph-lid-symblepharon` | 15, 376–377 | 23, 1064–1065 | Definition and causes. Right inferior fornix in section. |

Commercial review pending. Independent wording, four original diagrams and one table. No clearance claimed.

Technical checks · Verified Chapter 13 sequence, marks, reserved IDs, reference placement and HTML. Four new SVGs rendered and inspected at 350 px. 255 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 242 distinct answers with all 237 previous objects unchanged. Read-only ENT model c836f44511d429109b993f35dc526fae6f03c876 imported 147. Physical-device and release integration checks pending.

Next **Chapter 13 VSAQ 5 — Lagophthalmos (aetiology and management)** (`oph-lid-lagophthalmos-vsaq-1`, HAQ leaf 28).

## 1 January 2027 IST · Diseases of Eyelids SAQs 2–6

Earlier checkpoint. 237/339 draft answers from 338 source questions, 102 remaining. 13 LAQs, 102 SAQs and 122 VSAQ group entries. 247 SVGs and 43 tables. Chapters 1–12 drafted. Chapter 13 has 6/14. Baseline 8c253e5285e0485dac28a7a20a6dfe35a2a7c2af.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 27–28 control the five seven-mark SAQs. Ophthalmology-Coverage.csv indices 231–235 (zero-based) crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 27 S2 `oph-lid-stye` | 15, 367–368 | 23, 1046–1047 | Definition, causes, features, management. MSD Manual for compresses and drainage, Royal Children’s Hospital for orbital warning signs. |
| 27 S3 `oph-lid-chalazion` | 15, 368–369 | 23, 1048–1049 | Aetiology, features, complications and management. MSD Manual and EyeWiki for treatment and biopsy. Three-mark core for mixed cluster Aug 2015 and Jul/Aug 2017 NTRUHS, Apr 2026 Part II KNRUHS. |
| 28 S4 `oph-lid-entropion` | 15, 371–373 | 23, 1053–1057 | Classification, causes and type-specific treatment. EyeWiki Entropion. Apr 2026 Part II KNRUHS. |
| 28 S5 `oph-lid-trichiasis` | 15, 370–371 | 23, 1051–1053 | Definition, causes and treatment. EyeWiki Trichiasis and WHO trachoma control. Feb 2017 NTRUHS VSAQ represented by a short core within the SAQ. VSAQ 3 remains separate. |
| 28 S6 `oph-lid-lagophthalmos` | 15, 378 | 23, 1066–1067 | Causes, complications and treatment. EyeWiki Exposure Keratopathy and PMC6865187 for corneal protection and lid loading. Nov 2020 Suppl KNRUHS. |

Commercial review pending. Independently authored text, seven original diagrams and one treatment table. No clearance claimed.

Technical checks · Chapter 13 sequence, marks, reserved IDs, reference placement and HTML checked. All seven new SVGs rendered and inspected at 350 px. 250 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 237 distinct answers with all previous 232 objects unchanged. Read-only ENT model 667deaca983649268cbd8af93bbcd0312f756572 imported 141. Physical-device and release integration checks pending.

Next **Chapter 13 SAQ 7 — Ptosis — define, classify, causes and correction** (`oph-lid-ptosis`, HAQ leaf 28).

## 1 January 2027 IST · Disorders of Ocular Motility VSAQs 5–8 and Diseases of Eyelids SAQ 1

Earlier checkpoint. 232/339 draft answers from 338 source questions, 107 remaining. 13 LAQs, 97 SAQs and 122 VSAQ group entries. 240 SVGs and 42 tables. Chapters 1–12 drafted. Chapter 13 has 1/14. Baseline 395f9c436c5d1645726c7cb621c021bf16eb2906.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 27 controls order, numbering and category. Ophthalmology-Coverage.csv indices 226–230 (zero-based) crosswalk only. The reserved repeat ID for V5 preserves SAQ 3 separately. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 12 V5 `oph-motility-paralytic-vsaq-1` | 14, 353–355 | 22, 998 and 1003 | Causes and features. Feb 2018 NTRUHS refers to the SAQ cluster. Third nerve warning checked against PMC8727561. |
| 12 V6 `oph-motility-weakening` | 14, 358 | 21, 987–991 | Three named muscle weakening procedures. |
| 12 V7 `oph-motility-alignment` | 14, 350–351 | 21, 962–965 | Hirschberg reflex positions and cover test interpretation. |
| 12 V8 `oph-motility-terminology` | 14, 344–345 | 21, 955 and 972–973 | Alignment with and without fusion. |
| 13 S1 `oph-lid-blepharitis` | 15, 365–367 | 23, 1041–1044 | Causes, manifestations and treatment. Feb 2016 NTRUHS specifically tested squamous disease. EyeWiki, NHS and Indian antimicrobial stewardship review PMC9333024. |

Commercial review pending. Independent wording, three new diagrams and one comparison table. No clearance claimed.

Technical checks · Chapter 12 complete at four SAQs and eight VSAQs against HAQ leaves 26–27. Chapter 13 starts with SAQ 1. Checked sequence, categories, marks, reserved IDs, reference placement and HTML. Rendered 14 SVGs across both chapters at 350 px and inspected the three new diagrams. 245 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 232 distinct answers with all 227 previous objects unchanged. Read-only ENT model e4da9f21fcc69c9bc737791f8862f5ad0df0a327 imported 138. Physical-device and release integration checks pending.

Next **Chapter 13 SAQ 2 — Hordeolum externum (stye) — define, causes, clinical features and management** (`oph-lid-stye`, HAQ leaf 27).

## 1 January 2027 IST · Disorders of Ocular Motility SAQ 4 and VSAQs 1–4

Earlier checkpoint. 227/339 draft answers from 338 source questions, 112 remaining. 13 LAQs, 96 SAQs and 118 VSAQ group entries. 237 SVGs and 41 tables. Chapters 1–11 drafted. Chapter 12 has 8/12. Baseline 1f36475bd6d165e014d28c3577ee6d4a6e8ef5b9.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 26–27 control order, numbering and category. Ophthalmology-Coverage.csv indices 221–225 (zero-based) crosswalk only. V1 and V2 use reserved repeat IDs because the CSV reuses earlier IDs. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 26 S4 `oph-motility-comparison` | 14, 347 and 354–357 | 21, 955 and 22, 998 and 1003 | Paralytic versus concomitant squint, including the restrictive exception. |
| 26 V1 `oph-foundation-muscles-vsaq-1` | 14, 336–339 | 20, 923–930 and 933 | Six muscles, innervation and actions. EyeWiki Extraocular Muscles. Gaze chart uses patient’s perspective. |
| 27 V2 `oph-motility-amblyopia-vsaq-1` | 14, 342–343 | 21, 958–959 | Classification, causes and significance. AAPOS Amblyopia. Mixed cluster Jul/Aug 2017 and Jul 2018 NTRUHS, Nov 2020 Suppl and Apr 2026 Part II KNRUHS. Separate from SAQ 1. |
| 27 V3 `oph-motility-squint` | 14, 344 and 347 | 21, 955 and 22, 998 | Apparent, latent and manifest deviations, comitance and direction. |
| 27 V4 `oph-motility-pseudo` | 14, 344 and 350 | 20, 922 and 21, 961 | Definition and two examples. AAPOS Pseudostrabismus for clinical assessment. |

Commercial review pending. Independent wording, six original diagrams and two tables. Gaze comparison is qualitative. No clearance claimed.

Technical checks · Chapter 12 sequence, marks, reserved IDs, reference placement and HTML verified. All six new SVGs rendered and inspected at 350 px. 239 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 227 distinct answers with all 222 prior objects unchanged. Read-only ENT model 7fca6b85982711a9d686b45d4ec5c548c39f47a3 imported 137. Physical-device and release integration checks pending.

Next **Chapter 12 VSAQ 5 — Paralytic squint — causes and features** (`oph-motility-paralytic-vsaq-1`, HAQ leaf 27).

## 1 January 2027 IST · Neuro-Ophthalmology VSAQs 14–15 and Disorders of Ocular Motility SAQs 1–3

Earlier checkpoint. 222/339 draft answers from 338 source questions, 117 remaining. 13 LAQs, 95 SAQs and 114 VSAQ group entries. 231 SVGs and 39 tables. Chapters 1–11 drafted. Chapter 12 has 3/12. Baseline 8e5ddd433d930ba372041cd2dcbe925bcc9f2707.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 26 controls numbering and categories. Ophthalmology-Coverage.csv indices 216–220 (zero-based) crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 11 V14 `oph-neuro-demyelination` | 13, 317–318 | 18, 858 | Three names only. NBK608607 for current demyelinating disease terminology. |
| 11 V15 `oph-neuro-reflex` | 12, 304 | 19, 911–912 | AAPOS leucocoria referral guidance. Jun 2025 Suppl, Nov 2025 and Apr 2026 Suppl Part I KNRUHS are leucocoria cluster matches only. |
| 12 S1 `oph-motility-amblyopia` | 14, 342–343 and 353 | 21, 953–959 and 969–970 | Definition, causes and treatment with three-mark core. Indian consensus PMC7003594 and AAO PMC10701408. Mixed cluster Jul/Aug 2017 and Jul 2018 NTRUHS, Nov 2020 Suppl and Apr 2026 Part II KNRUHS. |
| 12 S2 `oph-motility-concomitant` | 14, 350–352 | 21, 954–959 and 967–969 | Clinical features and assessment. Jan 2015 NTRUHS features VSAQ retained as core under HAQ SAQ. PMC10117196 for neurological warning signs. |
| 12 S3 `oph-motility-paralytic` | 14, 353–357 | 22, 997–1003 and 1017 | Feb 2018 NTRUHS SAQ. PMC8727561 for imaging, AAPOS for sixth nerve palsy. |

Commercial review pending. Independent prose, six original diagrams and one table. No clearance claimed.

Technical checks · Chapter 11 complete at 6 SAQs and 15 VSAQs against HAQ leaves 24–26. Chapter 12 starts with SAQs 1–3. Checked order, marks, reserved IDs, reference placement and HTML. Rendered 25 SVGs across both chapters at 350 px and inspected all six new figures. 234 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 222 distinct answers with all previous 217 objects unchanged. Read-only ENT model 4a4fce9d7660d1d2519f002fcf03f6e27130c9ea imported 135. Physical-device and release integration checks pending.

Next **Chapter 12 SAQ 4 — Differentiation between paralytic and non-paralytic squint** (`oph-motility-comparison`, HAQ leaf 26).

## 1 January 2027 IST · Neuro-Ophthalmology VSAQs 9–13

Earlier checkpoint. 217/339 draft answers from 338 source questions, 122 remaining. 13 LAQs, 92 SAQs and 112 VSAQ group entries. 225 SVGs and 38 tables. Chapters 1–10 drafted. Chapter 11 has 19/21. Baseline ca261989ae79b88da6c6849891be80cec209c8a5.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 25–26 control the five three-mark questions. Ophthalmology-Coverage.csv indices 211–215 (zero-based) crosswalk only. V12 uses the reserved repeat ID to avoid a collision with the foundation answer. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 25 V9 `oph-neuro-secondary-atrophy` | 13, 327–329 | 18, 869–870 | Causes and fundus appearance after disc swelling. Right fundus drawing. |
| 25 V10 `oph-neuro-consecutive-atrophy` | 13, 327–328 | 18, 870 | Definition and exactly two causes. |
| 25 V11 `oph-neuro-nyctalopia` | 13, 329 | 7, 215 | Definition and causes of poor night vision. |
| 26 V12 `oph-foundation-dyschromatopsia-vsaq-1` | 13, 329–330 | 8, 255–256 | Classification and testing including suspected feigning. EyeWiki Color Vision for control plate. Inconsistent responses alone do not establish intent. |
| 26 V13 `oph-neuro-snow` | 6, 119 | 12, 505–506 | UV photokeratitis. College of Optometrists and EyeWiki for supportive care, no routine patching and follow-up. [Moorfields on corneal epithelial injury](https://www.moorfields.nhs.uk/eye-conditions/corneal-abrasion/diagnosis-and-treatment) for anaesthetic precautions. |

Commercial review pending. Independent prose and three original diagrams. No proprietary test plates reproduced. No clearance claimed.

Technical checks · Chapter 11 sequence, marks, reserved IDs, reference placement and HTML checked. Rendered and inspected all three new SVGs at 350 px. 228 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 217 distinct answers with all previous 212 objects unchanged. Read-only ENT model 4b437742cfb3f670a7ed65d12f441bd9afaae3c9 imported 132. Physical-device and release integration checks pending.

Next **Chapter 11 VSAQ 14 — Name three demyelinating diseases** (`oph-neuro-demyelination`, HAQ leaf 26).

## 1 January 2027 IST · Neuro-Ophthalmology VSAQs 4–8

Earlier checkpoint. 212/339 draft answers from 338 source questions, 127 remaining. 13 LAQs, 92 SAQs and 107 VSAQ group entries. 222 SVGs and 38 tables. Chapters 1–10 drafted. Chapter 11 has 14/21. Baseline ed691a9ad880d9897ebab6e11b7f279c23953f61.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 25 sets the order and category. All five are three-mark questions. Ophthalmology-Coverage.csv indices 206–210 (zero-based) used for comparison only. V6 and V7 use reserved IDs because the CSV repeats the SAQ IDs. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| V4 `oph-neuro-adie` | 13, 317 | 8, 280 | Tonic pupil, near response and reflexes. EyeWiki Adie Pupil. |
| V5 `oph-neuro-chronic-retrobulbar` | 13, 320 and 327 | 18, 874–877 | Exactly six causes. Historical terminology clarified. PMC8377028 and NBK499979 for medication and nutritional causes. |
| V6 `oph-neuro-neuritis-vsaq-1` | 13, 318–319 | 18, 862–863 | Signs only. HAQ cites Aug 2016 and Feb 2018 NTRUHS, Nov 2025 KNRUHS for the broader SAQ cluster. |
| V7 `oph-neuro-toxic-vsaq-1` | 13, 320 | 18, 874–877 | Acquired toxic optic neuropathy. Indian expert consensus PMC8837289 on ethambutol and NBK499979. |
| V8 `oph-neuro-primary-atrophy` | 13, 327–328 | 18, 869–870 | Causes and disc changes. Right fundus illustration. |

Commercial review pending. Independent wording and three original diagrams. No clearance claimed.

Technical checks · Verified Chapter 11 sequence, marks, reserved IDs, reference placement and HTML. Rendered and inspected three new SVGs at 350 px. 223 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 212 distinct answers with all previous 207 objects unchanged. Read-only ENT model f5acd1080edfc5d3de8d38a1cfe7e1570fcd704b imported 128. Physical-device and release integration checks pending.

Next **Chapter 11 VSAQ 9 — Secondary optic atrophy — causes and fundus appearance** (`oph-neuro-secondary-atrophy`, HAQ leaf 25).

## 1 January 2027 IST · Neuro-Ophthalmology SAQs 5–6 and VSAQs 1–3

Earlier checkpoint. 207/339 draft answers from 338 source questions, 132 remaining. 15/7/3-mark groups contain 13 LAQs, 92 SAQs and 102 VSAQ group entries respectively (historical marks preserved). 219 SVGs and 38 tables. Chapters 1–10 drafted. Chapter 11 has 9/21. Baseline bfb44bf2de29f9431858635a6faf3c822f86ed39.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 24–25 control order, numbering and categories. CSV indices 201–205 (zero-based) crosswalk only. K = Khurana 6th edition, chapter and printed pages. P = Parsons 23rd edition, chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and checks |
|---|---|---|---|
| 24 S5 `oph-neuro-atrophy` | 13, 325–329 | 18, 867–871 | Classification with examples, aetiology, features, differential and management. Feb 2016 and Jul/Aug 2017 NTRUHS cluster. NCBI NBK559130. |
| 24 S6 `oph-neuro-toxic` | 13, 320 | 18, 874–877 | Tobacco amblyopia, nutritional factors, clinical features, mimics and management. NCBI NBK499979. V7 remains separate. |
| 24 V1 `oph-neuro-tubular` | 10, 233 and 12, 288 and 23, 525 | 17, 787 | Causes of tubular vision. |
| 25 V2 `oph-neuro-rapd` | 13, 316–317 | 8, 279 | Swinging light test and three causes. Feb 2017 and Jul 2019 NTRUHS cluster. |
| 25 V3 `oph-neuro-argyll` | 13, 317 | 8, 280 and 26, 1227–1228 | Light–near dissociation and neurosyphilis. CDC guidance linked in chapter. |

Commercial review pending. Independent prose, one comparison table and six original diagrams. No clearance claimed.

Technical checks · Chapter 11 order, categories, marks, reserved IDs, reference placement and HTML checked. All six new SVGs rendered and inspected at 350 px. 218 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 207 distinct answers with the previous 202 objects unchanged. Read-only ENT model dc6548580ba41b10824298fe6fd0d6b728fa20b1 imported 124. Physical-device and release integration checks pending.

Next **Chapter 11 VSAQ 4 — Adie's Pupil** (`oph-neuro-adie`, HAQ leaf 25).

## 1 January 2027 IST · Retina VSAQ 9 and Neuro-Ophthalmology SAQs 1–4

Earlier checkpoint. 202/339 draft answers from 338 source questions, 137 remaining. 13 LAQs, 90 SAQs, 99 VSAQ group entries. 213 SVGs and 37 tables. Chapters 1–10 drafted. Chapter 11 has 4/21. Baseline 0cf4fc11da59d62a8d58de94c165221b6d1b6f58.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 24 controls order and categories. CSV indices 196–200 (zero-based) crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| V9 `oph-retina-enucleation-vsaq-1` | 12, 307–308 and 26, 608 | 19, 916 | Nov 2020 Suppl NTRUHS. Definition and indications. P for tumour context. NBK562144. |
| S1 `oph-foundation-pathway-saq-1` | 13, 310–315 | 4, 85–88 | Visual pathway with diagram. Reserved ID distinct from foundation. |
| S2 `oph-neuro-neuritis` | 13, 318–320 | 18, 856–864 | Optic neuritis and disc changes. Indian consensus PMC13485077, PMC9795707 and NEMOS PMC10770020. |
| S3 `oph-neuro-retrobulbar` | 13, 318–320 | 18, 858–864 | Retrobulbar presentation, differential and management. Same neuritis sources. Shared S2–3 cluster Aug 2016 and Feb 2018 NTRUHS, Nov 2025 KNRUHS. |
| S4 `oph-neuro-papilloedema` | 13, 323–326 | 18, 839–849 | Fundus changes and emergency evaluation. IIH consensus PMC6166610. Mixed SAQ/VSAQ cluster Jan 2015, Jul 2018, Nov 2020 Suppl NTRUHS and Jun 2025 Suppl KNRUHS. |

Commercial review pending. Independent prose and seven new diagrams. No clearance claimed.

Technical checks · Retina 24/24 including two added SAQs and no printed VSAQ 6 checked against HAQ leaves 21–24. Chapter 11 order, marks, reference sections, reserved IDs, annotations and HTML verified. Rendered all 46 SVGs in both chapters at 350 px. 213 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 202 distinct answers with all 197 previous objects unchanged. Read-only ENT model fa0e8e023d8a8f3022f9f12e8cc504e667f0fa9a imported 121. Physical-device and release integration checks pending.

Next **Chapter 11 SAQ 5 — Optic atrophy — aetiology, clinical features, differential diagnosis and management, classify with examples** (`oph-neuro-atrophy`, HAQ leaf 24).

## 1 January 2027 IST · Retina VSAQs 3, 4, 5, 7 and 8

Earlier checkpoint. 197/339 draft answers from 338 source questions, 142 remaining. 13 LAQs, 86 SAQs, 98 VSAQ group entries. 206 SVGs and 35 tables. Chapters 1–9 drafted. Chapter 10 has 23/24. Baseline 2c9bf4f40f07b48a51ca4e45cd4902d7fb3d2b7f.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 23–24 set these five three-mark items. No VSAQ 6 appears in the master. CSV indices 191–195 (zero-based) crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 23 V3 `oph-retina-pigmentosa-associations` | 12, 288–289 | 17, 789 | Syndromic associations only. No parent-topic dates assigned. |
| 23 V4 `oph-retina-photic` | 12, 291–292 | 17, 782 | Photo retinitis interpreted as photic macular injury. OCT and course PMC11309525, NASA eclipse precautions. |
| 23 V5 `oph-retina-detachment-vsaq-1` | 12, 299–301 | 17, 794 and 802–805 and 28, 1286 | Classification, three surgical modalities and three trauma mechanisms. Interpreted “accidental” as traumatic. NEI, PMC504099 and PMC11543839. Feb 2017 NTRUHS and Nov 2025 KNRUHS mixed SAQ/LAQ cluster. |
| 23 V7 `oph-retina-retinoblastoma-vsaq-1` | 12, 304–307 | 19, 909–916 | Stages, pathology, presentation and treatment. Aug 2015 NTRUHS stages VSAQ. ICMR and NCI PDQ. |
| 24 V8 `oph-retina-sturge-weber` | 12, 309 | 23, 1084–1085 | Definition and cutaneous, ocular and neurological features. Consensus PMC9107097. |

Commercial review pending. Independent prose, four original diagrams and one table. No clearance claimed.

Technical checks · Chapter 10 sequence, marks, reference section, reserved IDs, annotations and HTML checked. Four new SVGs rendered at 350 px. 207 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 197 distinct answers with all 192 previous objects unchanged. Read-only ENT model 9c2ee0a331df8fb94bfa9fd7cd19eaad385b3c7f imported 117. Physical-device and release integration checks pending.

Next **Chapter 10 VSAQ 9 — Enucleation — Define & Indications** (`oph-retina-enucleation-vsaq-1`, HAQ leaf 24). Complete the chapter checks after V9.

## 1 January 2027 IST · Retina SAQs 12, A1, A2 and VSAQs 1–2

Earlier checkpoint. 192/339 draft answers from 338 source questions, 147 remaining. 13 LAQs, 86 SAQs, 93 VSAQ group entries. 202 SVGs and 34 tables. Chapters 1–9 drafted. Chapter 10 has 18/24. Baseline b49bfea857b9dcf24817a5fbf0a610cac7c4ea01.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 23 sets the three seven-mark SAQs and two three-mark VSAQs. CSV indices 186–190 (zero-based) crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| S12 `oph-retina-pregnancy` | 12, 274–276 | 17, 764–765 | Pregnancy retinopathy. NHM India CEmONC 2024, NICE NG133 and NBK576389. Birth timing based on obstetric assessment. No parent-topic exam date assigned. |
| SAQ A1 `oph-retina-angiography` | 23, 517–518 | 9, 315–318 | Feb 2016 and Jul 2019 NTRUHS. Indications, technique and complications. Adult dose and hypersensitivity checked against DailyMed FLUORESCITE 10%. |
| SAQ A2 `oph-retina-rop` | 12, 283–284 | 17, 760–764 | Apr 2026 Suppl Part-I KNRUHS. ICROP3 PMC10979521 for current zone, stage, vascular status and aggressive ROP terminology. |
| V1 `oph-retina-hypertension-grades-vsaq-1` | 12, 274–275 | 17, 743–746 | Signs. Jan 2015 NTRUHS SAQ history. NICE NG136 urgent referral. Separate from S4. |
| V2 `oph-retina-pdr-vsaq-1` | 12, 278–279 | 17, 749 and 755–756 | Fundus picture with three-mark core. Mixed DR cluster Feb 2016 and Feb 2019 NTRUHS, Jun 2025 Suppl and Apr 2026 Suppl Part-I and Part-II KNRUHS. Separate from S5 and L1. |

Commercial review pending. Independent prose and seven new figures. No clearance claimed.

Technical checks · Completed existing SAQ group and opened VSAQs inside Chapter 10. Checked order, marks, reserved IDs, annotations, references and HTML. Seven new SVGs rendered at 350 px. 202 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 192 distinct answers with all 187 previous objects unchanged. Read-only ENT model 310e92fbca2bbffb887711e55a10eccdad0db38d imported 116. Physical-device and release integration checks pending.

Next **Chapter 10 VSAQ 3 — Retinitis Pigmentosa — Systemic Associations** (`oph-retina-pigmentosa-associations`, HAQ leaf 23). Continue the existing VSAQ group.

## 1 January 2027 IST · Retina SAQs 7–11

Earlier checkpoint. 187/339 draft answers from 338 source questions, 152 remaining. 13 LAQs, 83 SAQs, 91 VSAQ group entries. 195 SVGs and 34 tables. Chapters 1–9 drafted. Chapter 10 has 13/24. Baseline 9c4e66d90a2b18b3ac08bfa28ff32eaaeda4938c.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 22–23 set the five seven-mark SAQs. CSV indices 181–185 (zero-based) crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 22 S7 `oph-retina-detachment` | 12, 299–302 | 17, 791–805 | Definition, classification, findings and RRD management. Feb 2017 NTRUHS and Nov 2025 KNRUHS mixed SAQ/LAQ history. NEI surgery and RCOphth gas precautions. |
| 22 S8 `oph-retina-retinoblastoma` | 12, 303–307 | 19, 909–917 | Classical clinical stages, histology, presentation and management. Aug 2015 NTRUHS stages VSAQ. ICMR and NCI PDQ for staging work-up and care. |
| 22 S9 `oph-retina-leukocoria` | 12, 304–307 | 19, 911–917 | White reflex differential and retinoblastoma care. Jun 2025 Suppl, Nov 2025 and Apr 2026 Suppl Part-I KNRUHS refer to the leukocoria VSAQ cluster. AAPOS, ICMR and NCI PDQ. |
| 22 S10 `oph-retina-enucleation` | 12, 307–308 and 26, 608 | 19, 916–917 and 33, 1465–1467 | Indications, contraindications, technique. Nov 2020 Suppl NTRUHS indications VSAQ. Parsons for tumour surgery and instruments. StatPearls, EyeWiki and open-globe meta-analysis for cautions. |
| 23 S11 `oph-foundation-retina-saq-1` | 12, 264–266 | 1, 40–41 | Ten layers from choroid to vitreous. Separate reserved SAQ identity. No parent-cluster dates assigned. |

Commercial review pending. Independent prose, eight original figures and one differential diagnosis table. No clearance claimed.

Technical checks · Chapter 10 order, marks, reference section, reserved IDs, annotations and HTML checked. Eight new SVGs rendered at 350 px. 197 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 187 distinct answers with all 182 previous objects unchanged. Read-only ENT model ceffd6528f179629ed378d3f5a9cd32266a09f19 imported 115. Physical-device and release integration checks pending.

Next **Chapter 10 SAQ 12 — Describe Retinopathy of toxemia in pregnancy** (`oph-retina-pregnancy`, HAQ leaf 23). Continue the existing SAQ group.

## 1 January 2027 IST · Retina SAQs 2–6

Earlier checkpoint. 182/339 draft answers from 338 source questions, 157 remaining. 13 LAQs, 78 SAQs, 91 VSAQ group entries. 187 SVGs and 33 tables. Chapters 1–9 drafted. Chapter 10 has 8/24. Baseline 370347a0f08b33a4c102c75b856f91d0a81dc519.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 22 sets all five seven-mark SAQs. CSV indices 176–180 (zero-based) crosswalk only. K = Khurana 6th ed., chapter 12 printed pages. P = Parsons 23rd ed., chapter 17 PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| S2 `oph-retina-crvo` | 270–273 | 771–775 | Aetiology, mechanism, presentation, differential and treatment. VRSI March 2022 and RCOphth PMC9046155 for work-up, injection, laser and surveillance. |
| S3 `oph-retina-occlusions` | 269–273 | 768–775 | Paired fundus drawings and sequelae, AHA emergency pathway and RCOphth guidance. No parent-cluster dates assigned to S2 or S3. |
| S4 `oph-retina-hypertension-grades` | 274–275 | 743–746 | Jan 2015 NTRUHS. Keith–Wagener–Barker grades with emphasis on III. NICE NG136 referral guidance. |
| S5 `oph-retina-pdr` | 278–282 | 755–760 | Fundus, complications and treatment. NICE NG242. Mixed HAQ topic cluster Feb 2016 and Feb 2019 NTRUHS, Jun 2025 Suppl and Apr 2026 Suppl Part-I and Part-II KNRUHS. Separate from L1. |
| S6 `oph-retina-pigmentosa` | 287–289 | 787–789 | Aug 2015 and Feb 2019 NTRUHS. Inheritance, mechanisms, clinical variants, fundus and rehabilitation. NEI, PMC9149278 and EMA eligibility criteria. No claim of local gene therapy availability. |

Commercial review pending. Independently written notes, ten new figures and one comparison table. No clearance claimed.

Technical checks · Chapter 10 order, marks, reference section, reserved IDs, annotations and HTML checked. Ten new SVGs rendered at 350 px. 192 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 182 distinct answers with all 177 previous objects unchanged. Read-only ENT model ddf54f076d82284c0419e3f57bfe7f187a6542f6 imported 113. Physical-device and release integration checks pending.

Next **Chapter 10 SAQ 7 — (Rhegmatogenous) retinal detachment — define, classify, clinical features and management** (`oph-retina-detachment`, HAQ leaf 22). Continue the existing SAQ group.

## 1 January 2027 IST · Vitreous VSAQs 3–4 and Retina LAQs 1–2, SAQ 1

Earlier checkpoint. 177/339 draft answers from 338 source questions, 162 remaining. 13 LAQs, 73 SAQs, 91 VSAQ group entries. 177 SVGs and 32 tables. Chapters 1–9 drafted. Chapter 10 has 3/24. Baseline 5f603123a946c872eb42544baef60dce2979adb9.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 21–22 determine order and categories. CSV indices 171–175 (zero-based) used for crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 21 V3 `oph-vitreous-synchysis` | 11, 260 | 17, 818 | Synchysis scintillans, corrected spelling as in the HAQ heading. |
| 21 V4 `oph-vitreous-haemorrhage-vsaq-1` | 11, 260–261 | 17, 822–824 | Causes and exactly three complications. Feb 2016 NTRUHS SAQ topic history. Separate from S1. Indian J Ophthalmol PMID 36588205. |
| 21 L1 `oph-retina-diabetic` | 12, 277–282 | 17, 748–760 | Proliferative disease, all five subparts. HAQ “ETDR” interpreted as ETDRS. ASRS grading, AIOS and VRSI referral consensus, NICE NG242. HAQ cluster Feb 2016 and Feb 2019 NTRUHS, Jun 2025 Suppl and Apr 2026 Suppl Part-I and Part-II KNRUHS includes SAQ variants. |
| 21 L2 `oph-retina-hypertensive` | 12, 273–276 | 17, 743–747 | All three subparts. Jan 2015 NTRUHS history was an SAQ. Retain HAQ LAQ placement. NICE NG136 and BIHS PMC10539169 distinguish referral from inpatient BP management. |
| 22 S1 `oph-retina-crao` | 12, 269–270 | 17, 768–770 | Causes, features, differential and treatment. AHA stroke pathway, NHS giant cell arteritis guidance, THEIA PMID 41109232 and TenCRAOS PMID 41604638. No cherry-red spot cluster dates assigned. |

Commercial review pending. Independent prose and eleven new diagrams. No clearance claimed.

Technical checks · Vitreous 6/6 (2 SAQs, 4 VSAQs) checked against HAQ leaf 21. Retina sequence, marks, reserved IDs, HTML, annotation identities and reference sections checked. All 17 SVGs in these chapters rendered at 350 px. Corrected an unsupported opacity attribute before upload. 187 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 177 distinct questions with all 172 previous objects unchanged. Read-only ENT model 90449dcb6c74b42290a427fe1a16f4de14b9df5c imported 112. Physical-device and release integration checks pending.

Next **Chapter 10 SAQ 2 — Describe central retinal vein occlusion (CRVO) — aetiology, pathogenesis, clinical features, differential diagnosis and treatment** (`oph-retina-crvo`, HAQ leaf 22). Continue the existing SAQ group.

## 1 January 2027 IST · Glaucoma A1 and Diseases of Vitreous SAQs 1–2, VSAQs 1–2

Earlier checkpoint. 172/339 draft answers from 338 source questions, 167 remaining. 11 LAQs, 72 SAQs, 89 VSAQ group entries. 166 SVGs and 30 tables. Chapters 1–8 drafted. Chapter 9 has 4/6. Baseline 6c43f4f4814a43540ce8c7aa85537986dd07db51.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 20–21 determine order and categories. CSV indices 166–170 (zero-based) crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 20 V A1 `oph-glaucoma-deep-chamber` | 4, 40 and 9, 217 and 10, 226 and 23, 503 | 15, 645 and 16, 720 | Apr 2026 Suppl Part-I KNRUHS. Causes and open globe precautions (EyeWiki). |
| 21 S1 `oph-vitreous-haemorrhage` | 11, 259–261 | 17, 822–827 | Feb 2016 NTRUHS. Causes and management. Indian J Ophthalmol PMID 36588205, AAO retinal breaks guidance and EyeWiki for urgent assessment and vitrectomy. |
| 21 S2 `oph-vitreous-pars-planitis` | 8, 161 | 14, 553–554 | Jan 2024 KNRUHS. SUN criteria PMC8634775 distinguish idiopathic pars planitis from associated intermediate uveitis. EyeWiki for current management. |
| 21 V1 `oph-vitreous-opacities` | 11, 259–260 | 17, 817–818 | Types and examples, urgent retinal warning. |
| 21 V2 `oph-vitreous-asteroid` | 11, 260 | 17, 817–818 | Appearance, distinction from settling crystals and treatment. PMC10290459. |

Commercial review pending. Six new original diagrams and independent prose. No clearance claimed.

Technical checks · Glaucoma 24/24 (2 LAQs, 9 SAQs and 13 VSAQs) checked against HAQ leaves 18–20 including both repeated numbers and added A1. Verified Chapter 9 sequence, marks, reserved IDs, HTML structure, annotation identities and reference sections. Rendered all 33 Glaucoma SVGs and six Vitreous SVGs at 350 px. 181 unique HTML IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 172 unique answers with all 167 previous objects unchanged. Read-only ENT model 4a7fbda2b9739232e8e0e68a7b2a245ba31e0f45 imported 109. Physical-device and release integration checks pending.

Next **Chapter 9 VSAQ 3 — Synchysis scintillans** (`oph-vitreous-synchysis`, HAQ leaf 21). Keep VSAQ 4 separate from SAQ 1 using `oph-vitreous-haemorrhage-vsaq-1`.

## 31 December 2026 IST · Glaucoma VSAQs 6 (second occurrence) to 10

Earlier checkpoint. 167/339 draft answers from 338 source questions, 172 remaining. 11 LAQs, 70 SAQs, 86 VSAQ group entries. 160 SVGs and 30 tables. Chapters 1–7 drafted. Glaucoma 23/24. Baseline fea562373608c1fea0b54a65c31c978238f2723f.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 20 sets the order and VSAQ category. All five carry the standard 3 marks. No parent-topic exam dates assigned. CSV indices 161–165 (zero-based) crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and additional evidence |
|---|---|---|---|
| V6 repeated `oph-glaucoma-flecks` | 10, 246 | 16, 704 | Glaukomflecken after acute angle closure. EyeWiki on primary and secondary closure. |
| V7 `oph-glaucoma-steroid` | 10, 251 | 16, 714 | Outflow resistance and optic nerve injury. EyeWiki on steroid-induced glaucoma. |
| V8 `oph-glaucoma-mitomycin` | 5, 88, 94 and 10, 255 | 10, 356 and 11, 414 and 16, 725 | Ophthalmic uses and toxicity. PMC12184863 and PMID 33326173 for surgical applications and haze prevention. |
| V9 `oph-glaucoma-drugs` | 19, 450–453 | 16, 724 | Mechanism groups with examples. EyeWiki topical medication review for Rho kinase inhibition. |
| V10 `oph-foundation-aqueous-vsaq-1` | 10, 222–223 | 2, 54–55 and 16, 681 | Labelled outflow pathways. Reserved suffix distinguishes the earlier foundation entry. |

Commercial review pending. Independently written notes and four original diagrams. No copyright clearance claimed.

Technical checks · Verified group order, marks, reference placement and annotation IDs. 175 unique HTML IDs. Four SVGs rendered at 350 px. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 imported 167 distinct questions with all 162 previous objects unchanged. Read-only ENT model 495774a968b968f167bb45f5bb304d1cb56cfdc4 imported 104. Physical-device and release integration checks pending.

Next **Chapter 8 VSAQ A1 — Causes for Deep Anterior Chamber** (`oph-glaucoma-deep-chamber`, HAQ leaf 20, Apr 2026 Suppl Part-I KNRUHS). Complete the chapter checks after A1.

## 31 December 2026 IST · Glaucoma VSAQs 3, 4, 5, 6 and repeated 5

Earlier checkpoint. 162/339 draft answers from 338 source questions, 177 remaining. 11 LAQs, 70 SAQs, 81 VSAQ group entries. 156 SVGs and 30 tables. Chapters 1–7 drafted. Glaucoma 18/24. Baseline 961a42ceb40e5a8882fd27baad31eddadb3db230.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 19–20 control all five three-mark items. CSV indices 156–160 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 19 V3 `oph-glaucoma-pseudoexfoliation` | 10, 250–251 | 16, 715–716 | Syndrome and secondary glaucoma. PMC10442753. |
| 19 V4 `oph-glaucoma-optical-iridectomy` | 6, 135 and 26, 607 | 12, 463 | Parsons for corneal scar context only. Optical aperture and patient selection from K and Vajpayee et al. PMID 10336025. |
| 20 V5 `oph-glaucoma-disc` | 10, 230–232 | 16, 685–686, 696 | Read “Optical Disc” as optic disc. Feb 2017 NTRUHS SAQ extension. |
| 20 V6 `oph-glaucoma-fields` | 10, 233–234 | 16, 686–687, 691 | Jul 2018 NTRUHS and Jun 2025 supplementary KNRUHS SAQ history. |
| 20 V5 repeated `oph-uvea-bombe-vsaq-1` | 8, 156–157 and 10, 241, 249 | 14, 548 and 16, 708–709 | Iris bombé definition and causes. Nov 2020 supplementary NTRUHS SAQ history. Distinct from the Uvea SAQ. |

Commercial review pending. Original prose and six new figures. No clearance claimed.

Technical checks · Extended existing VSAQ group before references. Preserved repeated printed number 5 and unique reserved IDs. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 162 unique questions, prior 157 objects identical. 170 distinct HTML IDs. Verified marks, order, annotation IDs, references and six rendered SVGs at 350 px. Read-only ENT model 1528b5c7ff06700e051d984d4f15941495f3bffb imported 101 entries. Physical-device and release integration checks pending.

Next **Chapter 8 VSAQ 6 (second printed 6) — Glaukomflecken** (`oph-glaucoma-flecks`, HAQ leaf 20). Continue the existing VSAQ group.

## 31 December 2026 IST · Glaucoma SAQs 7–9 and VSAQs 1–2

Earlier checkpoint. 157/339 draft answers from 338 source questions, 182 remaining. 11 LAQs, 70 SAQs, 76 VSAQ group entries. 150 SVGs and 30 tables. Chapters 1–7 drafted. Glaucoma 13/24. Baseline e2f7e48823689f68b61221fa474817bcc890e974.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 19 controls all five items. CSV indices 151–155 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| S7 `oph-glaucoma-lens-induced` | 10, 248–249 | 16, 711–713 | Clinical features and treatment with three-mark types core. Jan 2015 NTRUHS and Apr 2026 supplementary Part I KNRUHS SAQ/VSAQ cluster. AAO EyeNet lens-induced glaucoma and EGS sixth edition for miotic caution. |
| S8 `oph-glaucoma-iridectomy` | 6, 135 and 10, 253 and 26, 607 | 16, 706–707, 717 and 19, 900 | Excision patterns, indications and complications. Royal College angle-closure guidance and PMC6950943. Laser iridotomy option in Nov 2025 MCQ excluded from theory history. |
| S9 `oph-glaucoma-trabeculectomy` | 10, 254–255 and 26, 607 | 16, 725–728 | Indications and complications. Aug 2015 NTRUHS SAQ. NICE NG81, PMC5100471 and PMC3588120. |
| V1 `oph-glaucoma-phacolytic` | 10, 248 | 16, 711–713 | Independent three-mark answer. Apr 2026 supplementary Part I KNRUHS types question component only. AAO EyeNet. |
| V2 `oph-glaucoma-neovascular` | 10, 250 | 16, 710 | Aetiology and clinical features only. Indian Journal of Ophthalmology PMC7942095. No separate sitting inferred from rubeosis or diabetic retinopathy. |

Commercial review pending. Original prose, six new figures and one table. No clearance claimed.

Technical checks · Completed the existing SAQ group and opened the VSAQ group in oph-glaucoma before references. Unmodified isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 157 unique questions. All previous 152 objects unchanged. Verified order, marks, annotation IDs, 165 distinct HTML IDs, chapter references and six rendered SVGs at 350 px. Read-only ENT model 9ae1f315eeffb47840913a7f7c41a8e6950f89c1 imported 98 entries. Physical-device and release integration checks pending.

Next **Chapter 8 VSAQ 3 — Pseudoexfoliation syndrome / glaucoma** (`oph-glaucoma-pseudoexfoliation`, HAQ leaf 19). Continue the existing VSAQ group.

## 31 December 2026 IST · Glaucoma SAQs 2–6

Earlier checkpoint. 152/339 draft answers from 338 source questions, 187 remaining. 11 LAQs, 67 SAQs, 74 VSAQ group entries. 144 SVGs and 29 tables. Chapters 1–7 drafted. Glaucoma 8/24. Baseline 7d896c72a4c4ef43e5ebcbada76265e162bea961.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 18–19 control all five seven-mark SAQs. CSV indices 146–150 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter 10 printed pages. P = Parsons 23rd ed., chapter 16 PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 18 S2 `oph-glaucoma-congenital` | 226–228 | 718–723 | Buphthalmos clinical features and management. Nov 2020 supplementary NTRUHS and Nov 2025 KNRUHS LAQ/SAQ cluster. Indian PCG review PMC13002012 and DailyMed brimonidine. |
| 18 S3 `oph-glaucoma-poag-care` | 230–238 | 685–687, 691, 696–699, 724–725 | Disc, fields and medicines with a three-mark core. Subtopic SAQ/VSAQ history only, Feb 2017 and Jul 2018 NTRUHS, Nov 2020 supplementary and Jun 2025 supplementary KNRUHS. ICMR, NICE NG81 and DailyMed timolol. |
| 18 S4 `oph-glaucoma-angle-closure` | 240–247 | 700–707 | Causes, traditional clinical presentations, current diagnostic distinctions and treatment. Royal College angle-closure guidance. Aug 2015 and Jul 2019 NTRUHS LAQ overlap for S4–5. |
| 19 S5 `oph-glaucoma-acute-care` | 244–246 | 703–707 | Acute presentation, differential and management. EGS sixth edition for pilocarpine timing, PMC11672352 for initial adult acetazolamide, Royal College guidance and DailyMed timolol, acetazolamide and mannitol. |
| 19 S6 `oph-glaucoma-chronic-closure` | 246–247 | 702–707, 724–725 | Chronic synechial closure, indentation and ongoing treatment. EyeWiki Gonioscopy, ICMR and Royal College guidance. Jul 2019 LAQ component only. |

Commercial review pending. Original prose, eight new figures and three tables. No clearance claimed.

Technical checks · Extended the existing Glaucoma SAQ group before references. Unmodified isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 152 unique questions. All 147 previous objects unchanged. Verified reserved order, marks, annotation IDs, 160 distinct HTML IDs, chapter references and eight rendered SVGs at 350 px. Read-only ENT model ae6caffe1a881182d7636d1aa2f440529c5532d3 imported 95 entries. Device and release integration checks pending.

Next **Chapter 8 SAQ 7 — Lens-induced glaucoma — clinical features and treatment** (`oph-glaucoma-lens-induced`, HAQ leaf 19). Continue the existing SAQ group.

## 31 December 2026 IST · Lens VSAQs 16–17 and Glaucoma LAQs 1–2, SAQ 1

Earlier checkpoint. 147/339 draft answers from 338 source questions, 192 remaining. 11 LAQs, 62 SAQs, 74 VSAQ group entries. 136 SVGs and 26 tables. Chapters 1–7 drafted. Lens 30/30, Glaucoma 3/24. Baseline c41e885eafee3a55175416d405cd2d6dbc29f753.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 18 governs all five items. CSV indices 141–145 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| 7 V16 `oph-lens-lenticonus` | 9, 218 | 15, 644 | Both surfaces illustrated. For the differing textbook associations, GeneReviews NBK1207 supports anterior lenticonus as the characteristic Alport finding. No historical appearance attributed. |
| 7 V17 `oph-lens-trauma` | 18, 430 | 28, 1294–1295 | Three-mark core and separate extension for November 2025 KNRUHS SAQ history. EyeWiki Ruptured Globe and PMC10506620 for open globe precautions and surgical timing. |
| 8 L1 `oph-glaucoma-poag` | 10, 225, 229–239 | 16, 684–687, 691–699, 724–732 | A–E, including paired disc and field findings. Jul/Aug 2017 NTRUHS, April 2026 supplementary Part I and April 2026 Part II KNRUHS. ICMR glaucoma workflow, NICE NG81 and DailyMed timolol. |
| 8 L2 `oph-glaucoma-acute-closure` | 10, 240–241, 244–246 | 16, 700–707 | A–D, acute attack. August 2015 and July 2019 NTRUHS. EGS 6th edition for pressure-dependent pilocarpine timing, PMC11672352 for adult acetazolamide initial dose, Royal College angle-closure guidance for definitive and fellow-eye care. DailyMed acetazolamide, timolol and mannitol safety checks. |
| 8 S1 `oph-glaucoma-closure-mechanisms` | 10, 240–241, 248–253 | 16, 700–702, 708–717 | Primary and secondary mechanisms only. EyeWiki primary vs secondary closure and drug-associated effusions. No separate history inferred from L2. |

Lens boundary check · Compared HAQ leaves 15–18 with 2 LAQs, 11 SAQs and 17 VSAQs. All 30 in order with reserved IDs, matching group marks, question-level source records and a single final reference section. Rendered all 40 Lens SVGs and checked the two tables structurally. Earlier answers unchanged.

Commercial review pending. Original prose, eleven new figures and three tables. No clearance claimed.

Technical checks · Started chapter oph-glaucoma. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 147 unique questions with all prior 142 objects unchanged. Verified 155 distinct HTML IDs, annotation IDs, marks, references and rendered new figures at 350 px. Read-only ENT model e91a75605419591b34f78031c38b2836fb5da5d3 imported 93 entries. Physical-device and release integration checks pending.

Next **Chapter 8 SAQ 2 — Write about buphthalmos (congenital / infantile glaucoma) — clinical features and management** (`oph-glaucoma-congenital`, HAQ leaf 18). Continue the existing SAQ group.

## 31 December 2026 IST · Lens VSAQs 11–15

Earlier checkpoint. 142/339 draft answers from 338 source questions, 197 remaining. 9 LAQs, 61 SAQs, 72 VSAQ group entries. 125 SVGs and 23 tables. Chapters 1–6 drafted. Lens 28/30. Baseline dac13fd02695a53e5bbe1b20d3e570fba5f5b53b.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 17 governs all five three-mark VSAQs. CSV indices 136–140 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| V11 `oph-lens-materials` | 9, 208 | 15, 667, 670–671 | Optic and haptic materials. IOL types history excluded from this item. |
| V12 `oph-lens-hyphaema-vsaq-1` | 9, 213 and 18, 429 | 15, 672 and 28, 1292–1293 | Definition, causes and complications only. Jan 2024 KNRUHS. AAO EyeWiki Hyphema. Separate from SAQ 7. |
| V13 `oph-lens-pco-vsaq-1` | 9, 214–215 | 15, 673–675 | Definition, patterns and treatment. Feb 2019 and Nov 2020 supplementary NTRUHS SAQ/VSAQ cluster. Separate three-mark prompt alongside SAQ 8. Moorfields laser capsulotomy guidance. |
| V14 `oph-lens-subluxation` | 9, 215–216 | 15, 644–645 | Acquired causes and inherited syndromes. Usual directions shown for a right eye. Zonular support review PMC8139560. |
| V15 `oph-lens-capsulotomy` | 9, 201–203, 215 | 15, 658, 675 | Jul/Aug 2017 NTRUHS. Anterior approaches and posterior laser indication. Moorfields laser capsulotomy guidance. |

Commercial review pending. Original prose and seven new figures. No clearance claimed.

Technical checks · Extended the existing VSAQ group. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 142 unique questions with all prior 137 objects unchanged. Verified reserved order, marks, 149 unique HTML IDs, references and seven rendered SVGs at 350 px. Read-only ENT model ed6a6ebb04d2cc253922af24c7315ac389018480 imported 87 entries. Physical-device and release integration checks pending.

Next **Chapter 7 VSAQ 16 — Lenticonus** (`oph-lens-lenticonus`, HAQ leaf 18). Follow with VSAQ 17 and validate the full Lens chapter before Chapter 8.

## 31 December 2026 IST · Lens VSAQs 6–10

Earlier checkpoint. 137/339 draft answers from 338 source questions, 202 remaining. 9 LAQs, 61 SAQs, 67 VSAQ group entries. 118 SVGs and 23 tables. Chapters 1–6 drafted. Lens 23/30. Baseline 8c2d4ec69428749b24e24288b717d5d7465571ee.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 17 governs all five three-mark VSAQs. CSV indices 131–135 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter 9 printed pages. P = Parsons 23rd ed., chapter 15 PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| V6 `oph-lens-metabolic` | 193–194 | 630–632 | Metabolic causes and osmotic mechanism. |
| V7 `oph-lens-complicated-vsaq-1` | 194 | 628–629 | Causes and clinical features only. Separate from SAQ 4. April 2026 Part II causes of cataract is related material only for V6–7. |
| V8 `oph-lens-phaco` | 198–199, 203–205 | 655–657 | Advantages over conventional large-incision ECCE. April 2026 supplementary Part I KNRUHS energy MCQ is related only. No theory occurrence credited. |
| V9 `oph-lens-ecce` | 187, 201, 205 | 642, 652, 659 | Adult techniques, laser assistance and paediatric variants. FLACS review PMC10875176. |
| V10 `oph-lens-sics` | 198–199, 202–204 | 655–656, 659 | Manual SICS principle, steps and advantages. MSICS techniques PMC13148583. April 2026 supplementary Part I KNRUHS SAQ covered early complications only. |

Commercial review pending. Original text and four new figures. No clearance claimed.

Technical checks · Extended the existing VSAQ group. Removed unsupported SVG font-weight before upload. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 137 unique questions with all prior 132 objects unchanged. Verified reserved order, marks, 144 unique HTML IDs, references and four rendered SVGs at 350 px. Read-only ENT model 1e3e933eb1365fb33070ab0f270ac94dc9341c4c imported 84 entries. Physical-device and release integration checks pending.

Next **Chapter 7 VSAQ 11 — Materials used in manufacturing of IOLs** (`oph-lens-materials`, HAQ leaf 17). Continue the existing VSAQ group.

## 31 December 2026 IST · Lens VSAQs 1–5

Earlier checkpoint. 132/339 draft answers from 338 source questions, 207 remaining. 9 LAQs, 61 SAQs, 62 VSAQ group entries. 114 SVGs and 23 tables. Chapters 1–6 drafted. Lens 18/30. Baseline 85917fd3948d5771a9b88d93e1d7037cf4408035.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 16–17 govern these three-mark VSAQs. CSV indices 126–130 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter 9 printed pages. P = Parsons 23rd ed., chapter 15 PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 16 V1 `oph-lens-anatomy` | 179–180 | 615 | Parts with labelled sagittal section. April 2026 Part II KNRUHS SAQ overlaps the anatomy component. |
| 16 V2 `oph-lens-nuclear` | 190–191 | 621, 628 | Central opacity, refraction and slit-lamp appearance. |
| 16 V3 `oph-lens-immature-vsaq-1` | 190–191 | 620–623 | Symptoms alone. Reserved separate ID preserves SAQ 9. |
| 16 V4 `oph-lens-morgagnian` | 189–190, 192–193 | 626–627 | Liquefied cortex and dependent nucleus. AAO EyeNet lens-induced glaucoma review for phacolytic emergency management. |
| 17 V5 `oph-lens-second-sight` | 190–191 | 621, 628 | Feb 2019 NTRUHS and Nov 2020 supplementary KNRUHS VSAQ. MSD Manual Professional cataract review. Reduced-eye ray diagram shows the change in unaided focus. |

Commercial review pending. Original text and five new figures. No clearance claimed.

Technical checks · New VSAQ group inside the existing Lens chapter before references. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 132 unique questions, all previous 127 objects unchanged. Verified reserved order, marks, 139 unique HTML IDs, references and five rendered SVGs at 350 px. Read-only ENT model d8dbfef5a6836c0031193aaabedcbf09ab1bc653 imported 76 entries. Physical-device and release integration checks pending.

Next **Chapter 7 VSAQ 6 — Metabolic cataract** (`oph-lens-metabolic`, HAQ leaf 17). Continue the existing VSAQ group.

## 31 December 2026 IST · Lens SAQs 7–11

Earlier checkpoint. 127/339 draft answers from 338 source questions, 212 remaining. 9 LAQs, 61 SAQs, 57 VSAQ group entries. 109 SVGs and 23 tables. Chapters 1–6 drafted. Lens 13/30, LAQ and SAQ groups complete. Baseline 4d31fdc098c4c87d64f44de4eafa6185e26424b1.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 16 governs all five seven-mark SAQs. CSV indices 121–125 (zero-based) used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ item and ID | K | P | Scope and evidence |
|---|---|---|---|
| S7 `oph-lens-hyphaema` | 18, 429 | 28, 1292–1293 | Definition, causes, complications and management. Three-mark core for Jan 2024 KNRUHS VSAQ. June 2025 supplementary MCQ excluded from theory count. AAO EyeWiki Hyphema and [open globe precautions](https://www.cpd-umanitoba.com/wp-content/uploads/ED-Ophthalmology-Guidelines_2021.pdf#page=36). Keep V12 separate. |
| S8 `oph-lens-pco` | 9, 214–215 | 15, 673–675 | After-cataract with three-mark core. NTRUHS Feb 2019 and Nov 2020 supplementary, SAQ/VSAQ cluster. Moorfields laser capsulotomy patient guidance. |
| S9 `oph-lens-immature` | 9, 188–193, 196–197 | 15, 621–626, 647–649 | Aetiology, features and management. NICE NG77 recommendations on function and biometry. Keep V3 separate. |
| S10 `oph-lens-cortical` | 9, 187–191 | 15, 621–626 | Aetiology, symptoms and maturation. April 2026 Part II causes of cataract is related material only for S9 and S10. |
| S11 `oph-lens-macular-tests` | 9, 197 | 15, 648 | Jan 2024 KNRUHS SAQ. Methods, interpretation and limitations. PMID 17124240 for potential vision testing. |

Commercial review pending. Original prose, five new figures and one table. No clearance claimed.

Technical checks · Unmodified isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 127 unique questions. All prior 122 objects identical. Verified 134 distinct HTML IDs, marks, reserved Lens order, chapter references and five rendered SVGs at 350 px. Read-only ENT model 5ddf11ac474aba522313fe38292970714ba787d3 imported 71 entries. Device and release integration checks pending.

Next **Chapter 7 VSAQ 1 — Crystalline lens parts (with a labelled diagram)** (`oph-lens-anatomy`, HAQ leaf 16). Start the VSAQs group inside oph-lens before references. Preserve the April 2026 Part II SAQ overlap as history.

## 31 December 2026 IST · Lens SAQs 2–6

Earlier checkpoint. 122/339 draft answers from 338 source questions, 217 remaining. 9 LAQs, 56 SAQs, 57 VSAQ group entries. 104 SVGs and 22 tables. Chapters 1–6 drafted. Lens 8/30. Baseline 9be6bba6028786a221da1bac5e63194ab2581790.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 15–16. CSV indices 116–120 used only for crosswalk. K = Khurana 6th ed., chapter 9 printed pages. P = Parsons 23rd ed., chapter 15 PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 15 S2 `oph-lens-zonular` | 184, 186–187 | 636–637, 641–642 | Zonular cataract. NTRUHS August 2015 and August 2016. PMC11146274. |
| 15 S3 `oph-lens-hypermature` | 190, 192–193 | 627, 645, 649 | Complications of hypermature cataract. Distinguished phacolytic glaucoma from phacomorphic angle closure. PMC7223998, PMC4170465. |
| 15 S4 `oph-lens-complicated` | 194 | 628–629 | Complicated cataract definition, causes and features. |
| 15 S5 `oph-lens-implants` | 207–210 | 666–670 | IOL definition, types, benefits and power calculation. Historical VSAQ covers types only. Classical SRK example distinguished from current biometry guidance in NICE NG77. |
| 16 S6 `oph-lens-postoperative` | 213–215 | 662–663, 672–673 | Postoperative complications including TASS and endophthalmitis. April 2026 Part I supplementary overlap limited to early SICS complications. AIOS PMC9023903 and PMC5100470. |

Commercial review pending. Original prose, eight new figures and one table. No clearance claimed.

Technical checks · Extended the existing SAQ group before references. All eight figures rendered at 350 px and inspected. Unmodified isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 122 unique questions, prior 117 objects identical. 129 unique HTML IDs. Read-only ENT model f12043e0d838982adcdc5ad3db51846d33565ef8 imported 66 entries. Physical-device and release integration checks pending.

Next **Chapter 7 SAQ 7 — Hyphaema (hyphema) — define, causes, complications and its management** (`oph-lens-hyphaema`, HAQ leaf 16). Continue the existing SAQ group inside oph-lens. Retain historical VSAQ scope within the seven-mark answer.

## 31 December 2026 IST · Uveal Tract VSAQs 11 and A1, Lens LAQs 1–2 and SAQ 1

Earlier checkpoint. 117/339 draft answers from 338 source questions, 222 remaining. 9 LAQs, 51 SAQs, 57 VSAQ group entries. 96 SVGs and 21 tables. Chapters 1–6 drafted. Uveal Tract 23/23, Lens 3/30. Baseline a0a8cea64e0ca52093059329192ab5c9afcb4ec3.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 14–15. CSV indices 111–115 used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 14 V11 `oph-uvea-atropine` | 8, 156, 159 and 25, 573 | 10, 351 and 14, 558 | Ocular effects and uses. DailyMed cross-check for cycloplegia, mydriasis and amblyopia penalisation. |
| 14 V A1 `oph-uvea-granulomatous-comparison` | 8, 156, 159 | 14, 540–542 | Added January 2024 KNRUHS VSAQ. Three typical differences, separate from S2. |
| 15 L1 `oph-lens-age-related` | 9, 182–183, 188–193, 196–205 | 15, 618–628, 647–662 | Definition, classification, A–E including cortical stages and phacoemulsification. NICE NG77 for functional indications and biometry. No direct written-paper match claimed. |
| 15 L2 `oph-lens-congenital` | 9, 182–187 | 15, 635–642 | Congenital/developmental cataract a–e. The January 2024 match is an SAQ. Approximate timing individualised for dense congenital cases using PMC12399275. Infant optical correction checked against PMC10591921. |
| 15 S1 `oph-lens-congenital-summary` | 9, 182–187 | 15, 635–642 | Independent 7-mark congenital cataract note. January 2024 KNRUHS SAQ. AIOS CME 26, PMC11146269 and PMC12399275 for assessment and rehabilitation. |

Commercial review pending. Independent text, one comparison table and ten original figures. No clearance claimed.

Technical checks · Chapter 6 HAQ leaves 12–14, 1 LAQ, 10 SAQs, 11 numbered VSAQs and A1. All 23 reserved IDs in order. Rendered 28 Uveal Tract and 9 Lens figures. One final reference block per chapter. Unmodified isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 117 unique questions, prior 112 objects identical. 124 unique HTML IDs. Read-only ENT model 7f84dbd620dbf44059496e9768fb028c3507e7d8 imported 64 entries. Physical-device and release integration pending.

Next **Chapter 7 SAQ 2 — Write about zonular cataract.** (`oph-lens-zonular`, HAQ leaf 15). Continue the existing SAQ group inside oph-lens.

## 31 December 2026 IST · Uveal Tract VSAQs 6–10

Earlier checkpoint. 112/339 draft answers from 338 source questions, 227 remaining. 7 LAQs, 50 SAQs, 55 VSAQ group entries. 86 SVGs and 20 tables. Chapters 1–5 drafted. Uveal Tract 21/23. Baseline ba093d5423af2e03593098bd3079c7094ff46c15.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 14 controls all five 3-mark prompts. CSV indices 106–110 used only for crosswalk. K = Khurana 6th ed., chapter 8 printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| Item | K | P | Scope and evidence |
|---|---|---|---|
| V6 `oph-uvea-redness` | 158 | 29, 1324–1330 | Causes of red eye, April 2026 Part II KNRUHS. Urgency checked against College of Optometrists referral guidance. |
| V7 `oph-uvea-festoon` | 156 | 14, 548–549 | Focal posterior synechiae and dilatation. Component of anterior uveitis, no separate paper claim. |
| V8 `oph-uvea-phthisis` | 157–158 | 14, 552 | Phthisis bulbi, February 2019 NTRUHS. Comfort and rehabilitation checked against PMC8862627. |
| V9 `oph-uvea-vkh` | 169–170 | 14, 582 | VKH retained despite no named paper match. Multisystem features and early treatment checked against PMC8727674. |
| V10 `oph-uvea-evisceration-vsaq-1` | 173 | 33, 1467 | Definition and three indications, separate from SAQ 10. June 2025 supplementary KNRUHS MCQ stem only. EyeWiki, PMC4566484 and PMC3277021. |

Commercial review pending. Independent answers and four original figures. No clearance claimed.

Technical checks · Extended existing VSAQs before the single chapter reference block. Four SVGs rendered at 350 px and inspected. Isolated unchanged dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 112 distinct questions, all 107 previous objects unchanged. 118 unique HTML IDs. Reserved order and marks confirmed. Read-only ENT model 4f2981e0fc9e08e3ba5afe8a285dafdbecbf0ec7 imported 58 entries. Physical device and release integration pending.

Next **Chapter 6 VSAQ 11 — Pharmacological effects of atropine in the eye. Mention its uses.** (`oph-uvea-atropine`, HAQ leaf 14). Then added VSAQ A1 on three differences between granulomatous and non-granulomatous uveitis.

## 31 December 2026 IST · Uveal Tract VSAQs 1–5

Earlier checkpoint. 107/339 draft answers from 338 source questions, 232 remaining. 7 LAQs, 50 SAQs, 50 VSAQ group entries. 82 SVGs and 20 tables. Chapters 1–5 drafted. Uveal Tract 16/23. Baseline 7af63ba6b79c869e573df688a3acba1509f787d8.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 13–14, five separate 3-mark VSAQs. CSV indices 101–105 used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and evidence |
|---|---|---|---|
| 13 V1 `oph-uvea-removal` | 8, 173 and 12, 307–308 | 33, 1465–1467 | Compare conventional procedures. Tumour precaution checked against EyeWiki and PMC3277021. Distinct from SAQ 10. |
| 14 V2 `oph-uvea-iris-coloboma` | 8, 149–150 | 14, 604–605 | Typical inferonasal gap and associated posterior defects. PMC8302742. Aniridia MCQ excluded from frequency. |
| 14 V3 `oph-uvea-flare` | 8, 155 | 8, 273–274 and 14, 546 | Protein scatter, slit-lamp detection and distinction from cells. PMC9811932 and SUN grading. |
| 14 V4 `oph-uvea-pupillary-block` | 8, 156–157 | 14, 548–549 and 16, 708–709 | HAQ “occlusive” retained with standard occlusio. August 2015 NTRUHS match applies to seclusio alone. Block mechanism checked against PMC3744777. |
| 14 V5 `oph-uvea-rubeosis` | 8, 156 and 10, 250 | 14, 589 and 16, 710 | Causes and complications, November 2020 supplementary KNRUHS VSAQ. PMC9203485. |

Commercial review pending. Independent text, two comparison tables and four original figures. No clearance claimed.

Technical checks · VSAQs inserted inside oph-uvea before its single final reference block. Four new SVGs rendered at 350 px and inspected. Isolated unchanged dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 107 distinct entries, all 102 prior objects unchanged. 113 unique HTML IDs. Reserved order and marks confirmed. Read-only ENT model 3dd455a1b9dbc1ac554deaa2b554b375e2968359 imported 54 entries. Device and release integration pending.

Next **Chapter 6 VSAQ 6 — Causes of Red Eye** (`oph-uvea-redness`, HAQ leaf 14). Continue the existing VSAQ group.

## 31 December 2026 IST · Uveal Tract SAQs 6–10

Earlier checkpoint. 102/339 draft answers from 338 source questions, 237 remaining. 7 LAQs, 50 SAQs, 45 VSAQ group entries. 78 SVGs and 18 tables. Chapters 1–5 drafted. Uveal Tract 11/23 including all ten SAQs. Baseline 0b6cb54531cea926b16269f9f968ab1b612a6f55.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 13, five separate 7-mark SAQs. CSV indices 96–100 used only for crosswalk. K = Khurana 6th ed., chapter 8 printed pages. P = Parsons 23rd ed., chapter 14 PDF leaves unless specified. Faculty review pending.

| Item | K | P | Scope and external checks |
|---|---|---|---|
| 6 `oph-uvea-glaucoma` | 156–157, 160 | 548, 559 and ch. 16 leaves 708–709 | Mechanisms, nerve assessment and management. PMC10931771 and PMC4628996. |
| 7 `oph-uvea-panophthalmitis` | 172–173 | 560–566 | All coats, orbital signs and urgent systemic care. Indian series PMC10491044 used for context, no fixed surgical timetable. MCQ option only. |
| 8 `oph-uvea-bombe` | 156–157 | 548, 559 and ch. 16 leaf 709 | NTRUHS Nov 2020 supplementary SAQ. Mechanism, recognition and relief of block. PMC4628996. |
| 9 `oph-uvea-endophthalmitis` | 170–172 | 560–565 | Clinical features and management. AIOS Times Jan 2018, EVS PMID 7487614. Light perception evidence restricted to acute post-cataract disease. |
| 10 `oph-uvea-evisceration` | 173 | 566 and ch. 33 leaf 1467 | Indications and techniques, exclude tumour, individualise implant timing. EyeWiki and PMC3277021. HAQ SAQ retained despite MCQ-stem-only history. |

Commercial review pending. Original prose and five new figures. No clearance claimed.

Technical checks · Existing SAQ group extended in order before references. All five diagrams rendered at 350 px and inspected. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 102 unique questions, prior 97 objects identical. 108 unique HTML IDs. One final reference block per chapter. Read-only ENT model 86721349030cb700f40d3b9abe6218112bde04c5 imported 53 entries. Physical device and release integration pending.

Next **Chapter 6 VSAQ 1 — Differences between enucleation and evisceration?** (`oph-uvea-removal`, HAQ leaf 13). Start a VSAQ group inside oph-uvea before references.

## 31 December 2026 IST · Uveal Tract SAQs 1–5

Earlier checkpoint. 97/339 draft answers from 338 source questions, 242 remaining. 7 LAQs, 45 SAQs, 45 VSAQ group entries. 73 SVGs and 18 tables. Chapters 1–5 drafted. Uveal Tract 6/23. Baseline 11a803d9c823fbc58a3696c438678a443e5bc1ad.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaves 12–13, five separate 7-mark SAQs. CSV indices 91–95 for crosswalk only. K = Khurana 6th ed., chapter 8 printed pages. P = Parsons 23rd ed., chapter 14 PDF leaves. Faculty review pending.

| HAQ leaf and item | K | P | Scope and external checks |
|---|---|---|---|
| 12 S1 `oph-uvea-classification` | 149–151, 159–161 | 540–542, 557–559 | Classification and acute iridocyclitis management principles. SUN PMC8935739, EyeWiki acute anterior uveitis. |
| 12 S2 `oph-uvea-granulomatous` | 151–154, 156, 159–160 | 540–545, 557–559 | Granulomatous pattern, causes, nodules and treatment. BTS ocular TB statement PMC9021811. |
| 13 S3 `oph-uvea-anterior` | 153–160 | 546–549, 557–559 | Acute signs, targeted investigations and management of recurrent attacks. PMC2841369, PMC2855658 and EyeWiki. |
| 13 S4 `oph-uvea-precipitates` | 154 | 540–542, 546–547 | Definition, types and distribution of KPs. Morphology interpreted with activity and other signs. PMC2855658. |
| 13 S5 `oph-uvea-occlusio` | 156–157 | 547–549, 559 | HAQ “Occlusive pupillae” retained with standard term occlusio. Distinguished from seclusio. PMC11283770 for presentation, PMC4628996 for block, PMC7690517 for selected surgical cases. |

Commercial review pending. Independent answers and eight original figures. No clearance claimed.

Technical checks · New SAQ group within oph-uvea before its single reference block. Reserved IDs and order verified. Eight figures rendered at 350 px and inspected. Isolated unmodified dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 97 unique entries, prior 92 objects unchanged. 103 distinct HTML IDs. Read-only ENT model 07952e44627c1cd60c3ffd6d6814d0bd3bf3d627 imported 51 entries. Device and release integration pending.

Next **Chapter 6 SAQ 6 — Glaucoma in a patient with uveitis.** (`oph-uvea-glaucoma`, HAQ leaf 13). Continue the existing SAQ group.

## 31 December 2026 IST · Sclera VSAQs 1–4 and Uveal Tract LAQ 1

Earlier checkpoint. 92/339 draft answers from 338 source questions, 247 remaining. 7 LAQs, 40 SAQs, 45 VSAQ group entries. 65 SVGs and 18 tables. Chapters 1–5 drafted. Sclera 7/7, Uveal Tract 1/23. Baseline e98349648959455857baf0ceda0d39f3e1673e3a.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 12 controls all five prompts. CSV indices 86–90 used only for crosswalk. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| Item | K | P | Scope and evidence |
|---|---|---|---|
| 5 V1 `oph-sclera-differentiation` | 7, 141–144 | 13, 522–528 | Episcleritis versus scleritis, including the painless exception. |
| 5 V2 `oph-sclera-posterior-staphyloma` | 7, 145 | 13, 532 | P emphasises degenerative axial myopia. K adds posterior scleritis and injury. Contour checked against IMI PMC8083114. |
| 5 V3 `oph-sclera-scleromalacia` | 7, 143–144 | 13, 527–530 | Scleromalacia perforans. Retained despite no named paper match. Systemic care checked against PMC13048062. |
| 5 V4 `oph-sclera-staphyloma-vsaq-1` | 7, 144–145 | 13, 531–532 | Five sites and their lining. Separate classification question from SAQ 3. |
| 6 L1 `oph-uvea-red-eye` | 8, 149–161 | 14, 540–549, 557–564 | Acute red eye differential, uveitis classification and acute iridocyclitis including mechanism, classification, features, sequelae, complications and management. HAQ cluster frequency does not establish seven identical essays. |

Clinical checks for L1 · College of Optometrists referral urgency, EyeWiki ocular trauma and acute anterior uveitis, Indian Journal of Ophthalmology PMC2841369 and uveitic glaucoma review PMC4628996. Links in chapter references.

Commercial review pending. Independent wording, tables and eight original figures. No clearance claimed.

Technical checks · Sclera HAQ leaves 11–12, 3 SAQs and 4 VSAQs in reserved order. Uveal Tract starts with one 15-mark LAQ. Rendered all six Sclera and six Uveal Tract SVGs. Removed unsupported font-weight from new figures before upload. Unchanged isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage imported 92 unique questions, all 87 prior objects identical. 98 unique HTML IDs, one final reference block per chapter. Read-only ENT model a209972a73926bfdb73241f7bd5f45cac1e7e051 imported 50 entries. Device and release integration pending.

Next **Chapter 6 SAQ 1 — Classify uveitis. Add a note on principles of management of acute iridocyclitis.** (`oph-uvea-classification`, HAQ leaf 12). Start SAQs inside oph-uvea before references.

## 31 December 2026 IST · Cornea VSAQs 15–16 and Sclera SAQs 1–3

Earlier checkpoint. 87/339 draft answers from 338 source questions, 252 remaining. 6 LAQs, 40 SAQs, 41 VSAQ group entries. 57 SVGs and 16 tables. Chapters 1–4 drafted. Cornea 29/29, Sclera 3/7. Baseline faf3b90832a0eb60df7d252eebf1262cd14e07f8.

Academic self-check · Ophthalmology-HAQ-12Year(3).pdf leaf 11 controls all five prompts. CSV indices 81–85 used for crosswalk only. K = Khurana 6th ed., chapter and printed pages. P = Parsons 23rd ed., chapter and PDF leaves. Faculty review pending.

| Item | K | P | Scope and evidence |
|---|---|---|---|
| 4 V15 `oph-cornea-leucoma` | 6, 134 | 12, 442 | Adherent leucoma, healing and recognition. Component topic only. |
| 4 V16 `oph-cornea-invasion` | 6, 99 | 12, 453 | Organisms invading intact epithelium. Both name gonococcus and diphtheria bacillus. Meningococcus is additional in K. |
| 5 S1 `oph-sclera-episcleritis` | 7, 141–142 | 13, 522–524 | Definition, causes, features and management. Historical VSAQ appearances retained here at HAQ SAQ depth. College of Optometrists guidance linked in chapter. |
| 5 S2 `oph-sclera-scleritis` | 7, 142–144 | 13, 524–530 | Classification, clinical features, systemic associations and management. Infection and immunosuppression checked against PMC7690484 and PMC8785299. MCQ option does not establish a past written question. |
| 5 S3 `oph-sclera-staphyloma` | 6, 135 and 7, 144–145 | 13, 531–533 | Definition, anatomic types, causes, treatment. Myopic neovascular complications checked against PMC4345796. Component topic only. |

Commercial review pending. Original prose and five new figures. No clearance claimed.

Technical checks · Cornea HAQ leaves 8–11, 3 LAQs, 10 SAQs and 16 VSAQs in reserved order with category marks, 27 SVGs rendered. Sclera starts with three 7-mark SAQs and four SVGs. One trailing reference block per chapter. Isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage returned 87 unique questions, prior 82 objects identical, 92 distinct HTML IDs. Read-only ENT model 5e297d72c5442cc7e1a18ad694acdebae21b02bf imported 48 entries. Physical device and release integration pending.

Next **Chapter 5 VSAQ 1 — How do you differentiate episcleritis and scleritis?** (`oph-sclera-differentiation`, HAQ leaf 12). Start VSAQs inside oph-sclera before references.

## 31 December 2026 IST · Chapter 4 VSAQs 10–14

Earlier checkpoint. 82/339 draft answers from 338 source questions, 257 remaining. 6 LAQs, 37 SAQs, 39 VSAQ group entries. 52 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 27/29 (3 LAQs, 10 SAQs and 14 VSAQs). Baseline 3cfe7538d2d2b2b36fe4bceab3471b2d942cc7f9.

Academic self-check · HAQ (3) leaf 11, VSAQs 10–14, three marks each. CSV indices 76–80 for crosswalk only. K = Khurana 6th ed. chapter 6 printed pages. P = Parsons 23rd ed. chapter 12 PDF leaves unless specified. Faculty review pending.

| Item | K | P | Scope and evidence |
|---|---|---|---|
| 10 `oph-cornea-scars-vsaq-1` | 134–135 | 441–443 | Three grades of corneal opacity and treatment. Separate from VSAQ 4. April 2026 supplement matches grading only. |
| 11 `oph-cornea-oedema` | 133 | 443–444 | Note on corneal oedema. Retained under VSAQs despite historical SAQ. |
| 12 `oph-cornea-graft` | 136–139 | 508–513 | Keratoplasty types, indications and contraindications. Elective and urgent grafts distinguished. |
| 13 `oph-cornea-tap` | 105, 107 | 573 (uveitis) | Indications for anterior chamber paracentesis, diagnostic and therapeutic. |
| 14 `oph-cornea-punctate` | 118 | 465 | Infective and non-infective causes of superficial punctate keratitis. |

Commercial review pending. Independent text and five original figures. No clearance claimed.

Technical checks · isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage, 77 prior objects identical, five new VSAQs in order at 3 marks. 82 unique question IDs, 86 unique HTML IDs, one reference block per chapter. Inspected five 350 px librsvg renders. Read-only ENT model d8ee31c2ad61d0d774568d317cd27248b41cd255 imported 46 entries. Device and release integration pending.

Next **Chapter 4 VSAQ 15 — Adherent leucoma** (`oph-cornea-leucoma`, HAQ leaf 11, three stars). Continue in existing VSAQ group.

## 31 December 2026 IST · Chapter 4 VSAQs 5–9

Earlier checkpoint. 77/339 draft answers from 338 source questions, 262 remaining. 6 LAQs, 37 SAQs, 34 VSAQ group entries. 47 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 22/29 (3 LAQs, 10 SAQs and 9 VSAQs). Baseline eb34b9e631011b628bc300e4b54c93f676b3f382.

Academic self-check · HAQ (3) leaf 10, VSAQs 5–9, three marks each. CSV indices 71–75 for crosswalk only. K = Khurana 6th ed. chapter 6 printed pages. P = Parsons 23rd ed. chapter 12 PDF leaves. Faculty review pending.

| Item | K | P | Scope and evidence |
|---|---|---|---|
| 5 · oph-cornea-atropine | 104–105 | 461 | Four stars, Tier 3 component only. Cycloplegia and mydriasis. [Atropine 1% precautions](https://www.medicines.org.uk/emc/product/3738/smpc). |
| 6 · oph-cornea-hsv-vsaq-2 | 108–109 | 466–467 | No reported exam match. Corneal signs only, separate from SAQs 5 and 6. |
| 7 · oph-cornea-zoster-vsaq-1 | 110–112 | 469–473 | Tier 2, SAQ topic match. Ocular manifestations only, separate from SAQ 7. |
| 8 · oph-cornea-exposure | 115–116 | 502–503 | Three stars, Tier 3 component only. Surface damage and protection, escalation checked against [Community Eye Health](https://pmc.ncbi.nlm.nih.gov/articles/PMC6253321/). |
| 9 · oph-cornea-keratoconus | 131–133 | 495–498 | Three stars, Tier 2 SAQ topic match. Signs only. [Keratoconus review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10697266/). |

Commercial review pending. Independent text and four original figures. No clearance claimed.

Technical checks · isolated dev/reader-login cdbb307df50dd9e1abfcffe7278a4c5e709bdc18 parsePage, 72 prior objects identical, five new VSAQs in order at 3 marks. 77 unique question IDs, 81 unique HTML IDs, one reference block per chapter. Inspected four 350 px librsvg renders. Read-only ENT model 50892c08776aaa302b6020da09c58f35f3752609 imported 45. Device and release integration pending.

Next **Chapter 4 VSAQ 10 — Three grades of corneal opacity and treatment** (`oph-cornea-scars-vsaq-1`, HAQ leaf 11). Preserve the treatment component and keep separate from VSAQ 4.

## 31 December 2026 IST · Chapter 4 VSAQs 2–4

Earlier checkpoint. 72/339 draft answers from 338 source questions, 267 remaining. 6 LAQs, 37 SAQs, 29 VSAQ group entries. 43 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 17/29 (3 LAQs, 10 SAQs and 4 VSAQs). Baseline ee808f2012841b0db3c81db0c2b1fc8f9908e455.

Academic self-check · HAQ (3) leaf 10, VSAQs 2–4, three marks each, Tier 3. CSV indices 68–70 used only for crosswalk. K = Khurana 6th ed. chapter 6 printed pages. P = Parsons 23rd ed. chapter 12 PDF leaves. Faculty review pending.

| Item | K | P | Scope and evidence |
|---|---|---|---|
| 2 · oph-cornea-stages | 99–100 | 454–456 | Four stages of an uncomplicated healing ulcer. HAQ historical match is a long-answer component. |
| 3 · oph-cornea-hypopyon | 99, 101–102 | 446–447, 454–455 | Definition and exactly three bacterial causes. Cross-checked [Bacterial keratitis](https://www.ncbi.nlm.nih.gov/books/NBK574509/). Synonym evidence only. Kept separate from LAQ 2 and SAQ 2. |
| 4 · oph-cornea-scars | 134–135 | 441–443 | Density, underlying iris visibility, adherent leucoma and effect on vision. Subtopic and MCQ associations only. Retain later opacity question separately. |

Commercial review pending. Independent text and original diagrams. No clearance claimed.

Technical checks · isolated dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9 parsePage, 69 prior objects unchanged, new VSAQs in order at 3 marks. 72 unique question IDs, 76 unique HTML IDs and one reference block per chapter. Inspected three 350 px librsvg renders. Read-only ENT model 50892c08776aaa302b6020da09c58f35f3752609 imported 45. Device and release integration pending.

Next **Chapter 4 VSAQ 5 — Rationale behind use of atropine sulphate 1% in corneal ulcer** (`oph-cornea-atropine`, HAQ leaf 10, four stars). Continue inside the existing VSAQ group.

## 31 December 2026 IST · Chapter 4 SAQs 9–10 and VSAQ 1

Earlier checkpoint. 69/339 draft answers from 338 source questions, 270 remaining. 6 LAQs, 37 SAQs, 26 VSAQ group entries. 40 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 14/29 (3 LAQs, 10 SAQs and 1 VSAQ). Baseline 03aa457b5bad895f2d675742f4ccc1d8aba8fcea.

Academic self-check · HAQ (3) PDF order, CSV indices 65–67 for crosswalk only. No printed mark splits. K = Khurana 6th ed. chapter and printed pages. P = Parsons 23rd ed. chapter 12 PDF leaves. Faculty review pending.

| Item | HAQ leaf | K | P | Scope and verification |
|---|---|---|---|---|
| SAQ 9 · oph-cornea-interstitial | 9 | ch. 6 pp. 120–122 | 479–482 | 7 marks, Tier 2, three stars. Deep keratitis causes and forms, three classical stages, clinical features and management. [CDC ocular syphilis guidance](https://www.cdc.gov/std/treatment-guidelines/neurosyphilis.htm) and [Merck clinical review](https://www.merckmanuals.com/professional/eye-disorders/corneal-disorders/interstitial-keratitis). |
| SAQ 10 · oph-cornea-eye-bank | 10 | ch. 22 pp. 487–488 | 515–516 | 7 marks, Tier 1, three stars. Functions, donation, preservation and traceability. [NOTTO manual](https://notto.mohfw.gov.in/WriteReadData/Portal/News/848_1_NOTTO_TRANSPLANT_MANUAL-final_version.pdf#page=105) for general 6–8 h timing, [DGHS standards](https://dghs.mohfw.gov.in/uploads/assets/Sf5GaoFgh4pc4i3X2eLF87WNsArN5NT2Z1jIaUfb.pdf#page=29) for quarantine and storage. |
| VSAQ 1 · oph-foundation-cornea-vsaq-2 | 10 | ch. 6 pp. 95–96 | 433–434 | 3 marks, Tier 3 from MCQ context only. Original labelled section and separate pre-Descemet note. Retained both earlier SAQs unchanged despite shared CSV stem. |

Commercial review pending. Independent text and original figures. No clearance claimed.

Technical checks · isolated dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9 parsePage, all 66 prior objects identical, new marks 7/7/3. 69 unique question IDs, 73 unique HTML IDs and one reference block per chapter. Visually inspected three librsvg renders at 350 px. Read-only ENT model 3c8721f3579821c804ebaeb8537ea8e5efef5e6c imported 44. Device and release integration pending.

Next **Chapter 4 VSAQ 2 — What are the stages of corneal ulcer?** (`oph-cornea-stages`, HAQ leaf 10). Continue within the existing VSAQ group.

## 31 December 2026 IST · Chapter 4 SAQs 6–8

Earlier checkpoint. 66/339 draft answers from 338 source questions, 273 remaining. 6 LAQs, 35 SAQs, 25 VSAQ group entries. 37 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 11/29. Baseline c4f477393e92b5dc5e9d1ef32a8f742628abc16e.

Academic self-check · HAQ (3) PDF leaf 9, SAQs 6–8 in order, 7 marks each, no printed splits. CSV indices 62–64 used only for crosswalk. K = Khurana 6th ed. ch. 6 printed pages. P = Parsons 23rd ed. ch. 12 PDF leaves. Faculty review pending.

| Item | K | P | Scope and verification |
|---|---|---|---|
| 6 · oph-cornea-hsv-saq-1 | 108–110 | 466–469 | Four stars, no reported exam match. Separate from SAQ 5 despite shared CSV stem. Dendrite morphology, surface staining, management and review. [Ophthalmic aciclovir SmPC](https://www.medicines.org.uk/emc/product/12988/smpc) and [AAO epithelial steroid caution](https://aao.org/education/topic-detail/herpes-simplex-keratitis--europe). |
| 7 · oph-cornea-zoster | 110–113 | 469–473 | Tier 2, three stars. Ocular manifestations, complications and management. [HZO review](https://pmc.ncbi.nlm.nih.gov/articles/PMC11219696/) and [oral aciclovir SmPC](https://www.medicines.org.uk/emc/product/11674/smpc) for timing, dosing and renal precautions. |
| 8 · oph-cornea-acanthamoeba | 112–114 | 473–474 | Two stars, Tier 3 from MCQ context only. [Indian Journal of Ophthalmology review](https://pmc.ncbi.nlm.nih.gov/articles/PMC11149514/) and [CDC clinical overview](https://www.cdc.gov/acanthamoeba/hcp/clinical-overview-acanthamoeba-keratitis/) for recognition, testing, topical combination and prolonged therapy. |

Commercial review pending. Independently written text and three original figures. No clearance claimed.

Technical checks · isolated dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9 parsePage, 63 prior objects identical, three SAQs appended in order. 66 unique question IDs, 70 unique HTML IDs, one reference block per chapter. Inspected three librsvg renders at 350 px. Read-only ENT model 463a8f04d1ef8dd3f2de0c5c9875391416fed339 imported 43. Device and release integration pending.

Next **Chapter 4 SAQ 9 — Causes of deep keratitis and stages, clinical features and management of interstitial keratitis** (`oph-cornea-interstitial`, HAQ leaf 9, three stars). Continue in the same SAQ group.

## 31 December 2026 IST · Chapter 4 SAQs 3–5

Earlier checkpoint. 63/339 draft answers from 338 source questions, 276 remaining. 6 LAQs, 32 SAQs, 25 VSAQ group entries. 34 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 8/29. Baseline 09a3196628a8c3b2bb9f43bf86ae0744f1640023. Both preceding completed scheduled runs matched distinct answer commits ca4e15d and 09a3196.

Academic self-check · HAQ (3) PDF leaf 9, SAQs in printed order, 7 marks each. No explicit splits. CSV indices 59–61 for crosswalk only. K = Khurana 6th ed. ch. 6 printed pages. P = Parsons 23rd ed. ch. 12 PDF leaves. Faculty review pending.

| Item | K | P | Scope and verification |
|---|---|---|---|
| 3 · oph-cornea-perforation | 99–103 | 458–461 | Tier 2. Ulcer complications and both immediate and late effects of perforation. Shield and urgent referral checked against [NHS Greater Glasgow and Clyde anterior segment guidance](https://www.rightdecisions.scot.nhs.uk/media/rohbtdxg/anterior-segment-ladder-v3-942.pdf#page=8). |
| 4 · oph-cornea-fungal-care | 105–107 | 456–457, 462–463 | Tier 1, three stars. Organisms, clinical features and therapy. Separate from LAQ 3. [ICMR ocular guidance](https://amrtg.icmr.org.in/section-info/11/1) for intensive natamycin and Candida treatment. [Fungal review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10788054/) for response and surgery. |
| 5 · oph-cornea-hsv | 107–111 | 466–469 | General HSV question retained despite absence of an exam match. Layer-based findings, steroids and prophylaxis checked against [HSV clinical review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9600940/), dose against [ophthalmic SmPC](https://www.medicines.org.uk/emc/product/12988/smpc). |

Commercial review pending. Independent text and original figures. No clearance claimed.

Technical checks · isolated dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9 parsePage, all 60 prior question objects identical, three SAQs appended in order. 63 unique question IDs, 67 unique HTML IDs, four chapter containers with one reference block each. Visually inspected three librsvg renders at 350 px. Read-only ENT model 4c6220413f08003545925c23248e4fc82a1be720 imported 40. Device and release integration pending.

Next **Chapter 4 SAQ 6 — Dendritic ulcer, clinical features and management** (`oph-cornea-hsv-saq-1`, HAQ leaf 9, four stars). Preserve as a separate entry within the existing SAQ group.

## 31 December 2026 IST · Chapter 4 SAQ 2

Earlier checkpoint. 60/339 draft answers, 279 remaining. 6 LAQs, 29 SAQs, 25 VSAQ group entries. 31 SVGs and 15 tables. Chapters 1–3 drafted, Cornea 5/29. Baseline ca4e15d3661c1e94b7a04e182ae952473cdcdc2f.

- `oph-cornea-hypopyon-care` · HAQ (3) leaf 9, SAQ 2, three stars, Tier 3. Short note on hypopyon corneal ulcer, 7 marks. CSV index 58. HAQ associates ulcus serpens with February 2016 NTRUHS by synonym only. Preserved LAQ 2 and the separate VSAQ reservation.
- Academic self-check against Khurana 6th ed. ch. 6 pp. 101–105 and Parsons 23rd ed. ch. 12 PDF leaves 446–447, 453–455. Distinguished the classical pneumococcal pattern from the nonspecific chamber sign. Checked ICMR ocular antimicrobial guidance and AAO bacterial keratitis benchmarks linked in the chapter for intensive topical therapy and close review. Fortified combination example from [PMID 26509763](https://pubmed.ncbi.nlm.nih.gov/26509763/). Perforation options checked against [RML ophthalmology manual](https://rmlh.mohfw.gov.in/WriteReadData/LINKS/Ophthalmology_Manual4e00aa70-c0fc-4dde-a80f-393299298d1d.pdf#page=144). Faculty review pending.
- Commercial review pending. Original prose and left-eye schematic. No clearance claimed.
- Technical checks in scratch with dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9. 60 unique importer IDs, SAQ 2 at 7 marks, prior 59 imported objects identical. 64 unique HTML IDs, one reference block per chapter. Inspected librsvg rendering at 340 px. ENT model 5b9d2a1829fd3332e31a80d4baed9e17ee5ad270 imported 35. Device and release integration pending.
- Next **Chapter 4 SAQ 3 — Complications of corneal ulcer and sequelae of its perforation** (`oph-cornea-perforation`, HAQ leaf 9). Continue inside the existing SAQ group.

## 30 December 2026 IST · Chapter 4 SAQ 1

Earlier checkpoint. 59/339 draft answers from 338 source questions in 24 chapters, 280 remaining. 6 LAQs, 28 SAQs and 25 VSAQ group entries. 30 inline SVGs and 15 tables. Chapters 1–3 drafted. Cornea 4/29. Previous head 8080d3aa51a1117cdc5ae305d0ca4c4278f5af38.

- Added `oph-foundation-cornea-saq-1`, gross anatomy and layers, 7 marks. HAQ (3) PDF leaf 9, SAQs 1, three stars, Tier 3, MCQ evidence only. No historical SAQ appearance inferred. CSV index 57 shares the Chapter 1 stem. Retained its separate reserved ID here and preserved the later VSAQ.
- Academic self-check against Khurana 6th ed. ch. 6 pp. 95–97 (PDF leaves 104–106) for dimensions, microscopic structure and six-layer convention, Parsons 23rd ed. ch. 12 PDF leaves 433–435 for shape, five classical layers, nutrition and innervation. Original section diagram. Faculty review pending.
- Commercial review pending. Independently written and drawn. No clearance claimed.
- Technical check with unchanged dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9 parsePage in scratch. 59 unique question identities, last SAQ 7 marks. ENT model parsed 28. Four chapter containers with one reference section each. Earlier entries unchanged. SVG rendered with librsvg at 340 px. Chromium executable missing, device and live integration pending. No release change.
- Next **Chapter 4 SAQ 2 — Add a note on hypopyon corneal ulcer** (`oph-cornea-hypopyon-care`, HAQ leaf 9). Append within the existing SAQ group, distinct from LAQ 2.

## 30 December 2026 IST · earlier checkpoint

This entry supersedes the historical counts and release assumptions below. Source file `ophthalmology/theory.html`. Chapter 4 batch baseline 657f89b0ceab45c93ef7c7644b251585d6e05eb3. Chapter 4 LAQs 1–3 ed878bf91450277f1e86f35a4f0506175302d2bc, verified by remote readback. Chapter 3 baseline 9a8b1691247cdb4bad1f66769da02c0a0375839f. Chapter 1 content 689c74427c494302e63ab96d2c2742ce82343d1b. Chapter 2 content 4512b94d558883d4585b392f355e86f1e8a81307. Chapter 3 content 2063a4c1cef1323402e14bc6dc39b0361e85f8b2. Verified by remote readback.

| Scope | Chapters drafted | LAQ | SAQ | VSAQ group | Answers | SVG instances | Tables |
|---|---:|---:|---:|---:|---:|---:|---:|
| Inherited | 1 | 0 | 13 | 3 | 16 | 10 | 6 |
| Prior, refraction and accommodation | 1 | 2 | 7 | 10 | 19 | 9 | 2 |
| Prior, conjunctiva | 1 | 1 | 7 | 12 | 20 | 7 | 5 |
| New, cornea LAQs 1–3 | 0 complete, 1 partial | 3 | 0 | 0 | 3 | 3 | 2 |
| Cumulative | 3 complete, 1 partial | 6 | 27 | 25 | 58 | 29 | 15 |
| Planned | 24 | 14 | 137 | 188 | 339 | — | — |
| Remaining | 21 to finish | 8 | 110 | 163 | 281 | — | — |

Last complete draft 03. Chapter 04 has 3/29 answers, all its LAQs. Next is Chapter 04 SAQ 1, anatomy and layers of the cornea, `oph-foundation-cornea-saq-1`, HAQ PDF leaf 9. Keep this separate from the Chapter 1 mixed item and Chapter 4 standalone VSAQ. Continue INSIDE `oph-cornea` before its single reference section, expanding that section as needed. Do not append a second Chapter 4. Recheck the remote head, actual HTML and ledger first.

## Chapter 4 · first batch · 30 December 2026 IST

Initial smaller-batch run executed interactively. This verifies the content workflow only. No independent background success inferred. Three new 15-mark long questions with no printed split or clinical vignette. Private HAQ (3) leaves 8–9 match the recorded digest. No verified primary exam years added. No MCQ-only item promoted. The first cluster bundles general and bacterial ulcer questions. The second remains a study LAQ despite a shorter historical synonym match. The fungal non-healing subpart is retained without attributing separate exam appearances. Keep priority and exact session wording in the private source ledger.

K = A. K. Khurana and colleagues, Comprehensive Ophthalmology, 6th ed., ch. 6, printed pages. P = Sihota and Tandon, editors, Parsons’ Diseases of the Eye, 23rd ed., ch. 12, PDF leaves. Each row has an AI self-check and a second review for subparts, treatment ambiguity and originality. Faculty and commercial rights reviews remain outstanding. No earlier article changed.

| ID | K pp. | P leaves | Scope and evidence |
|---|---|---|---|
| oph-cornea-bacterial-ulcer | 98–105 | 438–441, 449–455, 457–463 | Definition, four stages, causes, symptoms and signs, diagnosis, complications, urgent management and rehabilitation. American Academy of Ophthalmology 2024 practice benchmarks and EyeWiki bacterial keratitis. |
| oph-cornea-hypopyon-ulcer | 101–105 | 446–447, 453–455, 458–463 | Classical spreading ulcer and differential, ocular findings, presentation, investigations, complications and management. Same bacterial guidance. Avoid assuming a sterile hypopyon or a specific organism. |
| oph-cornea-fungal-ulcer | 105–107 | 456–457, 461–463 | Causes, signs, management and non-healing differential. Mycotic Ulcer Treatment Trials I (2013) and II (2016), fungal keratitis review (2024), epithelial defects review (2019). |

Guidance links are in the reference article. Checked on 30 December 2026. Trial evidence supports topical natamycin for filamentous disease and does not justify routine adjunct oral voriconazole. Kept yeast treatment distinct. Do not generalise a severe bacterial regimen to all ulcers. Indian NCDC antimicrobial PDF could not be reopened during this batch. Verify current local antimicrobial protocol, resistance, drug schedules, illustrations and scoring with faculty before release. No independent medical, publication or integration approval.

### Current reader status supersedes older registration notes

Reader dev/reader-login 0c48ed3ae8639bc37ead0b5b22241a3afa021fc9 now supports paper `oph`, including `oph/1` and separate PYQ index 4. Manifest pins Ophthalmology 657f89b0ceab45c93ef7c7644b251585d6e05eb3 (55 answers), ENT 6ceb78516ecfa00611cf1543b525e5987fa25955 (25) and Surgery ee22459f613809544fcd1c1b967fc8fe381895a0. Reviewed historical ENT 08ca93d371b6a9bcb94cbc801d4818cb1fcc323c and developer handover dev/firebase-auth 66ade15ea89283dd7376823d4484a58cad904def. The handover reports the earlier release. No independent production check. New LAQs are branch drafts only. Developer must review the future pin and inventory and test partial-chapter updates, mixed ordering and annotations. Chapter 1 item 7 still moves in the grouped build. No app changes.

- Isolated scratch checks with unchanged reader files. Ran `NOTES_ROOT="$PWD/audit4" NOTES_REF=ee22459f613809544fcd1c1b967fc8fe381895a0 node --test audit4/app/ent.test.cjs audit4/app/notes-release.test.cjs`, 7/7 passed including the pinned release.
- Temporary `node trial/check.cjs` verified baseline and compiled a separate candidate. All 117 existing assets, prior chapter objects and 55 published answers were identical. 58 ordered IDs and three complete new articles passed, matching marks, labels, anchors and references. New key `oph/1/oph-cornea/LAQ`. Current release gate rejected the extra inventory as expected. No manifest edits.
- `python trial/audit.py` checked balanced tags, 62 distinct chapter and entry IDs and no exact normalised ten-word matches in new answers against the two extracted books. This screen is limited. `python trial/render.py` with librsvg and montage rendered the three drawings at 320 units. Inspected leaders, orientation and bounds. Reference links use HTTPS. Full reader rendering, theme contrast, handwriting, print, annotation offsets and physical devices untested.

## Authoritative question source and order · 30 December 2026 IST

Use the user-supplied `Ophthalmology-HAQ-12Year(3).pdf` for both question selection and sequence throughout. It matches the digest below. Use the numbered chapter lists on leaves 3–40, including additions where printed. The later revision checklists are not additional questions. Do not sort by importance, textbook sequence, mark depth or alphabetical ID. The coverage CSV is a crosswalk only. Preserve the source tasks and separate variants in independent language. The books inform answers only. Do not upload the compilation.

Baseline 3ba3649931a85eeea658bb44a0b4e4a4eba3993a. Verified corrected HTML at 5384d30f9c7a31ed983bd7e60227721f1961bddf. This batch adds zero chapters, questions or figures. Counts below are unchanged. Matched all 338 PDF page and item pairs against the private index and checked 339 IDs in order across 24 chapter lists. The difference is Chapter 1 item 9 with two existing answer anchors. Keep the printed OR, the label 9 on each, and A1 after 14. Item 7 means visual acuity per the PDF annotation. Retain the existing three-mark categories for 7, 14 and A1. All 55 existing entries now follow the source in HTML. That ordering checkpoint preceded Chapter 4.

Ran `pdftotext -layout` on the new attachment, `cmp currentHAQ h`, `python audit3.py`, `python orderlog.py`, `node order.cjs` and the pinned six-test Node command recorded below. Exact extraction match. Balanced tags, 55 unchanged article bodies, IDs, anchors, categories, marks and route/UID pairs, three unchanged reference articles, all six tests passed and all 103 existing release assets unchanged. No new medical review or device rendering in this ordering pass.

**Developer handover.** Use the original chapter question order from parsePage for a combined SAQ and VSAQ section. Current compile separates the 13 SAQs and three VSAQs, moving item 7. Preserve group routes for saved links while presenting mixed order. Mark the two alternatives under one printed number without merging UIDs. Registration later landed, as noted above. The reader also derives a secondary legacy hash from chapter and question titles. Preserve these prior lookup keys as aliases if any prior draft was consumed. Verify resume, selections and ink after reordering. No app edits, live release or faculty or rights approval.

| Permanent ID | Prior legacy key | Current legacy key |
|---|---|---|
| oph-foundation-coats | ff6bbd901c87d74e | 29753337c14bb2f2 |
| oph-foundation-cornea | 89eafa7b6ad0f206 | 0a733bc6a30f00c4 |
| oph-foundation-ciliary | 7570e59673c2cae6 | 1a02ae2490498704 |
| oph-foundation-retina | 7a17683c88a511eb | 20251fd62302b323 |
| oph-foundation-muscles | bc4b3869201c75f5 | c941a61d12cc4c36 |
| oph-foundation-development | d4da43ac7d8a8edf | 431ce31939a2097d |
| oph-foundation-acuity | 748a0b3a6a47e61c | 73c1f77e00362b6f |
| oph-foundation-aqueous | 554a324368739517 | 7759d524e3395887 |
| oph-foundation-vision | ea6fee202dab00b8 | 2d171df45dfe419a |
| oph-foundation-pathway | 3969868268ff5c36 | c21ee09c4dfba3b4 |
| oph-foundation-ganglion | 76621b6d95dba2e3 | 2058e814b74d0ff2 |
| oph-foundation-colour | deb18a71ab65ffaf | 640ca02b4d93781d |
| oph-foundation-dyschromatopsia | 3df2f2d001cac19a | 184f6156f4f88f8d |
| oph-foundation-scotoma | 961417676a716c54 | 4efdd44890b2b21f |
| oph-foundation-vep | 6989f84bf2fe4439 | 33d46b33210a3a4d |
| oph-foundation-receptors | 5cbeffdd0155edfb | 1c40ad9d1372ffa5 |
| oph-optics-anisometropia | 2e3a320d270480f8 | 30dd96a9c10c9e9e |
| oph-optics-lenses | 9ffad665f8e80972 | 525b74ea7af5b596 |
| oph-optics-lasik | 8fd25a1373ebeae5 | 50a7eefe9a4900aa |
| oph-surface-trachoma | 0e554501a945f693 | f5cf39bb051506b6 |

## Reconciliation and evidence

The supplied 42-leaf 12-year prioritised Ophthalmology HAQ has 332 base items and six additions. Both HAQ copies have SHA-256 8fd12941dc9b5c3c0aa589c66588a72dd97c838a9165208d858fd21a07fb130a. Private Ophthalmology-Coverage.csv SHA-256 f27ae57cab9f52923e50cf01e366fbea2c58e64605a879102ca6bd23e935c98e. All 338 sequential PDF page/item pairs match the CSV. All 292 old IDs and their multiplicities match INVENTORY.md. The permanent register is retained unchanged. Read this supplement with it.

- Printed sections contain 14 LAQs, 116 SAQs, 185 VSAQs and 23 mixed prompts. One mixed choice has two answers. Mixed prompts use 7 with an extractable 3 unless explicitly short or designated short in the register. The 13 MCQ-only source flags are evidence labels, never extra theory questions or proof of a theory appearance.
- 44 shared targets in the previous mapping. Retain the first ID for each, reserve 47 additional IDs below for 43 separately listed VSAQs and four SAQs. Repeated topics remain related via their original CSV target. No existing entry renamed or relocated. New suffixes are permanent reservations. Never regenerate from a later list position.
- Retain the source SAQ heading for the printed 3-mark penetrating injury in the private record. The legacy register groups by marks. This ledger instead counts that entry as SAQ with explicit 3 marks to preserve the printed heading. Steroids under VSAQs explicitly asks 5 and the separate eye bank VSAQ 3/5. Keep both original variants, including a 3-mark core for the latter. Do not silently force 3 or 7. Reader accepts marks strings but has only three group types. Developer to test historical display, filtering and mixed shortcuts. Preserve CQ and MCQ evidence separately from category.
- Private ledger reconstruction per occurrence: join the CSV in order to numbered blocks on PDF leaves 3–40 by leaf, section and item. Keep verb, subparts, variants, stars, tier badge, session text and MCQ/component qualifiers with the full private block. Use the ID lists below, marking Chapters 1–2 inherited, 3 new, others pending. Do not distribute this crosswalk, question compilation or books. Leaf 4 records hypermetropia as a long study prompt with shorter question history. The myopia drawing relates to a long question. Keep the independent three-eye drawing. Lens comparison interpreted as spectacle lenses per the annotation. No clinical vignette in the 19 Chapter 2 stems. The contact-lens MCQ context is separate. Case/subpart audit pending from Chapter 4.
- No original session papers verified in this pass. HAQ clusters and floor tiers cannot authenticate an exact stem, year, printed split or question format. Original papers requested. The HAQ credit notice restricts commercial use and rebranding. Hold wording, selection, organisation, figures and compilation for separate rights review. No clearance asserted.

## ID ledger by chapter

Chapters 1–3 and the first three entries of Chapter 4 exist in HTML. They show actual import order. Subsequent lists are reservations in source order. L, S and V denote planned answer groups, including historical mark exceptions above. Chapter 1 uses the combined heading. Its list below follows the PDF and parsePage order, before the compiler separates categories.

**01 · 15 prompts · 16 targets**

- Mixed, 1–8 in order, followed by both alternatives of 9, then 10–14 and A1
- oph-foundation-coats, oph-foundation-cornea, oph-foundation-ciliary, oph-foundation-retina, oph-foundation-muscles, oph-foundation-development, oph-foundation-acuity, oph-foundation-aqueous, oph-foundation-vision, oph-foundation-pathway, oph-foundation-ganglion, oph-foundation-colour, oph-foundation-dyschromatopsia, oph-foundation-scotoma, oph-foundation-vep, oph-foundation-receptors

**02 · 19 prompts · 19 targets**

- L oph-optics-hypermetropia, oph-optics-myopia
- S oph-optics-astigmatism, oph-optics-errors, oph-optics-aphakia, oph-optics-pseudophakia, oph-optics-myopia-care, oph-optics-degenerative-myopia, oph-optics-presbyopia
- V oph-optics-accommodation, oph-optics-anisometropia, oph-optics-lenses, oph-optics-sturm, oph-optics-rays, oph-optics-bifocals, oph-optics-myopia-surgery, oph-optics-contacts, oph-optics-radial-keratotomy, oph-optics-lasik

**03 · 20 prompts · 20 targets**

- L oph-surface-acute-conjunctivitis
- S oph-surface-angular, oph-surface-trachoma, oph-surface-pannus, oph-surface-neonatal, oph-surface-vernal, oph-surface-phlyctenular, oph-surface-pterygium
- V oph-surface-membranes, oph-surface-pannus-vsaq-1, oph-surface-phlycten, oph-surface-herbert-pits, oph-surface-trachoma-vsaq-1, oph-surface-viral-causes, oph-surface-neonatal-vsaq-1, oph-surface-vernal-vsaq-1, oph-surface-pinguecula, oph-surface-pseudopterygium, oph-surface-subconjunctival-bleed, oph-surface-swelling

**04 · 29 prompts · 29 targets**

- L oph-cornea-bacterial-ulcer, oph-cornea-hypopyon-ulcer, oph-cornea-fungal-ulcer
- S oph-foundation-cornea-saq-1, oph-cornea-hypopyon-care, oph-cornea-perforation, oph-cornea-fungal-care, oph-cornea-hsv, oph-cornea-hsv-saq-1, oph-cornea-zoster, oph-cornea-acanthamoeba, oph-cornea-interstitial, oph-cornea-eye-bank
- V oph-foundation-cornea-vsaq-2, oph-cornea-stages, oph-cornea-hypopyon, oph-cornea-scars, oph-cornea-atropine, oph-cornea-hsv-vsaq-2, oph-cornea-zoster-vsaq-1, oph-cornea-exposure, oph-cornea-keratoconus, oph-cornea-scars-vsaq-1, oph-cornea-oedema, oph-cornea-graft, oph-cornea-tap, oph-cornea-punctate, oph-cornea-leucoma, oph-cornea-invasion

**05 · 7 prompts · 7 targets**

- S oph-sclera-episcleritis, oph-sclera-scleritis, oph-sclera-staphyloma
- V oph-sclera-differentiation, oph-sclera-posterior-staphyloma, oph-sclera-scleromalacia, oph-sclera-staphyloma-vsaq-1

**06 · 23 prompts · 23 targets**

- L oph-uvea-red-eye
- S oph-uvea-classification, oph-uvea-granulomatous, oph-uvea-anterior, oph-uvea-precipitates, oph-uvea-occlusio, oph-uvea-glaucoma, oph-uvea-panophthalmitis, oph-uvea-bombe, oph-uvea-endophthalmitis, oph-uvea-evisceration
- V oph-uvea-removal, oph-uvea-iris-coloboma, oph-uvea-flare, oph-uvea-pupillary-block, oph-uvea-rubeosis, oph-uvea-redness, oph-uvea-festoon, oph-uvea-phthisis, oph-uvea-vkh, oph-uvea-evisceration-vsaq-1, oph-uvea-atropine, oph-uvea-granulomatous-comparison

**07 · 30 prompts · 30 targets**

- L oph-lens-age-related, oph-lens-congenital
- S oph-lens-congenital-summary, oph-lens-zonular, oph-lens-hypermature, oph-lens-complicated, oph-lens-implants, oph-lens-postoperative, oph-lens-hyphaema, oph-lens-pco, oph-lens-immature, oph-lens-cortical, oph-lens-macular-tests
- V oph-lens-anatomy, oph-lens-nuclear, oph-lens-immature-vsaq-1, oph-lens-morgagnian, oph-lens-second-sight, oph-lens-metabolic, oph-lens-complicated-vsaq-1, oph-lens-phaco, oph-lens-ecce, oph-lens-sics, oph-lens-materials, oph-lens-hyphaema-vsaq-1, oph-lens-pco-vsaq-1, oph-lens-subluxation, oph-lens-capsulotomy, oph-lens-lenticonus, oph-lens-trauma

**08 · 24 prompts · 24 targets**

- L oph-glaucoma-poag, oph-glaucoma-acute-closure
- S oph-glaucoma-closure-mechanisms, oph-glaucoma-congenital, oph-glaucoma-poag-care, oph-glaucoma-angle-closure, oph-glaucoma-acute-care, oph-glaucoma-chronic-closure, oph-glaucoma-lens-induced, oph-glaucoma-iridectomy, oph-glaucoma-trabeculectomy
- V oph-glaucoma-phacolytic, oph-glaucoma-neovascular, oph-glaucoma-pseudoexfoliation, oph-glaucoma-optical-iridectomy, oph-glaucoma-disc, oph-glaucoma-fields, oph-uvea-bombe-vsaq-1, oph-glaucoma-flecks, oph-glaucoma-steroid, oph-glaucoma-mitomycin, oph-glaucoma-drugs, oph-foundation-aqueous-vsaq-1, oph-glaucoma-deep-chamber

**09 · 6 prompts · 6 targets**

- S oph-vitreous-haemorrhage, oph-vitreous-pars-planitis
- V oph-vitreous-opacities, oph-vitreous-asteroid, oph-vitreous-synchysis, oph-vitreous-haemorrhage-vsaq-1

**10 · 24 prompts · 24 targets**

- L oph-retina-diabetic, oph-retina-hypertensive
- S oph-retina-crao, oph-retina-crvo, oph-retina-occlusions, oph-retina-hypertension-grades, oph-retina-pdr, oph-retina-pigmentosa, oph-retina-detachment, oph-retina-retinoblastoma, oph-retina-leukocoria, oph-retina-enucleation, oph-foundation-retina-saq-1, oph-retina-pregnancy, oph-retina-angiography, oph-retina-rop
- V oph-retina-hypertension-grades-vsaq-1, oph-retina-pdr-vsaq-1, oph-retina-pigmentosa-associations, oph-retina-photic, oph-retina-detachment-vsaq-1, oph-retina-retinoblastoma-vsaq-1, oph-retina-sturge-weber, oph-retina-enucleation-vsaq-1

**11 · 21 prompts · 21 targets**

- S oph-foundation-pathway-saq-1, oph-neuro-neuritis, oph-neuro-retrobulbar, oph-neuro-papilloedema, oph-neuro-atrophy, oph-neuro-toxic
- V oph-neuro-tubular, oph-neuro-rapd, oph-neuro-argyll, oph-neuro-adie, oph-neuro-chronic-retrobulbar, oph-neuro-neuritis-vsaq-1, oph-neuro-toxic-vsaq-1, oph-neuro-primary-atrophy, oph-neuro-secondary-atrophy, oph-neuro-consecutive-atrophy, oph-neuro-nyctalopia, oph-foundation-dyschromatopsia-vsaq-1, oph-neuro-snow, oph-neuro-demyelination, oph-neuro-reflex

**12 · 12 prompts · 12 targets**

- S oph-motility-amblyopia, oph-motility-concomitant, oph-motility-paralytic, oph-motility-comparison
- V oph-foundation-muscles-vsaq-1, oph-motility-amblyopia-vsaq-1, oph-motility-squint, oph-motility-pseudo, oph-motility-paralytic-vsaq-1, oph-motility-weakening, oph-motility-alignment, oph-motility-terminology

**13 · 14 prompts · 14 targets**

- S oph-lid-blepharitis, oph-lid-stye, oph-lid-chalazion, oph-lid-entropion, oph-lid-trichiasis, oph-lid-lagophthalmos, oph-lid-ptosis
- V oph-lid-stye-vsaq-1, oph-lid-internal, oph-lid-trichiasis-vsaq-1, oph-lid-symblepharon, oph-lid-lagophthalmos-vsaq-1, oph-lid-ptosis-vsaq-1, oph-lid-horner

**14 · 11 prompts · 11 targets**

- L oph-lacrimal-chronic
- S oph-lacrimal-anatomy, oph-lacrimal-dry-eye, oph-lacrimal-schirmer, oph-lacrimal-congenital, oph-lacrimal-acute
- V oph-lacrimal-dct, oph-lacrimal-tear-film, oph-lacrimal-epiphora, oph-lacrimal-comparison, oph-lacrimal-dcr

**15 · 10 prompts · 10 targets**

- S oph-orbit-proptosis, oph-orbit-cellulitis, oph-orbit-thyroid, oph-orbit-blowout
- V oph-orbit-medial-wall, oph-orbit-proptosis-vsaq-1, oph-orbit-displacement, oph-orbit-cellulitis-vsaq-1, oph-orbit-lid-signs, oph-orbit-blowout-vsaq-1

**16 · 14 prompts · 14 targets**

- S oph-trauma-blunt, oph-trauma-hyphaema, oph-trauma-commotio, oph-trauma-penetrating, oph-trauma-siderosis, oph-trauma-sympathetic, oph-trauma-chemical, oph-trauma-globe
- V oph-trauma-foreign-body, oph-trauma-rosette, oph-trauma-commotio-vsaq-1, oph-trauma-chalcosis, oph-trauma-sympathetic-vsaq-1, oph-trauma-chemical-vsaq-1

**17 · 13 prompts · 13 targets**

- V oph-drugs-routes, oph-drugs-antimicrobials, oph-glaucoma-drugs-vsaq-1, oph-drugs-prostaglandins, oph-drugs-pilocarpine, oph-drugs-timolol, oph-drugs-steroids, oph-drugs-cycloplegics, oph-drugs-mydriatics, oph-uvea-atropine-vsaq-1, oph-drugs-miotics, oph-drugs-fluorescein, oph-uvea-atropine-vsaq-2

**18 · 3 prompts · 3 targets**

- V oph-energy-laser, oph-energy-yag, oph-energy-cryotherapy

**19 · 5 prompts · 5 targets**

- S oph-systemic-xerophthalmia
- V oph-systemic-hiv, oph-systemic-xerophthalmia-vsaq-1, oph-systemic-bitot, oph-systemic-prophylaxis

**20 · 9 prompts · 9 targets**

- V oph-public-blindness, oph-public-vision-2020, oph-cornea-eye-bank-vsaq-1, oph-public-permanent, oph-public-preventable, oph-public-trachoma, oph-public-npcbvi, oph-public-childhood, oph-public-donation

**21 · 17 prompts · 17 targets**

- S oph-exam-loss, oph-exam-leukocoria, oph-exam-tonometry, oph-exam-perimetry
- V oph-exam-imbert-fick, oph-exam-sudden, oph-exam-halos, oph-exam-diplopia, oph-exam-snellen, oph-exam-follicles, oph-exam-nodules, oph-exam-pupils, oph-exam-mydriasis, oph-exam-cherry-red, oph-exam-cotton-wool, oph-exam-tonometers, oph-exam-ultrasound

**22 · 4 prompts · 4 targets**

- S oph-tests-gonioscopy, oph-tests-retinoscopy, oph-tests-pinhole, oph-tests-ophthalmoscopy

**23 · 3 prompts · 3 targets**

- S oph-operative-iridotomy, oph-operative-anaesthesia, oph-operative-anaesthetic-complications

**24 · 5 prompts · 5 targets**

- S oph-clinical-apex, oph-clinical-sebaceous, oph-clinical-hutchinson, oph-clinical-limbal-nodules, oph-clinical-convex

## Chapter 3 · conjunctiva · 30 December 2026 IST

All 20 listed prompts drafted in order. No printed submark split or patient vignette in this chapter. L, S and V use project depths 15, 7 and 3. No MCQ-only question added. The three HAQ copies checked at the Chapter 3 drafting checkpoint match the recorded digest. No independently verified university sessions. The private ledger retains stars, tier, question text, source annotations and session claims. Preserve these separately from content. Topic clusters and MCQ options do not verify an exact theory stem. Do not publish the compilation or treat its ratings as commercial metadata.

K = A. K. Khurana and colleagues, Comprehensive Ophthalmology, 6th ed., ch. 5, printed pages. P = Sihota and Tandon, editors, Parsons’ Diseases of the Eye, 23rd ed., ch. 11, PDF leaves. Numbers below identify this branch’s answer labels. Links to additional sources are in the chapter reference article. All new answers have an AI academic and overlap self-check, pending faculty, independent rights and integration reviews.

| Label | Permanent ID | K | P | Coverage and additional checks |
|---|---|---|---|---|
| L1 | oph-surface-acute-conjunctivitis | 61–65, 73–76, 79 | 368–382, 399–401 | Classification, causes, features, urgent differential, tests and management. AAO 2023, CDC, Indian guidelines and MSD. |
| S1 | oph-surface-angular | 66 | 374–376 | Canthal features and treatment. P provides bacterial context only. Columbia confirms specific signs and ointment. |
| S2 | oph-surface-trachoma | 67–72 | 383–389 | Definition, five WHO signs, complications, treatment, SAFE and control history. WHO and Indian government 2024. |
| S3 | oph-surface-pannus | 69–70 | 385–386 | Definition, causes, activity and management. Contact lens complications review 2017. |
| S4 | oph-surface-neonatal | 76–78 | 394–399 | Onset, testing, systemic care, prevention and follow-up. See safety note below. |
| S5 | oph-surface-vernal | 79–82 | 399–403 | Symptoms, patterns, shield ulcer and stepped care. Asian recommendations 2022. |
| S6 | oph-surface-phlyctenular | 83–84 | 405–406 | Presentation, corneal risk and cause-specific care. MSD 2026. |
| S7 | oph-surface-pterygium | 87–89 | 412–414 | Definition, risks, examination, recurrent disease and surgery indications. ASCRS review. |
| V1 | oph-surface-membranes | 64–65 | 372–376, 380 | Matched attachment, separation and examples. EyeWiki. |
| V2 | oph-surface-pannus-vsaq-1 | 69–70 | 385–386 | Separate short definition and superior vessels. Related to S3. |
| V3 | oph-surface-phlycten | 83–84 | 405–406 | Nodule and clinical significance. Related to S6. |
| V4 | oph-surface-herbert-pits | 69–70 | 385–389 | Healed limbal follicles. Related to S2. |
| V5 | oph-surface-trachoma-vsaq-1 | 69–72 | 385–389 | Sequelae and therapy, distinct from S2. WHO. |
| V6 | oph-surface-viral-causes | 73–76 | 380–382 | Viral causes and clinical associations. |
| V7 | oph-surface-neonatal-vsaq-1 | 76–78 | 394–399 | Emergency core separate from S4 despite longer formats in cluster annotations. |
| V8 | oph-surface-vernal-vsaq-1 | 79–82 | 399–403 | Types, signs and treatment separate from S5. |
| V9 | oph-surface-pinguecula | 86–87 | 411–412 | Conjunctival site and conservative care. |
| V10 | oph-surface-pseudopterygium | 88–89 | 413–414 | Definition and causes of adhesion. |
| V11 | oph-surface-subconjunctival-bleed | 89–90 | 370–372 | Causes and management. Keep V11 despite causes-only SAQ history in cluster. College of Optometrists. |
| V12 | oph-surface-swelling | 89–90 | 370–373 | Tissue fluid versus extravasated blood. |

### Medical and technical handover

- Checked 30 December 2026. Older neonatal schedules in K p. 78 and P leaf 399 differ. Used Government of India National Treatment Guidelines for Antimicrobial Use in Infectious Disease Syndromes v2.0 (November 2025), ocular infection table, plus CDC STI Treatment Guidelines 2021, DailyMed and MSD. The Indian table gives a single intramuscular ceftriaxone dose for eligible gonococcal disease. The US ceiling and chlamydial erythromycin course are labelled separately. The Indian azithromycin alternative was not turned into an inferred route. Local neonatal protocol and prescribing review required before release. Topical prophylaxis cannot be relied on to prevent chlamydial disease. Applied current WHO grading and elimination terminology. Do not infer eradication.
- Second check covered all 20 prompts, red eye triage, antimicrobial stewardship, steroid cautions, label contraindications, time-sensitive corneal signs and recurrent surgery risks. No faculty sign-off. No alterations to prior articles, references, IDs or routes. New content needs annotation and device tests.
- Compared remote hashes for assigned content, inventory, README, reader source, tests, handover and ENT models. Same reader acfc9aac6aa0729df6611087bcb14d49ee776e22, ENT 6ceb78516ecfa00611cf1543b525e5987fa25955, historical ENT 08ca93d371b6a9bcb94cbc801d4818cb1fcc323c, development handover 5be28b5963f8ca2af0c706f0b933b5b030997e50 and Surgery pin ee22459f613809544fcd1c1b967fc8fe381895a0. Main d02f6489b676979e8aa37f87a232336c9beba363 read only. No root AGENTS.md retrieved.
- Ran `NOTES_ROOT="$PWD/pin" NOTES_REF=ee22459f613809544fcd1c1b967fc8fe381895a0 node --test app/ent.test.cjs app/notes-release.test.cjs` in isolation, 6/6 passed. Local temporary scripts `node verify3.cjs` and `node compare3.cjs` checked exact imported baseline objects for all 35 previous answers, 55 unique effective IDs, 20 new entries in ledger order, matching anchors, labels and marks, intact article and reference markup. Current ENT parses 25 vs historical 15. All 103 pinned assets and 55 original chapter objects unchanged in a 58-chapter synthetic build. No release override committed.
- `python audit3.py` passed tag balance and 58 unique HTML IDs. No normalised ten-word match to the extracted books in the new answers. This limited screen gives no legal assurance. Only ordinary HTTPS reference links, no new internal links. `python svg3.py` and montage rendered six distinct drawings in seven placements with librsvg at 320 units. Reviewed the proofs and corrected vessel boundaries. Chromium executable unavailable. No browser theme, physical device, print or saved annotation checks.
- **Blocked for integration.** The manual compile still generates surgery/ophthalmology/oph-surface/LAQ. Implement the independent source, ordered gate, namespace and Library routes described below. No production verification, app edits, merge or deployment.

## Chapter 2 medical evidence

Both books available. K = Comprehensive Ophthalmology, A. K. Khurana and colleagues, 6th ed., chapter 4, printed pages. P = Parsons’ Diseases of the Eye, Sihota and Tandon, 23rd ed., chapters 5–6, PDF leaves from first leaf. Chapter 1 evidence remains in REFERENCES.md. No third book required. External sources linked in the chapter reference article, checked 30 December 2026 IST.

| Permanent ID | K pp. | P leaves | Focus or additional source |
|---|---|---|---|
| oph-optics-hypermetropia | 34–37 | 133–139, 165–166, 186–188 | Cycloplegia and accommodative esotropia, AAO |
| oph-optics-myopia | 38–42, 52–54 | 177–186 | Indian consensus 2023, IMI 2019, 2021 and 2025, NEI |
| oph-optics-astigmatism | 42–44 | 135–137, 188–189 | Meridians and cylinder |
| oph-optics-errors | 34–37, 42–44 | 132–139, 186–189 | AAO alignment |
| oph-optics-aphakia | 37–38 | 190–192 | Image size and rehabilitation |
| oph-optics-pseudophakia | 37–38 | 191–192, 205 | Implant optics |
| oph-optics-myopia-care | 38–42 | 177–186 | Indian consensus, IMI 2025 |
| oph-optics-degenerative-myopia | 39–41 | 179–185 | IMI 2021 and NEI |
| oph-optics-presbyopia | 46–48 | 145–151, 194–196 | Near addition |
| oph-optics-accommodation | 46–47 | 144–147 | Near response |
| oph-optics-anisometropia | 44–45 | 192–193 | Image disparity |
| oph-optics-lenses | 49–50 | 195–199 | Spectacle choices |
| oph-optics-sturm | 42–43 | 135–137 | Focal lines |
| oph-optics-rays | 34–35, 38–39 | 132–139 | Focal plane |
| oph-optics-bifocals | 48–50 | 195–196 | Segment and near power |
| oph-optics-myopia-surgery | 52–54 | 185–186, 202–204 | Surgical options and FDA risks |
| oph-optics-contacts | 51–52 | 199–202 | CDC keratitis |
| oph-optics-radial-keratotomy | 52–53 | 202–203 | NEI ten-year radial keratotomy results |
| oph-optics-lasik | 52–54 | 202–203 | FDA risks |


Self-check of 19 stems, emphasis, classifications, optics, emergency advice and overlap completed. No dosing schedule supplied. Used modern progression control options and structural criteria for pathological myopia. Radial keratotomy described as historical. Confirm selection, diagrams, counselling and local protocols with faculty. No faculty reviews or commercial approvals. Inherited Chapter 1 has a prior self-check only. Its answer bytes are unchanged. Updated review label in references. No substantial legacy rewrite. Test annotations and links before integration.

## Chapter 2 reader and validation log

- Read dev/reader-login acfc9aac6aa0729df6611087bcb14d49ee776e22 content.cjs, notes-release.cjs, notes-release.json, ent.test.cjs, notes-release.test.cjs and app.js. Current manifest pins only Surgery ee22459f613809544fcd1c1b967fc8fe381895a0. No Ophthalmology or ENT theory pin. The reader head explicitly withdrew ENT theory. DEVELOPMENT_HANDOVER.md at dev/firebase-auth 5be28b5963f8ca2af0c706f0b933b5b030997e50 records an earlier reader 72c618b7bd5352cf7a54e6a352eb22b21e2c548d using ENT 08ca93d371b6a9bcb94cbc801d4818cb1fcc323c. This is historical evidence only. Production not checked.
- Compared historical ENT markup and progress to content/ent-theory 84051390e493ee74d289a0a1c2fb1d0ae113dcea (same 15 UIDs), then read updated 6ceb78516ecfa00611cf1543b525e5987fa25955 (25 parsed). No historical reset. app.js subject index 4 maps to pyqs/4 when available. The handover lists 42 pages, matching supplied length only. Encrypted app booklet not compared byte-for-byte. No theory registration.
- Isolated Node 24 scratch copy, unchanged reader tests. Ran `NOTES_ROOT="$PWD/pin" NOTES_REF=ee22459f613809544fcd1c1b967fc8fe381895a0 node --test app/ent.test.cjs app/notes-release.test.cjs`. All six passed with Paper I, Paper II index and all 32 source files. This includes the gated release test.
- Temporary local checks (not repository scripts): `python ledger.py`, `python plan.py`, `node check.cjs`, `node compare.cjs`, `python audit.py`. Matched source locators, unique IDs and marks. parsePage preserved Chapter 1 question objects, all 19 new IDs in order, articles and both reference articles without stripping. Balanced markup, 37 distinct chapter and entry IDs. No internal links to resolve. External references are ordinary links. Compared normalised ten-word runs against both book extractions, no exact matches for Chapter 2. This cannot establish originality or rights.
- Verified pinned baseline (55 chapters, 543 answers) before manually adding the draft page in memory. All 103 baseline assets and original catalogue chapters stayed identical in the candidate. The 57-chapter trial routes to surgery/ophthalmology/oph-optics/LAQ. This is an incorrect route. Generic parsing passes, integration blocked. No manifest or app edits.
- `python view.py` failed before rendering because the Chromium launcher lacks /usr/lib/chromium/chromium. `python inspectsvg.py` and `python svg.py` rendered six distinct Chapter 2 drawings (nine placements) in MuPDF and librsvg. Inspected 320-unit proofs, moved focus and axis labels, simplified tables. New diagrams use currentColor. Full narrow layout, actual theme contrast, inherited Chapter 1 colours, handwriting, adjustable sizes, print, Liquid Glass, iPhone, iPad, Android, Pencil, highlights, underlining, bookmarks and live journeys remain unverified.
- Developer needs an independent source pin, ordered inventory gate, oph- namespace and marks checks, loader, dedicated subject route and catalogue, Library alongside pyqs/4, secure page access, search, revision, analytics and notebook integration. Preserve prior pins, UID/anchor, aliases, routes and saved selections. Test cross-category resolution and annotation offsets. No independent release.

## Historical checkpoint · superseded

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

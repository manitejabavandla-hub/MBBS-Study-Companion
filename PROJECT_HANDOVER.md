# PROJECT_HANDOVER — MBBS Study Companion
Updated 2026-12-22 (IST). GitHub is authoritative; inspect latest commits and this file on the active development branch before edits.
## Status
- Production base: main at b8972fc500a61a64f51131f96f6b766628bc4628; no production change made in this session.
- Development branch: dev/firebase-auth; authentication prototype under review, not released.
- This commit adds account.mjs, adds a scoped student-account panel to index.html, and creates this handover. Medical content and all other files unchanged.
## Architecture and existing features
- Public GitHub Pages, static HTML/CSS/JS; no package manager, backend, database integration or service worker observed. Homepage flashcards and surgery prototype use localStorage; theory.html has embedded Paper I answers and search; paper2/index.html links to separate searchable chapter pages with handwritten/hybrid presentation. paper2/build_index.py generates Paper II index. PAPER1.md and paper2/PAPER2.md are clinical-content checkpoints; do not overwrite them.
- Recent main commits b8972fc (Paper II verification through 21), dfd338f (orthopaedic infections), 05ad2e5 (Paper I ch21), 4e2949b (ch20), cd77e7d (ch19).
- Inventory: 50 tree entries, 49 files and one directory; source read and architecture sampled across files. No clinical accuracy audit undertaken.
## Firebase integration
- Uses supplied existing mbbs-study-companion config, pinned modular Firebase CDN SDK, browser-local Auth persistence default/fallback. No credentials or service-account secrets stored. No new Firebase project or billing change.
- Homepage UI: email/password registration, verification/resend/check, sign-in, reset, Google popup, Firebase Auth profile/name/photo where available, logout, errors/loading. Google popup is deliberately used instead of cross-site redirect on GitHub Pages; actual Safari test pending. Email sign-in fallback for blocked popups. No account linking or cloud flashcard progress yet.
- Analytics is hard-disabled until privacy validation. Planned opt-in Analytics on homepage only, fixed event names and no account identifiers, no automatic page view requested. Before deployment confirm Analytics enhanced measurement (especially forms, site search and outbound clicks) disabled in GA4, data redaction enabled, no PII in URLs/referrers; verify network traffic. No claim of anonymity.
- Console providers/domain/plan reported by owner, not independently inspected. No Firebase auth user created in this session.
## Security
- Critical: medical content embedded in publicly served HTML and public Git history. Existing content is not protected by account UI. No false login gate introduced.
- Proposed Spark: keep public shell only; move authorized notes into private Firestore documents with deny-by-default rules, verified email and owner-scoped profile/progress; no public note payloads or direct storage URLs. Prefer memory-only data, server-source reads and fail-closed UI; no new offline download. Audit all branches, commits, Pages artifacts, forks/caches; past copies cannot be recalled. Do not publish replacement shell until migration and backup verified. Firebase Storage/Functions require Blaze; no billing approval.
- Two-device and exclusive reading cannot be strictly enforced by UID-only Firestore rules; browser device IDs and client leases are spoofable. For enforceable new requests use a trusted server issuing device-bound sessions and checking a transactional lease, short-lived credentials and rate limits; investigate free external backend before asking for billing. Screenshots, saved responses, credential sharing and already-public content cannot be eliminated. Self-registration does not prove student affiliation.
## Testing and deployment
- Source transformation check: removing only new panel/style/module tag reconstructs original index.html exactly.
- Browser/SDK/real Google/email verification/reset/persistence/analytics and mobile tests pending. Do not merge or deploy until they pass.
- Known issues: existing notes public, local progress shared within browser profile, popup limitations in embedded browsers, analytics console settings unverified, auth not on individual note pages yet. Git clone from local test runtime failed DNS; connector reads/writes available.
- Preserve main and compare branch with latest main before merge; no force pushes.
## Exact next development task
1. Validate module syntax and markup; run local emulator or isolated HTTPS staging using existing Firebase project only for explicitly controlled test accounts. Exercise Google and password flows, verification, resend, reset, persistence, logout, offline/errors and cross-tab behavior. Check 360/390/768/1280 px and real iOS Safari. Confirm Analytics payloads contain no PII and validate consent withdrawal. Run existing flashcard/search/chapter regression.
2. Record actual test results and commit/PR links here. Keep draft until all gates pass.
3. Design and test private content migration and Firestore rules separately, with explicit quota and security model; continue existing medical checkpoints independently.

## Authentication validation checkpoint — 2026-12-22 IST
- Prior branch tip 51e9fb408165d269e8f577e59820a37af48eaf61; PR #1 stays draft. Latest branch tip is this commit (git log). Production main unchanged at b8972fc500a61a64f51131f96f6b766628bc4628.
- Changed account.mjs and index.html: clear passwords on mode changes/errors; guard stale profile updates; clear identity on observer failure; hard-disable Analytics until privacy validation. No clinical changes.
- Added tests/account-harness.mjs and tests/account.test.mjs. Executed 12 mocked controller checks; all passed: DOM IDs and unchanged flashcard script; Registration, resend and verification refresh; Verification delivery failure recovery; Email login and logout; Incorrect password cleared; Password reset response; Google profile and blocked popup fallback; Restored identity and auth observer logout; Concurrent logout during registration; Observer error removes identity; Offline SDK error; Analytics release gate. Test harness uses fake DOM, URL and Firebase API; no actual browser, account, email, network or Firebase service was tested. Run from full git checkout with node tests/account.test.mjs.
- Next: isolated HTTPS preview or local Auth Emulator, real browser/device checks, controlled Google and email tests, GA4 and Firebase console validation. No CI or staging deployment yet. Keep draft until gates pass. No billing or production changes. Notes remain public.

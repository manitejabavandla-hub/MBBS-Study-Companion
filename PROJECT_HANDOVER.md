# MBBS Study Companion project handover

Updated 22 December 2026 IST. GitHub is authoritative. Start every session by reading this file on the active branch, fetching the latest commits for main and the development branch, and reviewing [draft PR #1](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/pull/1). Check the separate reader branch before touching its files. Never write credentials, personal data or action links here.

## Current state

- Active branch is **dev/firebase-auth**. Latest tested implementation is [6ecd1e54a43819fbd0acdede8c4198afe71c3d42](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/commit/6ecd1e54a43819fbd0acdede8c4198afe71c3d42). This handover follows as a documentation-only commit. Resolve the exact current tip with `git rev-parse origin/dev/firebase-auth` after fetching.
- Previous development commits were 4b7e91f (browser tests and server), c806e05 (account state and unit suite) and 51e9fb4 (initial account UI). The first two development checkpoints are superseded by this document.
- Production **main** checked at b8972fc500a61a64f51131f96f6b766628bc4628. Recent changes recorded Paper II verification through chapter 21, orthopaedic infections (dfd338f), and Paper I chapters 21, 20 and 19 (05ad2e5, 4e2949b, cd77e7d). The live [GitHub Pages homepage](https://manitejabavandla-hub.github.io/MBBS-Study-Companion/) returned the original 4,738-byte page without account.mjs.
- No merge, production deployment, live account creation, billing change, new cloud project, live rules change or hosting activation. Clinical text, trackers, diagrams, chapter files and original public flashcard code are unchanged. No clinical accuracy audit was performed.

## Architecture and separate delivery paths

1. **Public Pages** serves static HTML and inline JavaScript. The home flashcards use mbbs-v1. The surgery prototype uses mbbs-surgery-v2. Paper I is embedded in theory.html and duplicated in standalone files. Paper II has a generated index, separate chapter documents, hash targets, search, figures and a handwriting toggle. The old Paper II placeholder in theory.html is unchanged. Follow PAPER1.md and paper2/PAPER2.md for the authors' clinical checkpoints. paper2/build_index.py builds the separate Paper II directory.
2. **Parallel reader** on web-app at 933943ee3fcfd4432c6c681eb686a7e41438e84c has its own app/README.md, service worker, category build, offline downloads, annotations, backups, resume, focus and zoom. It describes a Cloudflare Workers static deployment built from a pinned public main revision. stable-v1 at 5d4a734c478b7afd42f5d418867e175b2740cdef is an earlier checkpoint. Neither branch was changed. The disposable sandbox on those branches is separate. Live Cloudflare state was not independently inspected. Do not merge these branches blindly.
3. **Optional gateway** is a separate Node 24 server for the original Pages interface, backed by Firebase Admin and one private SQLite database. It serves an account-only public landing page and enforces access on each of 44 study HTML routes. No private deployment exists. It does not automatically protect the parallel reader. Read [the deployment and migration guide](gateway/README.md) before staging.

## Implemented this session

- Polished the matching account panel with a show/hide control, password clearing, slow-load retry, mobile email input, verification refresh on return and 30-second pauses after resend and reset. The existing Google popup starts from a click to avoid cross-origin redirect storage issues. Email/password self-registration, verification, resend, sign-in, recovery, profile name edits, Google photos when supplied, persisted sessions, sign-out and errors use the existing Firebase web configuration and modular SDK 13.5.1.
- Verified the public Firebase project configuration returned project number 906537966410 and authorized manitejabavandla-hub.github.io. The hosted action handler URL responded. The public configuration does not expose enabled providers, actual mail delivery, the billing plan or GA4 controls. Only the owner's setup report is available for those settings. No authenticated Firebase CLI account or managed service identity was available.
- Added opt-in Google Analytics event forwarding to a separate origin with an origin handshake, fixed names and a page-only consent lifetime. The private reader always disables analytics. The public release switch remains off. The dedicated frame URL on the existing project's web.app host is a planned location, not an observed deployment. Live tag settings, privacy controls and ingestion need confirmation.
- Added verified-token checks, two registered browser slots per UID, a single active server lease, expiry, sign-out, explicit release, recent-login browser removal and account revalidation. Online pages use no-store, clear on connection failures and have no service worker. The private home stores scheduling and personal cards without copying supplied answers into local storage. Private progress keys are scoped by account. No cloud progress sync or account linking.
- Files changed or added across the branch are .gitignore, index.html, account.mjs, PROJECT_HANDOVER.md, privacy/analytics.html, gateway/{README.md,http.mjs,pages.mjs,reader.js,server.mjs,sessions.mjs,test.mjs,package.json,package-lock.json} and tests/{README.md,account-harness.mjs,account.test.mjs,browser.py,firebase.json,privacy.py}.

## Validation record

Follow [tests/README.md](tests/README.md). Run in a full checkout. No live user, actual verification mail, production reset, real Google login, production analytics collection or physical phone/tablet test was used.

| Check | Observed result |
| --- | --- |
| Node syntax, Python compilation and Git whitespace | Passed |
| Account mock suite | 12 passed, including offline errors, blocked popup and stale identity cases |
| Gateway HTTP and SQLite suite | 6 passed, including all protected routes, three competing registrations, separate users, stale sessions, revocation, browser removal and logout |
| Browser and local emulator | 20 grouped checks passed across Chromium 156 at 360 and 1280 px and WebKit 26.5 at 390 and 768 px |
| Analytics preview | Chromium and WebKit each intercepted two collection requests, with the three expected custom events. No test email or password appeared. No unexpected destinations were observed. Withdrawal removed the frame. The Google tag can add automatic page views and browser identifiers. |
| Medical content regression | Original public navigation and flashcard script retained. 281 Paper II links resolved to 278 distinct targets in 21 documents |
| Independent web-app build | An isolated export built from the checked main revision with 42 chapters and 84 reading pages. All 30 existing Node tests passed, including the sandbox tests. No publication |
| Dependency audit | npm audit of gateway production dependencies excluding optional modules reported zero known advisories at the time of the run |

The browser tests used checksum-checked Firebase SDK files, loopback Auth Emulator demo identities, a simulated Google account chooser and the actual gateway with the Admin SDK in local mode. They exercised registration, resend, verification codes, display-name changes, persistence across reload, cross-tab logout, old and new passwords, Google popup, failed SDK load, flashcards, search, navigation, the reader toggle, a protected deep link, release, local progress and a simulated offline event. A separate synthetic analytics build used an intercepted Google tag, a simulated second origin and fake fields. Emulation cannot establish hardware or production behavior.

## Security limits and release blockers

- Current public HTML, Git history, alternate branches and downloadable editions can expose answers directly. The account panel on its own cannot restrict those sources. A previous copy cannot be recalled. New private answers must never enter any public branch or static export.
- The gateway limits registered reader browsers. Firebase can still sign in on more devices. Cookies are bearer credentials. An active user can copy a response, share credentials or take screenshots. Lease timeouts mean a previously delivered page can remain visible briefly. Local progress and personal notes are not encrypted. Self-registration does not verify student affiliation.
- The existing project's Spark plan was reported by the owner. The server needs a trusted HTTPS host with persistent disk and a managed Firebase Auth read identity. An existing server can meet that need without upgrading Firebase. No new paid service is authorized. The gateway does not use a client-accessible database. Audit actual rules for any existing Firebase data services before release.
- Hardware Safari and Android, campus load, real popup/domain policy, end-to-end inbox verification, password reset delivery, live GA settings, hosting, production revocation checks and rollout remain pending. Do not merge to main, publish private materials, retire existing hosting or remove previous data before these checks and a coordinated backup.

## Exact next task

Establish isolated HTTPS staging on an existing trusted host with the same Firebase project. Check the provider settings and the selected staging domain under authenticated project access. Run one controlled Google sign-in and one real mailbox verification, resend and reset on actual Safari and Android. Verify the private gateway through the real proxy on three browsers, including denied direct URLs, account revocation, failed connectivity and capacity. Confirm private content storage and the separate Cloudflare migration before public cutover. Keep analytics disabled until its frame, consent behavior and GA4 settings pass a live configuration review. Record results here and keep PR #1 in draft while release blockers remain.

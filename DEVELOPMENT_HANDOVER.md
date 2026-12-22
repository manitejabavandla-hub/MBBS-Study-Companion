# Development handover — 22 December 2026 IST

## 22 December 2026 · Membership CSP repair

- Implementation commit f1db986e1581c28415036c367d1dea2768763168 replaces inline membership JavaScript with URI-encoded inert HTML metadata, parsed by the existing external reader controller. Pinned web-app index explicitly requires script-src 'self', explaining the missing labels. CSP and server-side category authorization remain unchanged.
- Adapter source syntax checked in connector runtime. Full browser and emulator CI not yet verified; existing assertions unchanged. Next: inspect validation run for f1db986 and later documentation commits; confirm both Chromium and WebKit membership tests, then implement displayed-premium revocation checks. No production, reader branch, billing or deployment changes.

Read this file and [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) before continuing. GitHub is authoritative; fetch current branch tips rather than reverting to a recorded checkpoint. This is a documentation-only transfer; all implementation work was already committed. No source changes were made in the takeover session.

## Checkpoints
- Development implementation: 0e7b563332239f9f64d83727606af76efe3f98bd (synthetic subscription ledger and membership browser tests). The documentation commit follows this checkpoint; resolve its exact SHA from the branch tip.
- Last fully passing CI: d86224ffeebe8a392c1064a794b02b937a8e2c71.
- main: 8358e86d910d6674b3e34b5a62839600e93f3ee5.
- web-app: b13ede4b61609c2c81aafb1b5968722d11bb87e7.
- PR #1 open and draft. Do not merge or deploy unfinished changes.

## Implemented (not all production validated)
Firebase Web SDK accounts, verification/resend, recovery, profiles, persistent sessions; staging Firestore rules and opt-in profile dashboard; native online reader adapter preserving existing design, two registered browsers and one active lease, scoped annotations and progress, opt-in SQLite sync with conflict handling and deletion, owner dashboard, synthetic chapter entitlement policy and membership UI, loopback-only subscription ledger with replay/expiry/refund/revocation tests. Analytics prepared but live collection not approved. No live payments or private commercial deployment. Existing public medical content remains unchanged by this session. app/ is on the separate reader architecture, not present at the inspected development root.

## Actual tests
- [CI 50936494215](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/actions/runs/50936494215) on d86224f: both validate and native jobs succeeded, including account/backup/staging, gateway units, Auth/Firestore emulators, intercepted analytics privacy, pinned native build and Chromium/WebKit loopback tests.
- [CI 50936611105](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/actions/runs/50936611105) on 0e7b563: account/backup/staging, gateway units and native build/gateway steps passed. Native browser job failed. Ordinary native reader/two-browser/scoped annotations/sync/conflict/deletion/offline checks printed PASS twice. Membership test failed at tests/native-browser.py line 149: locator a[href="#surgery/1/ch1"] expected "Free chapter", actual "01Shock and haemorrhage". Root cause not established. Remaining emulator/privacy steps were in progress at inspection. Recheck results.
- Physical owner reports Google sign-in and email registration/login successful. iPhone Brave screenshot showed verification request accepted and 29-second resend cooldown; actual inbox delivery and verified state remain unconfirmed. No real payment, production security or full hardware validation claimed.

## Exact next action
Fetch latest tips and CI results; inspect membership_run in tests/native-browser.py, tests/native-fixture.mjs, gateway/native.mjs and native-session.js against the pinned web-app reader. Reproduce missing free-chapter label, check whether membership mode and server-derived hints reach the rendered chapter list and whether the test targets the correct UI. Fix the actual cause, not by weakening the assertion or authorization. Run full CI and both browser engines, including locked deep links and synthetic paid grants. Keep ordinary sync regression tests intact. Then test entitlement revocation of already displayed pages and complete physical auth mail troubleshooting.

## Pending / blockers
Private HTTPS host with durable storage and trusted Firebase identity; public repository/history and offline copies cannot be protected by a UI lock; content rights and attribution review before commercial distribution; no live payments until pricing, scope, provider verification, refunds and legal/business requirements are approved. Five free chapters per subject is provisional, not final. Verify Paper I 176-entry count independently (prior audit reports 23 Paper I chapters, 31 Paper II chapters, 535 total entries). Preserve all medical text and stable IDs. Review COMMERCIAL_RELEASE.md, CONTENT_RIGHTS_AUDIT.md, PYQ_WORKFLOW.md, IPAD_SETUP.md and gateway/README.md. Owner uses iPad only; no desktop Firebase plugin, no paid billing, no credentials in public files. Continue independent work without repeated phase approvals. Update both handover records after meaningful changes.

## Deployment
No deployment, production branch change, billing change or live Firebase setting change in this transfer. Only this handover document is new.

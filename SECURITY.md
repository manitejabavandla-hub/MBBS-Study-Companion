# MBBS Study Companion security review

## Browser recovery and staging · 24 December 2026

Reader [c1b5ce6](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/commit/c1b5ce6c5ebcf7ed8abadcc4e4a13fe870dcd367) follows 5441902 on dev/reader-login. This handover follows 41b44b5 on dev/firebase-auth. See [staging and recovery](STAGING_RECOVERY.md). No production changes, billing, payments or medical edits.

- Implemented reader reset after blocked entry with recent verified sign-in, cutoff checks on old sessions and cloud writes, and synthetic staging gated by a test UID. Changed account, reader service, study service, journal, schema, template, fixtures, tests, staging build, Worker and example configuration. The staging database needs the updated study.sql. Production and preview are separate.
- Local reader ea29c02733a6c9af passed 45 Node checks. Chromium and WebKit passed login, ink, Paper II and synthetic recovery suites. Initial missing Origin on reset was fixed. Verified conflicting notebook choice, simulated storage exhaustion and retry. Local Miniflare passed reset, rejection of older reader sessions and restoration of synthetic notebook and progress into a second empty D1 emulator. Four gateway backup tests passed separately. Wrangler staging dry run passed. No real provider, hosted restore or physical iPad result.
- Next verify authenticated access to isolated Cloudflare staging, configure a dedicated synthetic test UID and staging-only D1, confirm free limits and run the two-device checklist. No public rollout. Remaining risks include browser-label copying, multi-key local writes during interruption, retention of UID/reset timestamp, existing public source and content rights. Reset does not revoke all Firebase sessions.

## 24 December 2026 · Reader 5441902 staging supplement

| Control | Status | Limitations and next checks |
|---|---|---|
| Reader access | Partial, tested locally | READER_LEASES=enabled needs dedicated STUDY_DB with all tables from app/study.sql. Two installation labels and one 90-second renewable browser lease. Profile can release this browser. Labels are copyable. This does not cap Firebase sign-ins or prevent multiple tabs. Add lost-device revocation. |
| Personal sync | Partial, tested locally | STUDY_PILOT=enabled is for isolated rehearsals only. User-scoped snapshots with version checks. Local data and server payloads lack application-level encryption. No patient data. Test storage exhaustion, retention, simultaneous edits and deletion races. No guaranteed recovery or cross-width ink rendering. |
| Founder | Partial | Server checks FOUNDER_UID and recent verified second factor. No enrollment flow validated. Aggregate counts only. Confirm access logs, suppression and expiry before use. |
| Release | Blocked | No live beta or distribution rights approval. Do not point development branches at production. Local synthetic tests cannot certify real load, quotas or security. Verify trusted origin, real rate limiters, MFA, backup restore and two physical devices against private staging using cleared synthetic content. |
| Monetization | Sandbox only | No live gateway or medical entitlement. Existing public material remains exposed. |

23 December 2026 IST · **Release on hold** · Read [the operator checklist](SECURITY_CHECKLIST.md) before any rollout.

## Scope and decision

This is a defensive source review with local tests, not certification, legal clearance or a production penetration test. Reference frameworks are [OWASP Top 10 2025](https://owasp.org/Top10/2025/) and [ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/) with a Level 2 target. No claim of complete ASVS coverage. No production accounts were exercised. No settings or billing changes are implied by repository files.

| Surface reviewed | Trust boundary and release state |
|---|---|
| main ee22459 and web-app f191164 | Public GitHub source and static reader. Cloudflare production branch per owner screenshot. Pages is a separate possible distribution channel. Assume all published material is public. |
| dev/reader-login 8d20085 → b2598a4 | Firebase browser SDK, Worker with bundled private catalog and separate UI assets. All verified students have the same reading rights. No paid tier, admin endpoint, pilot session cap or cloud sync here. |
| dev/firebase-auth 00a6255 plus this security change | Separate staging dashboard, Firestore rules, Node gateway and Worker sync pilot. The gateway uses Firebase Admin token verification with revocation checks, SQLite browser leases and profiles. Production config requires a reviewed release. The pilot uses an allowlist and a Durable Object per account. These are not deployed controls on web-app. |
| Workflows | Read-only contents scope, checkout without persisted credentials, SHA-pinned actions and demo projects. Prior run 51307142005 passed before this change. Existing native and pilot CI use older reader pins. Verify the candidate independently. |

## Findings by priority

No Critical exploit or compromised key was confirmed. Severity reflects impact and current exposure. An unverified control is a release risk, not evidence of a breach.

| Severity | OWASP | Finding and response | Remaining risk |
|---|---|---|---|
| High | A01, A02 | Published HTML, static JSON and legacy offline worker permit access without login. The candidate emits no public answer files and checks verified identity before each catalog, heartbeat and answer. | Live release unchanged. Prior downloads, history, forks, screenshots and old caches survive. Never use this repository for private material. Resolve third-party rights before any redistribution. |
| High | A01, A07 | Production gateway previously trusted configured UID for owner operations. Now requires UID, verified supported provider, trusted mbbsAdmin boolean, recent sign-in, second factor and no tenant. Staging directory requires a separate claim and revocable role document. | Staging directory lacks enforced MFA. Keep staging synthetic and off the public release. Leave gateway admin disabled until end-to-end MFA works. Privileged SDKs bypass client rules. |
| High | A04, A07, A10 | Repeated valid-looking requests could consume Firebase lookups. Worker now requires HTTPS and exact host, bounded header, same origin, edge budgets before lookup and after identity, with denial on missing bindings. | Free-tier limits and campus NAT sharing need load tests. Regional counters are approximate. Firebase signup, reset and direct database calls bypass Worker limits. App Check, provider policies and quota monitoring pending. |
| High | A02, A01 | Missing Storage policy and unknown deployed rules. Added deny-all Storage, owner rules and tests including default denial of nested data, role and entitlement changes. | Rules are local only. Verify deployed versions and review IAM, signed URLs and public bucket ACLs separately. |
| High | A04, A05 | Local notes and quotes persist in plaintext on shared browsers. Scoped storage avoids accidental cross-account display. Deletion removes the current local namespace after Firebase Auth deletion. | Same-origin scripts or device owners can inspect storage. Do not store patient information. No deletion cascade across pilots, prior devices or backups. Do not launch with real cloud data until coordinated erasure works. |
| Medium | A02, A05, A08 | Added HSTS and permissions controls, removed credential forwarding to static assets. CSP, frame denial, same-origin resource policy, no-store, SRI for hashed shell assets, compiler allowlist and digest validation protect sensitive rendering. | Remote Google scripts remain trusted. Inline styling is allowed. Browser SDK test hashes do not pin remote runtime imports. A malicious publisher can replace both a file and its digest. |
| Medium | A03, A08 | Reviewed lockfile, local history and CI. Generated credentials should never enter the checkout. Tests avoid logging tokens. | GitHub security settings, old artifacts, forks, deleted refs, account recovery and deploy permissions unverified. Toolchain downloads still require trust. |
| Medium | A09 | Production gateway emits timestamp, operation and status for handled admin requests without user details. | No durable protected log sink or incident alert integration. Platform logs and retention need review. No concentration of private logs in GitHub Actions. |
| Medium | A04, A10 | Added authenticated encryption and restore testing for private SQLite profile snapshots. | Requires private encrypted scratch volume, protected key custody, scheduler, deletion reconciliation and periodic drills. Local-only study data has no off-device backup. |
| Low | A02 | Previous handover and launch plans describe different reader branches. | Check commit and deployment target before every release. |

## Local validation record

- Candidate build 1f29a140b732df9d. 43 Node tests passed. Three browser suites passed on Chromium and WebKit using a disposable Auth emulator and intercepted reader endpoints. Includes registration, verification, simulated Google, cross-tab sign-out, account isolation, deletion cancellation and completion, revision lists, ink, offline lock and 367 Paper II entries. All 543 source entries retained. Browser tests did not run a real Cloudflare deployment.
- Worker unit tests use a substituted Firebase lookup, limiters and assets. Checked 401/403/405/429/503 paths, disabled, expired, mismatched and revoked claims, missing bindings, response policy and credential stripping. Provider behavior, generated deployment headers, service worker upgrades on existing devices and real inbox delivery remain unverified.
- Development gateway 46 Node tests passed, including admin claim and MFA checks, revoked sessions, two-browser lease behavior, isolated profiles, synthetic payment validation and encrypted recovery. 15 account checks and routing tests passed. A synthetic signed event must match exact bytes, freshness, trusted order and captured amount, currency, status, ID and refund state. Duplicate and stale updates cannot override a later refund. No live endpoint or merchant credentials.
- Auth, Firestore and Storage emulators passed signed-out and unverified denials, distinct verified identities, cross-account read, write, deletion and list denials, role, nested record and entitlement denials, Storage read/list/upload denial. Staging flows passed in Chromium at 360 and 1280 and WebKit at 390 and 768 CSS pixels, including admin grant/revocation and backup version checks. An opaque backup payload is size and type checked, not medically or semantically validated by rules.
- npm audit of gateway production dependencies reported zero advisories at test time. Pattern scan covered 248 local commit objects and available blobs plus current reader build, legacy build and corrected source. No matching private credential after distinguishing password autocomplete labels. Firebase Web config is public identification, never authorization. This is not an exhaustive secret or supply chain guarantee. Some newer GitHub revisions are represented as file snapshots rather than complete local commit history. Re-run after a full fetch. Never paste a potential secret into a ticket.

## Additional verification

The first validation run 51312127702 exposed a stale expectation at tests/native-browser.py:503. The tightened server requires recent authentication even for aggregate counts. The updated test requires HTTP 401 and a cleared dashboard for an expired administrator, then separately checks expiry after a successful sign-in. Both focused Chromium and WebKit runs passed locally. No server check was relaxed.

Local Worker configuration passed the installed Wrangler JSON schema. The bundled Worker rejected anonymous GET and POST for all 101 categories and the catalog and pulse with no-store denial responses. An isolated rebuild from the previous and current Git trees reproduced the candidate's static files and private data byte for byte. Separate intercepted analytics tests passed in Chromium and WebKit, including opt-in and withdrawal. These tests did not verify production provider settings.

## Privacy and retention proposal

Adult synthetic pilot only. Reader has no analytics. Separate development analytics must remain opt-in, isolated, revocable and free of account details, medical text, URLs and student identifiers. Do not collect phone numbers for ordinary accounts. Profile names, optional Google photos, verified email and pseudonymous Firebase IDs are personal information. Reading metadata can reveal interests. Keep analytics off until the relevant notice and consent are reviewed.

Proposed limits, not automatic jobs: account until deletion or confirmed pilot closure, review inactivity at 12 months, purge closed pilot records within 30 days unless a legal hold applies, keep operational counters 30 days and encrypted daily recovery copies seven days. Apply applicable mandatory security log retention separately with restricted access. Minimize logged fields. A user's local data lasts until erased. Test erasure on restored snapshots before opening traffic. Record deletion receipts separately from backups. Do not retain passwords, authentication headers, payment instruments, free-text notes or patient identifiers in logs.

India review: [commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) and [DPDP Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) provide phased commencement. Several core provisions have an 18-month schedule from publication in November 2025. Recheck current amendments, applicability, child protections, language and accessibility, lawful purpose, notice, withdrawal, consent records, processors and transfers, retention, rights handling, grievance contact and breach notification obligations with Indian counsel before inviting students. No claim of legal compliance. Publish the operator's identity and a real private support address before launch. Enforce the adult pilot boundary or implement the required minor safeguards.

## Reporting

Use GitHub Security → Report a vulnerability if enabled, or the verified private operator channel. If neither exists, stop rollout until one is established. Report only an affected version, time, redacted symptom and impact. Never post credentials, private notes, patient details or identifiable screenshots publicly.

# Private online reader

This is an optional origin server for the existing Pages interface. It is **not live**. Never deploy a static copy of this directory or give the reverse proxy a document root containing the notes. Anyone can still obtain the current answers from public sources.

## Trust boundary

- The public entry page contains the account form. Only two JavaScript files are publicly served by the application server. An explicit route list maps the 44 protected HTML responses, including the flashcard home at /study.html. A request without an active reader cookie receives a redirect without any answer text. No general file server, database endpoint, service worker, download or offline cache is exposed.
- On Open study companion, Firebase Admin checks the ID token against the existing project with revocation checks. A verified email and an allowed sign-in provider are mandatory. Any student can self-register. Email ownership alone cannot establish enrolment.
- One SQLite transaction assigns up to two browser sessions per UID and one active reading lease. Cookie values are random, rotated on entry, stored as hashes and sent with HttpOnly, Secure, host-only and SameSite=Strict attributes in production. The cookie expires after seven days. A waiting browser can resume after release or lease expiry. A recent sign-in within five minutes allows removal of both registered browsers if a device is lost.
- A verified login on the Firebase account page alone does not occupy a reader slot. Firebase Auth can still be signed in elsewhere. This limits **reader browsers**, not physical devices. Private browsing and different browser profiles count separately. Copying a session cookie can defeat browser separation.
- The server checks the account with Firebase Admin and rechecks the lease for each protected page and pulse. The active lease lasts 60 seconds and renews roughly every 25 seconds while visible. Hidden tabs hide content and recheck on return. The UI locks on an offline event, failed renewal or local timeout. End reading releases the lease, and online sign-out deletes the browser slot. A disconnected sign-out cannot instantly delete a server cookie. Existing responses may remain visible until the next check. Browsers can suspend timers.
- The gateway sends no-store responses. The reader stores review dates and personal cards under per-account local keys. Personal content remains readable to others with access to the browser profile. No protected answers are included in those progress records. Disable shared browser profiles for sensitive personal notes. The public app keeps its original storage behavior.
- SQLite stays outside the web root with private filesystem permissions. The service never reads or writes Firestore, Realtime Database or Cloud Storage. If any of these services already exist, review their actual rules before rollout. No rules were deployed or replaced. Never place a service account file, cookie, ID token, emulator log or private note in this public repository.

## Local validation and staging

Follow [the test guide](../tests/README.md). The test runner uses a loopback backend, a memory-only SQLite instance, local Firebase Auth and a browser-level Firebase configuration override. The local server flag alone is **not** a standalone browser test setup. Use the runner to keep the frontend off production.

For a real staging deployment use a dedicated HTTPS origin with no existing service worker. Use a private copy of the release with the original relative file layout. Supply an existing managed identity through Application Default Credentials with only the Firebase Auth read permissions needed to verify revocation and look up users. Keep credentials out of source control and the public static host. Use one Node 24 process with a persistent local disk.

```sh
npm ci --prefix gateway --ignore-scripts --omit=optional
PUBLIC_ORIGIN=https://reader.example.invalid SESSION_DB=/var/lib/mbbs/sessions.sqlite node gateway/server.mjs
```

Replace the example origin with the approved TLS endpoint. Bind the proxy only to the correct host and forward all requests to 127.0.0.1 port 8810. Disable proxy caching and redact authorization headers, cookies and URL parameters from logs. Register the new domain in Firebase Auth. Never run with emulator variables or the local test flag in production. Validate strict headers, Google popup, mail links and session expiration through the real reverse proxy. Add monitoring, per-IP edge rate limits with campus NAT in mind and resource limits. The included process counters are basic throttles. Validate Firebase quotas and simulate the expected peak load before inviting 250 students. Active browser pulses alone could mean around ten Firebase user lookups per second with 250 simultaneous readers.

## Migration before protected release

1. Preserve a private, verified backup and agree which existing openly licensed materials can be retired. New restricted content must originate in private storage. Never commit it to the public notes repository or a public build artifact.
2. Validate each route, chapter, figure, deep link and personal-data upgrade on staging. Keep a rollback copy. Coordinate with the authors before moving the source and the separate Cloudflare build.
3. Replace the public Pages contents with a safe shell only after private delivery is verified. Review public branches, tags, history, GitHub artifacts, the separate Workers build, previous releases and caches. Retire the public export of restricted pages and remove protected-page precaching and downloads in any future private edition. Preserve personal annotations, drawings and original progress during this transition. Do not delete student storage wholesale.
4. Verify direct URLs once again without cookies. Existing downloads, forks, screenshots, browser caches and earlier open-source releases cannot be recalled. No server can prevent a person from photographing or copying an answer they have received.

## Cost boundary

Firebase Authentication stays on the existing Spark project. An existing trusted host with TLS and persistent disk can run this server without adding a Firebase bill. No host has been provisioned. A free external compute option would require a persistent, transactional store and separate quota checks. A static Cloudflare Workers deployment is not enough. A Spark-only alternative is to move notes into Firestore and require verified identities via deny-by-default rules. That approach alone would not distinguish two devices holding the same Firebase identity. Per-student heartbeat writes would quickly exceed free daily allowances. Cloud Functions deployment and Cloud Storage for Firebase require Blaze. No billing changes were made.

See the official [Firebase session guidance](https://firebase.google.com/docs/auth/admin/manage-sessions), [Auth quotas](https://firebase.google.com/docs/auth/limits), [Firestore quotas](https://firebase.google.com/docs/firestore/quotas), [Functions setup](https://firebase.google.com/docs/functions/get-started) and [Cloud Storage requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).

### Current source integration

The optional absolute `NOTES_ROOT` points to a private pinned content checkout. Paper II routes are derived from its index links and checked against the HTML filenames; incomplete or unlisted files abort startup. The account shell and controller still come from the development release. Keep private content outside any static document root. The old fixed Paper I list remains in place; check it against the latest source before release. This adapter applies to the original HTML gateway, not the continuous web-app reader. No host has been provisioned.

The separate capacity.test.mjs checks 250 simulated accounts and persistent SQLite restart. It does not establish Firebase lookup throughput or peak network capacity.

## Native continuous reader (optional development mode)

Set absolute NATIVE_READER_ROOT to the app/ directory within a verified, privately generated web-app build. Use a fresh HTTPS origin without any preexisting service worker. The gateway verifies content-addressed assets, serves only allowlisted files and scopes annotations and reading positions by account. It disables legacy HTML routes and offline downloads. The account panel directs active readers to /app/. Do not host the underlying build directory directly. Retain public and guest local data, transfer annotations explicitly through backup files. The new native gate tests run with npm test; set NATIVE_READER_ROOT to test startup against a real build. Browser/physical validation and live hosting are not complete. Never deploy before testing identity switches, logout, waiting browser, network loss, all category routes and storage migration.

The optional native-mode /session/profile endpoint is owner-only, active-lease gated and version checked. It stores bounded personal snapshots in the same private SQLite database. Never expose this DB or log snapshot bodies. Client integration and production tests are still required; no cloud sync is live.

Profile sync UI is opt-in on each browser. Polls every 45 seconds while visible, checks on home and attempts final sync before releasing the lease. It is not background sync when the app is closed. Explicit conflict choices recheck the reviewed version. Cloud deletion leaves a revision tombstone, local annotations remain. Test with two independent browser profiles and account switching before release. Keep backups; local storage rollback after quota errors is best effort. The app server operator can read profile payloads and must provide retention and account-deletion procedures. Never store clinical patient data.

Optional MBBS_ADMIN_UID is one verified owner UID supplied in the private host environment. The admin panel shows aggregate current reader registrations and cloud profile counts only. Recent login is required to clear one student's browser slots; no notes or account records are deleted. Manage disabled users in Firebase Console. No third-party tracking is enabled. Do not log authorization or target UID headers. The server-side owner allowlist is independent of the Firestore test-directory role.

## Future commercial access

See [COMMERCIAL_RELEASE.md](../COMMERCIAL_RELEASE.md). The chapter-access policy is connected to a loopback-only synthetic membership experiment, not the live server. Do not use client assertions as paid entitlements or publish premium answers through static assets. Preserve prior license rights and existing data.

The testMembership injection is local-only and unavailable from the real server entrypoint. It exercises category authorization against synthetic grants, not paid production content.

The native-mode shell includes a server-derived membership display revision. Every successful native `/session/pulse` returns the current revision; in the membership experiment it is recalculated from the trusted synthetic grant and effective chapter decisions. If the revision changes, the stock reader hides and discards the current DOM (including dialogs) and reloads the same route under a fresh shell. The existing 25-second visible heartbeat, 40-second UI timeout, immediate category denial and hidden-tab checks remain. The heartbeat is not DRM or an instantaneous revocation guarantee; in-flight responses, altered clients and previously viewed or copied material cannot be recalled. Personal storage and the active lease remain intact. The synthetic payment ledger has no HTTP mutation endpoint. The real server still has no subscription source.

Native startup now validates the shared catalog against the pinned Surgery compiler's explicit navigation-only schema. Extra fields, nested answer data, invalid IDs, duplicate chapters/questions, and inconsistent category arrays block startup. This preserves current anchor aliases and marks. A new subject or compiler schema requires a reviewed extension; approved title metadata is not automatically rights-cleared. Keep full answer bodies in private category files only.

### Private beta entitlement prototype (loopback only)

`beta-grants.mjs` is a distinct SQLite prototype for manually conferred, non-charging beta access. It stores one current row per UID and an append-only-by-application audit of grant/revoke changes. Grant duration is 1–90 days, explicitly scoped to a known subject or all subjects. The server clock sets expiry; a compare-and-set revision prevents competing or stale administrator changes from silently replacing a grant. Revocation changes access but not registration, Firebase identity or personal study data. Expired rows are denied by the policy at read time. Audit rows are private server-side records, not exposed through HTTP and not tamper-proof against the database operator.

The new `/admin/beta/read`, `/admin/beta/grant` and `/admin/beta/revoke` POST routes only exist with explicit `testBeta` injection on the loopback native `buildServer` fixture, never in `server.mjs`. They require same-origin request, independently verified owner UID and a sign-in within five minutes. Grants require a target verified by the fixture lookup; revocation stays possible after removal of the target account. The target is selected by exact UID; no student can write their entitlement. Only test headers and synthetic identities have been exercised. No admin grant UI, real Firebase target lookup, live host, production entitlement source, payment handling or admin setting is wired. Do not enable this fixture on a public host. Before a real beta, define approved operator controls, backup/recovery and audit retention, test actual target verification and customer-data deletion, and pass a rights-cleared HTTPS staging review. Keep grant state separate from any future payment reconciliation ledger.

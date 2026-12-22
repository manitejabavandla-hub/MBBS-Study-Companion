# Protected reader release checklist — 23 December 2026 IST

Status: **development only; do not deploy yet**. The existing public reader stays unchanged. No payment provider, billable service, cloud account, production credentials or real student data are involved in this checkpoint.

## Device testing without a home server

Use the [iPad and iPhone practice pilot](gateway/pilot/README.md) to test the protected reading controls on a separate Cloudflare Worker with a disposable account. This optional pilot is limited to a nonmedical practice page. Its test results do not approve medical content, validate production capacity or replace the full release checks below. The Node hosting requirements apply to the complete medical gateway.

## 1. Decide on the staging host

- Use an approved trusted Linux host with Node 24, persistent local disk, a dedicated HTTPS origin and a dedicated unprivileged service user. Run one gateway process against one local SQLite database. The current public Cloudflare static deployment cannot run this Node/SQLite gateway as-is.
- No new spending, billing-plan change, or account creation without owner authorization. If no suitable existing host is available, stop at local validation and evaluate free alternatives against their actual limits, persistent-storage guarantees and security policies.
- Establish Application Default Credentials with least-privilege Firebase Auth read access in the existing project. Avoid exported service-account keys; never send credentials, tokens, cookies or UID lists through chat, GitHub, logs or test artifacts. Keep actual Firebase sign-in providers and authorized domains under owner control.
- Restrict staging at the trusted HTTPS boundary. The Node reader additionally checks the beta plan below. Students can still register their own Firebase accounts. Do not invite the full student group before proxy, account, privacy and capacity checks pass. Do not treat the loopback-only beta or synthetic subscription fixture as a live entitlement system.

## 2. Prepare one immutable, private release

- Build from the tested web-app source and pinned content source using the existing build workflow. Verify clinical/source inventory, complete GitHub CI and build digest. No unreviewed answers, generated medical bundles, or private review records go into a public repo or public artifact.
- Review answers, figures, question-bank rights, assets and clinical accuracy with the authors and qualified reviewers. See CONTENT_RIGHTS_AUDIT.md. Current public Surgery material and earlier downloads cannot be recalled. Do not make up approval/evidence IDs or remove attribution. A chapter-level review record is an operator checklist, not independent proof of rights or accuracy.
- Put the compiled app directory, data folder and review record outside source checkout and any static document root. Service-owned build and data directories must be inaccessible to group/other users (0700); the review JSON and existing SQLite database/sidecars must be private regular files (0600), not symlinks or hard links. Do not share them through a proxy or serve them as static files.
- Run preflight with the real record. Example (paths are placeholders; no approval record is supplied here):

```sh
umask 077
node gateway/release-preflight.mjs /private/mbbs-build/app /private/mbbs-data/review.json
```

  Review blockers on the trusted host. A nonzero exit prohibits startup; do not work around it. The gateway now checks the exact loaded content inventory against the same review record before Firebase initialization or opening the profile database. The original chapter fingerprint format is unchanged. Earlier records now also need a private beta plan. Re-run preflight whenever notes or access change.

### Preparing the private plan

The host operator can create a blank worksheet in a private directory outside the repository. The command refuses to replace existing evidence. Never attach this file to an issue or commit it.

```sh
umask 077
node gateway/release-preflight.mjs /private/mbbs-build/app /private/mbbs-data/pending.json --prepare
```

1. Each chapter needs documented review of answers, illustrations, question bank, other assets and clinical accuracy. Only a real approval can change a check to `approved`. Include reviewer and private evidence references. Keep unresolved checks pending.
2. Under `beta`, retain `format` as `mbbs-beta-v1`. Set `contact` to a monitored public support mailbox. Review the generated `/privacy` text, backup retention and deletion procedure before use. Record genuine approvals under `checks` for `privacy`, `privateHosting`, `restoreDrill` and `support`. The review worksheet never grants rights by itself.
3. Start with `stage` set to `pilot` for a maximum of ten invited accounts. Restrict the first session to operator-controlled test identities. Expand to up to fifty only with `stage` set to `expanded` and an additional `pilotResults` approval. These conservative test limits can be revisited after measurement. They do not determine pricing or commercial limits.
4. `preview` maps subject keys to at most five explicit chapter routes each. An empty object grants no previews. The operator chooses the test set independently of the eventual free chapter business rule. For `invites`, supply an array of distinct records with exactly `uid` from verified Firebase users, `scope` as `preview`, one loaded subject key or `all`, and `validUntil` as Unix milliseconds in the future, at most 90 days ahead. A subject grant adds the named subject to the common previews. No purchases are involved.
5. Run the preflight command above on the candidate in its private directory. Keep the last reviewed record separately for audit. Stop the process, replace the record atomically, and restart against the reviewed version. A changed or missing file suspends current invitations on subsequent protected requests. Restart with a reviewed file to resume. Remove expired entries before restarting. For an urgent withdrawal, stop access at the proxy first and clear affected browser sessions. No change can retract previously received bytes.
6. When testing, confirm an uninvited verified account cannot open the reader. Confirm an invited preview user can only open the chosen previews, even with a saved premium URL. Verify separate subject grants. Check expired invitations, loss of connectivity and account removal. The simulation-only admin controls cannot manage this file.

## 3. Start only after verified CI, infrastructure and review

```sh
npm ci --prefix gateway --ignore-scripts --omit=optional
PUBLIC_ORIGIN=https://reader.example.invalid \
NATIVE_READER_ROOT=/private/mbbs-build/app \
SESSION_DB=/private/mbbs-data/sessions.sqlite \
RELEASE_REVIEW_FILE=/private/mbbs-data/review.json \
node gateway/server.mjs
```

Use the approved real origin, never a placeholder. Port 8810 is loopback only. Proxy to that origin service without a document root, caching, range export or directory listings. Use TLS, host validation, redacted access logs, request size/time limits and abuse controls appropriate for campus NAT. Never expose port 8810 directly. Do not set the local emulator flag or Auth emulator environment in a live service. Verify no legacy HTML path, offline service worker, secret file, SQLite file or private build directory is served.

Before onboarding, agree privacy disclosures, retention, account-deletion/support procedures and accessible exports. Use the new operator-only SQLite snapshot command (first rehearse with a disposable service and test data):
 
```sh
node gateway/profile-backup.mjs /private/mbbs-data/sessions.sqlite /private/mbbs-archive/new-snapshot.sqlite
```

Both directories must be private, service-owned and outside the checkout; target and its SQLite sidecars must not exist, and target cannot itself have a SQLite sidecar name. The helper verifies schema/integrity, preserves current profile versions and deletion tombstones, removes copied reader sessions, compacts the copy, publishes without overwriting, and never logs profiles. The source remains untouched. Unit-tested with synthetic profiles and a reopened snapshot. Real backup and recovery are not yet tested. Restoring requires a separate verified copy, a stopped gateway and an explicit owner-reviewed recovery plan. Never blindly replace a real database: restoring an older snapshot can roll revisions back or resurrect profiles deleted since backup. Reconcile deletions before recovery and require new reader sign-ins. Protect and encrypt host/backup storage and apply an approved retention policy; compaction is not a forensic erasure guarantee. Test restoration and retention before accepting real data.

## 4. Physical-device sync acceptance (owner action once staging exists)

Use two real devices, a dedicated test Firebase identity, a separate test identity, and a third browser profile. Record device/browser, stage, result, date and safe error text only. Do not share actual addresses, credentials, action links, UIDs, profile content or patient details.

| Check | Expected outcome | Current status |
|---|---|---|
| A: iPad Safari, verified Google or email/password sign-in | Subjects opens after verified auth | Not run against private host |
| A: mark text, add a note, draw with stylus; enable cloud sync, Sync now | Saved confirmation; export personal backup before testing conflicts | Not run physically |
| B: iPhone Safari or Android Chrome, same account while A reads | Waiting/blocked; direct answer request denied | Not run physically |
| A: End reading, B: enter and sync | B receives prior reading position, preferences and annotations; review any conflict explicitly | Not run physically |
| B: same edition and geometry | Ink appears when layout matches; different geometry hides ink without discarding drawing | Not run physically |
| B: modify text and ink, sync, end; reopen A | A receives B's edits; prior edits preserved | Not run physically |
| C: third registered browser for same account | Registration refused until a legitimate slot is removed | Not run physically |
| Independent verified test account on a browser | Cannot access A/B's profile or reading lease; no annotations copied | Not run physically |
| Offline switch, background/resume, logout, disposable account disable | Stock reader hides/clears answers after existing checks; no private answer cache, copied responses cannot be recalled | Not run physically |
| Pencil/finger, palm contact, rotation and Scroll mode | Stylus-only rejects touch drawing; Scroll allows navigation; backup and existing marks retained | Not run physically |

Never clear browser storage to troubleshoot. Preserve guest data separately and use explicit backup/import; cloud sync is opt-in. Check physical Safari standalone mode where appropriate; the protected reader does not advertise offline downloads. A real device is different from Playwright WebKit simulation. Do not claim physical synchronization until owner observes all required flows.

## 5. Go/no-go checklist

- [ ] Full latest CI, exact build and dependency review.
- [ ] Rights/clinical review matching the actual release and medical authors' approval of private migration.
- [ ] Approved no-cost host, TLS, reverse proxy, Firebase domain and least-privilege identity checks.
- [ ] Real account verification/reset and physical-device matrix above.
- [ ] Actual proxy load and Firebase quota measurements, including expected peak readers and account registration bursts.
- [ ] Database backup/restore, privacy, deletion and support procedures.
- [ ] Review public copies/history and coordinate any migration; don't alter main or the public reader independently.
- [ ] Noncharging controlled pilot (5–10 users) only after above checks, then expand deliberately.

A device lease limits registered browser profiles and active reader access, not physical hardware or copying. Firebase may accept more sign-ins than the reader. Never promise DRM or instantaneous removal of delivered content. No billing or commercial access is authorized.

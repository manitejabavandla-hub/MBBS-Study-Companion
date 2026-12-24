# Private staging and recovery rehearsal

## Hosted synthetic reader · 24 December 2026

[Staging login](https://mbbs-reader-staging.manitejabavandla.workers.dev/app/) is live. Cloudflare build c46c6a4b fetched and checked out dev/reader-login at 2bc86c528b31723f08fac99adc8a0b9a99e79d8f. Both build and deploy commands check that commit. Preview builds disabled. Future updates require reviewing both pins on the staging Worker. Never point this project at the default production configuration.

- Cloudflare reported successful deployment with the separate mbbs-reader-staging D1 binding and both rate limiters. The owner-supplied Google account UID is configured as encrypted STAGING_UID in the staging runtime only. No founder permissions granted. No medical data, billing or production changes. This documentation follows 30494a2 on dev/firebase-auth.
- Hosted signed-out check passed. Synthetic warning, Google and email sign-in appeared with no questions. This does not validate authenticated requests, Firebase authorized domains, UID enforcement in production or device sync. The login shell uses existing Firebase Auth. Do not create additional accounts or use real notes.
- Next check the exact staging hostname in Firebase Authentication authorized domains, then use the selected Google account on iPad Safari. Confirm demo access, add a fictional note and bookmark, enable sync, return Home and wait for both sync messages. Release the browser slot before moving to phone. Record actual results. Production launch remains on hold.

## Hosted staging database · 24 December 2026

[Reader 2bc86c5](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/commit/2bc86c528b31723f08fac99adc8a0b9a99e79d8f) follows c1b5ce6. Documentation follows a182b18. Cloudflare dashboard sign-in succeeded and the separate mbbs-reader-staging D1 database was created with Asia Pacific placement hint. Verified progress, journals, browsers, reader_resets and progress_updated in sqlite_master. No student records, billing changes, production edits or Worker deployment.

The new app/prepare-staging.cjs takes STAGING_DATABASE_ID from the build environment. It generates an ignored .staging.private.json and synthetic assets only. Missing-ID guard, Git exclusion, Wrangler dry run with actual staging binding and 45 reader checks passed. This does not test hosted requests. Next confirm a dedicated verified Firebase test UID with the owner. Configure STAGING_UID privately on a separate staging Worker, never in source. Test hosted isolation and device recovery before any release. See STAGING_RECOVERY.md.

24 December 2026. Hold production. Use the synthetic reader from dev/reader-login only. Keep the original Worker and its web-app build settings unchanged.

## Operator setup

1. Use a new disposable test account in the existing Firebase project. Never use a student account. The Firebase project is shared, so email, password and sign-in operations still affect real Firebase Authentication. Use no patient information.
2. Prepare a separate staging-only D1 database named mbbs-reader-staging and run the reader branch's app/study.sql in its console. Verify progress, journals, browsers and reader_resets exist. Never bind production data. Stop if a paid upgrade is requested.
3. Build with node app/build-staging.cjs. This command needs no notes source. Use wrangler.staging.example.json only after replacing the all-zero D1 identifier in a private copy. The entry point is app/staging.mjs and public assets are app/.synthetic/public. Never use the production wrangler.jsonc or the preview build here.
4. Set STAGING_UID privately on the staging Worker to the dedicated verified Firebase test account UID. Do not commit identifiers. Without both the binding and UID the staging Worker refuses service. Only this account can open the synthetic reader. The login shell is public. Do not configure founder access or analytics.
5. Confirm the actual staging hostname matches the guard before any rollout. Do not add an unrelated OAuth domain. Test only after the operator verifies the staging origin and UID. If Google sign-in is needed, add only the exact staging hostname in Firebase Authentication settings. Leave the existing production domains untouched.

## Physical tests on iPad and phone

- In Safari on iPad, use the test account. Open the demo chapter. Add a bookmark, a fictional note and a line. Enable automatic sync in Profile. Return Home and wait for both successful sync messages.
- In Profile release this browser slot, then sign into the same account on the phone. Enable automatic sync and confirm the bookmark, note and reading position. A different layout may hide ink. Check the original layout before treating a drawing as lost.
- While the phone is reading, try opening on the iPad. Expect denial. Use Lost a device only with this disposable account. Sign in again if more than five minutes have passed. Reset, then sign in again after the reset second. Confirm older reader sessions cannot open new pages and the synced work remains. Reload the old phone session to check. Already-rendered pages can remain until the next heartbeat.
- Reset affects this reader only. It does not revoke Google or Firebase refresh tokens globally or wipe local copies. A privileged operator must handle actual account compromise separately.
- Pause sync on each device and sign out. On failure disable only the staging deployment and retain the isolated test database for diagnosis. No production rollback is needed.

## Remaining release checks

Test hosted D1 quotas, restored snapshots, interrupted writes across multiple keys, retention of the UID and reset timestamp, and real device rendering. The cutoff blocks old authorizations and stale journal/progress writes. It does not guarantee atomic localStorage changes or a full account-erasure workflow. The separate gateway backup tests do not demonstrate D1 restore. No public beta, content rights approval, payment activation or production release is implied.

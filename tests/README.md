# Local browser checks

Use a full checkout, Node 24, a Python virtual environment and loopback ports available for the Emulator Suite. Run from the repository root.

```sh
node tests/account.test.mjs
npm ci --prefix gateway --ignore-scripts --omit=optional
node --test gateway/test.mjs
python -m pip install playwright==1.62.0
python -m playwright install --with-deps chromium webkit
npx --yes firebase-tools@16.0.1 emulators:exec --config tests/firebase.json --only auth --project demo-mbbs-local "python tests/browser.py"
```

The demo ID exists only inside the local emulator. No cloud project, Firebase login or live test account is required. Do not publish emulator logs, which can include test action links. The suite supplies the exact HTML and controller via Playwright, wraps SDK entry points at the network boundary, checks the SDK file hashes and sends all account traffic to loopback. The Google picker is simulated by the emulator. Only public SDK assets and Google iframe helper scripts are downloaded without browser cookies. For an offline run set SDK_DIR to a private directory containing firebase-app.js, firebase-auth.js, api.js and the corresponding iframe-helper.js. CHROMIUM_PATH can select a system Chromium executable.

Run on desktop and mobile widths. WebKit emulation cannot validate an actual iOS device, production domain settings, mail delivery or live Google OAuth. Keep those as release checks.

The browser command starts and stops the separate gateway on 127.0.0.1 port 8812. It uses the local Firebase Admin SDK and an in-memory session database. The emulator must run at 127.0.0.1 port 9099. A real iOS device, Android device and live account are still required for release verification.

## Analytics privacy rehearsal

Run `python tests/privacy.py` after installing Playwright. Leave SDK_DIR unset to fetch only the public Google tag, or provide gtag.js in the local asset directory. The runner changes the disabled switch solely in memory, supplies synthetic fields, serves the frame from a simulated second origin, intercepts every collection request and checks submitted fields, opt-in and withdrawal. No live reporting is asserted. Tag behavior can change, so inspect the requests again before each release.

The optional bridge in privacy/analytics.html requires a separate trusted origin. Its planned URL is https://mbbs-study-companion.web.app/analytics.html on the existing project. Verify existing Hosting content and domain ownership before staging. Do not overwrite an existing site. Require a response CSP frame-ancestors directive limited to the authorized Pages origin. No public analytics tag runs until the host switch is enabled, the user opts in and the parent and frame confirm their origins. The private reader disables collection independently. The tag can send standard page views, pseudonymous device and connection data even with fixed custom event names. Confirm enhanced measurement, data redaction and privacy settings in GA4. Test that no real form fields, identity data, links with parameters or titles containing identifiers are sent. The simulation does not prove universal anonymity.

## iPad staging and Firestore

Run the above package installation first. Use Java 25 for this Firestore emulator. Regenerate the staging account panel after any changes to index.html or account.mjs. No project registration or production credentials are required.

```sh
python tests/build-staging.py
git diff --exit-code -- staging
npx --yes firebase-tools@16.0.1 emulators:exec --only auth,firestore --project demo-mbbs-local "node tests/firestore-access.mjs && python tests/browser.py --stage"
```

The staging test uses Firebase Lite with loopback emulator routing and a Playwright relay for cross-port Firestore requests. It tests SDK and rules behavior, not production CORS. The emulator fixture grants a disposable role and removes it. Never use emulator credentials on a real project. Re-run the normal browser suite without --stage for the existing homepage and gateway. Only the three static staging files belong on the Pages test path. See [the iPad guide](../IPAD_SETUP.md) for the manual console operations.

## Annotation transfer and current chapter discovery

Run `node tests/backup-routes.mjs`. It validates portable annotation data and pinned Paper II directory completeness without network access. Before staging publication, additionally use the Firestore emulator to validate verified owner create/read/update/delete, concurrent same-version writes (only one succeeds), missing/invalid fields, oversized payloads, unauthenticated, unverified, cross-account and admin access denial, and list denial. Test upload/download with a synthetic reader backup in Chromium and WebKit. The cloud control uses existing Spark Firestore, no new service. Do not publish the rules or the staging panel until these checks pass. Include staging/backup.js when publishing a tested staging version.

Run `node --test gateway/capacity.test.mjs` for the local 250-account SQLite regression. This is not an HTTP/Firebase load test.

## Native reader end-to-end

With NATIVE_READER_ROOT set to an absolute built app directory, run `python tests/native-browser.py` after installing Playwright Chromium and WebKit. It starts a loopback-only synthetic-auth fixture and closes it for each engine. Never use the fixture for staging or production. The real Firebase emulator suite is separate. No real accounts or private source copies are uploaded.

The membership browser fixture uses a private parent-process stdin pipe to apply synthetic expiry and renewal events; there is no HTTP endpoint to mutate grants. It tests automatic removal of already displayed premium answers on an actual heartbeat, immediate HTTP denial, preservation of local reading data, continued preview access, and renewed access on both engines. The unit suite also covers refunded, revoked, expired, scoped and wrong-account grants, stale client revision hints, failed entitlement lookups, and catalog metadata rejection. CHROMIUM_PATH is optional for the native browser test as well.

Run `node --test gateway/beta-grants.test.mjs` to validate the separate non-charging private-beta prototype: persistence across reopen, scope, natural expiry, grant version conflict, revoke/regrant and exact-target audit; local-only server initialization, recent verified owner check, target validation, same-origin requests, competing grants, expiry-policy behavior, revocation effect on direct category and pulse, and no public audit endpoint. The normal gateway suite includes it. No production Firebase or payment request is made.

The native browser suite also includes a dedicated beta dashboard run on each engine. It serves the actual account panel and native-admin module, stubs only the external Firebase identity initialization, and uses the real local beta HTTP API. It checks student denial, owner review, grant, independent competing revision, stale conflict, review/revoke, reader label refresh, target switch, recent-login denial and offline state clearing at mobile width. No real student or live entitlement is involved.

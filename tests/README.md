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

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

# MBBS Study Companion · PWA 0.6

## Current development checkpoint · 21 December 2026

Work only on web-app under app/. The stable-v1 recovery branch points to 5d4a734. Leave main, the source notes and the isolated sandbox alone. No spending, credentials, real payments or medical content authoring. PYQ integration is deferred. HAQs are the important university questions marked in the existing notes.

### Flashcards and university exam preparation · 0.6

Resumed from 6c8da52d. The iPhone screenshots showed the navigation overlapping long lists. Below 901px the main study area now scrolls above the bottom dock. Verify this on installed iOS and Android and check that returning from a full answer restores the flashcard. Only General Surgery has supplied notes. Source notes and PYQs remain unchanged.

- d939caa1 adds 239 short questions for the existing 203 Surgery HAQs. Each of 18 LAQs has three cards. app/recall.json pairs each prompt with a hash of an exact bullet within its parent HAQ. The builder looks up the sentence in app/questions.cjs. If a sentence changes, recheck the prompt against its source before updating the hash. Keep the first prompt on the original ID to preserve review dates. New subcards have their own IDs and schedules. Source content remains student material pending faculty review.
- 425b4fbd adds five-card sessions, due first, and one answer per card. An HAQ opens only its own cards. Each rating saves immediately and advances. Exit early to leave remaining dates unchanged. Reopening a source answer in the reader and returning to Cards preserves the in-memory session.
- 8d2c6479 adds app/exam.js. Choose the Surgery exam date in HAQs to display an IST countdown there and on Today. This date is device-local. Status is manual for the whole HAQ and syncs via pairing or file merge. A flashcard rating does not mark the essay completed. Quick revision picks up to ten distinct filtered topics, weak first, then highest rated. Completed topics are excluded unless specifically filtered. An early rating reschedules the chosen card. Mixed marks appear in both groups. Explicit labels take priority over the VSAQ/SAQ/LAQ fallback of 3, 6–7 and 15 marks. Study tools and sync participants should use the updated app to understand subcard identifiers.

Build with `node app/build-preview.cjs` and serve app/.preview-dist. Its 41 public files exclude authoring data, tests and sandbox. All 23 source HTML files matched byte for byte. Public shell cache v9. All 38 groups passed under Node 24 with `node --test app/*.test.cjs app/test.cjs app/sandbox/test.mjs`. JS syntax, asset paths and static element references checked. Local Playwright Chromium and WebKit binaries are still unavailable. The automated multi-width suite could not launch. Check the latest Workers build and live version before reporting deployment. Next verify physical phone session layout and native date picker, reconnect paired devices on the same release, and gather feedback on prompt clarity. Do not add PYQs without a new decision.

### Today and mobile navigation · 0.5

Resumed from 24d0307b. The local app subtree and all source note fixtures matched GitHub. Commit 8b18bde1 adds daily activity and dd3391e4 adds the Apple-inspired UI, new install icons and a compact WebP illustration.

The initial view and #today now show a dashboard. #home still opens Surgery chapters, also available through Subjects. The last successfully read chapter or HAQ can be resumed from Today. The pencil edits the optional first name and daily review goal (10 by default, 1–500), both local. Each flashcard rating, including a retry, adds one review. Counts start with this version. Streaks use consecutive IST days with at least one rating. Yesterday’s streak stays active until the next midnight. The chart shows the last seven days. Activity counters are keyed by day and installation, merged by maximum for the same key, and included in progress files and live pairing. Older snapshots still import. The earlier app cannot retain the new counters on a round trip.

Build from the repository root with `node app/build-preview.cjs`. Serve app/.preview-dist and open /app/. This release has 40 public files. Keep the public build allowlist, build test and service worker shell in sync and bump the shell version (currently v8) when shipping asset changes. All 23 source HTML files matched the originals byte for byte. Running `node --test app/*.test.cjs app/test.cjs app/sandbox/test.mjs` passed 31 groups under Node 24.24.0. All JS syntax checks passed. The updated `node app/browser.cjs` suite covers 320, 390, 820 and 1280 px but the local Playwright Chromium and WebKit executables are missing. Check Workers Builds on the latest web-app head. Verify on physical iPhone and Android, including theme, bottom navigation, installation, offline start and device pairing. The 0.4 limitations below still apply.

### Previous checkpoint · 0.4

Cloudflare Workers reported success for 8de85a7f at https://mbbs-study-companion.manitejabavandla.workers.dev/app/. Live desktop Chrome verified four year groups, 203 HAQs, a unique thyroid storm result, the expanded source answer, return to filters, flashcard reveal, 08:00 IST and appendicitis passage search. The browser had no ready AI model. This follow-up adds a manual copy action for ChatGPT with only public source excerpts and the viva instructions. No automatic submission. Check the Workers build on the new branch head before assuming deployment.

### Run and verify

Use Node 24 in the repository root. Run `node app/build-preview.cjs` before serving `app/.preview-dist` as the root, e.g. `python -m http.server 8080 --bind 127.0.0.1 --directory app/.preview-dist`. Visit /app/. The raw checkout lacks the generated question index. Build output is ignored. The 37-file public preview excludes tests, credentials and the sandbox. The build rejects a different Workers or Pages branch. Shell cache v7 includes public JS and the generated questions, never user data or full chapters. Bump the cache for future asset changes.

Run `node --test app/*.test.cjs app/test.cjs app/sandbox/test.mjs`. All 26 groups passed on Node 24.24.0, including the real source index, offline allowlist, navigation, simulated DOM, scheduling, calendar, merge, simulated channels and AI API, plus disposable sandbox tests. JS syntax and static build passed. Run `node app/browser.cjs` after building with Playwright, Chromium and WebKit installed. The current workspace lacks both Playwright engines and its system Chromium launcher lacks the executable. No phone, automated browser layout, real WebRTC, on-device AI, calendar import, notification delivery or real PWA installation results are implied by Node tests.

### What changed

- fdee6c9 builds a deduplicated index from theory.html and eight Paper II pages. The app verifies exact disclosure positions, leaves source files untouched and ranks multipart entries by their longest star run. 203 entries, 116 starred. Preserve separate prompts and validate count tests if the owner updates notes.
- 8e34d73 adds mobile navigation, 21 subject areas including allied subjects, personal cards for all, and HAQ review. Only General Surgery has supplied notes. Old routes, bookmarks, completed chapters and theme remain. New cards are unscheduled until rated. Again means ten minutes, Hard/Good/Easy start at 1/2/4 days. Later reviews use multipliers up to 365 days. Default reminders appear in-app at 08:00 IST or when overdue. Device alerts require permission and a running page. Calendar export supports daily recurrence or a snapshot of due dates. Closed-app background push is pending.
- 1ff61e2 adds optional same-network WebRTC pairing with private manual signalling, plus plain JSON export and merge. Keep both devices open. Latest item timestamp wins including deletions. Device clocks must agree. The merge limit is 512K characters. No external signalling service, cloud storage, login or background account sync. Reminder preferences and recent chapter stay device-local.
- 73c1493 adds offline weighted search across 797 groups of note bullets and recall exercises. Optional AI viva questions require an already available browser LanguageModel. No model downloads, external AI requests, patient data or API keys. Generated prompts require verification. No unrestricted medical chatbot.
- This checkpoint includes reader return navigation, reminder filter fixes and notification-click tests. Next verify small screens, remaining reader disclosure links, offline restart and real two-device pairing on the deployed build. Check phone calendar behavior. Hosted account sync and reliable closed-app push need a private backend separate from the public notes and sandbox. Keep payments isolated and test-only.

## Historical notes · 0.3.2 and earlier

Serve the repository root on localhost or HTTPS and visit /app/. Keep the original chapter files at their existing relative paths. This preview is isolated on web-app. No deployment or merge performed.

## Previous checkpoint 0.2 · 21 December 2026

Reviewed main inventory and web-app parent 8d949ee. The library links 13 existing Paper I/overview resources and eight Paper II pages. Counts refer to pages, not individual questions. The reader embeds the repository's trusted HTML with its existing scripts and styling. Only the shell follows the app theme. Use Original to open the source page. Bookmarks, completed pages and last opened page stay local. The service worker caches only named shell assets. Bump cacheName when changing them. Chapters require connectivity.

Run `node --test app/test.cjs` from the repository root. On Node 24 all three groups passed with local branch files and simulated DOM, storage and service worker APIs. They cover 21 paths, adjacent routes, invalid routes, search, saved state, completion, retry, PNG dimensions and shell fallback. JS syntax checks passed. Chromium executable missing locally. Rendering, embedded interactions, install prompts and offline startup in real browsers remain unverified.

## Next

Test in Chromium and WebKit at phone, tablet and desktop widths, then verify on iOS and Android over HTTPS. Review chapter links and back navigation before release. Student material awaits faculty review.

No accounts, backend, paid content, checkout or sync. Keep this public reader separate from privileged sessions and private content. Next backend checkpoint should include private schema and per-user access tests. Hosted integration needs a configured backend, auth redirects and payment sandbox access. Use server-side test credentials only. Never cache private data or collect real payments here.

## 0.3 · 21 December 2026

Main now also lists paper2/hernia.html. It is absent from this branch, so the library still has 21 resources. Added narrow-screen reader toolbar rules, updated the shell cache and added app/browser.cjs. Use Node 24 and Playwright with Chromium and WebKit installed to run `node app/browser.cjs`. The suite targets widths 320, 390, 820 and 1280. Both local launches stopped before assertions because binaries were missing. Check rendering, navigation and offline startup before any release.

### Isolated account lab

Run `node app/sandbox/server.mjs` with Node 24 and open http://127.0.0.1:4179/ directly. Use throwaway credentials. Create a temporary account, simulate payment, sign out, then sign back in to check access. Restart to erase all state. This is a separate loopback origin. Keep it separate from the public reader and never deploy the simulator. Exclude sandbox/ and test scripts from static builds.

The in-memory SQLite schema, server-side session checks and owner-scoped orders protect a synthetic response only. There is no real premium content. The simulator creates its own synthetic order and signed event. No gateway calls, real keys or money. HTTP-only strict cookies are local development cookies. Production requires HTTPS, Secure cookies, durable private storage, an audited account recovery flow and removal of the simulation endpoint. The public site has no sign-in or purchase flow.

Verified with `node --test app/test.cjs app/sandbox/test.mjs` (five passing groups). The two new groups exercise actual loopback HTTP with disposable databases, authentication, session expiry, order ownership, signature verification, amount/currency/status mismatches and duplicate delivery. No Razorpay test account was connected. Next verify browser checks, then implement provider test orders and independent server-side payment lookup with sandbox credentials held outside the repository. No merge or deployment.

## 0.3.1 · 21 December 2026 — development handover

Resumed from 60ac255a383b5d1e5402910bac8a2ab75edc6cf8. GitHub repository metadata confirms pull/push permissions. Work only on web-app and within app/. The parallel notes author owns main and the medical chapter files; do not merge, modify them, or import changes without coordination. No expenditure, deployment, real payments or credentials.

The app remains a vanilla HTML/CSS/JS PWA, with 21 linked surgery resources, title/path search, device-local progress and bookmarks, and a separate disposable account/payment lab. No subject-wide library, full-text search, offline chapter downloads, hosted authentication or provider integration yet.

Fixed service-worker activation: after removing shell caches v1–v3, v4 claims existing in-scope clients so a fresh installation need not wait for another navigation. The exact public-shell GET allowlist is unchanged; private data, sandbox routes and chapter pages remain outside offline caching. No medical content was changed.

New regression tests: `node --test app/sw-lifecycle.test.cjs` — two groups passed on Node 22.16.0 in a local reconstruction of the changed files. `node --check app/sw.js` passed. Direct Git cloning failed (DNS unavailable), so the previous full test suites were not rerun. Local Chromium launched but its navigation to a loopback fixture was blocked by administrator policy; no browser assertions ran. Previous checkpoint's five passing groups are historical, not new results.

Next: in an unrestricted local checkout, run `node --test app/test.cjs app/sw-lifecycle.test.cjs app/sandbox/test.mjs` on Node 24, then `node app/browser.cjs` with Playwright Chromium and WebKit installed. Confirm the fresh worker controls the app before any reload, check phone/tablet/desktop widths, and test offline shell startup. Then test on iOS Safari and Android Chrome over HTTPS. Keep offline chapter support separate and explicitly allowlisted; never cache account or payment responses. Real payment collection remains prohibited; provider test integration requires separate sandbox setup and approval of any costs.

## 0.3.2 · 21 December 2026 — paper navigation and reader bookmarks

Baseline f5e48b244f6c3db76834d1cb39e086d1d0b5b3fa. Added a paper selector (both / I / II), combined paper/search/study filters, live result counts, clear-filters action, and reader bookmark toggle. Existing 21 chapter paths, order, hash routes and localStorage keys remain unchanged. Paper selection persists while navigating in the current session; no new persistent settings. Progress still counts all sections. Responsive reader controls preserve the existing previous/next and completion actions. Bumped shell cache to v5; offline chapter behavior and public-only cache allowlist unchanged.

Verification on Node 22.16.0: `node --test app/navigation.test.cjs app/sw-lifecycle.test.cjs` passed all five groups (three navigation groups, two lifecycle groups); app.js and sw.js syntax checks passed. Reconstructed relevant files locally with their original Git blob hashes verified. The optional `CHROMIUM_PATH=/usr/bin/chromium python app/layout.test.py` fixture passed at 320, 390, 820 and 1280 px: filters, offline reader fallback, bookmarks, completion, no horizontal overflow, both reader buttons at least 44 px, no uncaught page errors. This test embeds the actual shell code in a blank document, uses mock storage and forces offline mode; it does not validate live chapter rendering, actual storage persistence in browsers, service-worker registration, or installation. Requires Python Playwright and Chromium already installed (or omit CHROMIUM_PATH to use Playwright's installed Chromium). No installation or spending was needed here.

DNS restriction still prevents direct clone. Full existing suite, WebKit and real HTTP/HTTPS integration remain pending. Next run `node --test app/test.cjs app/navigation.test.cjs app/sw-lifecycle.test.cjs app/sandbox/test.mjs` under Node 24 and `node app/browser.cjs` in an unrestricted checkout. Verify long reader titles, chapter cross-links, online/offline startup and actual iOS/Android PWA installation. Then expand catalog structure when additional subjects are available, or improve notes reader navigation while preserving original pages. Do not import main or modify medical content. No deployment, payment integration, real money or paid services.

## Preview hosting preparation · 21 December 2026

User approved a separate zero-cost online preview before further feature work. Recommended Cloudflare Pages free static project connected to this existing repository. Select production branch web-app (not main), no framework, repository root, build command `node app/build-preview.cjs`, output directory `app/.preview-dist`. Disable automatic preview deployments for other branches in branch controls. Use the assigned HTTPS hostname with /app/ appended. No paid plan, custom domain, backend or credentials needed. Never publish the sandbox. Do not change existing GitHub Pages settings or merge main.

The build copies exactly 32 public shell and notes HTML files, preserving relative paths, and rejects a non-web-app CF_PAGES_BRANCH. It excludes tests, sandbox, development docs and environment files. Generated output is ignored by Git. Test: `node --test app/build-preview.test.cjs` (one group passed on Node 22.16.0, synthetic filesystem fixture covering byte preservation, exact allowlist, branch guard, stale output removal and missing sources); `node --check app/build-preview.cjs` passed. All listed sources exist in the current branch tree. Actual hosted build, chapter assets, clean-URL routing, service worker behavior and iPhone/Android installation remain unverified. Cloudflare account authorization and project creation require user action; no hosting project has been created or deployed in this session. Once user shares the assigned /app/ URL, verify reader navigation and PWA behavior before further development.

### Workers hosting checkpoint
Cloudflare Workers project mbbs-study-companion created; initial main build failed before deployment. User selected web-app production branch in dashboard. Build command: `test "$WORKERS_CI_BRANCH" = "web-app" && node app/build-preview.cjs`. Deploy command: `npx wrangler deploy --assets=app/.preview-dist`. Root `/`. This documentation-only commit triggers a fresh production build; live result and URL pending. No application code or notes changed.

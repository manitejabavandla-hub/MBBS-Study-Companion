# MBBS Companion · Continuous theory reader

## Development checkpoint · 21 December 2026

Work only on web-app under app/. Main belongs to the two notes authors. Read it without committing to it. Do not rewrite answers, change the sandbox or import the other branch into web-app. No charges, payments, credentials or accounts. The published 0.6 rollback point is d42d98cd. Earlier dashboard documentation and source remain in that commit. Never clear student storage on upgrade.

### Reader update after 97069c4d

- 1351b187 supports the local SVG mesh pattern in Operative Surgery. Keep pattern fills restricted to local fragment IDs. The latest 18 source HTML files matched GitHub main 8ca2c124 byte for byte. The build imported 29 chapters, 326 questions, 55 category pages and 108 diagrams. It found no HTML tables in the published answers.
- 42332e5f adds a file backup for all chapters under Pen → My notes. The JSON contains private annotation text, quotations and strokes in plain text. No upload or sync. Restore previews counts, validates records and adds missing IDs only. Existing annotations win. Unknown question IDs are skipped. Keep the original file if some questions are unavailable. A quota failure or changed record stops further writes, reports the saved count and allows retry without duplicating successful writes. The file limit is 12 MB.
- f43d510d adds Focus mode under Aa. Tap answer text or press Escape to return. The toolbar resets on route changes. Tap a diagram or use Enlarge to open the viewer at 100–400%. Tables have the same control. Inserted buttons use accessible labels without changing passage text offsets. Cloned SVG IDs and pattern references stay scoped to the viewer.

All 30 Node tests passed against a103f03a and again against 8ca2c124 including the two existing sandbox tests. All 28 reader and build tests passed against the older web-app fixtures. Table zoom was tested with a synthetic table. Local Playwright Chromium and WebKit executables are unavailable. Verify standalone cold start, real touch scrolling, Apple Pencil, iOS Files export and restore, and phone rotation on hardware.

The Cloudflare build for f43d510d succeeded. Live desktop Chrome verified the 14 Operative Surgery SAQs, opened the mesh repair SVG at 100%, zoomed to 150%, reset it, entered focus mode, restored the toolbar by clicking the answer heading, and opened the backup dialog without exporting private data. The deployed chapter menu also picked up Fractures and complications with 22 SAQs during this release. File round trips and quota failures were tested in Node using simulated storage.

### Personal reading tools

The last continuous-reader release was ec38a106. Its older interface description below is historical. Preserve original answer HTML and existing local data on upgrades.

- 3c20f094 changes Aa to a dialog for standard or handwritten text and seven sizes from 85% to 160%. Browser keys are mbbs-readingFont and mbbs-textSize. The active question and relative offset are restored when changing size.
- 5f9100e5 adds a whole-paper download to each chapter list. Each paper uses the same content-addressed files as ordinary reading. Verify the SHA-256 prefix in each URL and the active worker’s cached shell before reporting availability. Three parallel downloads share existing reader requests. Pause leaves completed pages intact. After new editions, reconnect and use Continue for missing or replaced pages. External reference sites are excluded. Storage can be evicted.
- 2883aa95 adds a pen only on reading pages. Tap the pen and a bullet, or select text inside a single answer and choose Mark text. Add an underline, yellow highlight, margin note or handwriting. Tap an annotation to edit. My notes in pen mode lists the current category. Drawings are normalized strokes on a pad attached to the passage. The pen API supports a finger, mouse or stylus. It does not paint over diagrams. These records are private to this browser’s storage, keyed by mbbs-ink-v1- and the published question UID. They are accessible to anyone with the same browser profile. No cloud sync or user accounts. Clearing site data can lose annotations. A unique unchanged excerpt can reattach after surrounding changes. Unresolved excerpts remain listed for the same question. Never apply stored annotation content as HTML or alter source data.

Build scripts hash offline.js and notes.js alongside the original shell. The browser loads them before app.js. Node tests cover all categories and simulated offline storage, worker messages, damaged or missing files, partial writes, annotation storage, handwriting coordinates and text reflow. The local Playwright binaries are unavailable. Run browser.cjs on supported test hardware and verify standalone iOS and Android offline launch and Apple Pencil input before claiming physical-device coverage.

- 55648d91 distinguishes an update waiting for older tabs from a missing offline shell. Close all MBBS Companion tabs and any standalone instance, then reopen online and check the paper. Avoid forcing activation over unsaved work.

Local verification on main snapshot f31bce0a passed 25/25 tests including the two existing sandbox tests. The 23 reader and build tests also passed with the older web-app fixtures. The simulated offline restart opened all 53 pages with zero network requests. On the live 2883aa95 deployment desktop Chrome opened the Shock LAQs, switched to Standard at 110%, restored Handwriting at 100%, and opened the annotation editor, highlight option and handwriting pad on a passage. No test note was saved in that browser. The Paper I download reached 29 of 29 but offline startup remained unconfirmed with older tabs open. Physical-device testing remains pending.

### Previous release history

- 839a527a introduced the build-time importer and fidelity tests.
- dfe63bd2 added support for Paper II metadata published during development.
- e90c61a3 replaced dashboard navigation and the chapter iframe with a Subjects-first reader. At that checkpoint the only browser settings written were theme, reading font and a single reading location. Earlier review, progress and study records remain untouched. Compatible old question links and recent question identifiers resolve to the new category. Old chapter-only history has no precise question offset.

### Publishing and source contract

Cloudflare Workers builds web-app from the repository root with `test "$WORKERS_CI_BRANCH" = "web-app" && node app/build-preview.cjs` and deploys `app/.preview-dist` as static assets. The root opens /app/. A main commit by itself does not trigger the web-app deployment. A new build of web-app reads the latest public main commit through GitHub, pins that SHA for all downloads, and records it in the generated catalog. No account token is required. A failed download, unsupported markup or missing question aborts the build. For reproducibility set NOTES_REF to a verified 40-character main SHA. For local tests only, NOTES_ROOT can point to a read-only checkout with theory.html and paper2/. Never set NOTES_ROOT in production.

Paper I uses theory.html as the canonical collection. Paper II follows links in paper2/index.html in order. Keep details.chapter with an ID and chapter summary, details.group with a category summary, and details.entry with an optional stable ID, a summary containing a label and title, and one or more complete article siblings. Keep one references section per chapter (details.ref or details#sources). Include the font and its licence in theory.html. No manual list of chapter answers is maintained. Keep all published IDs stable. New tags and attributes require review in content.cjs and matching tests before publication.

The original entry anchor is scoped by paper, chapter and category. Unanchored entries have a title-based fallback. Optional data-question-id, data-category and data-answer-marks take priority. Original labels, stars and article bodies travel intact. The importer uses category labels and group context on older pages. VAQ maps to VSAQ. SAQ-depth combined entries remain a single answer. The app maps source links to native routes, including cross-chapter references. The reader presents common chapter references at the end of each category. Medical content remains unreviewed student material.

### Original continuous-reader runtime

Subjects → General Surgery → paper → chapter → category. Example route /app/#surgery/1/ch1/LAQ. Append the source question anchor after a slash to jump directly to it. A native index jumps within a continuous category. Resume stores the question ID, offset and relative position in localStorage. The Aa control changes reading font. The theme applies to the shell and notes. Diagrams retain the original author colours on a light inset for contrast.

The app builds its shell from an explicit allowlist. Cache names include a hash of the assets and worker. Installation precaches the shell, catalog and one shared Caveat font. The new worker waits for old tabs to close before activation. Each category has a content-addressed URL. Opened and idle-prefetched pages are cached after validation when Cache Storage is available. Activation removes superseded files but retains unchanged categories. Unseen or replaced categories need a connection. Storage may be evicted by the browser. No background sync, tracking or reminder service is deployed.

### Verification

Use Node 22+ from the repository root. Run `node app/build-preview.cjs`, then `node --test app/*.test.cjs app/sandbox/test.mjs`. To verify exactly the deployed revision use the same source snapshot for NOTES_ROOT in both commands. The tests default to local app/.sources if present and otherwise read the web-app fixtures. Use `node app/browser.cjs` with Playwright Chromium and WebKit for 320, 390, 820 and 1280 px. The optional `python app/benchmark.py` requires lxml and compares local parsing of the original checkout's Paper I frame, the chosen source snapshot and the new shock LAQ page. It excludes fetching, layout, rendering and taps.

At f31bce0a the build found 27 chapters, 290 questions, 53 category pages, 295 answer articles, 94 figures, 190 flows and 222 classification trees. Sixteen test groups passed, including the original isolated sandbox tests. Cold document size for the old shock iframe was 588,362 bytes. The replacement category was 16,924 bytes excluding shared shell and font. In 100 warm local parses, medians were 6.072 ms for the old document and 0.331 ms for the replacement. These timings do not establish phone navigation latency.

Playwright browser binaries are missing locally. Check the live build, standalone iOS Safari and Android installation, offline cold reopen, device back and rotation, including narrow diagram layouts, before claiming physical-device results.

### Live verification and follow-up

The e90c61a3 Workers build passed. Live desktop Chrome opened Subjects, both paper menus, the latest Paper II chapter list through Miscellaneous, and separate LAQ, SAQ and VSAQ pages. Both handwriting and standard font controls worked. Verified light and dark reading, the native question selector and exact Resume after navigating home from Septic shock (scrollY 4650 before and after). Six repeat visits to already loaded shock categories measured 25, 28, 135, 25, 37 and 40 ms from starting reader() to the second animation frame. The first SAQ visit measured 270 ms with the request still in flight. These are single-session desktop measurements, excluding pointer-down work. They are not a mobile guarantee. Offline coverage uses mocked browser caches and worker lifecycle checks. The standalone and physical-device tests above remain open.

d97b2b3a restored the search icon, improved mixed marks labels, separated in-flight requests from fully warm reads in diagnostics, and added index and cache-recovery tests. The 14 reader and build tests also passed on the older web-app source files. Use the latest build check on GitHub to verify deployment. Compare each content update with both authors’ current source structure before changing the importer.

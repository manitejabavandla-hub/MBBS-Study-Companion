# MBBS Companion · Continuous theory reader

## Development checkpoint · 21 December 2026

Work only on web-app under app/. Main belongs to the two notes authors. Read it without committing to it. Do not rewrite answers, change the sandbox or import the other branch into web-app. No charges, payments, credentials or accounts. The published 0.6 rollback point is d42d98cd. Earlier dashboard documentation and source remain in that commit. Never clear student storage on upgrade.

### Release history

- 839a527a introduced the build-time importer and fidelity tests.
- dfe63bd2 added support for Paper II metadata published during development.
- e90c61a3 replaced dashboard navigation and the chapter iframe with a Subjects-first reader. The only browser settings written are theme, reading font and a single reading location. Earlier review, progress and study records remain untouched. Compatible old question links and recent question identifiers resolve to the new category. Old chapter-only history has no precise question offset.

### Publishing and source contract

Cloudflare Workers builds web-app from the repository root with `test "$WORKERS_CI_BRANCH" = "web-app" && node app/build-preview.cjs` and deploys `app/.preview-dist` as static assets. The root opens /app/. A main commit by itself does not trigger the web-app deployment. A new build of web-app reads the latest public main commit through GitHub, pins that SHA for all downloads, and records it in the generated catalog. No account token is required. A failed download, unsupported markup or missing question aborts the build. For reproducibility set NOTES_REF to a verified 40-character main SHA. For local tests only, NOTES_ROOT can point to a read-only checkout with theory.html and paper2/. Never set NOTES_ROOT in production.

Paper I uses theory.html as the canonical collection. Paper II follows links in paper2/index.html in order. Keep details.chapter with an ID and chapter summary, details.group with a category summary, and details.entry with an optional stable ID, a summary containing a label and title, and one or more complete article siblings. Keep one references section per chapter (details.ref or details#sources). Include the font and its licence in theory.html. No manual list of chapter answers is maintained. Keep all published IDs stable. New tags and attributes require review in content.cjs and matching tests before publication.

The original entry anchor is scoped by paper, chapter and category. Unanchored entries have a title-based fallback. Optional data-question-id, data-category and data-answer-marks take priority. Original labels, stars and article bodies travel intact. The importer uses category labels and group context on older pages. VAQ maps to VSAQ. SAQ-depth combined entries remain a single answer. The app maps source links to native routes, including cross-chapter references. The reader presents common chapter references at the end of each category. Medical content remains unreviewed student material.

### Runtime

Subjects → General Surgery → paper → chapter → category. Example route /app/#surgery/1/ch1/LAQ. Append the source question anchor after a slash to jump directly to it. A native index jumps within a continuous category. Resume stores the question ID, offset and relative position in localStorage. The Aa control changes reading font. The theme applies to the shell and notes. Diagrams retain the original author colours on a light inset for contrast.

The app builds its shell from an explicit allowlist. Cache names include a hash of the assets and worker. Installation precaches the shell, catalog and one shared Caveat font. The new worker waits for old tabs to close before activation. Each category has a content-addressed URL. Opened and idle-prefetched pages are cached after validation when Cache Storage is available. Activation removes superseded files but retains unchanged categories. Unseen or replaced categories need a connection. Storage may be evicted by the browser. No background sync, tracking or reminder service is deployed.

### Verification

Use Node 22+ from the repository root. Run `node app/build-preview.cjs`, then `node --test app/*.test.cjs app/sandbox/test.mjs`. To verify exactly the deployed revision use the same source snapshot for NOTES_ROOT in both commands. The tests default to local app/.sources if present and otherwise read the web-app fixtures. Use `node app/browser.cjs` with Playwright Chromium and WebKit for 320, 390, 820 and 1280 px. The optional `python app/benchmark.py` requires lxml and compares local parsing of the original checkout's Paper I frame, the chosen source snapshot and the new shock LAQ page. It excludes fetching, layout, rendering and taps.

At f31bce0a the build found 27 chapters, 290 questions, 53 category pages, 295 answer articles, 94 figures, 190 flows and 222 classification trees. Sixteen test groups passed, including the original isolated sandbox tests. Cold document size for the old shock iframe was 588,362 bytes. The replacement category was 16,924 bytes excluding shared shell and font. In 100 warm local parses, medians were 6.072 ms for the old document and 0.331 ms for the replacement. These timings do not establish phone navigation latency.

Playwright browser binaries are missing locally. Check the live build, standalone iOS Safari and Android installation, offline cold reopen, device back and rotation, including narrow diagram layouts, before claiming physical-device results.

### Live verification and follow-up

The e90c61a3 Workers build passed. Live desktop Chrome opened Subjects, both paper menus, the latest Paper II chapter list through Miscellaneous, and separate LAQ, SAQ and VSAQ pages. Both handwriting and standard font controls worked. Verified light and dark reading, the native question selector and exact Resume after navigating home from Septic shock (scrollY 4650 before and after). Six repeat visits to already loaded shock categories measured 25, 28, 135, 25, 37 and 40 ms from starting reader() to the second animation frame. The first SAQ visit measured 270 ms with the request still in flight. These are single-session desktop measurements, excluding pointer-down work. They are not a mobile guarantee. Offline coverage uses mocked browser caches and worker lifecycle checks. The standalone and physical-device tests above remain open.

d97b2b3a restored the search icon, improved mixed marks labels, separated in-flight requests from fully warm reads in diagnostics, and added index and cache-recovery tests. The 14 reader and build tests also passed on the older web-app source files. Use the latest build check on GitHub to verify deployment. Compare each content update with both authors’ current source structure before changing the importer.

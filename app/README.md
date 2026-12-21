# MBBS Study Companion · PWA preview 0.2

Serve the repository root on localhost or HTTPS and visit /app/. Keep the original chapter files at their existing relative paths. This preview is isolated on web-app. No deployment or merge performed.

## Checkpoint · 21 December 2026

Reviewed main inventory and web-app parent 8d949ee. The library links 13 existing Paper I/overview resources and eight Paper II pages. Counts refer to pages, not individual questions. The reader embeds the repository's trusted HTML with its existing scripts and styling. Only the shell follows the app theme. Use Original to open the source page. Bookmarks, completed pages and last opened page stay local. The service worker caches only named shell assets. Bump cacheName when changing them. Chapters require connectivity.

Run `node --test app/test.cjs` from the repository root. On Node 24 all three groups passed with local branch files and simulated DOM, storage and service worker APIs. They cover 21 paths, adjacent routes, invalid routes, search, saved state, completion, retry, PNG dimensions and shell fallback. JS syntax checks passed. Chromium executable missing locally. Rendering, embedded interactions, install prompts and offline startup in real browsers remain unverified.

## Next

Test in Chromium and WebKit at phone, tablet and desktop widths, then verify on iOS and Android over HTTPS. Review chapter links and back navigation before release. Student material awaits faculty review.

No accounts, backend, paid content, checkout or sync. Keep this public reader separate from privileged sessions and private content. Next backend checkpoint should include private schema and per-user access tests. Hosted integration needs a configured backend, auth redirects and payment sandbox access. Use server-side test credentials only. Never cache private data or collect real payments here.

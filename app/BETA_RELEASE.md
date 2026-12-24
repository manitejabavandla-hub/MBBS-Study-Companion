# Closed Surgery pilot

Use beta.mjs only with a separate private beta Worker and a dedicated BETA_DB. Never replace staging, public hosting or main. Staging remains synthetic. Earlier public copies are outside the private reader's access controls.

## Before opening enrollment

- Record rights and clinical review of the exact source revision including questions, illustrations, tables and references. Any new revision needs fresh review. Keep approvals outside the public repository.
- Build from notes-release.json via node build-preview.cjs with no source overrides. Verify the source revision and both paper inventories. Run release-browser.py using a local browser, then node --test reader-service.test.cjs friends.test.cjs beta-recovery.test.cjs. Run the synthetic build and week-browser.py separately.
- Use only .preview-dist as ASSETS with run_worker_first enabled. Never expose .private, raw inputs, build logs containing answers or test data. Use beta.mjs as entry point. Set an exact READER_ORIGIN for mbbs-reader-beta on workers.dev, same-origin Firebase authorization and dedicated LOOKUP_LIMIT and STUDENT_LIMIT bindings. Use a separate free database initialized with study.sql. Verify free quotas before enabling traffic.
- Keep REVIEWED_BETA_REF unset until cleared. Set it only to the reviewed commit. Use BETA_EMAILS for a private comma-separated list of consenting testers’ verified addresses. BETA_UIDS is optional for existing ID-based enrollment. Begin with two or three. Only after successful device checks expand to at most 20. Never commit real identifiers. Friends are disabled for this pilot.
- Verify backup retention and restore into an isolated database. Check row counts, versions, dates, notebook marks, account resets and deletions before any recovery. Never restore deleted accounts or grant old browser sessions. The local recovery test cannot prove hosted recovery.
- Check Google login, correct dates, annotations in both directions, offline lock, 30 minute overlap, third device refusal and removed tester refusal on physical devices. Check a real chapter in each paper. Record results without identifiers. Monitor request totals, D1 reads and writes, errors and latency. Pause expansion on sync conflicts, quota risk or any private content exposure.
- Pause access by clearing both BETA_EMAILS and BETA_UIDS. Revert only to a previously approved matching Worker and content release. Keep the database and verify revocations. Existing public material is still public.

## Isolated hosted build

Use a dedicated beta build pinned to the tested reader commit. Set BETA_DATABASE_ID only after verifying the separate database by name and UUID. Set REVIEWED_BETA_REF only after confirming review of the pinned papers. Run node app/prepare-beta.cjs then use app/.beta.private.json for Wrangler. Keep BETA_EMAILS and BETA_UIDS as runtime secrets only. Missing enrollment keeps the Worker closed. Do not use the public or staging build hooks.

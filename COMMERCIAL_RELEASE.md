# Commercial release plan — decision record

## 23 December 2026 · Third-party answers disclosed

The owner confirmed the existing answers are by others. No written permission was supplied this session. Hold the earlier sample and paid chapter proposal, including free previews. Do not assume that login, attribution, removing downloads, changing wording or charging for features clears third-party material. Review existing public hosts, source and old releases with the owner promptly. Keep provenance records. No permission to delete source or alter production was inferred.

Recommended independent pilot: an empty personal study planner populated by students with their own topic names and private notes, or using medically reviewed original material with documented rights. Exclude uncleared text, question titles, compilations, diagrams, tables and links to unauthorised copies from the pilot build and server. First test free completion and revision lists. Evaluate a paid exam calendar, reminders and multi-device sync only once implemented. Use a willingness-to-pay survey before activating billing. The current revision implementation still depends on the reader catalog and does not constitute this separate product.

For licensed content, identify the actual rights holder. Record the permitted works and editions, digital hosting, free previews, paid access, adaptations, territories, duration, attribution, fees or revenue share and takedown terms. Include separate third-party assets and question compilations in review. Have Indian IP counsel review the agreement and public distribution, and obtain independent clinical review before publication.

22 December 2026. The owner intends to offer university theory notes across MBBS years, initially Surgery, followed by ENT and Ophthalmology. Preserve the existing continuous reader, profiles, private annotations and account protections. First five chapters free; remaining chapters require paid access. **Provisional interpretation:** five per subject in canonical order, not five per paper. This is not a live product offer. Price, billing period, cancellation/refund rules, exact coverage, future plans and student access during beta remain undecided.

## Release sequence

1. Finish native-reader, emulator and device validation; select a permitted private host with durable storage. Preserve current public reader and medical authors' work during development.
2. Resolve content rights and private source workflow. The current public repository contains an MIT LICENSE and describes itself as open source. Preserve existing notices and previously granted rights for material covered by that license. Review applicability to notes, author contributions, textbook excerpts, figures and font assets before monetizing. Do not remove a license or alter visibility/history unilaterally. Future restricted material must originate in an approved private repository/storage; never commit it to public main, public build artifacts or a public static site. Coordinate a separate private canonical source with both medical-content authors before changing the existing main-source contract. Existing downloads/forks cannot be recalled.
3. Build server-authorized chapter tiers using stable subject/paper/chapter IDs. The preview is an explicit list (not the first five items in any arbitrary sorted view). Free users can create a profile and read full preview answers. Every category JSON, answer export, search index, diagram, direct URL, alternate route and offline cache must obey the same entitlement boundary. Catalog may expose safe chapter metadata only. Do not put paid answer bodies in public assets. Retain student data if subscription expires; allow personal export without premium reading access.
4. Separate authentication from subscription entitlement. Trust only server verified account/lease and server-managed entitlement records; grant after a verified provider webhook or reconciled transaction, never client success callback or screenshot. Idempotency, replay checks, account binding, expiry, cancellation, refunds and revocation need tests. Keep access scope flexible (all subjects or subject-specific). No payment provider is selected and no live checkout, charges, keys or merchant account is created.
5. Prototype payment lifecycle with synthetic events only. Once price/terms are approved and private hosting is tested, compare appropriate Indian payment providers including Razorpay, confirm current subscription fees and merchant eligibility/KYC, prepare consumer terms, cancellation, privacy, tax and grievance/support procedures. Obtain professional review as appropriate. Never store card/UPI credentials. The existing Firebase Spark development constraint remains. Zero-cost development is the goal, but a real payments business may incur transaction fees, taxes and hosting costs. GitHub Pages must not host the commercial transaction site (see terms).
6. Pilot with 5–10 students under non-charging test access; expand to 25–50 after security and payment sandbox tests; launch paid access only after live payment reconciliation, refunds and account/reader tests pass.

## Development policy prototype

`gateway/chapter-access.mjs` is a pure server policy helper; `gateway/chapter-access.test.mjs` validates the preview set, verified active session, scoped and all-subject grants, expiry, revoked/refunded grants, account isolation, stable ordering and configuration rejection. The private Node gateway now applies this policy to expiring, operator-managed beta invitations. The localhost simulation uses Paper I chapter anchors ch1–ch5. The private plan requires explicit preview keys. Future subjects require explicitly configured preview IDs. No live reading restriction was enabled.

Sources to review before launch:
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository
- https://razorpay.com/pricing/
- https://razorpay.com/subscriptions/

## Rights review

See [CONTENT_RIGHTS_AUDIT.md](CONTENT_RIGHTS_AUDIT.md). Run private preflight before commercial deployment; it does not replace legal or medical review. Neither AI authorship nor inline SVG nor prior public access proves clearance. Preserve notices and review HAQ rights specifically. No payment connection yet.

## Independent question-bank transition

Use neutral product labels such as University Exam Questions and Important Topics. Follow [PYQ_WORKFLOW.md](PYQ_WORKFLOW.md). Keep accurate source acknowledgements until reviewed replacements are prepared. Removing a name is not rights clearance. The membership policy is now connected to a strictly local synthetic lookup at the category HTTP boundary; the production server does not supply it. No actual payment grants, public paywall or checkout. Browser UI, revocation of already displayed content, paid metadata review and durable trusted entitlement storage remain release requirements.

Local membership UI now labels chapters and shows a premium screen with no live payment offer. Server-supplied hints are not authorization. Commercial mode still requires trusted persistent grants, rights clearance, revocation handling and complete browser validation.

Synthetic SQLite subscription ledger added for loopback only. It is not a provider verifier. Real provider reconciliation, trusted ordering, cancellation/refund semantics, commercial hosting and rights clearance remain required. No live payments.

## Membership revocation and catalog boundary — 22 December 2026

The development loopback experiment now refreshes its server-derived display revision at every native session heartbeat, drops the displayed answer when effective access changes and reloads the reader shell. Category requests remain independently checked, without trusting revision headers sent by a client. Expired students retain free access and personal data. The structural catalog allowlist rejects unexpected answer/reference fields and duplicate IDs before the private server starts. These checks do not approve published content, create a real payment integration, or recall prior downloads. A real entitlement source, infrastructure, legal/clinical review and staging remain required.

A non-charging private-beta grant prototype is separate from the synthetic payment ledger. It uses a durable scoped, expiring, versioned SQLite record plus a private change audit, and an explicitly injected loopback-only owner API. This is not a live grant system or a purchase. A matching owner UI has been implemented under the explicit local-only gate; real target lookup, retention, hosting, source rights and deployment boundaries need review; payment reconciliation remains separately required.


## Protected release startup gate — 22 December 2026

Real gateway startup now requires the native continuous reader, dedicated HTTPS origin, private service-owned filesystem paths and a matching content-review record including the beta plan. The local emulator and synthetic memberships remain separate. See [PROTECTED_RELEASE.md](PROTECTED_RELEASE.md). This is an operational gate, not a clearance, pricing decision, or deployment; the current public notes remain public.

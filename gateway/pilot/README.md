# Test sync between an iPad and an iPhone

This is a separate, invitation-only practice reader. You can set it up in Safari on an iPad. Cloudflare runs the test service. Neither device needs to stay on as a server. The public reader, its saved notes and the protected medical release are separate.

Use one disposable, verified test account and made-up text only. No medical answers, patient details, personal notes, payments, service account keys or offline packs belong in this test.

## Before opening the dashboards

1. Use the **existing** Cloudflare Workers Free and Firebase Spark projects only. Stop if either service asks for billing, an upgrade or a payment method. Do not change the public Worker.
2. Check [development validation](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/actions/workflows/dev-validation.yml) on `dev/firebase-auth`. Require green **pilot**, **native** and **validate** jobs on the same code revision. Copy its 40-character commit ID. A later documentation-only commit can have a different ID. Verify its changes and checks before selecting that revision.
3. In [Firebase Authentication](https://console.firebase.google.com/project/mbbs-study-companion/authentication/users), locate the existing test account in **Users**. Use its UID privately in step 3 below. Confirm Google is available in **Sign-in method** for the Google test. A verified email and password account also works if that provider is enabled. Use a tester who already has an account. Google sign-in can create a Firebase identity even when that identity cannot enter the practice reader.

## Set up a separate Worker once

1. In [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), create a **new Worker** from the GitHub repository `manitejabavandla-hub/MBBS-Study-Companion`. Check these values before allowing a build. If the dashboard cannot select the development branch, stop. Never connect the pilot to `main` or `web-app`.

| Field | Value |
| --- | --- |
| Worker name | `mbbs-sync-pilot` |
| Production branch for this separate Worker | `dev/firebase-auth` |
| Root directory | `gateway/pilot` |
| Non-production branch builds and previews | Off |
| Build variable `PILOT_RELEASE_SHA` | Exact tested commit ID from GitHub |

**Build command** (copy the whole line)

```sh
test "$WORKERS_CI_BRANCH" = dev/firebase-auth && test -n "$PILOT_RELEASE_SHA" && test "$WORKERS_CI_COMMIT_SHA" = "$PILOT_RELEASE_SHA" && node build.mjs
```

**Deploy command**

```sh
npx --yes wrangler@4.176.2 deploy --config wrangler.jsonc
```

These commands go in Cloudflare's form. Cloudflare manages the build credentials. Keep them in its dashboard. You do not need a terminal on the iPad. Keep the pin unchanged until a newer revision passes. Disable automatic builds after setup to avoid unnecessary builds. A failed pin check should leave the old deployment in place. Wrangler supplies the SQLite Durable Object and rate-limit binding. Refuse any other deployment target, automatic project reconfiguration or plan change.

2. Copy the new Worker's exact HTTPS address from its overview. An unconfigured pilot returns **503** by design. In Firebase Authentication, go to **Settings → Authorized domains** and add only the new hostname, without the scheme, path or wildcard. Keep existing domains. Never broaden API key permissions to work around an error.
3. In the new Worker's **Settings → Variables and Secrets**, add both values as runtime **Secret** entries and apply them together. These are separate from build variables.

| Name | Private value |
| --- | --- |
| `PILOT_ORIGIN` | The exact URL, e.g. `https://mbbs-sync-pilot.YOUR-SUBDOMAIN.workers.dev`, with no trailing slash |
| `PILOT_UIDS` | The test user's Firebase UID from Users. For additional approved testers use a comma-separated list of up to ten UIDs. |

Keep IDs and credentials out of GitHub, chat, screenshots and support tickets. There is no Firebase Admin credential in this pilot. The server sends the signed-in user's short-lived ID token to Firebase's [account lookup endpoint](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/lookup) and checks the verified identity. Live provider configuration, account fields, quotas and popup behaviour still need confirmation. If sign-in fails, record the visible message without sharing identity details.

## Check both devices in Safari

Use regular Safari on both devices, at the new Worker URL. A Home Screen app, private window or another browser can count as another registration. Test those separately after the Safari run.

On each test home, compare **Build** with the first 12 characters of the GitHub revision you pinned. Stop if the values differ or either device says **Build local**. The build checks the branch and commit against the pin. You still need to check all three GitHub jobs before setting that pin.

| Step | Action | Expected result |
| --- | --- | --- |
| 1. iPad | Sign in, tap **Open device sync test**, open the practice page, highlight “blue notebook”, add a short test note and draw one circle. Go back. | One text mark and one stroke appear on the test home. Check stylus-only input with a finger and your Pencil if available. |
| 2. iPad | Choose **Open sync settings → Enable cloud sync** and confirm. | Wait for **Synced.** Keep the iPad open. |
| 3. iPhone | Sign in with the same account and try to open the test. | The second browser waits while the first is reading. A third browser would be refused while both are registered. |
| 4. Switch | On iPad tap **End reading and open account**. On iPhone retry opening the test, enable cloud sync on its home screen and wait for the refresh. | One mark and one stroke arrive. Wait for **Synced.**, then open the page and tap the highlighted words to check the note. Ink is intentionally hidden when the page layout differs. |
| 5. Return | On iPhone edit that note, draw one more stroke, go back and tap **Sync now**. Wait for **Synced.** End reading. Reopen on iPad and wait for **Synced.** | Two strokes should be counted and the new text should be present. The iPad should show only the stroke matching its layout. |
| 6. Disconnect | On the practice page, temporarily turn off Wi-Fi and mobile data. Reconnect and sign in again if needed. | The reader locks on an offline event or when the live check times out. Return online before continuing. |

Record the build ID, OS versions, browser mode, pass/fail for each step and the counts. Never record the UID, email, cookies, token, annotation content or patient information.

### If the transfer is interrupted

- Keep Safari open on the first device during **Checking final save**. If the final save fails, restore the connection and tap **Retry save and end reading**. If the copies conflict, export both test copies and review them before choosing one. You can return to the test home to pull updates.
- **End without syncing** lets you leave despite the warning. The next device may receive an older copy. Keep the original browser's data intact until you have checked the result. Closing Safari, losing connectivity or a failed authorization check can still interrupt a save.
- After an interruption allow about a minute for the lease to expire. Reopen the test at its home screen, check the sync status and counts, then resume. Two registered **browsers** can persist for seven days. To free a slot, sign out on that browser or use **Remove all registered browsers** after a recent sign-in.

## Close the test

- In Profile choose **Delete cloud copy** and verify the deletion message. This removes the stored payload and retains a version marker. Local copies remain. Sign out on both devices. Clear only the dedicated test origin's site data if desired. Leave your public reader's data alone.
- Remove the pilot allowlist secret to close access, disable the test endpoint and remove the dedicated authorized domain when finished. Closing access alone does not delete stored data. Review any retained Cloudflare backups separately. Keep the public Worker untouched.
- Sync is opt-in and stores settings, reading position, annotations and drawings together within 220 KB. The service can read uploaded data. No end-to-end encryption or guaranteed permanent deletion of backups is promised.
- This pilot is sized for a small device trial. A heartbeat about every 25 seconds means 250 people reading for three hours each would use roughly 108,000 requests just for heartbeats. Check [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Durable Objects quotas](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [Firebase limits](https://firebase.google.com/docs/auth/limits) before planning a group launch.

## Technical notes

The [Workers build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and [runtime secrets](https://developers.cloudflare.com/workers/configuration/secrets/) belong to the dedicated Worker. The build reads five SHA-256-checked public reader files pinned to `6656e19efd3a36c9133f067afbefce558fa7d0d6`. It only bundles a practice page and its UI. The client uses the existing online reader, profile format and drawing controls. Account registration, a 60-second active lease and profile revisions are handled in a SQLite-backed Durable Object per invited account. This database is separate from the protected Node gateway and its backup tooling.

GitHub Actions runs `tests/pilot-ci.sh` with the pinned reader checkout, no Cloudflare credentials and a local, disposable Worker. Its Firebase transport and browser sign-in are simulated. The live Worker does not import the local fixture. Physical Safari, real Firebase and live Cloudflare remain separate acceptance checks. See the [protected release checklist](../../PROTECTED_RELEASE.md) for the medical reader.

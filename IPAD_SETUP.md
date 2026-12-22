# iPad setup and test checklist

Use Safari in a normal tab. If the console sidebar is missing, open Safari’s page menu, choose **Request Desktop Website** and turn the iPad to landscape. No desktop software, terminal, service-account key or paid plan is needed for the following steps.

## 1. Test authentication first

1. Visit [the staging page](https://manitejabavandla-hub.github.io/MBBS-Study-Companion/staging/). Confirm the **Sign-in testing** banner. This is a public test URL on the approved Pages domain. It uses a separate Firebase app name for session storage but the same real Firebase project and quotas. No notes or analytics are included in the test flow.
2. Tap **Continue with Google**, choose a dedicated test account and check name, email and picture if supplied. Reload, confirm you stay signed in, then sign out. If the popup is blocked, open the URL directly in Safari and allow the requested popup. Avoid embedded browsers.
3. Tap **Create an account**. Use a different mailbox you control and a unique password. Check for the verification message. To test resend, request one more and use the newest link. Return to the same tab and tap **I've verified my email** if needed. Edit the profile name and save. Reload, then sign out.
4. Enter the test email and tap **Forgot password?**. Use the newest reset message. Check that the old password fails and the new password succeeds. Open another normal tab at the staging URL and confirm that signing out clears both tabs.
5. Repeat on your other devices. Record device, browser, step and error text only. Never share passwords, verification URLs, reset links, ID tokens or private keys.
6. For missing messages, check spam and [Authentication](https://console.firebase.google.com/project/mbbs-study-companion/authentication/users) → **Users**. Verify the account exists. In **Sign-in method** confirm Google and Email/Password are enabled. In **Settings** → **Authorized domains**, look for manitejabavandla-hub.github.io without a path. No new domain is needed for this stage.

### Verification email troubleshooting (updated development controller)
 
The Firebase SDK can confirm a request, not arrival in the inbox. The updated controller shows a safe error code or an accepted-request message, preserves it when returning from Mail, and pauses resends for 30 seconds after an attempt. These improvements are on the development branch; the public test URL still needs a tested staging release.
 
1. Open the test page in Safari, sign in with the existing unverified test account, confirm the displayed address privately and request **one** resend. If it fails, record only the displayed safe error category. If accepted, search All Mail, Spam/Junk and any quarantine for the project name and Firebase sender. Allow for mail delays, then use only the newest link.
2. In [Firebase Authentication](https://console.firebase.google.com/project/mbbs-study-companion/authentication/users), confirm the correct project and that the test user exists. Check **Sign-in method** → Email/Password and **Settings** → Authorized domains (the Pages hostname, no path).
3. Open **Templates** → **Email address verification**. Inspect the sender, project/public-facing name, and action URL. If using the default handler, the URL should be the project's Firebase-hosted auth action handler. Do not replace a working shared template or set a new SMTP server blindly. If a custom sender is configured, check its verification status. Never paste a verification URL or token into chat.
4. If Firebase accepts the request but mail does not arrive, try one other mailbox you own (not 250 student accounts). If neither receives mail, review project usage, email templates and any provider-side restrictions before contacting Firebase support. Do not repeatedly resend or mark users verified manually.
5. Firebase documents Spark limits of 1,000 verification emails/day, 150 password reset emails/day, and 100 new accounts/hour/IP. Other abuse controls apply. Campus NAT may require staggered registration. No billing upgrade.
6. Once the link succeeds, return to Safari and tap **I've verified my email**. Confirm verified state and test a single password reset separately. Do not share passwords, addresses, tokens or action links.
 
[Auth limits](https://firebase.google.com/docs/auth/limits) · [Manage users](https://firebase.google.com/docs/auth/web/manage-users) · [Email templates](https://firebase.google.com/docs/auth/customize-auth-emails)
 
## 2. Create Firestore only if absent

1. Open [Firestore in the existing project](https://console.firebase.google.com/project/mbbs-study-companion/firestore). Confirm project ID **mbbs-study-companion** and Spark. If a database exists, skip creation. Do not replace existing rules if the database already supports another app. Save its current rules and have them reconciled with this set first.
2. Choose **Create database**, **Standard edition**, the **(default)** database and Native mode if asked. Choose **asia-south1 (Mumbai)** if available and appropriate for your institution. Location is permanent. Select **Production mode** and create. Stop if prompted to upgrade or add billing.
3. Open [firestore.rules](https://github.com/manitejabavandla-hub/MBBS-Study-Companion/blob/dev/firebase-auth/firestore.rules). Use **Copy raw file** or open **Raw**, then use Command+A and Command+C. Copy only the rules beginning with rules_version.
4. In Firestore → **Rules**, tap inside the editor. On a new database select the default rules with Command+A, paste with Command+V and tap **Publish**. Wait for confirmation. Do not use test mode or a blanket allow rule.
5. Sign in as a verified test student and tap **Save test profile**. The app stores only the display name and server time in **mbbsTestProfiles/{UID}**. The UID is the document ID. Tap **Open admin dashboard** and confirm access is refused. Do not proceed if a normal user can see the list.

## 3. Give your own account administrator access

1. Use a separate, verified owner account with strong Google account security. Sign in once on staging. Open **Authentication** → **Users**, find your exact owner email and copy its **User UID**. Do not use an email address or a generated document ID.
2. In **Firestore** → **Data**, tap **Start collection**. Use collection ID **mbbsAdmins**. If it exists, open it and choose **Add document**.
3. Set the document ID to the copied owner UID. Add the single field **enabled**, choose **boolean** and set **true**. Tap **Save**. Never add a student as admin for testing.
4. Return to staging as the verified owner. Tap **Open admin dashboard**. Check that the saved test name appears. **Next page** loads another 25 entries. This is a read-only view of opted-in test profiles. Use Authentication → Users for the actual account list, disabling a user or deleting a disposable account.
5. To revoke access change **enabled** to boolean **false** and save. Tap **Open admin dashboard** again to confirm refusal. Already displayed information cannot be recalled. Close the tab and sign out after use.
6. For cleanup sign in as the test student and tap **Remove test profile** before deleting any disposable login from Authentication → Users. Deleting an Auth user does not automatically clean up Firestore. Remove any obsolete admin document separately.

## 4. Analytics and remaining release checks

- Collection stays off. In [Project settings](https://console.firebase.google.com/project/mbbs-study-companion/settings/integrations), open **Integrations** → **Google Analytics**. Check that the linked property is yours. In Analytics → **Admin** → **Data streams**, open the web stream and verify G-64QXZTLDQK. Review enhanced measurement, especially forms, outbound clicks and site search. Turn these off for the dedicated stream before release and enable email and sensitive query-parameter redaction under **Redact data** if available. Do not change a shared stream without checking affected sites.
- The separate analytics frame still requires a verified hosting destination and a release privacy check. No console switch alone publishes it. Staging never turns analytics on.
- Firestore here is for opt-in test profiles and administrator membership only. No web client can write roles. Other client access is denied by these rules. Never put restricted notes on GitHub Pages. Production reader enforcement requires a trusted server with HTTPS and persistent storage. This setup does not move or secure public releases.

[Firebase Firestore setup](https://firebase.google.com/docs/firestore/quickstart) · [Rules editor](https://firebase.google.com/docs/firestore/security/get-started) · [Locations](https://firebase.google.com/docs/firestore/locations)

## 5. Annotation backup transfer (development only)

Do not publish the expanded rules until the emulator and browser checks in tests/README.md pass. After the tested release, use Pen → My notes in the continuous reader to export a backup file. In the staging account, use Private annotation transfer to save the file to your verified account (200 KB limit). A new upload replaces the cloud snapshot only at the next revision. On another device sign into the same account, download the backup and restore in the reader. Keep a private local copy; the cloud is not end-to-end encrypted. This is manual transfer, not automatic in-reader sync. Only the verified owner may access the backup; the admin directory has no backup access. Verify that with a second account before inviting students.

## Private native reader owner setup (after protected host validation)

In Authentication → Users, copy the exact verified owner UID privately into the approved private host environment variable MBBS_ADMIN_UID; never paste it into a public commit. Do not configure a student UID. Without this setting administration is disabled. Sign in with a separate test student to confirm no dashboard appears, then as the owner to confirm aggregate counts. Use a disposable student's UID to test browser reset after a recent sign-in. Verify that another account and cloud notes remain unaffected. Account disabling remains in Authentication → Users. Keep the existing Firestore directory role separate; no live rules are changed by this setting.


## Private reader beta check on iPad and phone

Wait for the approved private staging URL and a disposable invited account. The public Pages app and the Cloudflare practice page do not include these changes. No desktop plugin is needed.

1. Open the private URL in Safari, check **Privacy and account help**, and sign in with a verified test account. Leave your own study records alone.
2. Open a sample question. Tap **Bookmark** and **Mark reviewed**. Add a harmless test note and a short pencil stroke. Return to Subjects and change the daily goal.
3. In **Profile → Study progress backup**, tap **Save progress file**. Keep the JSON in Files. Use **My notes** for a separate annotation backup.
4. In Profile, enable cloud sync and wait for **Synced**. With the iPad still reading, try opening the same account on a phone. It should wait. On iPad tap **End reading and open account**.
5. Open the reader on your phone and enable sync. Check Continue studying, goal, bookmark, review and note. The nickname stays on iPad. Check ink using a matching layout. End reading on the phone, then reopen on iPad.
6. On the disposable account, pause sync and remove the test bookmark. Return to Subjects and choose **Profile → Study progress backup → Restore progress**. Select the file and check the merge counts. Confirm that the bookmark returns. A different account should reject the file.
7. Check rotation, keyboard, larger text and Apple Pencil with the palm resting on the screen. Switch off Wi-Fi and cellular briefly. Reading should close. Reconnect and ensure a fresh sign-in can reopen it. Report only device, browser, step and a redacted error message. Keep passwords, backups, verification links and patient data private.

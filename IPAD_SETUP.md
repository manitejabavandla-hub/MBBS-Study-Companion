# iPad setup and test checklist

Use Safari in a normal tab. If the console sidebar is missing, open Safari’s page menu, choose **Request Desktop Website** and turn the iPad to landscape. No desktop software, terminal, service-account key or paid plan is needed for the following steps.

## 1. Test authentication first

1. Visit [the staging page](https://manitejabavandla-hub.github.io/MBBS-Study-Companion/staging/). Confirm the **Sign-in testing** banner. This is a public test URL on the approved Pages domain. It uses a separate Firebase app name for session storage but the same real Firebase project and quotas. No notes or analytics are included in the test flow.
2. Tap **Continue with Google**, choose a dedicated test account and check name, email and picture if supplied. Reload, confirm you stay signed in, then sign out. If the popup is blocked, open the URL directly in Safari and allow the requested popup. Avoid embedded browsers.
3. Tap **Create an account**. Use a different mailbox you control and a unique password. Check for the verification message. To test resend, request one more and use the newest link. Return to the same tab and tap **I've verified my email** if needed. Edit the profile name and save. Reload, then sign out.
4. Enter the test email and tap **Forgot password?**. Use the newest reset message. Check that the old password fails and the new password succeeds. Open another normal tab at the staging URL and confirm that signing out clears both tabs.
5. Repeat on your other devices. Record device, browser, step and error text only. Never share passwords, verification URLs, reset links, ID tokens or private keys.
6. For missing messages, check spam and [Authentication](https://console.firebase.google.com/project/mbbs-study-companion/authentication/users) → **Users**. Verify the account exists. In **Sign-in method** confirm Google and Email/Password are enabled. In **Settings** → **Authorized domains**, look for manitejabavandla-hub.github.io without a path. No new domain is needed for this stage.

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

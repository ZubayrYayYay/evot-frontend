# Android, appearance and application notifications

## What is shared

The website and Android app now live in `evot-frontend`. Both build directly from `src/`, with Android-only startup and services in `native/`. Run `npm run build:android` to build the native frontend and sync Capacitor, or `npm run apk:debug` to also package the APK. The old mobile project is retained in the original `evot-mobile` folder, marked retired in its README, for reference; it is no longer needed for any build.

Shared features: dashboard; master funds; VOT and department allocations; fund applications and review; expenditure register and financial reports; departments; users; roles and permissions; profile, photo and password changes; Settings; notifications. Both builds use the same responsive components. Prototype activity logs and unfinished fund-management pages remain unavailable. There is no offline financial editing.

Settings offers Light, Dark and Follow device, persisted per device. The header sun/moon control selects a fixed light/dark preference; choose Follow device again in Settings to restore automatic switching.

## Install and test on Android

1. From `evot-backend`, run `php artisan serve --host=0.0.0.0 --port=8000`. Keep the terminal open. If Windows asks, allow PHP on your private Wi-Fi network.
2. Use the same Wi-Fi on your phone and computer. The computer's Wi-Fi IPv4 address when prepared was `192.168.1.7`. Confirm with `ipconfig` if it changes.
3. Transfer `evot-frontend/artifacts/eVOT-debug.apk` to your phone and open it. Android may ask to allow installation from the file manager used to open this development APK.
4. On the eVOT sign-in screen, expand **Backend connection**. Set `http://192.168.1.7:8000` (replace the IP if needed), click **Use this server**, then sign in with an active account.
5. If connection fails, first open `http://192.168.1.7:8000/up` in the phone browser. Check that the server is running, both devices use the same network, and the network does not isolate Wi-Fi clients. Do not use `localhost` on the phone; that refers to the phone itself.
6. Create the first Super Admin through the web setup or the existing backend command before signing in on Android. Registration from Android is supported; accounts still require approval.

To rebuild the APK: run `npm run apk:debug` in `evot-frontend`. The script uses the installed Android Studio JBR when JAVA_HOME is not set and copies the finished APK to `artifacts/eVOT-debug.apk`. It sets a shorter Java Unix-domain socket directory to avoid long Windows temporary-path failures. Android SDK API 36 and Java 21+ are required by the existing Capacitor project; minimum supported Android is API 24 (Android 7).

The app is labelled **eVOT**. Its launcher and splash use the existing eVOT logo, composed over a white background. An independent monochrome icon is used for notifications.

This APK is a development build, signed with a debug key. HTTP is allowed only by the debug Android manifest; the connection editor restricts HTTP to private/local addresses. Before release, configure HTTPS, set `allowLocalHttp: false` in `evot-frontend/native/config.ts`, provide release signing, and test on an actual phone. No release signing keys were created.

Native login uses revocable Sanctum tokens. The app keeps its API token in memory, so a cold restart requires sign-in; no password or token is stored in localStorage. Native tokens expire after 30 days so registered devices can receive background notifications between launches. Sign-out revokes the current token and its device registration. Device tokens are encrypted in the backend database. Notification delivery also checks account status and current reviewer permission. Browser authentication remains cookie/CSRF based.

## Notification behavior

- Successful submission creates an inbox item for each active user with `review_fund_application`, including Super Admin. Ordinary applicants do not receive other applicants' submission alerts.
- Approval or rejection creates an inbox item for the applicant. A repeated review does not create another item.
- Inbox items and database delivery jobs are recorded in the application transaction. A rollback removes both. Email and push work runs separately from the submission request.
- Recipients control email and Android push in Settings. In-app inbox entries are always retained. Push opt-out applies to the account and removes registered devices.
- External delivery is disabled until configured. Enabling it later applies to new events, not a replay of old inbox entries.
- The header refreshes its unread count every minute while visible; opening the inbox fetches the current list. It supports pagination and marking one/all items read.
- Push lock-screen content is generic and contains no amount, applicant name or decision. Tapping it opens the authenticated inbox.

## Configure email later

In backend `.env`, configure your provider using Laravel's existing MAIL_* settings:

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=your-smtp-host
MAIL_PORT=587
MAIL_USERNAME=your-provider-username
MAIL_PASSWORD=your-provider-password
MAIL_FROM_ADDRESS=evot@your-domain.example
MAIL_FROM_NAME=eVOT
APPLICATION_EMAIL_ENABLED=true
FRONTEND_URL=https://your-web-app.example
```

Use the SMTP scheme/port required by your provider. `MAIL_MAILER=log` does not deliver mail. Keep secrets in `.env` and out of source control. Clear cached config after changes with `php artisan config:clear`.

Start a worker in a separate terminal:

```powershell
php artisan queue:work database --queue=notifications --tries=4 --timeout=60
```

Run this worker as a managed background service in deployment. Failed jobs appear in `php artisan queue:failed`; resolve configuration errors before retrying. Delivery uses retries with backoff and is at-least-once, so email providers may occasionally receive a retry after an ambiguous response.

## Configure Firebase later

1. Create/register an Android Firebase app with package ID `com.evot.mobile`. Add its `google-services.json` to `evot-frontend/android/app/google-services.json` (ignored by Git).
2. Enable the Firebase Cloud Messaging HTTP v1 API. Create a service account with permission to send FCM messages. Store its JSON key in a private backend-only location, outside `public/` and source control. Never include that key in the APK.
3. Set backend `FIREBASE_CREDENTIALS` to that file's absolute path and `APPLICATION_PUSH_ENABLED=true`, then clear cached configuration and restart the notifications worker.
4. Set `firebaseConfigured: true` in `evot-frontend/native/config.ts`, rebuild/reinstall the APK, sign in, and enable Android push in Settings. Allow Android's notification permission prompt.
5. Use a separate applicant account to submit a test application and check the reviewer's inbox, email and phone notification with the app foregrounded, backgrounded, and closed. Also review the application and check the applicant's update. Real SMTP/FCM delivery requires this test after credentials are configured.

References: [Capacitor push setup](https://capacitorjs.com/docs/apis/push-notifications), [Firebase HTTP v1 authorization](https://firebase.google.com/docs/cloud-messaging/send/v1-api).

## Validation and limits

Backend migration `2026_10_09_140000_create_application_notifications.php` was applied to the local development database. Isolated backend tests cover reviewer selection, ownership, review events, queue configuration, opt-out/revocation, native authentication and logout, encrypted device tokens, generic FCM payloads, stale-device removal and provider failures. Frontend tests cover theme persistence, permission-denied push setup, registration-before-opt-in, duplicate submit prevention and native login/logout. The settings and inbox were checked with synthetic data at desktop and 390px phone widths in light/dark mode.

No live email or push was sent; credentials are intentionally left for later. No physical phone installation has been verified. The existing initial JavaScript bundle warning remains. Financial concurrency, audit trails, and legacy application-document privacy are separate unfinished work described in implementation-status.md.

Report downloads use the Android share sheet to save/share an XLSX or CSV file. See [reports](expenditure-and-reports.md). Password reset uses email links to the website; see [reset setup](password-reset.md).

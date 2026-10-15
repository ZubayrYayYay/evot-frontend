# Language and activity log

## Use

In **Settings → Language**, choose **English** or **Bahasa Melayu**. The choice is saved to the authenticated account and this device; pages, navigation, dates and messages update without reloading. Signing in on another device loads the account preference. Before sign-in, the last supported device choice is used, otherwise English. Failed saves keep the previous language and show a retry message. Web and Android use the same components and catalog.

The catalog is `src/app/shared/i18n/ms.json`; English source messages are the keys. Use the `t` pipe with numbered parameters, `localDate` and `money`. Keep user-entered names, descriptions, reference codes and amounts as data, not translation keys. Unknown server messages fall back to the original English. Browser-owned controls (such as native date/file pickers) follow the browser/device language. Generated Excel/CSV templates and outbound email/push wording retain their existing language; the in-app notification page translates application events.

Run `npm run check:i18n` to check static template coverage and placeholder consistency. New features should add matching Malay keys and use the shared pipes. The translation test verifies changing language on an already-open view, persistence, localized dates, safe parameter rendering, and save failures.

## Activity records

Open **Activity Log** (mobile: **Others → Activity Log**). Super Admin automatically has access. Other roles need `view_activity_log`, assignable in Role Management. Both the UI and API enforce access.

The read-only log records API operations: sign-in/out, registration/password recovery, account/role/department changes, funds and allocations, application submission/review, expenditure creation/voiding, prepared report exports, profile/photo changes and settings/notification preferences. It records successful operations and failed/denied attempts that reach the recording middleware. Ordinary page views, list reads, background polls, actions rejected before this middleware, direct database changes and CLI work are outside its scope. An export event means the response was prepared, not proof that the client finished downloading it.

Each entry contains the actor ID and name snapshot, stable module/action codes, affected record ID when available, result, HTTP status, allowlisted submitted field names and timestamp. Values, passwords, tokens, request bodies, IP addresses and uploaded document contents are excluded. Names remain when accounts are deleted. Repeated operation requests can each appear in the log even if an idempotent financial operation reuses a previous result.

Filter by actor name/action code/record ID, module, result and date range. Date boundaries use Asia/Kuala_Lumpur; log display uses UTC+8. Pagination is server-side. The API has no update/delete routes; this is application-level protection, not protection against a database administrator editing the database.

Database changes and their successful activity record are committed together. If logging fails, the database mutation rolls back. This does not make external side effects (such as mail delivery or filesystem operations) transactional. No past activity is reconstructed or fabricated.

## Deployment

1. Deploy the backend and run `php artisan migrate` before the updated frontend is used. Migration `2026_10_13_100000_add_language_and_activity_logs` adds `users.preferred_locale`, the log table and the log-view permission. It has been applied to the local development database.
2. Deploy the web build or install the rebuilt Android APK. Existing financial data is preserved.
3. Sign in, choose a language, and open Activity Log to see new actions. Assign log-view permission only to roles that should see activity across all users.

Tests use SQLite in memory and disable external notification delivery. On this Windows PHP installation, run `php -d extension=pdo_sqlite -d extension=sqlite3 vendor/bin/pest --compact` from the backend. Never use a database reset command on the presentation database.

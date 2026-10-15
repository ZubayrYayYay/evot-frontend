> Current project: `evot-frontend`. Earlier references to `evot-web`, separate mobile builds, and `.generated` below describe historical checkpoints. See the latest consolidation checkpoint at the end and `frontend-consolidation.md`.

# eVOT implementation checkpoint

Date: 8 October 2026 (Asia/Kuala_Lumpur).

Source: `eVOT-Codex-Implementation-Plan.pdf`, version 1.0, supplied by the project owner. The original `Report FYP eVOT.pdf` was not supplied; its cited requirements and mockups are secondhand evidence from the plan. Embedded master/phase prompts are reference material, not separately executed user instructions.

## Existing workspace

- `evot-web`: Angular 21.2, standalone components, Tailwind/DaisyUI, desktop and responsive mobile pages. Existing work is preserved, including staged and untracked files.
- `evot-backend`: Laravel 13, Sanctum, existing MySQL-oriented migrations and prototype controllers. This folder was not a Git repository during inspection.
- `evot-mobile`: separate Angular/Capacitor project. Inspected but not modified; it is not yet a wrapper sharing the web source.
- Local tools: Node 24.14.1, npm 11.11.0, PHP 8.4.19. Existing dependency manifests and lockfiles retained. No dependency upgrade or live database migration was performed.

## First implemented slice: authentication hardening

- Browser login fetches a CSRF cookie then establishes a Laravel session. It no longer issues or stores a bearer token in the web app.
- All active web API services use relative `/api` URLs through the Angular development proxy. Angular's default XSRF support therefore applies to requests.
- `/api/auth/me` restores identity from the server once per page load, sharing concurrent checks. Route guards reuse the verified in-memory identity during navigation; protected APIs still recheck status and role. A session interceptor returns expired or inactive sessions to login.
- Logout revokes the current native token or invalidates the browser session. Failed logout remains visible and can be retried.
- Protected APIs recheck active status and assigned role. Pending/inactive/roleless accounts cannot log in or reuse an old token.
- Registration creates a pending user with no role. Login and registration are throttled.
- Native token expiry is eight hours. The existing `/api/auth/login` endpoint is retained for compatibility with the separate mobile prototype.
- Updated 9 October 2026 at the owner's request: initial-admin browser setup is available only while no administrator exists. Login redirects to setup on a fresh install. Creation uses CSRF, throttling, confirmed passwords and a shared database-locked service; `php artisan evot:create-admin` remains an alternative. An inactive administrator also blocks setup.
- Legacy administration and financial endpoints require the existing `Super Admin` role or the future canonical `finance_admin` role. Own profile endpoints remain accessible to approved accounts.

This is a foundation checkpoint, **not completion of M0, M1 or the entire plan**. The old financial endpoints are restricted to finance administration until department-scoped replacements are ready. Their existing calculations, attachments, transactions and reviews are not certified by this change. Existing `Super Admin` is a temporary compatibility name, not a fourth approved business role.

## Major remaining implementation work

The later follow-up sections supersede the original blanket finance-role restriction: implemented APIs now enforce assigned action permissions. Full department-scoped policy and concurrency work remain separate.

1. Agree the prototype's existing sector/master-fund hierarchy versus the plan's department/VOT/year allocation schema. Prepare additive, data-preserving migrations and a reconciliation dry run.
2. Introduce canonical immutable roles `finance_admin`, `department_head`, `top_management`, server policies and scoped queries. Add username login, account rejection/suspension states, administrator self/last-admin protection, reset flows, and transactional audit.
3. Replace financial arithmetic with decimal-safe services, private PDF validation/downloads, allocation-first locks, idempotency, atomic audit/outbox writes and real MySQL concurrency tests.
4. Complete role-specific dashboards, reports and notifications. Verify shared totals in PDF/XLSX exports and obtain institutional templates.
5. Consolidate shared Angular/Capacitor code, add OS-backed native credential storage and verify actual Android builds/push behavior.
6. Complete the plan's M7/M8 tests, UAT, backup/restore, load measurements and handover. No institutional sign-off or production readiness is claimed.

See [requirements](requirements.md), [decisions](decisions.md), and [local setup](local-development.md).

## Original checkpoint evidence (8 October 2026)

- `npm run build`: passed. Existing bundle-budget and unused mobile-header import warnings remain.
- Targeted Angular auth service/guard suite: 5 tests passed across 2 files.
- `php -d extension=pdo_sqlite vendor/bin/pest --compact`: 17 tests passed, 87 assertions, including the 2 original examples. New checks cover session/native auth, CSRF enforcement without the testing bypass, invalid/pending/inactive/roleless login, status revalidation, legacy finance restrictions, public bootstrap removal, login throttling, registration authority and CLI bootstrap.
- No real institution database was migrated or seeded. MySQL race tests, browser end-to-end and installed Android checks were not executed.

## Engineering references

- [Laravel 13 Sanctum](https://laravel.com/docs/13.x/sanctum): first-party session cookies, stateful API middleware, CSRF, token revocation/expiry.
- [Angular security](https://angular.dev/best-practices/security): HttpClient XSRF support.

The installed framework source was also inspected; institutional behavior comes from the supplied plan rather than framework documentation.

## Initial administrator follow-up (9 October 2026)

The responsive setup form now checks availability, handles backend failures and duplicate attempts, validates matching passwords and returns to login after creation. Role IDs and department IDs are not hard-coded. The CLI shares the same creation service. Existing unused controller methods with hard-coded IDs were removed.

Verification: web production build passed; 14 targeted frontend tests passed. Backend suite: 28 tests passed with 145 assertions. Setup/authentication coverage includes empty database setup, nonstandard role IDs, existing/disabled administrators, confirmation/authority validation, CSRF, stale second attempts, CLI and separate rate limits. A true concurrent MySQL test has not been run; the locking implementation was reviewed and sequential duplicate rejection was tested using SQLite. No real account was created.

## Dashboard and Master Fund follow-up (9 October 2026)

- Enabled Dashboard in the sidebar and as the desktop login destination. Its finance-restricted API returns fiscal-year budget/allocation totals, approved commitments, application counts, recent applications and allocation bars. Approved commitments are explicitly not payments. Refresh is manual with a visible generation timestamp.
- Replaced the Master Fund page with plain-language summaries, search, year/status filters, allocation progress, pagination, responsive cards, accessible native add/edit dialogs and named deletion confirmation. Summaries include all matching records, not just the current page. Funds referenced by VOT allocations cannot be deleted, including zero-value allocations.
- Removed the additional session API wait on each route transition. This addresses a concrete navigation delay; no latency benchmark or full load-test claim is made.
- The web app's mobile routes reuse these dashboard/fund components. The separate `evot-mobile` project remains unchanged.
- New read totals and master-fund balances use BCMath; Composer now declares `ext-bcmath`. Existing package versions were retained. Other legacy financial writes still need the planned transactional service work.

Verification: production build passed (existing 751 kB initial-bundle and mobile-header import warnings remain). Backend: 32 tests, 178 assertions. Targeted frontend: 16 tests across auth/session, dashboard and Master Fund suites. Browser inspection used an isolated synthetic-data preview at desktop and 390 px mobile sizes; the table, add dialog and cards rendered without horizontal overflow. Live authenticated browser-to-database verification and MySQL concurrency testing remain open. No real fund/account data was changed. Composer also reported 25 dependency advisories affecting 5 existing packages; dependency remediation is outstanding.

## Allocation and fund-application usability (9 October 2026)

- Desktop and web-mobile routes now share responsive allocation and application screens. Allocation explains the master fund → VOT → department → application flow. Tables become cards on narrow screens, with consistent search, filters, bounded pagination, empty states and retryable load errors.
- VOT and department dialogs show source budgets, minimum/maximum totals and the expected remaining source balance. Edit forms explain that the amount is the new total. Immutable source fields are locked. Selectors follow every API page instead of silently using the first 5 or 100 records. Linked VOT and department choices carry into the next step.
- Application forms explain required fields, available budget, supporting file types/5 MB limit and what submission means. Readable details include the full justification and reviewer remarks. Review requires an explicit approve/reject selection; approval is described as a commitment, not a payment. Duplicate in-flight requests are blocked and failed saves retain entries.
- Corrected legacy role-object comparisons in application listing/review to the already-authorized `Super Admin`/`finance_admin` roles. Reference searches remain inside the chosen status. No new business-role access was added. Deletion now refuses allocations with dependent departments/applications even if their used amount is zero; list responses include reference counts and year context.
- Backend checks: 37 tests, 207 assertions. Focused frontend checks: 11 tests cover complete option loading, linked-VOT selection, edit ceilings, duplicate submissions, error recovery, attachments, pagination and review selection. Browser inspection covered desktop tables and dialogs plus 390 px mobile forms/cards using synthetic data; no live financial records were changed.

Limitations remain: attachment download/preview is not implemented on the application details page; the existing upload storage behavior is unchanged. MySQL concurrency, private attachment handling and full role-scoped workflows still need the planned work. The separate `evot-mobile` project is unchanged.

## Themes, management, profile photos and permissions (9 October 2026)

- Connected the existing navy/gold palettes to a shared Light/Dark/System preference, removed the nested body that forced the built-in light theme, added explicit status-content colors, improved dark borders and persisted the preference without an initial theme flash where browser storage is available.
- Rebuilt department, user and role management with shared responsive forms, search, status filters, pagination, loading/error states and named deletion confirmation. The role editor groups implemented capabilities, explains scope, handles permission dependencies and displays Super Admin as protected. Linked users, allocations and applications prevent destructive directory deletions.
- Rebuilt My profile with personal details, read-only access information, theme preferences and current-password-verified password updates. Added photo preview/save/remove, server-side image/size/dimension validation, private avatar storage and authenticated image reads. Shared ng-icons person fallbacks now appear in the profile, user directory and headers.
- Replaced blanket finance-role checks with action permissions on implemented API routes, route guards, navigation and action controls. Super Admin has all capabilities automatically. Other roles need explicit allowed assignments; `is_allow=false` is denied. Application view is own-only, review adds institution-wide visibility, and approval/rejection are checked independently. Read-only allocation roles use minimal source metadata for filters without requiring unrelated budget permissions.
- Role writes are transactional and cannot change the protected Super Admin role or the actor's own role. Delegated user/role management cannot assign permissions beyond the actor's authority. User management blocks self-deletion/self-demotion and prevents removal of accounts with applications. These safeguards do not claim a full audit or a MySQL concurrency certification.
- Applied the additive avatar/permission migration to the configured local MySQL database and refreshed only permission catalog labels. Existing role IDs, permission IDs matched by code, role assignments, accounts and budgets were preserved. No real user profile, avatar or financial record was edited during validation.

Verification: production build passed with a 686 kB initial bundle (existing 500 kB budget warning remains); unused mobile-header import warnings were resolved. Backend: 52 tests, 291 assertions. Focused frontend: 36 tests across 9 files. Browser inspection used synthetic data for both themes, desktop and 390 px mobile management/profile views, and persistence after reload. Live authenticated browser upload and native Android validation were not performed.


## 2026-10-09 — Settings, notifications and shared Android build

- Added Settings with theme previews and notification preferences; header sun/moon toggle uses the same theme service. Removed the separate global appearance strip and moved profile appearance controls to Settings.
- Added an authenticated, paginated notification inbox and unread header badge. Submissions alert active reviewers including Super Admin; review decisions alert the applicant. Email and FCM are processed on the database `notifications` queue with retry/backoff, fresh permission/status/preference checks, encrypted device tokens and generic lock-screen content. External delivery is opt-in and remains disabled until credentials are configured.
- Applied the local notification migration. Browser session behavior is preserved. Native login returns the full permission-aware user; active-account middleware now preserves the authenticated access token so device registration and logout work. Tests discovered and fixed that native-token loss.
- `evot-mobile` builds the current web source into ignored `.generated/`; the old mobile `src/` copy is preserved but no longer compiled. Added Capacitor Android push/back-button integration, an editable server origin on login, safe-area styling, protected photo loading, and mobile route mapping. App and splash use eVOT branding on white.
- Produced `evot-mobile/artifacts/eVOT-debug.apk` using `npm run apk:debug`. Fixed the local JDK Unix-domain socket path failure in the build helper. No physical-phone installation or live SMTP/FCM delivery has been performed.
- Validation: 62 backend tests / 340 assertions; 55 distinct selected frontend tests across 22 files (two runs: 36 and 20, with the auth-guard test repeated); web production build and Android asset/APK builds passed. Initial bundle warnings remain (web 685.99 kB, Android 699.13 kB). Existing npm audit findings were reported during plugin installation; unrelated upgrades were not applied.
- Synthetic browser checks covered desktop light settings, phone-width light/dark settings, sun/moon synchronization and dark notification inbox without horizontal overflow. See [Android and notification setup](android-and-notifications.md) for installation, queue workers, Firebase/SMTP configuration and remaining limits.


## 2026-10-09 — Unified evot-frontend project

- Consolidated Angular web and Capacitor Android into `evot-frontend`. Both entry points compile the same `src/` directly. Native authentication, configurable server origin, push registration and back-button behavior are retained in `native/`; the browser keeps cookie/CSRF authentication. Removed the need for generated source copies and sibling source synchronization.
- Kept separate website and native output directories. Added unified web, Android sync, Android Studio and APK build commands. Preserved the existing web Git history, index and uncommitted source work in the new directory. Windows blocked the in-place directory rename; original `evot-web` and `evot-mobile` remain as retired snapshots with README notices. Open `evot-frontend` for subsequent development.
- Verified web production and full Android APK builds from the final directory. APK metadata confirms `com.evot.mobile`, label `eVOT`, minimum Android API 24 and target API 36. Signature verification passed and its certificate matches the previous mobile APK. Output: `artifacts/eVOT-debug.apk`. Physical-phone installation has not been tested.
- Validation: 58 selected frontend tests passed across 23 files before copying; the 3 new browser/native API separation tests also passed from the final directory. Checks include native URL/bearer behavior and avoiding token leakage to unrelated external URLs. Git working-tree and whitespace checks passed. No backend behavior was changed or backend tests rerun for this migration.
- Existing initial-bundle warnings remain: website 687.09 kB and native 698.80 kB against the 500 kB budget. Locked dependency installation reports 35 npm advisories (3 low, 9 moderate, 19 high, 4 critical); dependency remediation remains outstanding. SMTP/Firebase credentials and live delivery remain deferred.


## 2026-10-09 � Spreadsheet reports, expenditure and authentication fixes

- Added a shared responsive Expenditure register with partial/split payments, payee, voucher/warrant/LO references, search and void-with-reason history. Approved applications retain their existing reservation when paid; direct expenditure requires a separate permission and consumes available budget. Decimal arithmetic, allocation/application locks, idempotent request references and atomic multi-line writes prevent overpayment and sequential duplicate requests.
- Added Financial reports with year/department/fund/VOT filters, paid/unpaid/available totals, monthly figures, reconciliation warnings, CSV, browser print, and an Excel workbook following the supplied 2022 template. The exporter retains the template layout/styles, expands departments/activities/VOTs, corrects broken formulas and calculates current data. No historical spreadsheet transactions were imported. It is a snapshot, not a complete editable cross-sheet accounting workbook.
- Applied the additive expenditure migration and new permissions to the configured local MySQL database. Super Admin receives all new capabilities; other roles require explicit assignment. Existing accounts and financial records were preserved. References with financial history cannot be deleted.
- Reworked login/registration inputs and the auth background for both themes and phone widths. Added email password recovery, one-use hashed expiring tokens, generic request responses, throttles, browser CSRF initialization, and native-token/database-session revocation after reset. New passwords require 8+ characters, one uppercase letter and one special character throughout active account-creation/change paths. Existing passwords remain valid for sign-in.
- Installed official Capacitor Filesystem/Share plugins and rebuilt the APK so Android can save/share report exports. Email links open the reset page on the configured frontend origin. SMTP credentials remain deferred; no live email was sent.

Verification: full backend suite passed **83 tests / 492 assertions**. A broader selected frontend run passed **74 tests across 29 files**, followed by **32 tests across 12 files** after the final CSRF and login/registration changes (these runs overlap). Composer metadata validation and Git whitespace checks passed. Final website and Android APK builds passed: initial bundles 708.90 kB and 722.27 kB against the existing 500 kB warning budget. Component-style budget warnings were resolved. Existing dependency advisories remain outstanding.

Synthetic visual checks covered desktop/light and phone/light/dark auth pages, reports and expenditure forms. Generated Excel sheets were rendered to verify headers, notes, balances and percentage layout. No production financial data or real user credentials were used in these checks. Physical-phone installation/report sharing, real SMTP delivery and concurrent MySQL workload verification remain open. See [financial guide](expenditure-and-reports.md) and [password reset setup](password-reset.md).


## 2026-10-13 - English/Malay and activity log

- Added account language preferences in Settings and shared reactive English/Malay translations, date and money pipes. Auth restores the account language; web and Android use the same catalog and screens. Original spreadsheet exports keep their existing template language.
- Enabled permission-protected Activity Log with responsive cards/table, filtering, paging, Malaysia timestamps, actor snapshots, operation results and safe field-name metadata. Successful database operations and logs commit together; secrets and form values are excluded. Ordinary reads and earlier actions are not logged or backfilled.
- Applied the additive local migration. Super Admin receives log access automatically; other roles need view_activity_log.
- Verification: full backend suite passed 94 tests / 584 assertions. Frontend regression selection passed 51 tests across 17 files; a final affected selection passed 19 tests across 5 files (overlapping runs). The catalog checker validates 25 templates and 853 translations. Isolated browser checks covered language switching and desktop/phone light/dark layouts. Web and Android builds pass with the existing initial-bundle warning.
- See [language and activity log](language-and-activity-log.md) for exact coverage and deployment.

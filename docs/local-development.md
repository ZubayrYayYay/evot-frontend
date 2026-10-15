# Local development

## Backend

From the sibling `evot-backend` folder:

Enable PHP's BCMath, DOM and ZIP extensions (`php -m` should list `bcmath`, `dom` and `zip`). Composer checks this requirement; budget summaries use decimal arithmetic.

```powershell
composer install
# On a fresh setup only: copy .env.example to .env and run php artisan key:generate.
# Configure a dedicated local MySQL database before migration; preserve existing .env.
php artisan migrate
php artisan serve --host=localhost --port=8000
```

Open `/login` in the web app after starting both services. If no administrator exists, it redirects to `/create-super-admin`. Create the first account with a confirmed password of at least 8 characters, including one uppercase letter and one special character, then sign in. Once a `Super Admin` or `finance_admin` user exists (including an inactive account), browser setup is blocked. Setup creates missing role data itself and does not require a seeded department.

Alternatively, `php artisan evot:create-admin` prompts for the same initial account locally. Both entry points use the same locked creation service and refuse a second initial administrator. Do not run legacy demonstration user seeders against institutional data. The additive feature migrations have been applied to the configured local development database; no account was created automatically.

For local cookies, use `APP_URL=http://localhost:8000` and include `localhost:4200` in `SANCTUM_STATEFUL_DOMAINS` if this variable is explicitly set in `.env`. Do not mix `localhost` and `127.0.0.1`. The session cookie is HttpOnly; the separate XSRF cookie is readable so Angular can send the token. Production needs HTTPS, secure cookies and same-origin `/api` and `/sanctum` reverse-proxy routes.

## Web

From `evot-frontend`:

```powershell
npm ci
npm start
```

Open `http://localhost:4200/login`. `proxy.conf.cjs` forwards `/api/**` and `/sanctum/**` to the Laravel service.

To change the development backend address, edit this one line in `proxy.conf.cjs`:

```javascript
const backendUrl = 'http://localhost:8000';
```

Use the backend origin without `/api`, for example `http://192.168.1.10:8000`. Restart `npm start` after changing it. All web API services and CSRF requests use this setting through the proxy. The browser still requests `/api/...` on the frontend origin; this is expected. For another backend host, ensure Laravel trusts the frontend origin in `SANCTUM_STATEFUL_DOMAINS` and its session cookie domain matches the frontend (or is left unset for local development).

Browser auth: GET `/sanctum/csrf-cookie`, POST `/api/auth/session`, GET `/api/auth/me`, POST `/api/auth/logout`. The setup status endpoint is GET `/api/auth/check-super-admin`; creation is POST `/api/auth/create-super-admin` after CSRF initialization. It returns a success message without automatically signing in or issuing a token. No browser bearer tokens are retained. Old cached tokens are removed on auth-service initialization; server-side old tokens remain subject to expiry/status checks.

The same `evot-frontend` project builds the website and Android app. Native integration lives in `native/` and the Android project in `android/`. Native tokens remain in memory; cold app restarts require sign-in. Physical-device testing remains outstanding.

## Validation

```powershell
# evot-frontend
npm run build
npm test -- --watch=false --include='src/app/shared/services/auth.service.spec.ts' --include='src/app/shared/guards/auth.guard.spec.ts'

# evot-backend: SQLite is enabled for this test process only.
php -d extension=pdo_sqlite vendor/bin/pest --compact
```

Backend tests use the existing `phpunit.xml` configuration with in-memory SQLite; never point these RefreshDatabase tests at a real database. The local PHP installation has the SQLite DLL but does not enable it by default.

Windows Codex sandbox caveat: PHP `is_readable` and Vitest cache renames failed under the restricted sandbox. The test commands run successfully with approved execution outside that sandbox; no machine-wide PHP setting was changed.

## Themes, permissions and profile photos

The Light/Dark/System selector uses the custom themes in `src/styles.css`, remembers the browser preference and follows device changes in System mode. My profile also provides the same setting. Profile photos accept JPEG, PNG and WebP up to 2 MB and 2048 × 2048 pixels, with an ng-icons person fallback. Photos are stored on Laravel's private `local` disk and served through authenticated API requests; no public storage symlink is needed for avatars.

The additive `2026_10_09_120000_add_profile_picture_and_permission_catalog` migration was applied to the configured local MySQL database on 9 October. Other environments must run migrations before using photo uploads. `php artisan db:seed --class=SystemModuleSeeder` now refreshes only the permission catalog without truncating tables or changing role assignments. Avoid running the unrelated demonstration user seeders against real data.

Super Admin always has all implemented permissions without pivot assignments. Other roles use their allowed permission rows; a role name such as `finance_admin` no longer grants blanket access. In Roles and permissions, select the required capabilities, then assign that role to an active user. Editing permissions requires the corresponding role-management permission; delegated administrators cannot grant capabilities they do not hold, edit their own role or manage Super Admin accounts.

Budget permissions grant institution-wide access as described in the editor. `view_fund_application` shows the user's own submissions; `review_fund_application` adds all applications, while approve and reject are separate actions. Supporting view permissions are added when assigning actions. The backend reloads authority on each request; reload the browser or sign in again after another administrator changes your role to refresh navigation and action buttons.

## Known limitations

- Full three-role journeys and username login are not finished.
- Permissions are enforced per API action. Department-only financial access and the plan's fixed three-role policies still need their separate scope rules; the current permission editor explicitly describes institution-wide access.
- New dashboard/master-fund read totals use decimal arithmetic. Legacy financial concurrency, application-attachment privacy still need work. Avatars are private, and user/role management now prevents self-demotion and changes outside the actor's authority.
- No MySQL concurrency, actual Android/push, institutional reporting, load, backup/restore or stakeholder UAT evidence yet.
- Build currently warns about the existing initial bundle budget.
- Composer reported 25 dependency advisories affecting 5 existing packages during the 9 October lock-metadata refresh; packages were not upgraded in this change.

See `implementation-status.md` for the next implementation sequence.


## Android and notifications

See [Android and notification setup](android-and-notifications.md) for the shared mobile build, ready debug APK, same-Wi-Fi backend connection, and deferred SMTP/Firebase configuration. The notification migration has been applied locally; external delivery remains disabled until configured.

See [expenditure and report guide](expenditure-and-reports.md) and [password reset setup](password-reset.md) for the latest features.

See [language and activity log](language-and-activity-log.md) for English/Malay settings and the implemented API activity trail.

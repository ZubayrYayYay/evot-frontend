# eVOT frontend

One Angular frontend for the website and Capacitor Android app. The backend remains in the sibling `evot-backend` project.

## Development

```powershell
npm install
npm start
```

The browser app runs at `http://localhost:4200`. Set the development backend URL in `proxy.conf.cjs`.

## Build

| Command | Result |
| --- | --- |
| `npm run build:web` (or `npm run build`) | Website in `dist/evot-frontend/browser` |
| `npm run build:android` | Native frontend in `dist/evot-frontend-android/browser`, then Capacitor sync |
| `npm run apk:debug` | Installable `artifacts/eVOT-debug.apk` |
| `npm run cap:open` | Open the Android project in Android Studio |
| `npm test -- --watch=false` | Angular tests |

Shared screens, styles, permissions and API services live in `src/`. Native session, push and Android back-button integration live in `native/`. Both builds import the same `src/` directly; no source-copy step is used. Browser builds retain cookie/CSRF authentication and do not include the native entry point.

The Android identity remains `com.evot.mobile`, displayed as **eVOT**. Project renaming does not change that identity. Existing signing settings are preserved.

[Local development](docs/local-development.md) · [Android installation and notifications](docs/android-and-notifications.md) · [Migration notes](docs/frontend-consolidation.md)

[Expenditure and report guide](docs/expenditure-and-reports.md) � [Password reset setup](docs/password-reset.md)

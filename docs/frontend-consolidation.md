# Unified frontend migration

The active project is `evot-frontend`. It contains a copy of the existing web Git history and all staged, unstaged and untracked source work. Windows prevented renaming the open workspace directories, so `evot-web` and `evot-mobile` remain in place, marked retired in their READMEs. They are preserved snapshots, including their Git histories. They no longer synchronize with the active project. Do not edit or build from the retired folders.

## Structure

- `src/`: shared UI, styles, routes, permissions and API services.
- `src/main.ts`: browser entry point, retaining cookie/CSRF sessions.
- `native/main.ts`: Android entry point, importing the same shared application and adding native providers.
- `native/config.ts`: Android backend default and deferred Firebase configuration.
- `android/`: the existing native project, app identity, icons and signing configuration.
- `scripts/build-debug.ps1`: APK packaging and Windows Java socket-path workaround.

The npm and Angular project names are `evot-frontend`. Website output is `dist/evot-frontend/browser`; native frontend output is `dist/evot-frontend-android/browser`. Separate output directories prevent a normal website build from replacing the bundle used by Capacitor. `npm run build:android` always builds the native entry point before syncing it. No `.generated` directory, sibling source imports, or `sync:web` script is needed.

The Capacitor packages use the versions already installed in the former mobile project. The unused Capacitor Angular adapter and iOS package were not added; there was no iOS native project to migrate. The Android package ID stays `com.evot.mobile` and its display name stays eVOT. Rebuilt APKs use the same existing debug keystore on this computer; production signing still needs to be configured before release.

Open `evot-frontend` in your editor/Codex and restart any old development terminals. Update external CI/deployment paths from `evot-web` to `evot-frontend` if configured outside this workspace. Hosting should serve `dist/evot-frontend/browser`.

Use the Android and notification setup guide for phone installation and Firebase/SMTP configuration. Those credentials remain deferred. This migration does not change backend data or notification providers.

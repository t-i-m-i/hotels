# 022 — Correction: when `run:ios` alone is enough

Corrects the last paragraph of `001-maplibre-map-screen.md`, which says
`expo run:ios` / `run:android` alone is "the only command needed" when adding
a native dependency.

## What's actually true

- `run:ios` / `run:android` run `prebuild` **only if `ios/` / `android/` don't
  exist**. If the folder exists they build from it as-is.
- **Native library with no config plugin** (e.g. `expo-blur`): `run:ios` alone
  is enough — autolinking picks the module up during `pod install`.
- **Anything that changes the generated project** — editing `app.json` /
  `app.config.ts`, adding a config plugin (MapLibre, `expo-notifications`),
  or changing permissions, entitlements or `Info.plist` values — needs
  `expo prebuild` (plus `--clean` if old output could linger) before the run.
  Otherwise the build uses the stale folder.

## Why only `ios` / `ios:device` prebuild

They share the gitignored `ios/` folder, and the push entitlement is baked in
at prebuild (see 019), so switching between a push-enabled build (Simulator,
`bun run ios`) and a free-team device build (`bun run ios:device`, `PUSH=0`)
needs a regenerate. Android has no such toggle, so `run:android` is used
directly; after config changes run
`bunx expo prebuild --platform android` first.

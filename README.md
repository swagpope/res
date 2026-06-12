# Forge Fitness 🔨

A premium, AI-powered native fitness app — **Whoop meets MyFitnessPal meets a personal trainer in your pocket**. Built with React Native + Expo, designed thumb-first for iOS and Android.

## Features

- **FuelScan** — animated macro rings, meal log grouped by meal type, AI photo analysis (snap a meal → Claude vision estimates macros), barcode scanning via Open Food Facts, Restaurant Mode (AI macro estimation from a text description), favourites re-logging, and a sticky animated water tracker.
- **LiftLog** — AI-generated weekly plan from onboarding, distraction-free active session mode with giant inputs (Gym Mode makes them bigger and keeps the screen awake), per-set RPE, swipe-to-delete sets, progressive-overload badges vs your last session, auto rest timer with haptics + background notification, "Unknown Machine" camera identification, and a supplement checklist (pre/intra/post).
- **Coach** — iMessage-style chat with full context awareness (workouts, macros, streak, PRs, today's plan), proactive morning message with an unread badge, quick-action chips, and inline deep-link cards.
- **Progress** — animated weight/body-fat/measurement charts (Victory Native XL), before/after photos with a draggable divider, GitHub-style year heatmap, PR board with native sharing, weekly muscle-map heat view, and a fun-stat weekly report (🦖 T-Rexes lifted).
- **Profile** — XP levels (🌱 Recruit → 👑 Legend) with full-screen confetti, badge case with progress percentages, buddy invite codes, and settings (dark/light/system theme, units, Gym Mode, notifications, data export/clear).

## Architecture

| Layer | Choice |
|---|---|
| Framework | Expo SDK 56, Expo Router (file-based), TypeScript strict |
| Styling | NativeWind v4 + a token-based theme system (`src/theme`) with full light/dark support |
| Motion | Reanimated (UI-thread), Gesture Handler, spring physics everywhere |
| State | Zustand with MMKV-backed persistence |
| Storage | **Offline-first SQLite** (`expo-sqlite`) — every set and meal is written the instant it's logged; the app works fully without internet |
| AI | Anthropic Claude API (`claude-sonnet-4-6`) — vision for food/machine recognition, structured JSON outputs, cached system prompt for the coach |
| Charts | Victory Native XL (Skia, GPU-accelerated) |

```
app/                    ← Expo Router routes
├── _layout.tsx         ← fonts, theme, DB init, root stack
├── onboarding/         ← 6-step animated onboarding → plan generation
├── (tabs)/             ← fuelscan · liftlog · coach · progress · profile
├── workout/            ← active session + exercise picker (modals)
└── fuelscan/camera.tsx ← AI meal camera + barcode scanner
src/
├── components/         ← MacroRings, RestTimer, Confetti, TabBar, BottomSheet…
├── stores/             ← zustand: user, settings, nutrition, workout, coach
├── lib/                ← db (SQLite), ai (Claude), plan, xp, haptics, notifications
├── data/exercises.ts   ← seed exercise library with muscle/equipment tags
└── theme/              ← Forge Dark / Forge Light tokens + provider
```

## Getting started

```bash
npm install
cp .env.example .env       # add EXPO_PUBLIC_ANTHROPIC_API_KEY for AI features
npx expo run:ios           # or: npx expo run:android
```

A development build is required (MMKV, camera, notifications are native modules) — Expo Go is not supported.

**Without an API key** the app still works fully offline: local plan generation, all logging, charts, gamification. AI features (photo analysis, machine ID, coach replies) show friendly fallbacks instead.

> ⚠️ The Claude key is read from `EXPO_PUBLIC_ANTHROPIC_API_KEY` for development convenience. Shipping a key inside a binary is not safe for production — route `src/lib/ai/*` calls through your own backend proxy before release.

## Implementation notes

- **Never lose data** — `src/stores/workout.ts` writes each set to SQLite on entry *and* persists the live session to MMKV, so a crash mid-workout resumes exactly where you were.
- **Celebrations** — confetti is pure Reanimated (UI thread, no animation assets). `lottie-react-native` is installed if you prefer swapping in Lottie files.
- **Barcode scanning** uses `expo-camera`'s built-in scanner (the standalone `expo-barcode-scanner` package was deprecated and merged into camera).
- **Health sync** — `src/lib/health.ts` is an abstraction stub: there is no first-party Expo health module, so wire in `react-native-health` (iOS) / Health Connect (Android) behind that interface in a dev build.
- **Metro + Anthropic SDK** — the SDK's Node-only credential paths import `node:*` builtins; `metro.config.js` resolves those to empty modules (they never execute in-app).

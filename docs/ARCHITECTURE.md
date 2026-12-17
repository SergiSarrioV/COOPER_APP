# COOPER — Architecture & Scaffolding Hierarchy

COOPER is a free, offline-first mobile app with a one-time Pro purchase (Expo SDK 57, expo-router, TypeScript strict) that guides users through a savings-hierarchy methodology. iOS/App Store is the primary target; Android may follow. No backend: all user data lives on-device.

This document is the source of truth for project structure. Every new file must fit one of the layers below, and every generator, skill, and agent must respect it.

## Layer hierarchy

Imports flow strictly downward. A layer may import from layers below it or from the shared horizontals — never upward, and never sideways across feature boundaries.

```
┌─────────────────────────────────────────────┐
│ 1. src/app/          expo-router routes     │  thin: route files only re-export screens
├─────────────────────────────────────────────┤
│ 2. src/features/     vertical slices        │  screens + feature components + feature hooks
├─────────────────────────────────────────────┤
│ 3. src/components/   shared design system   │  ThemedText, ThemedView, ui/ primitives
├─────────────────────────────────────────────┤
│ 4. src/data/         persistence            │  repositories, storage adapters, migrations
├─────────────────────────────────────────────┤
│ 5. src/core/         pure domain logic      │  methodology engine, money math — pure TS
└─────────────────────────────────────────────┘
   Shared horizontals (importable from layers 1–4):
   src/hooks/  src/constants/  src/utils/  src/i18n/
```

### Import rules

| Layer | May import | Must NOT import |
|---|---|---|
| `src/app/` | features; app-shell chrome from components (`app-tabs`, `animated-icon`) | data/core directly; any other components (screens live in features) |
| `src/features/x/` | components, data, core, horizontals | **other features**, app |
| `src/components/` | constants, hooks, utils | features, data, core, app |
| `src/data/` | core, utils, constants | features, components, app, React/RN UI |
| `src/core/` | nothing but its own files | **anything with side effects: no react, react-native, expo imports** |

Additional rules:

- **Route files are thin.** A file in `src/app/` contains routing concerns only and re-exports a screen: `export { HierarchyScreen as default } from '@/features/hierarchy';`
- **Features expose a public API** via `src/features/<name>/index.ts`. Nothing outside a feature imports its internals directly.
- **`src/core/` is pure TypeScript.** The savings-methodology engine lives here so it can be unit-tested with no React involved.
- **Money is integer cents** (`amountCents: number`). Never floats, never string arithmetic. Formatting to €/$ happens at the UI edge via `src/utils/`.
- **Every user-facing string is an i18n key.** The six files in `src/i18n/locales/` (`es`, `en`, `de`, `it`, `no`, `pt`) must always have identical key trees (parity is enforced by the `i18n-sync` skill). Keys are namespaced by feature: `hierarchy.title`.
- **Dark mode is not optional.** All colors come from theme tokens (`@/constants/theme` via `useTheme`), never hardcoded hex in components.

## Directory map

```
src/
  app/                      # expo-router routes (thin)
    _layout.tsx
  features/                 # one folder per vertical slice
    <feature>/
      components/           # UI private to the feature
      hooks/                # hooks private to the feature
      screens/              # <name>-screen.tsx, mounted from src/app
      index.ts              # public API — the only import surface
  components/               # shared design system
    ui/                     # primitives (collapsible, ...)
  core/                     # pure domain logic (no React)
  data/                     # persistence layer
  hooks/                    # shared hooks (use-theme, ...)
  constants/                # theme tokens, app constants
  i18n/
    locales/
      es.json               # Spanish (source language)
      en.json               # English
      de.json, it.json, no.json, pt.json   # all mirror es.json keys
  utils/                    # pure shared helpers (formatting, dates)
```

## Naming conventions

- Filenames: **kebab-case** (`savings-level-card.tsx`), matching the Expo template.
- Exports: **PascalCase** components, **camelCase** functions/values. Named exports; `default` only in `src/app/` route files.
- Screens end in `-screen.tsx` and export `<Name>Screen`.
- Components use `StyleSheet.create`, themed via `ThemedView`/`ThemedText`/`useTheme` (see `src/components/themed-text.tsx` for the idiom).
- Path alias: always `@/…` (maps to `./src/…`), never long relative paths.

## Scaffolding generator

Never hand-roll the structure above — generate it, then fill it in:

```sh
npm run scaffold -- feature <kebab-name>              # new vertical slice + i18n namespace
npm run scaffold -- screen <feature> <kebab-name>     # new screen inside an existing feature
npm run scaffold -- component <kebab-name>            # shared component in src/components/
npm run scaffold -- component <kebab-name> --ui       # primitive in src/components/ui/
npm run scaffold -- component <kebab-name> --feature <feature>   # private to a feature
```

The generator (`scripts/scaffold.mjs`) creates files that already compile, adds the feature's i18n namespace to the Spanish and English locale files (add it to the other four by hand), and prints the route snippet to wire the screen into `src/app/`.

## Quality gates

```sh
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # vitest — pure-TS suites in src/core and src/utils (*.test.ts)
npm run qa          # all three — must pass before any task is considered done
```

The pure TypeScript layers are tested with **vitest** (see `vitest.config.ts`):
tests live next to each module (`finance-engine.test.ts`, `dates.test.ts`, …),
import relatively, and run in a plain Node environment — no React, no jsdom,
no babel. New logic in `src/core/` ships with its tests; non-trivial helpers
in `src/utils/` should too.

## Claude tooling

Project skills live in `.claude/skills/` (new-feature, new-screen, new-component, i18n-sync, qa, app-store-release) and project agents in `.claude/agents/` (feature-builder, architecture-guardian, ui-reviewer, qa-runner, release-manager). They encode this document — if this document changes, update them.

# COOPER

[![CI](https://github.com/SergiSarrioV/COOPER_APP/actions/workflows/ci.yml/badge.svg)](https://github.com/SergiSarrioV/COOPER_APP/actions/workflows/ci.yml)
[![App Store](https://img.shields.io/badge/App_Store-Download-black?logo=apple)](https://apps.apple.com/app/id6794945091)

A personal finance app for iOS that shows you what to do next with your money. You log income and spending, compare them with your monthly budget, and follow a five-step savings ladder.

COOPER is [live on the App Store](https://apps.apple.com/app/id6794945091). I designed, built and published it on my own. It has no backend, no account and no subscription: all your financial data stays on your phone.

**Stack:** React Native · Expo · TypeScript · SQLite · StoreKit 2 · Swift (widgets and Siri) · Vitest · Jest

**Website:** [cooper-app.com](https://cooper-app.com)

## Features

- **Log:** income and spending by category, with recurring movements and quick entry.
- **Dashboard:** budget against real spending, charts, and a monthly close.
- **Savings ladder:** calculates which of the five levels you are on and how much is left to finish it.
- **Debts and goals:** progress for each one, connected to the ladder.
- **Currency converter:** 30 currencies with daily European Central Bank rates. It works offline with the last saved rates.
- **iOS integration:** home-screen and lock-screen widgets, and quick entry from Siri, Shortcuts and Control Center.
- **Privacy:** Face ID lock, with no account and no personal data sent anywhere.
- **Your data is yours:** full backup and CSV export.
- **6 languages:** Spanish, English, German, Italian, Norwegian and Portuguese, in light and dark mode.

### The savings ladder

| Level | Goal |
| --- | --- |
| 1. Starter cushion | Save a first amount for surprises (€1,000, or the equivalent in your currency) |
| 2. Expensive debts | Pay off debts above 8% APR |
| 3. Emergency fund | Cover 6 months of essential expenses |
| 4. Future | Invest or save for retirement every month |
| 5. Goals | Save for what matters to you |

### Free and Pro

The app is free to use. **COOPER Pro** is a single payment that unlocks the full ladder, automatic budgets, goals, extra analytics, the converter and the larger widgets.

## Architecture

The code is organised in layers, and imports only go down:

```mermaid
flowchart TD
    App["src/app<br/>Routes (expo-router)"]
    Features["src/features<br/>One folder per feature"]
    Components["src/components<br/>Shared design system"]
    Data["src/data<br/>Storage, purchases and exchange rates"]
    Core["src/core<br/>Finance logic in pure TypeScript"]
    Native["targets/widget<br/>Swift widgets and App Intent"]

    App --> Features
    Features --> Components
    Features --> Data
    Features --> Core
    Data --> Core
    Data <-- "App Group" --> Native
```

- **Features never import each other.** Each one has a public `index.ts`, so it can change without breaking the rest.
- **`src/core` knows nothing about React or Expo.** The finance rules can be tested in milliseconds, without a simulator.
- **Storage is behind repositories.** Data is checked every time it is read, so a damaged value never crashes the app.

The full rules are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Design decisions

- **Money is always stored as whole cents.** Decimal numbers cause rounding errors, so amounts are never stored as floats. Conversions are rounded only once, at the end.
- **No backend.** For a finance app, the safest server is the one that does not exist. It also means no running costs, which makes a single payment possible.
- **Purchases are verified on the device.** If the App Store cannot be reached, the app keeps the last known status. A paying user never loses Pro because they are offline.
- **Quick entries are safe to repeat.** Siri and Control Center write to a queue shared with the app. If the app closes halfway through an import, it can run again without creating duplicates.
- **The app does not invent numbers.** If there is not enough data to measure a level, it says so instead of showing a false percentage.

## Tests and quality

The project has **524 automated tests**:

| Suite | Tests | What it covers |
| --- | --- | --- |
| Vitest | 331 | Finance engine, savings ladder, debts, goals, currency, backups and helpers |
| Jest + Testing Library | 193 | Components and screens |

```bash
npm run qa   # type check + lint + all tests
```

GitHub Actions runs the same command for every pull request and every push to `main`. All 6 languages share the same 613 text keys, so no translation is missing.

## Run it locally

You need Node.js 22 and, for the iOS app, a Mac with Xcode.

```bash
git clone https://github.com/SergiSarrioV/COOPER_APP.git
cd COOPER_APP
npm install
npm run qa          # check that everything works
npx expo run:ios    # build and open the app in the iOS simulator
```

The app uses native modules, such as widgets and StoreKit, so it needs a development build instead of Expo Go. [`COOPER.storekit`](COOPER.storekit) lets you test the Pro purchase in the simulator when you run the app from Xcode.

## Project structure

```text
src/
├── app/          Routes
├── features/     Log, dashboard, ladder, converter, settings, onboarding and paywall
├── components/   Shared design system
├── core/         Finance logic in pure TypeScript
├── data/         Storage, purchases, exchange rates and widget bridge
├── hooks/        Shared hooks
├── i18n/         Translations
└── utils/        Dates and money formatting
targets/widget/   Widgets and quick entry in Swift
landing/          Website, built with Next.js
scripts/          Code generator for new features and screens
docs/             Architecture guide
```

Some folders have Spanish names: `registro` is the log and `ajustes` is settings.

## Tech stack

| Area | Technology |
| --- | --- |
| App | Expo SDK 57, React Native 0.86, React 19, expo-router, TypeScript in strict mode |
| Storage | expo-sqlite (key-value store) |
| Purchases | expo-iap with StoreKit 2 |
| Native iOS | Swift, WidgetKit and App Intents |
| Translations | i18next |
| Quality | Vitest, Jest, Testing Library, ESLint and GitHub Actions |
| Website | Next.js and Tailwind CSS |

## Author

**Sergi Sarrió Vila**, full-stack developer and UI/UX designer · [Portfolio](https://sergi-sarrio-portfolio.vercel.app) · [LinkedIn](https://www.linkedin.com/in/sergisarrioweb)

## License

© 2026 Sergi Sarrió. All rights reserved. The code is public so that you can read and review it, but it is not open source. See [LICENSE](LICENSE).

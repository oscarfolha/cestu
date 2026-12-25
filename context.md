# Project context

Cestu tells you where to do today's grocery shopping in Portugal, counting prices and the trip. Expo SDK 58, React Native 0.88, TypeScript strict. No backend and no accounts. Expo rules: `AGENTS.md`. How it fits together: `docs/architecture.md`. What users see: `docs/user-guide.md`. Why things are this way: `docs/decisions/`.

## Commands

- `npm run mobile`: open the app on a phone with Expo Go
- `npm run check`: types, lint, format, docs and unit tests. Run before finishing any task.
- `npm run e2e`: Playwright on the web build at phone size, one file per feature in `e2e/`
- `npm run prices:collect -- --smoke`: reads 3 real products per supermarket. Use it after touching `pipeline/`.
- `npm run prices:collect -- --budget 300 --out assets/data/catalog.json`: refreshes the prices bundled in the app
- `npm run stores:build`: refreshes stores and municipalities from OpenStreetMap
- Add packages with `npx expo install`. Node 24.

## Layout

- `src/domain/`: pure logic, no React, no native modules. `basket.ts` (ranking, trip, two stores, swaps), `search.ts`, `matching.ts` (same product across chains), `productTypes.ts` (everyday staples), `quantity.ts`, `freshness.ts`, `geo.ts`, `chains.ts`.
- `src/stores/`: Zustand state saved on the phone (`cart`, `manualPrices`, `settings`) and `catalog` (prices).
- `src/services/`: network, files, keychain, location. `*.web.ts` replaces the native version on the web build.
- `src/app/`: Expo Router screens only. `(tabs)/` = Prices, Basket, Stores, Settings. Plus `compare`, `product/[group]`, `price/new`.
- `src/i18n/`: `pt.ts` is the source of keys, `locales.ts` lists the languages.
- `pipeline/`: Node code that collects prices every night. One adapter per supermarket in `pipeline/adapters/`. Shares `src/domain/`. Never imported by the app.
- `assets/data/`: prices, stores and municipalities bundled with the app. Generated: never edit by hand.

## Rules that protect the user

1. Never rank a chain with a missing product or an old price. Say what is missing.
2. Every price shows its date and source.
3. A doubtful match between products is not used. Own brands are equivalents, never the same product.
4. Swaps are suggestions. Only the user changes the basket.
5. The location never leaves the phone.

## Rules for collecting prices

1. Follow robots.txt (`pipeline/robots.ts` enforces it) and the pause between requests.
2. A 401, 403, 429 or 451 means stop. Never work around a block: no fake browser identity, proxies, CAPTCHA solving or accounts. Continente refuses automatic access and Mercadona has no online shop in Portugal, so their prices are typed in by the user or come from Open Prices.
3. When a run looks wrong, keep yesterday's prices with their date (`pipeline/merge.ts`).

## Definition of done

1. Unit tests for the logic, next to the code. Bug fix: a failing test first.
2. Screen changed: Playwright test in the `e2e/` file of that feature. New controls get a `testID`.
3. New text: key in `pt.ts` and in every other language.
4. The user guide in Portuguese and English, and this file, `docs/architecture.md` and the skills when they are affected. `npm run check:docs` finds broken links and paths.
5. `npm run check` and `npm run e2e` pass. Never skip or delete a failing test to get green.

In UI code, colours come from the theme and text from `t()`. ESLint enforces both.

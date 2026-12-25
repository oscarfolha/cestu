---
name: new-feature
description: Build or change a Cestu feature end to end, with tests, translations and docs. Use for any change that users can see.
---

# Build a feature

1. Read `context.md`, above all "Rules that protect the user".
2. Write the logic in `src/domain/` as pure functions, test first.
3. State that must survive a restart goes in `src/stores/`. Network and native code go in `src/services/`, with a `.web.ts` version when the web build cannot run it.
4. Build the screen in `src/app/` from `src/components/ui/`. Every route re-exports `RouteErrorBoundary`. Give controls a `testID`.
5. Add texts to `src/i18n/pt.ts` and every other language.
6. Add a Playwright test to the matching file in `e2e/`, or a new file for a new feature. Use the fixed prices in `e2e/fixtures.ts`.
7. Update both user guides, and `context.md` or `docs/architecture.md` if the structure changed.
8. Run `npm run check` and `npm run e2e`, and look at the screen in light and dark.

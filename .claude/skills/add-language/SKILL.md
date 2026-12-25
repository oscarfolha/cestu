---
name: add-language
description: Add a language to the Cestu app. Use when asked to translate the app or support another locale.
---

# Add a language

1. Create `src/i18n/<code>.ts` from `src/i18n/en.ts`. Keep every key and every `{placeholder}`.
2. Add one line to `LANGUAGES` in `src/i18n/locales.ts` with its own name and Intl tag.
3. Add the names of the product types: extend `names` in `src/domain/productTypes.ts`. TypeScript shows what is missing.
4. If the language has more plural forms than one and other, extend `translate` in `src/i18n/index.ts` and test it.
5. Add a test to `e2e/settings.spec.ts` that switches to it. Check that long words fit on the tabs and buttons at 360 px.
6. Mention it in both user guides and in `README.md`. Run `npm run check` and `npm run e2e`.

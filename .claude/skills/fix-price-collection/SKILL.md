---
name: fix-price-collection
description: Diagnose and repair the nightly price collection. Use when the "Recolha de preços falhou" issue opens, the smoke check fails, or a supermarket shows old, missing or wrong prices.
---

# Repair price collection

1. Read the issue or the `Prices` run log. Run `npm run prices:collect -- --chains <chain> --smoke`.
2. Act on the reason:
   - **HTTP 401, 403, 429, 451**: the site refuses us. Do not work around it. Check that the pause in `pipeline/collect.ts` was not shortened. If it lasts, set `automatic: false` in `src/domain/chains.ts`, remove the adapter from the list and tell the user.
   - **Few pages with a price**: the page changed. Download one page, compare it with what the adapter reads, and first add a failing test to `pipeline/adapters/adapters.test.ts`.
   - **No product pages found**: the sitemap address or URL style changed. Check `robots.txt` and `isProduct`.
   - **Fewer prices than the last run**: decide whether the range really shrank before touching `MIN_VERSUS_LAST` in `pipeline/merge.ts`.
3. Wrong product comparisons: add the pair to `src/domain/matching.test.ts` or `src/domain/productTypes.test.ts`, then fix the rule. A missed match is better than a wrong one.
4. Run the smoke check again, then `npm run check`.

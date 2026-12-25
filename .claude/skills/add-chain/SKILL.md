---
name: add-chain
description: Add a supermarket chain to Cestu, or give automatic prices to one that only has typed prices. Use when asked to support a new supermarket or a new price source.
---

# Add a supermarket

1. **Check access first.** Fetch `robots.txt`, a sitemap and one product page with the `CestuPriceBot` user agent. A 401, 403, 429 or 451 means no automatic collection: set `automatic: false` and stop at step 3. Never work around a block.
2. Look for structured data in the page before parsing HTML: JSON-LD, `__NEXT_DATA__`, `__NUXT_DATA__`.
3. Add the id to `CHAIN_IDS` in `src/domain/types.ts` and its entry, with own brands, to `src/domain/chains.ts`.
4. Add its name pattern to `pipeline/stores.ts` and run `npm run stores:build`.
5. For automatic prices, write `pipeline/adapters/<chain>.ts` following `pipeline/adapters/auchan.ts`, and list it in `pipeline/adapters/index.ts`. `parse` returns null when there is no price.
6. Add tests to `pipeline/adapters/adapters.test.ts` with a minimal page: normal price, promotion, no price, pack size.
7. Run `npm run prices:collect -- --chains <chain> --smoke`, then a run with `--budget 50 --out pipeline/out/try.json` and read 20 offers by eye: name, brand, size, price.
8. Update the tables in `README.md` and both user guides. Run `npm run check`.

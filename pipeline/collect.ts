/**
 * Nightly price collection.
 *
 *   npm run prices:collect -- [--budget 1200] [--previous file] [--out file]
 *                             [--chains pingodoce,lidl] [--smoke]
 *
 * --smoke reads 3 pages per chain and fails if any chain has no price. It is
 * the live check that the sites still look the way the adapters expect.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

import { classify } from '../src/domain/productTypes';
import type { Catalog } from '../src/domain/types';
import { ADAPTERS } from './adapters';
import type { Adapter } from './adapters/types';
import { get, isRefusal, sitemapUrls, sleep } from './http';
import { mergeCatalog, type ChainResult } from './merge';
import { collectOpenPrices } from './openPrices';
import { parseRobots } from './robots';
import { selectUrls } from './select';

/** Pause between two requests to the same site. Chains run side by side. */
const DELAY_MS = 700;
const MAX_FAILURES_IN_A_ROW = 15;

async function collectChain(
  adapter: Adapter,
  previous: Catalog | undefined,
  budget: number,
  smoke: boolean,
): Promise<ChainResult> {
  const result: ChainResult = { chain: adapter.chain, offers: [], attempted: 0 };
  try {
    const allowed = parseRobots(await get(`${adapter.origin}/robots.txt`));
    const urls: string[] = [];
    for (const map of adapter.sitemaps) {
      if (allowed(map)) urls.push(...sitemapUrls(await get(map)));
    }
    const seen = new Map(
      previous?.offers.filter((o) => o.chain === adapter.chain).map((o) => [o.url ?? '', o]),
    );
    const products = urls.filter((u) => adapter.isProduct(u) && allowed(u));
    const chosen = selectUrls(products, seen, budget);
    let failures = 0;
    for (const url of chosen) {
      await sleep(DELAY_MS);
      try {
        const raw = adapter.parse(await get(url), url);
        result.attempted += 1;
        failures = 0;
        if (!raw) continue;
        const { sku, ...offer } = raw;
        result.offers.push({
          ...offer,
          id: `${adapter.chain}:${sku}`,
          chain: adapter.chain,
          url,
          type: classify(offer.name, offer.brand),
          observedAt: new Date().toISOString(),
          source: 'site',
        });
        if (smoke && result.offers.length >= 3) break;
      } catch (e) {
        if (isRefusal(e)) throw e;
        result.attempted += 1;
        failures += 1;
        if (failures >= MAX_FAILURES_IN_A_ROW) throw e;
      }
    }
  } catch (e) {
    result.error = e instanceof Error ? e.message : String(e);
  }
  console.log(
    `${adapter.chain}: ${result.offers.length}/${result.attempted} prices${result.error ? ` (${result.error})` : ''}`,
  );
  return result;
}

async function main() {
  const { values } = parseArgs({
    options: {
      budget: { type: 'string', default: '1200' },
      previous: { type: 'string', default: 'assets/data/catalog.json' },
      out: { type: 'string', default: 'pipeline/out/catalog.json' },
      chains: { type: 'string' },
      smoke: { type: 'boolean', default: false },
    },
  });
  const budget = values.smoke ? 12 : Number(values.budget);
  const only = values.chains?.split(',');
  const previous: Catalog | undefined = existsSync(values.previous)
    ? JSON.parse(readFileSync(values.previous, 'utf8'))
    : undefined;

  const results = await Promise.all(
    ADAPTERS.filter((a) => !only || only.includes(a.chain)).map((a) =>
      collectChain(a, previous, budget, values.smoke),
    ),
  );
  if (values.smoke) {
    const broken = results.filter((r) => r.offers.length === 0);
    for (const r of broken) console.error(`::error::${r.chain}: ${r.error ?? 'no prices found'}`);
    process.exitCode = broken.length > 0 ? 1 : 0;
    return;
  }

  const community = await collectOpenPrices(new Date()).catch((e) => {
    console.warn(`::warning::Open Prices: ${e.message}`);
    return [];
  });
  const { catalog, problems } = mergeCatalog(previous, results, community, new Date());
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, JSON.stringify(catalog));
  writeFileSync(`${values.out}.problems.txt`, problems.join('\n'));
  for (const p of problems) console.warn(`::warning::${p}`);
  console.log(`${catalog.offers.length} offers written to ${values.out}`);
}

void main();

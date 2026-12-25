import { assignGroups } from '../src/domain/matching';
import { CHAINS } from '../src/domain/chains';
import { CHAIN_IDS, type Catalog, type ChainId, type Offer } from '../src/domain/types';

export interface ChainResult {
  chain: ChainId;
  offers: Omit<Offer, 'group'>[];
  /** Pages requested. */
  attempted: number;
  error?: string;
}

/** Below this share of priced pages the site probably changed: keep yesterday's prices. */
export const MIN_PRICED_SHARE = 0.3;
/** Share of the last successful run that a new run must reach. */
export const MIN_VERSUS_LAST = 0.7;
/** Products not seen for this long are gone. */
const DROP_AFTER_DAYS = 45;

/** Why a chain's new prices cannot be trusted, or null when they can. */
export function rejection(result: ChainResult, previous?: Catalog): string | null {
  if (result.error) return result.error;
  if (result.attempted === 0) return 'no product pages found';
  const share = result.offers.length / result.attempted;
  if (share < MIN_PRICED_SHARE) return `only ${Math.round(share * 100)}% of pages had a price`;
  const last = previous?.chains[result.chain];
  if (last?.status === 'ok' && result.offers.length < last.count * MIN_VERSUS_LAST) {
    return `${result.offers.length} prices, last run had ${last.count}`;
  }
  return null;
}

/** New catalogue: fresh prices where the run worked, the previous ones (with their date) elsewhere. */
export function mergeCatalog(
  previous: Catalog | undefined,
  results: readonly ChainResult[],
  community: readonly Omit<Offer, 'group'>[],
  now: Date,
): { catalog: Catalog; problems: string[] } {
  const problems: string[] = [];
  const offers = new Map<string, Omit<Offer, 'group'>>();
  const oldest = new Date(now.getTime() - DROP_AFTER_DAYS * 86_400_000).toISOString();
  for (const o of previous?.offers ?? []) if (o.observedAt >= oldest) offers.set(o.id, o);

  const chains = {} as Catalog['chains'];
  for (const chain of CHAIN_IDS) {
    const before = previous?.chains[chain];
    if (!CHAINS[chain].automatic) {
      const own = community.filter((o) => o.chain === chain);
      for (const o of own) offers.set(o.id, o);
      chains[chain] = { status: 'manual', observedAt: null, count: own.length };
      continue;
    }
    const result = results.find((r) => r.chain === chain);
    const reason = result ? rejection(result, previous) : 'not collected';
    if (reason || !result) {
      problems.push(`${CHAINS[chain].name}: ${reason}`);
      chains[chain] = {
        status: 'failed',
        observedAt: before?.observedAt ?? null,
        count: before?.count ?? 0,
      };
      continue;
    }
    for (const o of result.offers) offers.set(o.id, o);
    chains[chain] = { status: 'ok', observedAt: now.toISOString(), count: result.offers.length };
  }
  return {
    catalog: {
      version: 1,
      generatedAt: now.toISOString(),
      chains,
      offers: assignGroups([...offers.values()]).sort((a, b) => (a.id < b.id ? -1 : 1)),
    },
    problems,
  };
}

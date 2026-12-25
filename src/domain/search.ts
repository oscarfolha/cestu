import { isStale } from './freshness';
import { classify } from './productTypes';
import { unitPrice } from './quantity';
import { normalize, tokens } from './text';
import type { ChainId, Offer } from './types';

export interface SearchOptions {
  now: number;
  chains?: readonly ChainId[];
}

/**
 * Every brand and chain that matches, cheapest per kg/l/unit first. Real
 * matches ("Manteiga ...") come before names that only mention the word
 * ("Bolacha de manteiga"). Old prices go last within each block.
 */
export function searchOffers(
  offers: readonly Offer[],
  query: string,
  { now, chains }: SearchOptions,
): Offer[] {
  const words = tokens(query);
  if (words.length === 0) return [];
  const type = classify(query);
  const q = normalize(query);
  const singular = q.replace(/s$/, '');
  const barcode = /^\d{8,14}$/.test(q) ? q : null;

  const hits: { offer: Offer; block: number; stale: boolean; unit: number }[] = [];
  for (const offer of offers) {
    if (chains?.length && !chains.includes(offer.chain)) continue;
    if (barcode) {
      if (offer.ean !== barcode) continue;
    } else {
      const text = ` ${normalize(`${offer.name} ${offer.brand}`)}`;
      const matches = words.every((w) =>
        text.includes(` ${w.length > 3 ? w.replace(/s$/, '') : w}`),
      );
      if (!matches) continue;
    }
    const name = normalize(offer.name);
    const block = type && offer.type === type ? 0 : name.startsWith(singular) ? 1 : 2;
    hits.push({
      offer,
      block,
      stale: isStale(offer, now),
      unit: unitPrice(offer.price, offer.quantity) ?? Number.POSITIVE_INFINITY,
    });
  }
  return hits
    .sort(
      (a, b) =>
        a.block - b.block ||
        Number(a.stale) - Number(b.stale) ||
        (a.unit === b.unit ? a.offer.price - b.offer.price : a.unit - b.unit),
    )
    .map((h) => h.offer);
}

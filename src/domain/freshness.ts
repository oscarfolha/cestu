import type { Offer, PriceSource } from './types';

const HOUR = 3_600_000;
/** How long a price can be used in a ranking. */
export const MAX_AGE_HOURS: Record<PriceSource, number> = {
  site: 48,
  manual: 30 * 24,
  openprices: 30 * 24,
};

export function isStale(offer: Pick<Offer, 'observedAt' | 'source'>, now: number): boolean {
  const seen = Date.parse(offer.observedAt);
  return !Number.isFinite(seen) || now - seen > MAX_AGE_HOURS[offer.source] * HOUR;
}

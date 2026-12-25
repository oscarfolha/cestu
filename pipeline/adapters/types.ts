import type { ChainId, Offer } from '../../src/domain/types';

/** What a product page says. The collector adds chain, id, type, group and date. */
export type RawOffer = Pick<Offer, 'name' | 'brand' | 'price' | 'quantity'> &
  Partial<Pick<Offer, 'ean' | 'oldPrice' | 'promo'>> & { sku: string };

/** One supermarket site. See `.claude/skills/add-chain/SKILL.md`. */
export interface Adapter {
  chain: ChainId;
  origin: string;
  /** Sitemaps that list product pages. */
  sitemaps: string[];
  /** Is this URL a grocery product page? */
  isProduct: (url: string) => boolean;
  /** Returns null when the page has no price (sold out, seasonal, removed). */
  parse: (html: string, url: string) => RawOffer | null;
}

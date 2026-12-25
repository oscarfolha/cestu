export const CHAIN_IDS = [
  'pingodoce',
  'auchan',
  'lidl',
  'aldi',
  'continente',
  'mercadona',
] as const;
export type ChainId = (typeof CHAIN_IDS)[number];

/** Base units: weights in kg, volumes in l, everything else by unit. */
export type Unit = 'kg' | 'l' | 'un';

export interface Quantity {
  amount: number;
  unit: Unit;
}

/** Where a price comes from. Decides how long it stays fresh. */
export type PriceSource = 'site' | 'openprices' | 'manual';

/** One product at one chain, with its latest known price. */
export interface Offer {
  id: string;
  chain: ChainId;
  name: string;
  brand: string;
  ean?: string;
  quantity?: Quantity;
  /** Pack price in euros. */
  price: number;
  /** Price before the promotion, when the site shows one. */
  oldPrice?: number;
  promo?: boolean;
  url?: string;
  /** Product type id (see productTypes.ts), when recognised. */
  type?: string;
  /** Same value = same product at different chains. */
  group: string;
  /** ISO timestamp of when the price was seen. */
  observedAt: string;
  source: PriceSource;
}

export interface ChainStatus {
  status: 'ok' | 'failed' | 'manual';
  observedAt: string | null;
  count: number;
}

export interface Catalog {
  version: 1;
  generatedAt: string;
  chains: Record<ChainId, ChainStatus>;
  offers: Offer[];
}

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface Store extends GeoPoint {
  id: string;
  chain: ChainId;
  name: string;
  address?: string;
}

/** `exact` = this product only. `any` = any brand of a product type. */
export type CartLine =
  | { id: string; kind: 'exact'; group: string; label: string; count: number }
  | { id: string; kind: 'any'; type: string; count: number };

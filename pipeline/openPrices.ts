import type { ChainId, Offer } from '../src/domain/types';
import { classify } from '../src/domain/productTypes';
import { validEan } from './adapters/jsonld';
import { get } from './http';

/**
 * Open Prices (Open Food Facts, ODbL licence): prices people photographed in
 * real stores. Few in Portugal so far, but it is the only open source for
 * Continente and Mercadona.
 */
const API = 'https://prices.openfoodfacts.org/api/v1';
const MAX_AGE_DAYS = 30;
const MAX_LOCATIONS = 40;

interface Page<T> {
  items: T[];
}
interface Location {
  id: number;
  osm_brand: string | null;
  osm_name: string | null;
}
export interface OpenPrice {
  id: number;
  price: number;
  currency: string;
  date: string;
  price_is_discounted?: boolean;
  price_per?: string | null;
  product: {
    code: string;
    product_name: string | null;
    brands: string | null;
    product_quantity: number | null;
    product_quantity_unit: string | null;
  } | null;
}

export function toOffer(p: OpenPrice, chain: ChainId): Omit<Offer, 'group'> | null {
  const ean = validEan(p.product?.code);
  const name = p.product?.product_name;
  if (!ean || !name || p.currency !== 'EUR' || !(p.price > 0) || p.price_per === 'KILOGRAM')
    return null;
  const brand = p.product?.brands?.split(',')[0].trim() ?? '';
  const amount = p.product?.product_quantity;
  const unit = p.product?.product_quantity_unit;
  return {
    id: `${chain}:op-${ean}`,
    chain,
    name,
    brand,
    ean,
    price: p.price,
    promo: p.price_is_discounted === true,
    quantity:
      amount && (unit === 'g' || unit === 'ml')
        ? { amount: amount / 1000, unit: unit === 'g' ? 'kg' : 'l' }
        : undefined,
    type: classify(name, brand),
    observedAt: `${p.date}T12:00:00.000Z`,
    source: 'openprices',
  };
}

export async function collectOpenPrices(now: Date): Promise<Omit<Offer, 'group'>[]> {
  const since = new Date(now.getTime() - MAX_AGE_DAYS * 86_400_000).toISOString().slice(0, 10);
  const locations: Page<Location> = JSON.parse(
    await get(`${API}/locations?osm_address_country_code=PT&size=100&order_by=-price_count`),
  );
  const latest = new Map<string, Omit<Offer, 'group'>>();
  const wanted = locations.items.flatMap((l) => {
    const name = `${l.osm_brand ?? ''} ${l.osm_name ?? ''}`.toLowerCase();
    const chain = (['continente', 'mercadona'] as const).find((c) => name.includes(c));
    return chain ? [{ id: l.id, chain }] : [];
  });
  for (const { id, chain } of wanted.slice(0, MAX_LOCATIONS)) {
    const page: Page<OpenPrice> = JSON.parse(
      await get(`${API}/prices?location_id=${id}&date__gte=${since}&size=100&order_by=-date`),
    );
    for (const p of page.items) {
      const offer = toOffer(p, chain);
      const known = offer && latest.get(offer.id);
      if (offer && (!known || known.observedAt < offer.observedAt)) latest.set(offer.id, offer);
    }
  }
  return [...latest.values()];
}

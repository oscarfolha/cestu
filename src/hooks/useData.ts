import { useMemo } from 'react';

import places from '../../assets/data/places.json';
import stores from '../../assets/data/stores.json';
import { compareBasket, type Comparison } from '@/domain/basket';
import { storesByDistance } from '@/domain/geo';
import { CHAIN_IDS, type ChainId, type GeoPoint, type Offer, type Store } from '@/domain/types';
import { useCart } from '@/stores/cart';
import { useCatalog } from '@/stores/catalog';
import { useManualPrices } from '@/stores/manualPrices';
import { useSettings } from '@/stores/settings';

import { useNow } from './useNow';

export const STORES = stores as Store[];
export const PLACES = places as (GeoPoint & { name: string })[];

/** Collected prices plus the ones the user typed in. */
export function useOffers(): Offer[] {
  const collected = useCatalog((s) => s.catalog.offers);
  const manual = useManualPrices((s) => s.offers);
  return useMemo(() => [...manual, ...collected], [manual, collected]);
}

/** Nearest store of every chain to the user's place. */
export function useNearest(): Partial<Record<ChainId, Store>> {
  const place = useSettings((s) => s.place);
  return useMemo(() => {
    if (!place) return {};
    return Object.fromEntries(CHAIN_IDS.map((c) => [c, storesByDistance(STORES, place, c)[0]]));
  }, [place]);
}

export function useComparison(allowStale: boolean): Comparison {
  const offers = useOffers();
  const lines = useCart((s) => s.lines);
  const location = useSettings((s) => s.place);
  const costPerKm = useSettings((s) => s.costPerKm);
  const nearest = useNearest();
  const now = useNow();
  return useMemo(
    () => compareBasket(lines, offers, { now, allowStale, location, costPerKm, nearest }),
    [lines, offers, now, allowStale, location, costPerKm, nearest],
  );
}

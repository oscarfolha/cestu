import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { classify } from '@/domain/productTypes';
import { normalize } from '@/domain/text';
import type { ChainId, Offer, Quantity } from '@/domain/types';

export interface ManualPrice {
  chain: ChainId;
  name: string;
  brand: string;
  quantity: Quantity;
  price: number;
  /** Set when the price is for a product already in the list. */
  group?: string;
  ean?: string;
}

interface ManualPrices {
  offers: Offer[];
  register: (entry: ManualPrice, now?: Date) => void;
  clear: () => void;
}

export function manualOffer(entry: ManualPrice, now: Date): Offer {
  const { chain, name, brand, quantity, price, ean } = entry;
  const key = normalize(`${brand} ${name} ${quantity.amount} ${quantity.unit}`).replace(/ /g, '-');
  const group = entry.group ?? (ean ? `ean:${ean}` : `manual:${key}`);
  return {
    id: `${chain}:manual:${group}`,
    chain,
    name,
    brand,
    quantity,
    price,
    ean,
    group,
    type: classify(name, brand),
    observedAt: now.toISOString(),
    source: 'manual',
  };
}

export const useManualPrices = create<ManualPrices>()(
  persist(
    (set) => ({
      offers: [],
      register: (entry, now = new Date()) =>
        set((s) => {
          const offer = manualOffer(entry, now);
          return { offers: [...s.offers.filter((o) => o.id !== offer.id), offer] };
        }),
      clear: () => set({ offers: [] }),
    }),
    {
      name: 'cestu-manual-prices',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ offers: s.offers }),
    },
  ),
);

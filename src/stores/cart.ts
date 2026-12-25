import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CartLine, Offer } from '@/domain/types';

interface Cart {
  lines: CartLine[];
  addExact: (offer: Pick<Offer, 'group' | 'name' | 'brand'>, count?: number) => void;
  addAny: (type: string, count?: number) => void;
  setCount: (id: string, count: number) => void;
  remove: (id: string) => void;
  /** Puts another product, or "any brand", in the place of a line. */
  replace: (id: string, by: Offer | { type: string }, count: number) => void;
  clear: () => void;
}

const MAX_COUNT = 99;
const exactLine = (o: Pick<Offer, 'group' | 'name' | 'brand'>, count: number): CartLine => ({
  id: `exact:${o.group}`,
  kind: 'exact',
  group: o.group,
  label: [o.name, o.brand].filter(Boolean).join(' · '),
  count,
});
const anyLine = (type: string, count: number): CartLine => ({
  id: `any:${type}`,
  kind: 'any',
  type,
  count,
});

/** Adds a line, or its count to the one already there. */
function merge(lines: CartLine[], line: CartLine): CartLine[] {
  if (!lines.some((l) => l.id === line.id)) return [...lines, line];
  return lines.map((l) =>
    l.id === line.id ? { ...l, count: Math.min(MAX_COUNT, l.count + line.count) } : l,
  );
}

export const useCart = create<Cart>()(
  persist(
    (set) => ({
      lines: [],
      addExact: (offer, count = 1) =>
        set((s) => ({ lines: merge(s.lines, exactLine(offer, count)) })),
      addAny: (type, count = 1) => set((s) => ({ lines: merge(s.lines, anyLine(type, count)) })),
      setCount: (id, count) =>
        set((s) => ({
          lines:
            count < 1
              ? s.lines.filter((l) => l.id !== id)
              : s.lines.map((l) => (l.id === id ? { ...l, count: Math.min(MAX_COUNT, count) } : l)),
        })),
      remove: (id) => set((s) => ({ lines: s.lines.filter((l) => l.id !== id) })),
      replace: (id, by, count) =>
        set((s) => ({
          lines: merge(
            s.lines.filter((l) => l.id !== id),
            'group' in by ? exactLine(by, count) : anyLine(by.type!, count),
          ),
        })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: 'cestu-cart',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);

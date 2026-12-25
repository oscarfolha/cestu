import type { Catalog, ChainId, Offer } from '@/domain/types';
import { CHAIN_IDS } from '@/domain/types';

export const NOW = Date.parse('2026-12-26T08:00:00.000Z');
export const RECENT = '2026-12-26T04:00:00.000Z';
export const OLD = '2026-12-01T04:00:00.000Z';

export function offer(values: Partial<Offer> & { chain: ChainId }): Offer {
  const id = values.id ?? `${values.chain}:${values.name ?? 'x'}`;
  return {
    id,
    name: 'Manteiga com Sal',
    brand: 'Marca',
    price: 2,
    quantity: { amount: 0.25, unit: 'kg' },
    type: 'butter',
    group: id,
    observedAt: RECENT,
    source: 'site',
    ...values,
  };
}

export function catalog(offers: Offer[], generatedAt = RECENT): Catalog {
  return {
    version: 1,
    generatedAt,
    chains: Object.fromEntries(
      CHAIN_IDS.map((c) => {
        const count = offers.filter((o) => o.chain === c).length;
        return [c, { status: 'ok', observedAt: generatedAt, count }];
      }),
    ) as Catalog['chains'],
    offers,
  };
}

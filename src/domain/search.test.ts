import { NOW, OLD, offer } from '@/test/factories';

import { searchOffers } from './search';

const offers = [
  offer({ chain: 'pingodoce', name: 'Manteiga com Sal', brand: 'Mimosa', price: 2.5 }),
  offer({
    chain: 'auchan',
    name: 'MANTEIGA AÇORES 500G',
    brand: 'Milhafre',
    price: 4,
    quantity: { amount: 0.5, unit: 'kg' },
    ean: '56010001',
  }),
  offer({
    chain: 'lidl',
    name: 'Bolacha de Manteiga',
    brand: 'Sondey',
    price: 0.5,
    type: undefined,
  }),
  offer({ chain: 'aldi', name: 'Manteiga antiga', price: 0.1, observedAt: OLD }),
];
const names = (q: string, chains?: never[]) =>
  searchOffers(offers, q, { now: NOW, chains }).map((o) => o.name);

describe('searchOffers', () => {
  it('all brands, cheapest per kg first, then old prices, then mentions', () => {
    expect(names('manteiga')).toEqual([
      'MANTEIGA AÇORES 500G',
      'Manteiga com Sal',
      'Manteiga antiga',
      'Bolacha de Manteiga',
    ]);
  });
  it('ignores accents, case and plural', () => {
    expect(names('MANTEIGAS acores')).toEqual(['MANTEIGA AÇORES 500G']);
  });
  it('finds by brand and by barcode', () => {
    expect(names('mimosa')).toEqual(['Manteiga com Sal']);
    expect(names('56010001')).toEqual(['MANTEIGA AÇORES 500G']);
  });
  it('filters by chain', () => {
    expect(searchOffers(offers, 'manteiga', { now: NOW, chains: ['lidl'] })).toHaveLength(1);
  });
  it('empty query, no results', () => {
    expect(names('  ')).toEqual([]);
  });
});

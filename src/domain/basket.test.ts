import { NOW, OLD, offer } from '@/test/factories';

import { compareBasket, priceLine, suggestSwaps } from './basket';
import type { CartLine, Offer, Store } from './types';

const butter: CartLine = { id: 'any:butter', kind: 'any', type: 'butter', count: 1 };
const milk: CartLine = { id: 'any:milk-semi', kind: 'any', type: 'milk-semi', count: 2 };
const milkOffer = (chain: Offer['chain'], price: number, amount = 1) =>
  offer({ chain, name: 'Leite', type: 'milk-semi', price, quantity: { amount, unit: 'l' } });
const run = (lines: CartLine[], offers: Offer[], extra = {}) =>
  compareBasket(lines, offers, { now: NOW, costPerKm: 0, ...extra });

describe('priceLine', () => {
  it('buys enough packs to cover the amount', () => {
    const small = offer({ chain: 'lidl', price: 1, quantity: { amount: 0.125, unit: 'kg' } });
    expect(priceLine(butter, [small])).toMatchObject({ packs: 2, cost: 2 });
  });
  it('picks the cheapest way, not the cheapest pack', () => {
    const small = offer({
      chain: 'lidl',
      name: 's',
      price: 1.2,
      quantity: { amount: 0.125, unit: 'kg' },
    });
    const normal = offer({ chain: 'lidl', name: 'n', price: 2 });
    expect(priceLine(butter, [small, normal])?.offer.name).toBe('n');
  });
  it('one 6-pack covers two litres', () => {
    expect(priceLine(milk, [milkOffer('aldi', 5, 6)])).toMatchObject({ packs: 1, cost: 5 });
  });
  it('does not round 4 x 0.25 up to 5 packs', () => {
    const line: CartLine = { ...butter, count: 4 };
    expect(priceLine(line, [offer({ chain: 'lidl' })])?.packs).toBe(4);
  });
  it('an exact line only accepts its own product', () => {
    const line: CartLine = { id: 'x', kind: 'exact', group: 'g', label: 'x', count: 3 };
    expect(priceLine(line, [offer({ chain: 'lidl' })])).toBeNull();
    expect(priceLine(line, [offer({ chain: 'lidl', group: 'g' })])).toMatchObject({ cost: 6 });
  });
});

describe('compareBasket', () => {
  it('ranks only chains that have everything', () => {
    const { ranked, incomplete } = run(
      [butter, milk],
      [
        offer({ chain: 'pingodoce', price: 2 }),
        milkOffer('pingodoce', 0.9),
        offer({ chain: 'auchan', price: 1.9 }),
        milkOffer('auchan', 0.8),
        offer({ chain: 'lidl', price: 0.5 }),
      ],
    );
    expect(ranked.map((p) => [p.chains[0], p.total])).toEqual([
      ['auchan', 3.5],
      ['pingodoce', 3.8],
    ]);
    expect(incomplete[0].chains).toEqual(['lidl']);
    expect(incomplete[0].missing).toEqual([milk]);
  });

  it('the trip can change the winner', () => {
    const store = (chain: Store['chain'], lat: number): Store => ({
      id: chain,
      chain,
      name: chain,
      lat,
      lon: -9,
    });
    const offers = [
      offer({ chain: 'pingodoce', price: 2.2 }),
      offer({ chain: 'auchan', price: 2 }),
    ];
    const nearest = { pingodoce: store('pingodoce', 38.701), auchan: store('auchan', 38.8) };
    const { ranked } = run([butter], offers, {
      costPerKm: 0.15,
      location: { lat: 38.7, lon: -9 },
      nearest,
    });
    expect(ranked[0].chains).toEqual(['pingodoce']);
    // 11.1 km x 1.3 x 2 x 0.15
    expect(ranked[1].travel).toBeCloseTo(4.34, 1);
  });

  it('suggests two stores only when that saves money', () => {
    const offers = [
      offer({ chain: 'pingodoce', price: 1 }),
      milkOffer('pingodoce', 3),
      offer({ chain: 'auchan', price: 3 }),
      milkOffer('auchan', 1),
    ];
    expect(run([butter, milk], offers).split).toMatchObject({
      chains: ['pingodoce', 'auchan'],
      total: 3,
    });
    const flat = offers.map((o) => ({ ...o, price: 1 }));
    expect(run([butter, milk], flat).split).toBeNull();
  });

  it('offers two stores when no single one has everything', () => {
    const { ranked, split } = run(
      [butter, milk],
      [offer({ chain: 'pingodoce' }), milkOffer('lidl', 1)],
    );
    expect(ranked).toEqual([]);
    expect(split?.chains).toEqual(['pingodoce', 'lidl']);
  });

  it('ignores old prices unless told otherwise', () => {
    const offers = [offer({ chain: 'pingodoce', observedAt: OLD })];
    expect(run([butter], offers).ranked).toEqual([]);
    expect(run([butter], offers, { allowStale: true }).ranked).toHaveLength(1);
  });

  it('keeps a typed price for 30 days', () => {
    const offers = [offer({ chain: 'mercadona', observedAt: OLD, source: 'manual' })];
    expect(run([butter], offers).ranked[0].chains).toEqual(['mercadona']);
  });

  it('empty basket', () => {
    expect(run([], [offer({ chain: 'lidl' })])).toEqual({
      ranked: [],
      split: null,
      incomplete: [],
    });
  });
});

describe('suggestSwaps', () => {
  const line: CartLine = { id: 'e', kind: 'exact', group: 'g', label: 'x', count: 1 };
  const brand = offer({ chain: 'auchan', group: 'g', price: 3 });
  const from = { line, offer: brand, packs: 1, cost: 3 };
  it('finds the biggest saving at the same chain', () => {
    const own = offer({ chain: 'auchan', name: 'própria', price: 1.8 });
    const other = offer({ chain: 'lidl', name: 'outra loja', price: 1 });
    expect(suggestSwaps([from], [brand, own, other])).toMatchObject([
      { to: { name: 'própria' }, saving: 1.2, packs: 1 },
    ]);
  });
  it('compares the same amount', () => {
    const half = offer({
      chain: 'auchan',
      name: 'meia',
      price: 1.6,
      quantity: { amount: 0.125, unit: 'kg' },
    });
    expect(suggestSwaps([from], [brand, half])).toEqual([]);
  });
});

import { offer } from '@/test/factories';

import { useCart } from './cart';
import { useManualPrices } from './manualPrices';

const cart = () => useCart.getState();

describe('cart', () => {
  beforeEach(() => cart().clear());

  it('adding twice raises the count', () => {
    cart().addAny('butter');
    cart().addAny('butter');
    expect(cart().lines).toEqual([{ id: 'any:butter', kind: 'any', type: 'butter', count: 2 }]);
  });
  it('count 0 removes the line', () => {
    cart().addExact(offer({ chain: 'lidl', group: 'g' }));
    cart().setCount('exact:g', 0);
    expect(cart().lines).toEqual([]);
  });
  it('replacing merges with a line that already exists', () => {
    cart().addAny('butter');
    cart().addExact(offer({ chain: 'lidl', group: 'g' }), 2);
    cart().replace('exact:g', { type: 'butter' }, 2);
    expect(cart().lines).toMatchObject([{ id: 'any:butter', count: 3 }]);
  });
  it('replacing with a product keeps the product', () => {
    cart().addAny('butter');
    cart().replace('any:butter', offer({ chain: 'lidl', group: 'n', name: 'Nova', brand: '' }), 1);
    expect(cart().lines).toMatchObject([{ kind: 'exact', group: 'n', label: 'Nova' }]);
  });
  it('remove', () => {
    cart().addAny('eggs');
    cart().remove('any:eggs');
    expect(cart().lines).toEqual([]);
  });
});

describe('typed prices', () => {
  beforeEach(() => useManualPrices.getState().clear());
  const entry = {
    chain: 'continente' as const,
    name: 'Manteiga com Sal',
    brand: 'Mimosa',
    quantity: { amount: 0.25, unit: 'kg' as const },
    price: 2.19,
  };
  it('recognises the product type', () => {
    useManualPrices.getState().register(entry);
    expect(useManualPrices.getState().offers).toMatchObject([
      { chain: 'continente', type: 'butter', source: 'manual', price: 2.19 },
    ]);
  });
  it('a new price for the same product replaces the old one', () => {
    useManualPrices.getState().register({ ...entry, group: 'ean:1' });
    useManualPrices.getState().register({ ...entry, group: 'ean:1', price: 1.99 });
    expect(useManualPrices.getState().offers.map((o) => o.price)).toEqual([1.99]);
  });
});

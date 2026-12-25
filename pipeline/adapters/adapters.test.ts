import { aldi } from './aldi';
import { auchan } from './auchan';
import { validEan } from './jsonld';
import { lidl } from './lidl';
import { pingodoce } from './pingodoce';

/** Minimal pages with the same structure as the real ones (checked 2026-12-25). */
const ld = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify({ '@type': 'Product', ...data })}</script>`;

describe('Pingo Doce', () => {
  const page = (sales: string, extra = '') => `
    ${ld({ name: 'Feijão Manteiga em Lata', sku: '44518', brand: { name: 'Pingo Doce' } })}
    <h1 class="product-unit-measure">0.26 Kg | 3,23 &euro;/Kg</h1>${extra}${sales}`;
  const sales = '<span class="sales"> <span class="value" content="0.84"></span></span>';
  it('reads price, brand and pack size', () => {
    expect(pingodoce.parse(page(sales), '')).toEqual({
      sku: '44518',
      name: 'Feijão Manteiga em Lata',
      brand: 'Pingo Doce',
      price: 0.84,
      quantity: { amount: 0.26, unit: 'kg' },
    });
  });
  it('reads the price before the promotion', () => {
    const old =
      '<span class="strike-through list"><span class="value" content="1.20"></span></span>';
    expect(pingodoce.parse(page(sales, old), '')).toMatchObject({ oldPrice: 1.2, promo: true });
  });
  it('sold by weight: the price is per kg, not for the average piece', () => {
    const banana = `
      ${ld({ name: 'Banana Importada', sku: '43218', brand: { name: 'Nossa Fruta' } })}
      <h1 class="product-unit-measure">0.2 Kg</h1>
      <span class="sales"><span class="value" content="1.19"></span> 1,19 &euro;/Kg </span>`;
    expect(pingodoce.parse(banana, '')).toMatchObject({
      price: 1.19,
      quantity: { amount: 1, unit: 'kg' },
    });
  });
  it('ignores the 0.01 placeholder price', () => {
    const placeholder = '<span class="sales"><span class="value" content="0.01"></span></span>';
    expect(pingodoce.parse(page(placeholder), '')).toBeNull();
  });
  it('no price, no offer', () => expect(pingodoce.parse(page(''), '')).toBeNull());
  it('picks grocery pages only', () => {
    const base = 'https://www.pingodoce.pt/home/produtos';
    expect(pingodoce.isProduct(`${base}/mercearia/conservas/feijao-44518.html`)).toBe(true);
    expect(pingodoce.isProduct(`${base}/livraria-e-papelaria/livro-1.html`)).toBe(false);
  });
});

describe('Auchan', () => {
  const page = (name: string, gtin: string) => `
    ${ld({ name, sku: '2803', gtin, brand: { name: 'BECEL' }, offers: { price: '3.99' } })}
    <span class="auc-measures--price-per-unit">8.87 &euro;/Kg</span>
    <span class="auc-price__promotion__label">Promo</span>`;
  it('reads price, barcode and promotion', () => {
    expect(auchan.parse(page('CREME BECEL 450G', '8710908908088'), '')).toEqual({
      sku: '2803',
      name: 'CREME BECEL 450G',
      brand: 'BECEL',
      ean: '8710908908088',
      price: 3.99,
      quantity: { amount: 0.45, unit: 'kg' },
      promo: true,
    });
  });
  it.each(['BANANA DEL MONTE KG', 'CEBOLA KG PRODUTO LOCAL'])('%s is priced per kg', (name) => {
    expect(auchan.parse(page(name, '').replace('/Kg', '/un'), '')?.quantity).toEqual({
      amount: 1,
      unit: 'kg',
    });
  });
  it('unit counts are whole numbers', () => {
    const eggs = page('OVOS CLASSE M MEIA DÚZIA', '').replace('8.87 &euro;/Kg', '0.66 &euro;/un');
    expect(auchan.parse(eggs, '')?.quantity).toEqual({ amount: 6, unit: 'un' });
  });
  it('works out the size from the price per kg', () => {
    expect(auchan.parse(page('CREME BECEL', ''), '')?.quantity).toEqual({
      amount: 0.45,
      unit: 'kg',
    });
  });
});

describe('Lidl', () => {
  const url = 'https://www.lidl.pt/p/milbona-manteiga-dos-acores/p11511964';
  const page = (category: string, pack: string) => `
    ${ld({ name: 'Manteiga dos Açores', brand: { name: 'MILBONA' } })}
    <script type="application/json" id="__NUXT_DATA__">${JSON.stringify([
      { data: 1 },
      { category: 2, eans: 3, price: 5 },
      category,
      [4],
      '20317652',
      { price: 6, oldPrice: 7, packaging: 8 },
      1.75,
      2.09,
      { text: 9 },
      pack,
    ])}</script>`;
  it('follows the indexes of the page state', () => {
    expect(lidl.parse(page('Food', 'Emb. 250 g'), url)).toEqual({
      sku: '11511964',
      name: 'Manteiga dos Açores',
      brand: 'MILBONA',
      ean: '20317652',
      price: 1.75,
      oldPrice: 2.09,
      promo: true,
      quantity: { amount: 0.25, unit: 'kg' },
    });
  });
  it('loose products are priced per kg', () => {
    expect(lidl.parse(page('Food', 'Preço por kg'), url)?.quantity).toEqual({
      amount: 1,
      unit: 'kg',
    });
  });
  it('skips what is not food', () => expect(lidl.parse(page('NonFood', ''), url)).toBeNull());
});

describe('Aldi', () => {
  const page = (product: object) =>
    `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: { apiData: JSON.stringify([['key', { res: { products: [product] } }]]) },
    })}</script>`;
  const milk = {
    objectID: '7017',
    name: 'Leite Meio-gordo',
    brandName: 'MIMOSA®',
    salesUnit: '8 l pack - 8 l',
    currentPrice: { priceValue: 6.89, basePrice: [{ basePriceValue: 0.86, basePriceScale: 'l' }] },
  };
  it('reads JSON inside JSON', () => {
    expect(aldi.parse(page(milk), '')).toEqual({
      sku: '7017',
      name: 'Leite Meio-gordo',
      brand: 'MIMOSA',
      price: 6.89,
      quantity: { amount: 8, unit: 'l' },
    });
  });
  it('works out the size from the base price', () => {
    expect(aldi.parse(page({ ...milk, salesUnit: 'pack' }), '')?.quantity).toEqual({
      amount: 8.012,
      unit: 'l',
    });
  });
  it('ignores a page without product', () => expect(aldi.parse('<html/>', '')).toBeNull());
});

test('validEan', () => {
  expect(validEan('8710908908088')).toBe('8710908908088');
  expect(validEan('8710908908089')).toBeUndefined();
  // In-store codes are not unique between shops.
  expect(validEan('2000000000008')).toBeUndefined();
  expect(validEan(undefined)).toBeUndefined();
});

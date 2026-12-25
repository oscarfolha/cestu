import { parseQuantity } from '../../src/domain/quantity';
import { decodeEntities } from '../http';
import { ldBrand, ldProduct } from './jsonld';
import type { Adapter } from './types';

const SKIP = /\/(livraria-e-papelaria|casa-e-eletrodomesticos|parafarmacia|take-away|promocoes)\//;

export const pingodoce: Adapter = {
  chain: 'pingodoce',
  origin: 'https://www.pingodoce.pt',
  sitemaps: [
    'https://www.pingodoce.pt/home/sitemap_0-product.xml',
    'https://www.pingodoce.pt/home/sitemap_1-product.xml',
  ],
  isProduct: (url) => /\/home\/produtos\/.+-\d+\.html$/.test(url) && !SKIP.test(url),
  parse(html) {
    const ld = ldProduct(html);
    const price = Number(/class="sales"[\s\S]{0,200}?content="([\d.]+)"/.exec(html)?.[1]);
    // Unpriced products are published at 0.01.
    if (!ld?.sku || !(price >= 0.05)) return null;
    // Sold by weight ("1,19 €/Kg"): the measure is only the average piece.
    const perKg = /class="sales"[\s\S]{0,200}?(?:&euro;|€)\s*\/\s*kg/i.test(html);
    // "0.26 Kg | 3,23 €/Kg": the first half is the (drained) pack size.
    const measure = decodeEntities(/product-unit-measure">([^<|]*)/.exec(html)?.[1] ?? '');
    const old = Number(/class="strike-through[\s\S]{0,200}?content="([\d.]+)"/.exec(html)?.[1]);
    return {
      sku: ld.sku,
      name: decodeEntities(ld.name),
      brand: decodeEntities(ldBrand(ld)),
      price,
      quantity: perKg ? { amount: 1, unit: 'kg' } : parseQuantity(measure),
      ...(old > price ? { oldPrice: old, promo: true } : {}),
    };
  },
};

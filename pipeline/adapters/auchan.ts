import { parseQuantity } from '../../src/domain/quantity';
import type { Quantity } from '../../src/domain/types';
import { decodeEntities } from '../http';
import { ldBrand, ldProduct, validEan } from './jsonld';
import type { Adapter } from './types';

const SECTIONS =
  /\/pt\/(alimentacao|produtos-frescos|bebidas-e-garrafeira|limpeza-e-cuidados-do-lar|biologicos-e-alternativas|congelados|beleza-e-higiene)\//;

/** "8.87 €/Kg" and the pack price give the pack size when the name has none. */
function fromUnitPrice(html: string, price: number): Quantity | undefined {
  const m = /auc-measures--price-per-unit">\s*([\d.,]+)\s*(?:&euro;|€)\s*\/\s*(kg|lt|l|un)\b/i.exec(
    html,
  );
  if (!m) return undefined;
  const perUnit = Number(m[1].replace(',', '.'));
  if (!(perUnit > 0)) return undefined;
  const unit = m[2].toLowerCase();
  // The price per unit is rounded: 3.99 / 0.66 is six eggs, not 6.045.
  const places = unit === 'un' ? 1 : 1000;
  const amount = Math.round((price / perUnit) * places) / places;
  if (!(amount > 0)) return undefined;
  return {
    amount,
    unit: unit === 'kg' ? 'kg' : unit === 'un' ? 'un' : 'l',
  };
}

/** "BANANA DEL MONTE KG": no number before KG, so the price is for one kg. */
const perKg = (name: string): Quantity | undefined =>
  /\bkg\b/i.test(name) ? { amount: 1, unit: 'kg' } : undefined;

export const auchan: Adapter = {
  chain: 'auchan',
  origin: 'https://www.auchan.pt',
  sitemaps: [
    'https://www.auchan.pt/sitemap_0-product.xml',
    'https://www.auchan.pt/sitemap_1-product.xml',
  ],
  isProduct: (url) => SECTIONS.test(url) && /\/\d+\.html$/.test(url),
  parse(html) {
    const ld = ldProduct(html);
    const offer = Array.isArray(ld?.offers) ? ld.offers[0] : ld?.offers;
    const price = Number(offer?.price);
    if (!ld?.sku || !(price > 0)) return null;
    const name = decodeEntities(ld.name);
    const old = Number(/class="strike-through[\s\S]{0,200}?content="([\d.]+)"/.exec(html)?.[1]);
    return {
      sku: ld.sku,
      name,
      brand: decodeEntities(ldBrand(ld)),
      ean: validEan(ld.gtin),
      price,
      quantity: parseQuantity(name) ?? perKg(name) ?? fromUnitPrice(html, price),
      promo: /auc-price__promotion__label/.test(html),
      ...(old > price ? { oldPrice: old } : {}),
    };
  },
};

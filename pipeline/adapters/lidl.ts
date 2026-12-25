import { parseQuantity } from '../../src/domain/quantity';
import { ldBrand, ldProduct, validEan } from './jsonld';
import type { Adapter } from './types';

interface LidlProduct {
  category?: string;
  eans?: string[];
  price?: {
    price?: number;
    oldPrice?: number;
    packaging?: { text?: string };
    basePrice?: { text?: string };
  };
}

/** Nuxt stores state as one flat array where numbers are indexes into it. */
function nuxtProduct(html: string): LidlProduct | null {
  const json = /<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (!json) return null;
  const flat: unknown[] = JSON.parse(json);
  const resolve = (i: number, depth: number): unknown => {
    const v = flat[i];
    if (v === null || typeof v !== 'object' || depth > 4) return v;
    if (Array.isArray(v)) return v.map((x) => (typeof x === 'number' ? resolve(x, depth + 1) : x));
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, typeof x === 'number' ? resolve(x, depth + 1) : x]),
    );
  };
  const index = flat.findIndex(
    (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && 'eans' in v && 'price' in v,
  );
  return index < 0 ? null : (resolve(index, 0) as LidlProduct);
}

export const lidl: Adapter = {
  chain: 'lidl',
  origin: 'https://www.lidl.pt',
  sitemaps: ['https://www.lidl.pt/p/export/PT/pt/product_sitemap.xml.gz'],
  isProduct: (url) => /\/p\/[^/]+\/p\d+$/.test(url),
  parse(html, url) {
    const ld = ldProduct(html);
    const product = nuxtProduct(html);
    const price = product?.price?.price;
    if (!ld || product?.category !== 'Food' || !price) return null;
    const old = product.price?.oldPrice;
    const pack = product.price?.packaging?.text ?? '';
    return {
      sku: /p(\d+)$/.exec(url)?.[1] ?? ld.sku ?? url,
      name: ld.name,
      brand: ldBrand(ld),
      ean: validEan(product.eans?.[0]),
      price,
      // Loose products say "Preço por kg" instead of a pack size.
      quantity:
        parseQuantity(pack) ?? (/\bkg\b/i.test(pack) ? { amount: 1, unit: 'kg' } : undefined),
      ...(old && old > price ? { oldPrice: old, promo: true } : {}),
    };
  },
};

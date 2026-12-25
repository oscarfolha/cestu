import { parseQuantity } from '../../src/domain/quantity';
import type { Quantity } from '../../src/domain/types';
import type { Adapter } from './types';

interface AldiProduct {
  objectID: string;
  name: string;
  brandName?: string;
  salesUnit?: string;
  currentPrice: {
    priceValue: number;
    strikePriceValue?: number;
    basePrice?: { basePriceValue: number; basePriceScale: string }[];
  };
}

/** The product sits inside JSON that is itself a string inside the page's JSON. */
function findProduct(value: unknown): AldiProduct | null {
  if (typeof value === 'string') {
    if (!/^\s*[[{]/.test(value)) return null;
    try {
      return findProduct(JSON.parse(value));
    } catch {
      return null;
    }
  }
  if (value === null || typeof value !== 'object') return null;
  if ('currentPrice' in value && 'objectID' in value) return value as AldiProduct;
  for (const child of Object.values(value)) {
    const found = findProduct(child);
    if (found) return found;
  }
  return null;
}

function quantityOf(p: AldiProduct): Quantity | undefined {
  const base = p.currentPrice.basePrice?.[0];
  const unit = base?.basePriceScale.toLowerCase();
  // "8 l pack - 8 l": the part after the dash is the total.
  const parsed = parseQuantity(p.salesUnit?.split(' - ').pop() ?? '');
  if (parsed) return parsed;
  if (!base || !(base.basePriceValue > 0) || (unit !== 'kg' && unit !== 'l')) return undefined;
  return {
    amount: Math.round((p.currentPrice.priceValue / base.basePriceValue) * 1000) / 1000,
    unit,
  };
}

export const aldi: Adapter = {
  chain: 'aldi',
  origin: 'https://www.aldi.pt',
  sitemaps: ['https://www.aldi.pt/sitemaps/.aldi-nord-sitemap-products.xml'],
  isProduct: (url) => /\/produto-detalhe\/.+-\d+\.html$/.test(url),
  parse(html) {
    const json = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
    const product = json ? findProduct(json) : null;
    if (!product || !(product.currentPrice.priceValue > 0)) return null;
    const { priceValue: price, strikePriceValue: old } = product.currentPrice;
    return {
      sku: product.objectID,
      name: product.name,
      brand: (product.brandName ?? '').replace(/[®™]/g, ''),
      price,
      quantity: quantityOf(product),
      ...(old && old > price ? { oldPrice: old, promo: true } : {}),
    };
  },
};

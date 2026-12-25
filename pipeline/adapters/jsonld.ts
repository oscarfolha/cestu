export interface LdProduct {
  name: string;
  sku?: string;
  gtin?: string;
  gtin13?: string | string[];
  description?: string;
  brand?: { name?: string } | string;
  offers?: { price?: string | number } | { price?: string | number }[];
}

/** First schema.org Product in the page. */
export function ldProduct(html: string): LdProduct | null {
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(m[1]);
      for (const node of Array.isArray(data) ? data : [data]) {
        if (node?.['@type'] === 'Product') return node;
      }
    } catch {
      // Broken block: another one may still be fine.
    }
  }
  return null;
}

export const ldBrand = (p: LdProduct): string =>
  (typeof p.brand === 'string' ? p.brand : p.brand?.name) ?? '';

/** Valid EAN-8/12/13/14, or undefined. Shops also use internal codes here. */
export function validEan(code: unknown): string | undefined {
  const s = String(code ?? '');
  if (!/^(\d{8}|\d{12,14})$/.test(s)) return undefined;
  // Prefix 2 is reserved for in-store codes: the same number means different products.
  if (s.length === 13 && s.startsWith('2')) return undefined;
  const digits = [...s].map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check ? s : undefined;
}

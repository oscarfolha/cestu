import { isOwnBrand } from './chains';
import { normalize, withoutBrand } from './text';
import type { Offer } from './types';

/** Words that change which product it is. Both names must have the same ones. */
const VARIANTS = new Set(
  (
    'sem com sal gordo meio magro light zero integral lactose bio gluten acucar descafeinado ' +
    'morango chocolate baunilha limao laranja banana coco natural liquido tinto branco rose ' +
    'extra virgem carolino agulha basmati picante fumado fatias inteiro ralado po capsulas ' +
    'proteina magnesio calcio kids junior original classico soft forte intenso ' +
    'posta compacto torradas vital'
  ).split(' '),
);
const NOISE = new Set(
  'de da do das dos e em para o a os as pack emb embalagem un uht garrafa lata pacote'.split(' '),
);
/** Shop shorthand: "c/sal", "s/ lactose", "m/gordo". */
const SHORT: Record<string, string> = {
  c: 'com',
  s: 'sem',
  m: 'meio',
  mg: 'meio',
  choc: 'chocolate',
};
const MIN_SIMILARITY = 0.6;

interface Features {
  words: Set<string>;
  variants: string;
}

function features(offer: Pick<Offer, 'name' | 'brand'>): Features {
  const text = withoutBrand(normalize(offer.name), normalize(offer.brand))
    // Pack sizes are compared through `quantity`.
    .replace(/\b\d+( ?x ?\d+)*( \d+)? ?(kg|g|gr|l|lt|ml|cl|dl|un|und|uni|unid)?\b/g, ' ');
  const words = new Set(
    text
      .split(' ')
      .map((w) => SHORT[w] ?? w)
      .filter((w) => w && !NOISE.has(w)),
  );
  const variants = [...words]
    .filter((w) => VARIANTS.has(w))
    .sort()
    .join(' ');
  return { words, variants };
}

function similarity(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared += 1;
  const total = a.size + b.size - shared;
  return total === 0 ? 0 : shared / total;
}

/**
 * Same product at two chains, judged without a barcode. Strict on purpose: a
 * missed match shows two rows, a wrong one compares different products.
 */
export function isSameProduct(a: Offer, b: Offer): boolean {
  if (a.chain === b.chain) return false;
  if (a.ean && b.ean) return a.ean === b.ean;
  const brand = normalize(a.brand);
  if (!brand || brand !== normalize(b.brand) || isOwnBrand(brand)) return false;
  const [qa, qb] = [a.quantity, b.quantity];
  if (!qa || !qb || qa.unit !== qb.unit) return false;
  if (Math.abs(qa.amount - qb.amount) > qa.amount * 0.01) return false;
  const [fa, fb] = [features(a), features(b)];
  return fa.variants === fb.variants && similarity(fa.words, fb.words) >= MIN_SIMILARITY;
}

/**
 * Gives every offer a `group`. Barcodes first; then, for each remaining offer,
 * the one candidate it matches per chain. Two possible matches at the same
 * chain are ambiguous, so none is used.
 */
export function assignGroups(offers: readonly Omit<Offer, 'group'>[]): Offer[] {
  const result: Offer[] = offers.map((o) => ({ ...o, group: o.ean ? `ean:${o.ean}` : o.id }));
  const byBrand = new Map<string, Offer[]>();
  for (const o of result) {
    const brand = normalize(o.brand);
    if (!brand || isOwnBrand(brand)) continue;
    byBrand.set(brand, [...(byBrand.get(brand) ?? []), o]);
  }
  for (const candidates of byBrand.values()) {
    for (const offer of candidates) {
      if (offer.ean) continue;
      const matches = candidates.filter((c) => c.ean && isSameProduct(offer, c));
      const groups = new Set(matches.map((m) => m.group));
      if (groups.size !== 1) continue;
      const [group] = groups;
      const taken = candidates.some(
        (c) => c !== offer && c.chain === offer.chain && c.group === group,
      );
      if (!taken) offer.group = group;
    }
  }
  return result;
}

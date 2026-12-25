import { isStale } from './freshness';
import { tripKm } from './geo';
import { productType } from './productTypes';
import {
  CHAIN_IDS,
  type CartLine,
  type ChainId,
  type GeoPoint,
  type Offer,
  type Store,
} from './types';

export interface PricedLine {
  line: CartLine;
  offer: Offer;
  packs: number;
  cost: number;
}

export interface Plan {
  chains: ChainId[];
  items: (PricedLine & { chain: ChainId })[];
  missing: CartLine[];
  products: number;
  /** null when the user's location, or a store near it, is unknown. */
  travel: number | null;
  total: number;
  stores: Store[];
}

export interface Comparison {
  /** Chains that have everything, cheapest first (trip included). */
  ranked: Plan[];
  /** Best two-store plan, only when it beats the best single store. */
  split: Plan | null;
  /** Chains with something missing. Not comparable. */
  incomplete: Plan[];
}

export interface CompareOptions {
  now: number;
  /** Use prices that are too old. Off unless the user asks for it. */
  allowStale?: boolean;
  location?: GeoPoint | null;
  costPerKm: number;
  /** Nearest store of each chain. */
  nearest?: Partial<Record<ChainId, Store>>;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Cheapest way to buy one cart line from the given offers. */
export function priceLine(line: CartLine, offers: readonly Offer[]): PricedLine | null {
  let best: PricedLine | null = null;
  for (const offer of offers) {
    let packs: number;
    if (line.kind === 'exact') {
      if (offer.group !== line.group) continue;
      packs = line.count;
    } else {
      if (offer.type !== line.type) continue;
      const reference = productType(line.type)?.reference;
      if (!reference || offer.quantity?.unit !== reference.unit) continue;
      // 1e-9: 4 x 0.25 must not become 5 packs through rounding.
      packs = Math.ceil((reference.amount * line.count) / offer.quantity.amount - 1e-9);
    }
    const cost = cents(packs * offer.price);
    if (!best || cost < best.cost) best = { line, offer, packs, cost };
  }
  return best;
}

export function compareBasket(
  lines: readonly CartLine[],
  offers: readonly Offer[],
  options: CompareOptions,
): Comparison {
  const usable = offers.filter((o) => options.allowStale || !isStale(o, options.now));
  const priced = new Map<ChainId, (PricedLine | null)[]>();
  for (const chain of CHAIN_IDS) {
    const own = usable.filter((o) => o.chain === chain);
    priced.set(
      chain,
      lines.map((line) => priceLine(line, own)),
    );
  }

  const plan = (chains: ChainId[]): Plan => {
    const items: Plan['items'] = [];
    const missing: CartLine[] = [];
    lines.forEach((line, i) => {
      let best: Plan['items'][number] | null = null;
      for (const chain of chains) {
        const p = priced.get(chain)![i];
        if (p && (!best || p.cost < best.cost)) best = { ...p, chain };
      }
      if (best) items.push(best);
      else missing.push(line);
    });
    const stores = chains.map((c) => options.nearest?.[c]).filter((s) => s !== undefined);
    const travel =
      options.location && stores.length === chains.length
        ? cents(tripKm(options.location, stores) * options.costPerKm)
        : null;
    const products = cents(items.reduce((sum, i) => sum + i.cost, 0));
    return {
      chains,
      items,
      missing,
      products,
      travel,
      total: cents(products + (travel ?? 0)),
      stores,
    };
  };

  if (lines.length === 0) return { ranked: [], split: null, incomplete: [] };

  const singles = CHAIN_IDS.map((c) => plan([c]));
  // A known trip cost beats an unknown one: the totals are not comparable.
  const byTotal = (a: Plan, b: Plan) =>
    Number(a.travel === null) - Number(b.travel === null) || a.total - b.total;
  const ranked = singles.filter((p) => p.missing.length === 0).sort(byTotal);
  const incomplete = singles
    .filter((p) => p.missing.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length || a.total - b.total);

  let split: Plan | null = null;
  CHAIN_IDS.forEach((a, i) => {
    for (const b of CHAIN_IDS.slice(i + 1)) {
      const p = plan([a, b]);
      // Both stores must be worth the stop.
      if (p.missing.length > 0 || new Set(p.items.map((x) => x.chain)).size < 2) continue;
      if (!split || byTotal(p, split) < 0) split = p;
    }
  });
  const best = ranked[0];
  if (split && best && byTotal(split, best) >= 0) split = null;
  return { ranked, split, incomplete };
}

export interface Swap {
  line: Extract<CartLine, { kind: 'exact' }>;
  from: PricedLine;
  to: Offer;
  packs: number;
  saving: number;
}

/**
 * Cheaper equivalents at the same chain for lines tied to one product: same
 * product type, at least the same amount. Suggestions only; the user decides.
 */
export function suggestSwaps(items: readonly PricedLine[], offers: readonly Offer[]): Swap[] {
  const swaps: Swap[] = [];
  for (const from of items) {
    const { line, offer } = from;
    if (line.kind !== 'exact' || !offer.type || !offer.quantity) continue;
    const need = offer.quantity.amount * from.packs;
    let best: Swap | null = null;
    for (const to of offers) {
      if (to.chain !== offer.chain || to.type !== offer.type || to.group === offer.group) continue;
      if (to.quantity?.unit !== offer.quantity.unit) continue;
      const packs = Math.ceil(need / to.quantity.amount - 1e-9);
      const saving = cents(from.cost - packs * to.price);
      if (saving >= 0.05 && (!best || saving > best.saving))
        best = { line, from, to, packs, saving };
    }
    if (best) swaps.push(best);
  }
  return swaps.sort((a, b) => b.saving - a.saving);
}

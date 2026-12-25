import type { Quantity, Unit } from './types';

const UNITS: Record<string, { unit: Unit; factor: number }> = {
  kg: { unit: 'kg', factor: 1 },
  g: { unit: 'kg', factor: 0.001 },
  gr: { unit: 'kg', factor: 0.001 },
  l: { unit: 'l', factor: 1 },
  lt: { unit: 'l', factor: 1 },
  litro: { unit: 'l', factor: 1 },
  litros: { unit: 'l', factor: 1 },
  dl: { unit: 'l', factor: 0.1 },
  cl: { unit: 'l', factor: 0.01 },
  ml: { unit: 'l', factor: 0.001 },
  un: { unit: 'un', factor: 1 },
  und: { unit: 'un', factor: 1 },
  uni: { unit: 'un', factor: 1 },
  unid: { unit: 'un', factor: 1 },
  unidade: { unit: 'un', factor: 1 },
  unidades: { unit: 'un', factor: 1 },
  ovos: { unit: 'un', factor: 1 },
  stck: { unit: 'un', factor: 1 },
  // Rolls and washes: "16R", "18 Ro", "30D", "56 Dos". Aldi leaves some words in German.
  rolos: { unit: 'un', factor: 1 },
  ro: { unit: 'un', factor: 1 },
  r: { unit: 'un', factor: 1 },
  doses: { unit: 'un', factor: 1 },
  anwendung: { unit: 'un', factor: 1 },
  dose: { unit: 'un', factor: 1 },
  dos: { unit: 'un', factor: 1 },
  d: { unit: 'un', factor: 1 },
};

const UNIT = Object.keys(UNITS)
  .sort((a, b) => b.length - a.length)
  .join('|');
const NUM = '\\d+(?:[.,]\\d+)?';
const PACK = new RegExp(`(\\d+)\\s*x\\s*(${NUM})\\s*(${UNIT})\\b`, 'i');
const SINGLE = new RegExp(`(${NUM})\\s*(${UNIT})\\b`, 'gi');

/** Shop shorthand that would otherwise give the wrong number. */
const tidy = (text: string) =>
  text
    // "385(250)G": the drained weight counts.
    .replace(/[\d.,]+\s*\((\d+)\)\s*(?=(?:g|gr|ml)\b)/gi, '$1 ')
    // "36=72R": 36 real rolls, sold as if they were 72.
    .replace(/(\d+)\s*=\s*\d+/g, '$1')
    // "18+6 Rolos"
    .replace(/(\d+)\s*\+\s*(\d+)(?=\s*(?:rolos|r|doses|d|un)\b)/gi, (_, a, b) =>
      String(Number(a) + Number(b)),
    );

const toNumber = (s: string) => Number(s.replace(',', '.'));
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Reads a pack size from free text: "6x50g", "Pack 8 x 1 l", "Emb. 250 g".
 * Weight and volume win over unit counts ("12 un 600 g" is 0.6 kg).
 */
export function parseQuantity(raw: string): Quantity | undefined {
  const text = tidy(raw);
  const pack = PACK.exec(text);
  if (pack) {
    const u = UNITS[pack[3].toLowerCase()];
    const amount = round(Number(pack[1]) * toNumber(pack[2]) * u.factor);
    if (amount > 0) return { amount, unit: u.unit };
  }
  let count: Quantity | undefined;
  for (const m of text.matchAll(SINGLE)) {
    const u = UNITS[m[2].toLowerCase()];
    const amount = round(toNumber(m[1]) * u.factor);
    if (amount <= 0) continue;
    if (u.unit !== 'un') return { amount, unit: u.unit };
    count ??= { amount, unit: 'un' };
  }
  return count;
}

/** Price per kg, l or unit. */
export function unitPrice(price: number, quantity?: Quantity): number | undefined {
  return quantity && quantity.amount > 0 ? price / quantity.amount : undefined;
}

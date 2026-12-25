import { CHAIN_IDS, type Catalog } from '@/domain/types';

const TIMEOUT_MS = 20_000;

/** Checks the shape of a downloaded catalogue before it replaces a good one. */
export function parseCatalog(json: string): Catalog {
  const data = JSON.parse(json) as Partial<Catalog> | null;
  const valid =
    data?.version === 1 &&
    Array.isArray(data.offers) &&
    data.offers.length > 0 &&
    data.offers.every((o) => o.id && o.group && o.price > 0 && CHAIN_IDS.includes(o.chain)) &&
    CHAIN_IDS.every((c) => data.chains?.[c]);
  if (!valid) throw new Error('invalid price file');
  return data as Catalog;
}

export async function downloadCatalog(url: string, token: string | null): Promise<string> {
  // Never send the token over a connection others can read.
  if (token && !url.startsWith('https://')) throw new Error('the address must start with https://');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        accept: 'application/vnd.github.raw+json, application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

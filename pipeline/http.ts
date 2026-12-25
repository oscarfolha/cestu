import { gunzipSync } from 'node:zlib';

/** Generic client name: honest about being a bot, no personal details. */
const USER_AGENT = 'CestuPriceBot/0.1';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    url: string,
  ) {
    super(`HTTP ${status} for ${url}`);
  }
}

/** A site that answers this does not want us there. Stop; never work around it. */
export const isRefusal = (e: unknown) =>
  e instanceof HttpError && [401, 403, 429, 451].includes(e.status);

export async function get(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { 'user-agent': USER_AGENT, 'accept-language': 'pt-PT' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new HttpError(response.status, url);
  if (!url.endsWith('.gz')) return response.text();
  const bytes = Buffer.from(await response.arrayBuffer());
  return (bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes).toString('utf8');
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** `<loc>` values of a sitemap. */
export const sitemapUrls = (xml: string): string[] =>
  [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decodeEntities(m[1]));

const ENTITIES: Record<string, string> = {
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  nbsp: ' ',
  euro: '€',
};
export const decodeEntities = (s: string): string =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, dec, hex, name) =>
    dec
      ? String.fromCodePoint(Number(dec))
      : hex
        ? String.fromCodePoint(parseInt(hex, 16))
        : (ENTITIES[name.toLowerCase()] ?? all),
  );

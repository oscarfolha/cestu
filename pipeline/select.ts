import { classify } from '../src/domain/productTypes';

/** Product words of a URL: ".../manteiga-com-sal-milhafre-250g/123.html". */
export function slugWords(url: string): string {
  const parts = decodeURIComponent(new URL(url).pathname)
    .replace(/\.html$/, '')
    .split('/')
    .filter(Boolean);
  const last = parts.at(-1)!;
  const slug = /^p?\d+$/.test(last) ? parts.at(-2)! : last.replace(/-\d+$/, '');
  return slug.replace(/-+/g, ' ');
}

/**
 * Which pages to read tonight, within the budget:
 * 1. everyday staples that had a price before, so they stay fresh;
 * 2. pages that look like staples but never gave a price (often sold out);
 * 3. the rest, longest unseen first, so the whole range rotates.
 */
export function selectUrls(
  urls: readonly string[],
  lastSeen: ReadonlyMap<string, { observedAt: string; type?: string }>,
  budget: number,
): string[] {
  const unique = [...new Set(urls)];
  const known: string[] = [];
  const likely: string[] = [];
  const rest: string[] = [];
  for (const url of unique) {
    const seen = lastSeen.get(url);
    if (seen?.type) known.push(url);
    else if (!seen && classify(slugWords(url))) likely.push(url);
    else rest.push(url);
  }
  const age = (url: string) => lastSeen.get(url)?.observedAt ?? '';
  const oldestFirst = (a: string, b: string) => (age(a) < age(b) ? -1 : age(a) > age(b) ? 1 : 0);
  return [...known.sort(oldestFirst), ...likely, ...rest.sort(oldestFirst)].slice(0, budget);
}

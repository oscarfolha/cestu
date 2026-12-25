import { test as base, expect, type Page } from '@playwright/test';

import type { Catalog, ChainId, Offer } from '../src/domain/types';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const kg = (amount: number) => ({ amount, unit: 'kg' as const });
const l = (amount: number) => ({ amount, unit: 'l' as const });

const offer = (
  id: string,
  chain: ChainId,
  name: string,
  brand: string,
  price: number,
  values: Partial<Offer> = {},
): Offer => ({
  id,
  chain,
  name,
  brand,
  price,
  group: id,
  observedAt: hoursAgo(1),
  source: 'site',
  ...values,
});

const MIMOSA = {
  group: 'ean:5601049132995',
  ean: '5601049132995',
  type: 'butter',
  quantity: kg(0.25),
};
const OFFERS: Offer[] = [
  offer('pd1', 'pingodoce', 'Manteiga com Sal', 'Mimosa', 2.5, MIMOSA),
  offer('au1', 'auchan', 'Manteiga Mimosa com Sal', 'Mimosa', 2.7, MIMOSA),
  offer('pd2', 'pingodoce', 'Manteiga com Sal Pingo Doce', 'Pingo Doce', 1.9, {
    type: 'butter',
    quantity: kg(0.25),
  }),
  offer('li1', 'lidl', 'Manteiga dos Açores', 'Milbona', 1.75, {
    type: 'butter',
    quantity: kg(0.25),
    promo: true,
    oldPrice: 2.09,
  }),
  offer('al1', 'aldi', 'Manteiga antiga', 'Milsani', 1, {
    type: 'butter',
    quantity: kg(0.25),
    observedAt: hoursAgo(100),
  }),
  offer('pd3', 'pingodoce', 'Bolacha de Manteiga', 'Triunfo', 0.9, { quantity: kg(0.2) }),
  offer('pd4', 'pingodoce', 'Leite Meio Gordo', 'Pingo Doce', 0.85, {
    type: 'milk-semi',
    quantity: l(1),
  }),
  offer('au4', 'auchan', 'Leite Meio Gordo', 'Auchan', 0.8, { type: 'milk-semi', quantity: l(1) }),
];

const status = (state: 'ok' | 'failed' | 'manual', count = 0) => ({
  status: state,
  observedAt: state === 'manual' ? null : hoursAgo(1),
  count,
});

/** Prices every test sees. The real bundled ones are replaced because these are newer. */
export const catalog = (): Catalog => ({
  version: 1,
  generatedAt: new Date().toISOString(),
  chains: {
    pingodoce: status('ok', 4),
    auchan: status('ok', 2),
    lidl: status('ok', 1),
    aldi: status('failed', 1),
    continente: status('manual'),
    mercadona: status('manual'),
  },
  offers: OFFERS,
});

export const test = base.extend<{ app: Page }>({
  app: async ({ page, context }, provide) => {
    // No test talks to the internet.
    await context.route(/^https?:\/\/(?!localhost)/, (route) =>
      route.fulfill({ contentType: 'text/html', body: 'blocked in tests' }),
    );
    await page.route('**/test-catalog.json', (route) => route.fulfill({ json: catalog() }));
    const loaded = page.waitForResponse('**/test-catalog.json');
    await page.goto('/');
    await loaded;
    await expect(page.getByTestId('feed-status')).toContainText('hoje às');
    await provide(page);
  },
});

export const tab = (page: Page, name: string) => page.getByRole('tab', { name }).click();
export const search = (page: Page, text: string) => page.getByTestId('search-input').fill(text);
export { expect };

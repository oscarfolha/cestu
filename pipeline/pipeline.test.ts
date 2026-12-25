import { catalog, offer } from '@/test/factories';

import { decodeEntities, HttpError, isRefusal, sitemapUrls } from './http';
import { mergeCatalog, rejection, type ChainResult } from './merge';
import { collectOpenPrices, toOffer, type OpenPrice } from './openPrices';
import { parseRobots } from './robots';
import { selectUrls, slugWords } from './select';

describe('robots.txt', () => {
  const allowed = parseRobots(
    [
      'User-agent: Other',
      'Disallow: /',
      '',
      'User-agent: *',
      'Disallow: /pesquisa?q=*',
      'Disallow: /*prefn1*',
      'Disallow: /p/',
      'Allow: /p/ok$',
    ].join('\n'),
  );
  it.each([
    ['/pt/manteiga/1.html', true],
    ['/pesquisa?q=manteiga', false],
    ['/x?prefn1=a', false],
    ['/p/algo', false],
    ['/p/ok', true],
    ['/p/ok/mais', false],
  ])('%s: %s', (path, expected) => expect(allowed(`https://x.pt${path}`)).toBe(expected));
});

describe('selectUrls', () => {
  const url = (slug: string) => `https://x.pt/home/produtos/a/${slug}.html`;
  const urls = [url('caviar-1'), url('trufas-2'), url('manteiga-com-sal-3')];
  it('staples first, then the longest unseen', () => {
    const seen = new Map([[urls[0], { observedAt: '2026-12-25' }]]);
    expect(selectUrls(urls, seen, 3)).toEqual([urls[2], urls[1], urls[0]]);
    expect(selectUrls(urls, seen, 1)).toEqual([urls[2]]);
  });
  it('staples with a known price go before pages that never had one', () => {
    const [noPrice, priced] = [url('manteiga-sem-preco-9'), url('manteiga-com-sal-3')];
    const seen = new Map([[priced, { observedAt: '2026-12-25', type: 'butter' }]]);
    expect(selectUrls([noPrice, priced], seen, 1)).toEqual([priced]);
    expect(selectUrls([noPrice, priced], seen, 2)).toEqual([priced, noPrice]);
  });
  it('reads the words of each URL style', () => {
    expect(slugWords('https://x/pt/a/creme-becel-450g/2803.html')).toBe('creme becel 450g');
    expect(slugWords('https://x/p/milbona-manteiga/p115')).toBe('milbona manteiga');
    expect(slugWords(url('feijao-44518'))).toBe('feijao');
  });
});

describe('mergeCatalog', () => {
  const now = new Date('2026-12-26T04:00:00.000Z');
  const yesterday = '2026-12-25T04:00:00.000Z';
  const before = catalog(
    [offer({ chain: 'lidl', id: 'lidl:1', price: 2, observedAt: yesterday })],
    yesterday,
  );
  const result = (v: Partial<ChainResult>): ChainResult => ({
    chain: 'lidl',
    offers: [],
    attempted: 1,
    ...v,
  });

  it('uses the new price', () => {
    const { catalog: c } = mergeCatalog(
      before,
      [result({ offers: [offer({ chain: 'lidl', id: 'lidl:1', price: 1.5 })] })],
      [],
      now,
    );
    expect(c.offers).toMatchObject([{ id: 'lidl:1', price: 1.5 }]);
    expect(c.chains.lidl).toEqual({ status: 'ok', observedAt: now.toISOString(), count: 1 });
  });
  it('a failed chain keeps its prices and their date', () => {
    const { catalog: c, problems } = mergeCatalog(before, [result({ error: 'HTTP 403' })], [], now);
    expect(c.offers).toMatchObject([{ price: 2, observedAt: yesterday }]);
    expect(c.chains.lidl).toMatchObject({ status: 'failed', observedAt: yesterday });
    expect(problems).toContain('Lidl: HTTP 403');
  });
  it('forgets products not seen for 45 days', () => {
    const { catalog: c } = mergeCatalog(before, [], [], new Date('2027-03-01'));
    expect(c.offers).toEqual([]);
  });
  it('rejects a run with far fewer prices than the last one', () => {
    const last = catalog(
      Array.from({ length: 10 }, (_, i) => offer({ chain: 'lidl', id: `lidl:${i}` })),
    );
    const few = result({
      offers: [offer({ chain: 'lidl' }), offer({ chain: 'lidl' })],
      attempted: 3,
    });
    expect(rejection(few, last)).toBe('2 prices, last run had 10');
    expect(rejection(result({ attempted: 10, offers: [offer({ chain: 'lidl' })] }))).toMatch('10%');
  });
});

describe('Open Prices', () => {
  const price: OpenPrice = {
    id: 1,
    price: 2.19,
    currency: 'EUR',
    date: '2026-12-20',
    product: {
      code: '8710908908088',
      product_name: 'Manteiga com sal',
      brands: 'Mimosa,Lactogal',
      product_quantity: 250,
      product_quantity_unit: 'g',
    },
  };
  it('becomes an offer', () => {
    expect(toOffer(price, 'continente')).toMatchObject({
      chain: 'continente',
      brand: 'Mimosa',
      type: 'butter',
      quantity: { amount: 0.25, unit: 'kg' },
      source: 'openprices',
    });
  });
  it('skips other currencies and unknown products', () => {
    expect(toOffer({ ...price, currency: 'USD' }, 'continente')).toBeNull();
    expect(toOffer({ ...price, product: null }, 'continente')).toBeNull();
  });

  it('reads only Continente and Mercadona stores and keeps the newest price', async () => {
    const urls: string[] = [];
    const answer = (url: string) => {
      if (url.includes('/locations')) {
        return {
          items: [
            { id: 1, osm_brand: 'Continente', osm_name: null },
            { id: 2, osm_brand: null, osm_name: 'Mercadona Braga' },
            { id: 3, osm_brand: 'Lidl', osm_name: 'Lidl' },
          ],
        };
      }
      if (url.includes('location_id=2')) return { items: [] };
      return {
        items: [
          { ...price, price: 2.5, date: '2026-12-10' },
          { ...price, price: 2.3, date: '2026-12-20' },
          { ...price, price: 2.4, date: '2026-12-15' },
          { ...price, currency: 'USD' },
        ],
      };
    };
    const fetchMock = jest.spyOn(global, 'fetch').mockImplementation(async (url) => {
      urls.push(String(url));
      return { ok: true, text: async () => JSON.stringify(answer(String(url))) } as Response;
    });
    const offers = await collectOpenPrices(new Date('2026-12-25T04:00:00.000Z'));
    fetchMock.mockRestore();
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ chain: 'continente', price: 2.3 });
    expect(urls).toHaveLength(3);
    expect(urls[1]).toContain('date__gte=2026-11-25');
  });

  it('fails when the site refuses', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: false, status: 429 } as Response);
    await expect(collectOpenPrices(new Date())).rejects.toThrow('HTTP 429');
    fetchMock.mockRestore();
  });
});

test('http helpers', () => {
  expect(sitemapUrls('<loc>https://a/?x=1&amp;y=2</loc><loc> https://b </loc>')).toEqual([
    'https://a/?x=1&y=2',
    'https://b',
  ]);
  expect(decodeEntities('3 &euro; &#233; &#xe7; &foo;')).toBe('3 € é ç &foo;');
  expect(isRefusal(new HttpError(403, 'x'))).toBe(true);
  expect(isRefusal(new HttpError(500, 'x'))).toBe(false);
});

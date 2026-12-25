import { catalog, offer } from '@/test/factories';

import { downloadCatalog, parseCatalog } from './feed';

const good = catalog([offer({ chain: 'lidl' })]);

describe('parseCatalog', () => {
  it('accepts a good file', () => {
    expect(parseCatalog(JSON.stringify(good)).offers).toHaveLength(1);
  });
  it.each([
    ['not an object', null],
    ['no offers', { ...good, offers: [] }],
    ['another version', { ...good, version: 2 }],
    ['a price of zero', { ...good, offers: [{ ...good.offers[0], price: 0 }] }],
    ['an unknown chain', { ...good, offers: [{ ...good.offers[0], chain: 'x' }] }],
    ['no chain status', { ...good, chains: {} }],
  ])('rejects %s', (_label, data) => {
    expect(() => parseCatalog(JSON.stringify(data))).toThrow('invalid price file');
  });
});

describe('downloadCatalog', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue({ ok: true, text: async () => 'body' });
    globalThis.fetch = fetchMock as never;
  });
  it('sends the token only when there is one', async () => {
    await expect(downloadCatalog('https://x', 'secret')).resolves.toBe('body');
    expect(fetchMock.mock.calls[0][1].headers.authorization).toBe('Bearer secret');
    await downloadCatalog('https://x', null);
    expect(fetchMock.mock.calls[1][1].headers.authorization).toBeUndefined();
  });
  it('never sends the token without encryption', async () => {
    await expect(downloadCatalog('http://x', 'secret')).rejects.toThrow('https://');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('reports the HTTP status', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });
    await expect(downloadCatalog('https://x', null)).rejects.toThrow('HTTP 404');
  });
});

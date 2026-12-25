import { catalog, offer } from '@/test/factories';
import { readCache, writeCache } from '@/services/catalogCache';

import { useCatalog } from './catalog';

jest.mock('@/services/catalogCache');
jest.mock('@/services/feedToken', () => ({ readToken: async () => null }));

const at = (date: string) => catalog([offer({ chain: 'lidl' })], date);
const answer = (value: object | Error) => {
  globalThis.fetch = jest.fn(async () => {
    if (value instanceof Error) throw value;
    return { ok: true, text: async () => JSON.stringify(value) };
  }) as never;
};

beforeEach(() => {
  jest.clearAllMocks();
  useCatalog.setState({ catalog: at('2026-12-20T04:00:00.000Z'), loading: false, error: null });
});

it('newer prices replace the ones on the phone and are saved', async () => {
  answer(at('2026-12-26T04:00:00.000Z'));
  await expect(useCatalog.getState().refresh()).resolves.toBe(true);
  expect(useCatalog.getState().catalog.generatedAt).toBe('2026-12-26T04:00:00.000Z');
  expect(writeCache).toHaveBeenCalledTimes(1);
});

it('older prices never replace newer ones', async () => {
  answer(at('2026-12-01T04:00:00.000Z'));
  await useCatalog.getState().refresh();
  expect(useCatalog.getState().catalog.generatedAt).toBe('2026-12-20T04:00:00.000Z');
});

it('without network the app keeps its prices', async () => {
  answer(new Error('offline'));
  await expect(useCatalog.getState().refresh()).resolves.toBe(false);
  expect(useCatalog.getState()).toMatchObject({ error: 'offline', loading: false });
  expect(useCatalog.getState().catalog.offers).toHaveLength(1);
});

it('starts from the saved prices, and survives a damaged file', async () => {
  answer(new Error('offline'));
  jest.mocked(readCache).mockResolvedValue(JSON.stringify(at('2026-12-25T04:00:00.000Z')));
  await useCatalog.getState().boot();
  expect(useCatalog.getState().catalog.generatedAt).toBe('2026-12-25T04:00:00.000Z');

  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(readCache).mockResolvedValue('{broken');
  await useCatalog.getState().boot();
  expect(useCatalog.getState().catalog.offers).toHaveLength(1);
});

import { formatters } from './format';
import { LANGUAGES, LOCALES, translate } from './index';
import { pt } from './pt';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe.each(LOCALES)('language %s', (locale) => {
  const dictionary: Record<string, string> = LANGUAGES[locale].dictionary;
  it('has every key, filled in, with the same placeholders', () => {
    expect(Object.keys(dictionary).sort()).toEqual(Object.keys(pt).sort());
    for (const [key, text] of Object.entries(pt)) {
      expect(dictionary[key].trim()).not.toBe('');
      expect([key, placeholders(dictionary[key])]).toEqual([key, placeholders(text)]);
    }
  });
});

test('plurals and placeholders', () => {
  expect(translate('pt', 'search.results', { count: 1 })).toMatch(/^1 preço,/);
  expect(translate('en', 'search.results', { count: 3 })).toMatch(/^3 prices,/);
});

test('formats', () => {
  const f = formatters('pt');
  expect(f.money(1.5).replace(/\s/g, ' ')).toBe('1,50 €');
  expect(f.quantity({ amount: 0.25, unit: 'kg' })).toBe('250 g');
  expect(f.quantity({ amount: 1.5, unit: 'l' })).toBe('1,5 l');
  expect(f.quantity({ amount: 12, unit: 'un' })).toBe('12 un');
  const now = new Date(2026, 11, 26, 9);
  expect(f.when(new Date(2026, 11, 26, 8).toISOString(), now.getTime())).toBe('hoje às 08:00');
  expect(f.when(new Date(2026, 11, 20).toISOString(), now.getTime())).toMatch(/^a 20/);
});

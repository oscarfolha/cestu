import { useSettings } from '@/stores/settings';

import { DEFAULT_LOCALE, LANGUAGES, type Locale } from './locales';
import type { TranslationKey } from './pt';

export * from './locales';
export type { TranslationKey };

type Params = Record<string, string | number>;
type PluralBase<K> = K extends `${infer Base}_other` ? Base : never;
/** Keys as written, plus the base of `key_one` / `key_other` pairs. */
export type TextKey = TranslationKey | PluralBase<TranslationKey>;

/** Text for `key`. With a numeric `count`, `key_one` / `key_other` is used. */
export function translate(locale: Locale, key: TextKey, params: Params = {}): string {
  const dictionary: Record<string, string> = LANGUAGES[locale].dictionary;
  const fallback: Record<string, string> = LANGUAGES[DEFAULT_LOCALE].dictionary;
  const plural = `${key}_${params.count === 1 ? 'one' : 'other'}`;
  const resolved = plural in fallback ? plural : key;
  const template = dictionary[resolved] ?? fallback[resolved] ?? key;
  return template.replace(/\{(\w+)\}/g, (all, name: string) =>
    name in params ? String(params[name]) : all,
  );
}

export type TFunction = (key: TextKey, params?: Params) => string;

export function useT(): TFunction {
  const locale = useSettings((s) => s.locale);
  return (key, params) => translate(locale, key, params);
}

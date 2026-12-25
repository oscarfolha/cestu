import { en } from './en';
import { pt, type Dictionary } from './pt';

/**
 * Every language of the app. To add one: create `xx.ts` with all the keys of
 * `pt.ts` and add a line here. TypeScript and i18n.test.ts check the rest.
 */
export const LANGUAGES = {
  pt: { name: 'Português', intl: 'pt-PT', dictionary: pt as Dictionary },
  en: { name: 'English', intl: 'en-IE', dictionary: en },
} as const;

export type Locale = keyof typeof LANGUAGES;
export const LOCALES = Object.keys(LANGUAGES) as Locale[];
export const DEFAULT_LOCALE: Locale = 'pt';

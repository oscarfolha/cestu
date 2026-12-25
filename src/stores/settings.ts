import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { GeoPoint } from '@/domain/types';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/i18n/locales';

/** Where the nightly workflow leaves the prices. A private repo would need a read token. */
export const DEFAULT_FEED_URL =
  process.env.EXPO_PUBLIC_CATALOG_URL ??
  'https://api.github.com/repos/oscarfolha/cestu/contents/catalog.json?ref=catalog';

export interface UserPlace extends GeoPoint {
  /** null = the phone's own location. */
  name: string | null;
}

interface Settings {
  locale: Locale;
  costPerKm: number;
  feedUrl: string;
  /** Kept on the device only. */
  place: UserPlace | null;
  set: (values: Partial<Pick<Settings, 'locale' | 'costPerKm' | 'feedUrl' | 'place'>>) => void;
}

/** Phone language when we have it, else Portuguese. */
export function detectLocale(): Locale {
  const code = getLocales()[0]?.languageCode?.toLowerCase();
  return LOCALES.find((l) => l === code) ?? DEFAULT_LOCALE;
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      locale: detectLocale(),
      costPerKm: 0.15,
      feedUrl: DEFAULT_FEED_URL,
      place: null,
      set: (values) => set(values),
    }),
    { name: 'cestu-settings', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

import { create } from 'zustand';

import type { Catalog } from '@/domain/types';
import { readCache, writeCache } from '@/services/catalogCache';
import { reportError } from '@/services/crashReporter';
import { downloadCatalog, parseCatalog } from '@/services/feed';
import { readToken } from '@/services/feedToken';

import bundled from '../../assets/data/catalog.json';
import { useSettings } from './settings';

interface CatalogState {
  catalog: Catalog;
  loading: boolean;
  /** Why the last update failed, or null. */
  error: string | null;
  /** Newest prices on the phone first, then the network. */
  boot: () => Promise<void>;
  refresh: () => Promise<boolean>;
}

const newer = (a: Catalog, b: Catalog) => a.generatedAt > b.generatedAt;

export const useCatalog = create<CatalogState>()((set, get) => ({
  catalog: bundled as unknown as Catalog,
  loading: false,
  error: null,
  boot: async () => {
    try {
      const cached = await readCache();
      if (cached) {
        const catalog = parseCatalog(cached);
        if (newer(catalog, get().catalog)) set({ catalog });
      }
    } catch (error) {
      reportError({ source: 'cache', error });
    }
    await get().refresh();
  },
  refresh: async () => {
    if (get().loading) return false;
    set({ loading: true, error: null });
    try {
      const json = await downloadCatalog(useSettings.getState().feedUrl, await readToken());
      const catalog = parseCatalog(json);
      if (newer(catalog, get().catalog)) {
        set({ catalog });
        await writeCache(json);
      }
      set({ loading: false });
      return true;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      set({ loading: false, error: reason });
      return false;
    }
  },
}));

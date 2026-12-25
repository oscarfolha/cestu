/**
 * Rebuilds assets/data/stores.json and places.json from OpenStreetMap (ODbL).
 * By hand, a few times a year: npm run stores:build
 */
import { mkdirSync, writeFileSync } from 'node:fs';

import { CHAIN_IDS, type ChainId, type Store } from '../src/domain/types';
import { sleep } from './http';

const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
/** OSM relation 295480 = Portugal, islands included. */
const AREA = 'area(3600295480)->.pt;';
const PATTERN: Record<ChainId, RegExp> = {
  pingodoce: /^pingo doce/i,
  auchan: /auchan/i,
  lidl: /^lidl/i,
  aldi: /^aldi/i,
  continente: /^continente/i,
  mercadona: /^mercadona/i,
};

/** Funchal's area includes the Selvagens, 280 km south: its middle is in the sea. */
const CENTRES: Record<string, { lat: number; lon: number }> = {
  Funchal: { lat: 32.6497, lon: -16.9087 },
};

interface Element {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
}

async function overpass(query: string): Promise<Element[]> {
  for (let attempt = 0; attempt < 9; attempt += 1) {
    const response = await fetch(SERVERS[attempt % SERVERS.length], {
      method: 'POST',
      headers: { 'user-agent': 'CestuPriceBot/0.1' },
      body: new URLSearchParams({ data: `[out:json][timeout:90];${AREA}${query}` }),
      signal: AbortSignal.timeout(100_000),
    }).catch(() => null);
    if (response?.ok) return (await response.json()).elements;
    console.log(`Overpass busy (${response?.status ?? 'timeout'}), trying again`);
    await sleep(8000);
  }
  throw new Error('Overpass did not answer');
}

const point = (e: Element) => ({
  lat: Math.round((e.lat ?? e.center!.lat) * 1e5) / 1e5,
  lon: Math.round((e.lon ?? e.center!.lon) * 1e5) / 1e5,
});

async function main() {
  const shops = await overpass('nwr["shop"="supermarket"](area.pt);out center tags;');
  const stores = shops.flatMap((e): Store[] => {
    const label = e.tags.brand ?? e.tags.name ?? '';
    const chain = CHAIN_IDS.find(
      (c) => PATTERN[c].test(label) || PATTERN[c].test(e.tags.name ?? ''),
    );
    if (!chain) return [];
    const street = [e.tags['addr:street'], e.tags['addr:housenumber']].filter(Boolean).join(' ');
    const address = [street, e.tags['addr:city']].filter(Boolean).join(', ');
    return [
      {
        id: `${e.type[0]}${e.id}`,
        chain,
        name: e.tags.name ?? label,
        ...(address ? { address } : {}),
        ...point(e),
      },
    ];
  });
  const councils = await overpass(
    'rel["boundary"="administrative"]["admin_level"="7"](area.pt);out center tags;',
  );
  const places = councils
    .map((e) => ({ name: e.tags.name, ...(CENTRES[e.tags.name] ?? point(e)) }))
    // Lagoa and Calheta exist on the islands too.
    .map((p, _i, all) => {
      const twin = all.some((o) => o !== p && o.name === p.name);
      const region = p.lon < -20 ? 'Açores' : p.lon < -12 ? 'Madeira' : null;
      return twin && region ? { ...p, name: `${p.name} (${region})` } : p;
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  for (const c of CHAIN_IDS) console.log(c, stores.filter((s) => s.chain === c).length);
  console.log('places', places.length);
  if (stores.length < 1000 || places.length < 300) throw new Error('Too few results: not saved');
  mkdirSync('assets/data', { recursive: true });
  writeFileSync('assets/data/stores.json', JSON.stringify(stores));
  writeFileSync('assets/data/places.json', JSON.stringify(places));
}

void main();

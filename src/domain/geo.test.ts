import { distanceKm, googleMapsUrl, storesByDistance, tripKm, wazeUrl } from './geo';
import type { Store } from './types';

const lisbon = { lat: 38.7223, lon: -9.1393 };
const porto = { lat: 41.1579, lon: -8.6291 };

test('distance Lisbon to Porto is about 274 km in a straight line', () => {
  expect(distanceKm(lisbon, porto)).toBeGreaterThan(270);
  expect(distanceKm(lisbon, porto)).toBeLessThan(280);
});
test('a trip goes there and back', () => {
  expect(tripKm(lisbon, [porto])).toBeCloseTo(distanceKm(lisbon, porto) * 2 * 1.3);
  expect(tripKm(lisbon, [])).toBe(0);
});
test('nearest first, with chain filter', () => {
  const stores: Store[] = [
    { id: '1', chain: 'lidl', name: 'longe', ...porto },
    { id: '2', chain: 'aldi', name: 'perto', ...lisbon },
  ];
  expect(storesByDistance(stores, lisbon).map((s) => s.name)).toEqual(['perto', 'longe']);
  expect(storesByDistance(stores, lisbon, 'lidl').map((s) => s.name)).toEqual(['longe']);
});
test('map links', () => {
  expect(googleMapsUrl(lisbon)).toBe(
    'https://www.google.com/maps/dir/?api=1&destination=38.7223,-9.1393',
  );
  expect(wazeUrl(lisbon)).toBe('https://waze.com/ul?ll=38.7223,-9.1393&navigate=yes');
});

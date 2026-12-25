import type { ChainId, GeoPoint, Store } from './types';

/** Roads are longer than a straight line. Estimate only. */
export const ROAD_FACTOR = 1.3;

/** Straight-line distance in km. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface NearbyStore extends Store {
  km: number;
}

/** Stores by estimated road distance, nearest first. */
export function storesByDistance(
  stores: readonly Store[],
  from: GeoPoint,
  chain?: ChainId,
): NearbyStore[] {
  return stores
    .filter((s) => !chain || s.chain === chain)
    .map((s) => ({ ...s, km: distanceKm(from, s) * ROAD_FACTOR }))
    .sort((a, b) => a.km - b.km);
}

/** Round trip through the stops, in estimated road km. */
export function tripKm(from: GeoPoint, stops: readonly GeoPoint[]): number {
  const path = [from, ...stops, from];
  let km = 0;
  for (let i = 1; i < path.length; i += 1) km += distanceKm(path[i - 1], path[i]);
  return km * ROAD_FACTOR;
}

export const googleMapsUrl = ({ lat, lon }: GeoPoint) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
export const wazeUrl = ({ lat, lon }: GeoPoint) =>
  `https://waze.com/ul?ll=${lat},${lon}&navigate=yes`;

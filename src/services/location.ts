import * as Location from 'expo-location';

import type { GeoPoint } from '@/domain/types';

/** Asks once, while the app is open. null = the user said no. */
export async function currentLocation(): Promise<GeoPoint | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return { lat: coords.latitude, lon: coords.longitude };
}

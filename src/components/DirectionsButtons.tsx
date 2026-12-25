import { Linking, StyleSheet, View } from 'react-native';

import { googleMapsUrl, wazeUrl } from '@/domain/geo';
import type { GeoPoint } from '@/domain/types';
import { useT } from '@/i18n';
import { space } from '@/theme';

import { Button } from './ui';

/** Opens the app when it is installed, its website otherwise. */
export function DirectionsButtons({ to, testID }: { to: GeoPoint; testID: string }) {
  const t = useT();
  return (
    <View style={styles.row}>
      <Button
        size="sm"
        variant="secondary"
        icon="pin"
        label={t('stores.maps')}
        onPress={() => void Linking.openURL(googleMapsUrl(to))}
        testID={`${testID}-maps`}
      />
      <Button
        size="sm"
        variant="secondary"
        icon="pin"
        label={t('stores.waze')}
        onPress={() => void Linking.openURL(wazeUrl(to))}
        testID={`${testID}-waze`}
      />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.sm } });

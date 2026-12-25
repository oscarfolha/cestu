import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DirectionsButtons } from '@/components/DirectionsButtons';
import { Button, Card, Chip, Row, Screen, Text, TextField } from '@/components/ui';
import { CHAINS } from '@/domain/chains';
import { storesByDistance } from '@/domain/geo';
import { normalize } from '@/domain/text';
import { CHAIN_IDS, type ChainId } from '@/domain/types';
import { PLACES, STORES } from '@/hooks/useData';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { reportError } from '@/services/crashReporter';
import { currentLocation } from '@/services/location';
import { useSettings } from '@/stores/settings';
import { space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

const SHOWN = 25;

export default function StoresScreen() {
  const t = useT();
  const f = useFormat();
  const place = useSettings((s) => s.place);
  const set = useSettings((s) => s.set);
  const [chain, setChain] = useState<ChainId | undefined>();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  const stores = useMemo(
    () => (place ? storesByDistance(STORES, place, chain).slice(0, SHOWN) : []),
    [place, chain],
  );
  const q = normalize(query);
  const matches = q ? PLACES.filter((p) => normalize(p.name).startsWith(q)).slice(0, 5) : [];

  const locate = async () => {
    setBusy(true);
    try {
      const point = await currentLocation();
      setDenied(!point);
      if (point) set({ place: { ...point, name: null } });
    } catch (error) {
      reportError({ source: 'location', error });
      setDenied(true);
    } finally {
      setBusy(false);
    }
  };

  if (!place) {
    return (
      <Screen title={t('stores.title')} contentContainerStyle={styles.content}>
        <Button
          label={t('stores.locate')}
          icon="pin"
          loading={busy}
          onPress={() => void locate()}
          testID="stores-locate"
        />
        {denied ? (
          <Text tone="danger" testID="stores-denied">
            {t('stores.denied')}
          </Text>
        ) : null}
        <TextField
          label={t('stores.place')}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          testID="stores-place"
        />
        {matches.map((p) => (
          <Row
            key={p.name}
            icon="pin"
            title={p.name}
            onPress={() => {
              set({ place: p });
              setQuery('');
            }}
            testID={`place-${normalize(p.name).replace(/ /g, '-')}`}
          />
        ))}
        <Text variant="caption" tone="muted">
          {t('stores.privacy')}
        </Text>
      </Screen>
    );
  }

  return (
    <Screen title={t('stores.title')} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <Text tone="muted" style={styles.flex} testID="stores-near">
          {place.name ? t('stores.near', { place: place.name }) : t('stores.nearMe')}
        </Text>
        <Button
          size="sm"
          variant="secondary"
          label={t('stores.change')}
          onPress={() => set({ place: null })}
          testID="stores-change"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.row}>
          <Chip
            label={t('search.allChains')}
            selected={!chain}
            onPress={() => setChain(undefined)}
          />
          {CHAIN_IDS.map((id) => (
            <Chip
              key={id}
              label={CHAINS[id].name}
              selected={chain === id}
              onPress={() => setChain(id)}
              testID={`stores-chain-${id}`}
            />
          ))}
        </View>
      </ScrollView>
      {stores.map((store, i) => (
        <Card key={store.id} style={styles.card} testID={`store-${i}`}>
          <Text variant="headline">{store.name}</Text>
          <Text variant="caption" tone="muted">
            {[t('stores.away', { km: f.number(store.km, 1) }), store.address]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <DirectionsButtons to={store} testID={`store-${i}`} />
        </Card>
      ))}
      <Text variant="caption" tone="faint">
        {t('stores.credit')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  card: { gap: space.sm },
});

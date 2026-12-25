import { router, useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { OfferRow } from '@/components/OfferRow';
import { Button, EmptyState, Screen, SectionHeader, Text } from '@/components/ui';
import { CHAINS } from '@/domain/chains';
import { isStale } from '@/domain/freshness';
import { CHAIN_IDS } from '@/domain/types';
import { useOffers } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { useCart } from '@/stores/cart';
import { space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

export default function ProductScreen() {
  const { group } = useLocalSearchParams<{ group: string }>();
  const t = useT();
  const f = useFormat();
  const now = useNow();
  const all = useOffers();
  const addExact = useCart((s) => s.addExact);
  const inCart = useCart((s) => s.lines.some((l) => l.kind === 'exact' && l.group === group));

  const offers = all
    .filter((o) => o.group === group)
    .sort((a, b) => Number(isStale(a, now)) - Number(isStale(b, now)) || a.price - b.price);
  const main = offers.find((o) => o.source === 'site') ?? offers[0];
  if (!main) {
    return (
      <Screen nativeHeader>
        <EmptyState icon="tag" title={t('product.gone')} />
      </Screen>
    );
  }
  const missing = CHAIN_IDS.filter((c) => !offers.some((o) => o.chain === c));
  const site = offers.find((o) => o.url);

  return (
    <Screen nativeHeader contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          {main.name}
        </Text>
        <Text tone="muted">
          {[main.brand, main.quantity && f.quantity(main.quantity)].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Button
        icon={inCart ? 'check' : 'cart'}
        label={inCart ? t('product.added') : t('product.addExact')}
        disabled={inCart}
        onPress={() => addExact(main)}
        testID="product-add"
      />
      <View>
        <SectionHeader title={t('product.where')} />
        {offers.map((o) => (
          <OfferRow key={o.id} offer={o} now={now} byChain testID={`price-${o.chain}`} />
        ))}
      </View>
      {missing.length > 0 ? (
        <Text variant="caption" tone="muted">
          {t('product.missing', { chains: missing.map((c) => CHAINS[c].name).join(', ') })}
        </Text>
      ) : null}
      <Button
        variant="secondary"
        icon="tag"
        label={t('product.register')}
        onPress={() => router.push({ pathname: '/price/new', params: { group } })}
        testID="product-register"
      />
      {site?.url ? (
        <Button
          variant="ghost"
          icon="globe"
          label={t('product.site')}
          onPress={() => void Linking.openURL(site.url!)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.xl },
  head: { gap: space.xs },
});

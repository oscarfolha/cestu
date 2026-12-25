import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Screen, Text } from '@/components/ui';
import { useLineLabel } from '@/components/useLineLabel';
import { productType } from '@/domain/productTypes';
import type { CartLine } from '@/domain/types';
import { useOffers } from '@/hooks/useData';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { useCart } from '@/stores/cart';
import { space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

export default function CartScreen() {
  const t = useT();
  const { lines, clear } = useCart();
  if (lines.length === 0) {
    return (
      <Screen title={t('cart.title')}>
        <EmptyState
          icon="cart"
          title={t('cart.emptyTitle')}
          body={t('cart.emptyBody')}
          action={
            <Button
              label={t('cart.goSearch')}
              icon="search"
              onPress={() => router.navigate('/')}
              testID="cart-search"
            />
          }
        />
      </Screen>
    );
  }
  return (
    <Screen title={t('cart.title')} contentContainerStyle={styles.content}>
      {lines.map((line) => (
        <Line key={line.id} line={line} />
      ))}
      <Button
        size="lg"
        label={t('cart.compare')}
        icon="store"
        onPress={() => router.push('/compare')}
        testID="cart-compare"
      />
      <Button variant="ghost" label={t('cart.clear')} onPress={clear} testID="cart-clear" />
    </Screen>
  );
}

function Line({ line }: { line: CartLine }) {
  const t = useT();
  const f = useFormat();
  const label = useLineLabel()(line);
  const { setCount, replace } = useCart();
  const offers = useOffers();
  const type =
    line.kind === 'exact' ? offers.find((o) => o.group === line.group && o.type)?.type : undefined;
  const reference = line.kind === 'any' ? productType(line.type)?.reference : undefined;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{label}</Text>
          <Text variant="caption" tone="muted">
            {reference ? t('cart.any', { amount: f.quantity(reference) }) : t('cart.exact')}
          </Text>
        </View>
        <IconButton
          icon={line.count === 1 ? 'trash' : 'minus'}
          size={36}
          label={`${line.count === 1 ? t('common.remove') : t('common.less')}: ${label}`}
          onPress={() => setCount(line.id, line.count - 1)}
          testID={`less-${line.id}`}
        />
        <Text variant="number" testID={`count-${line.id}`}>
          {line.count}
        </Text>
        <IconButton
          icon="add"
          size={36}
          label={`${t('common.more')}: ${label}`}
          onPress={() => setCount(line.id, line.count + 1)}
          testID={`more-${line.id}`}
        />
      </View>
      {type ? (
        <Button
          size="sm"
          variant="secondary"
          icon="swap"
          label={t('cart.makeAny')}
          onPress={() => replace(line.id, { type }, line.count)}
          testID={`any-${line.id}`}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md },
  card: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1, gap: 2 },
});

import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DirectionsButtons } from '@/components/DirectionsButtons';
import { Button, Card, EmptyState, Screen, SectionHeader, Text } from '@/components/ui';
import { useLineLabel } from '@/components/useLineLabel';
import { suggestSwaps, type Plan } from '@/domain/basket';
import { CHAINS } from '@/domain/chains';
import { isStale } from '@/domain/freshness';
import { useComparison, useOffers } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { useCart } from '@/stores/cart';
import { useSettings } from '@/stores/settings';
import { makeStyles, space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

const names = (plan: Plan) => plan.chains.map((c) => CHAINS[c].name).join(' + ');

export default function CompareScreen() {
  const s = useStyles();
  const t = useT();
  const f = useFormat();
  const now = useNow();
  const label = useLineLabel();
  const [allowStale, setAllowStale] = useState(false);
  const { ranked, split, incomplete } = useComparison(allowStale);
  const offers = useOffers();
  const replace = useCart((st) => st.replace);
  const place = useSettings((st) => st.place);

  const best = ranked[0] ?? split;
  const swaps = best
    ? suggestSwaps(
        best.items,
        offers.filter((o) => allowStale || !isStale(o, now)),
      )
    : [];

  return (
    <Screen nativeHeader contentContainerStyle={s.content}>
      {allowStale ? (
        <Text tone="danger" testID="stale-warning">
          {t('compare.staleOn')}
        </Text>
      ) : null}
      {best ? (
        <Card style={s.best} testID="best-plan">
          <Text variant="overline" tone="accent">
            {ranked[0] ? t('compare.best') : t('compare.splitOnly')}
          </Text>
          <Text variant="title" testID="best-chain">
            {names(best)}
          </Text>
          <Text variant="numberLarge" testID="best-total">
            {f.money(best.total)}
          </Text>
          <Costs plan={best} />
          {place ? (
            best.stores.map((store) => (
              <View key={store.id} style={s.store}>
                <Text variant="caption" tone="muted">
                  {[store.name, store.address].filter(Boolean).join(', ')}
                </Text>
                <DirectionsButtons to={store} testID={`best-${store.chain}`} />
              </View>
            ))
          ) : (
            <Button
              size="sm"
              variant="secondary"
              icon="pin"
              label={t('compare.setLocation')}
              onPress={() => router.navigate('/stores')}
              testID="compare-location"
            />
          )}
        </Card>
      ) : (
        <EmptyState icon="store" title={t('compare.noneTitle')} body={t('compare.noneBody')} />
      )}

      {!allowStale ? (
        <Button
          size="sm"
          variant="ghost"
          label={t('compare.useStale')}
          onPress={() => setAllowStale(true)}
          testID="use-stale"
        />
      ) : null}

      {split && ranked[0] ? (
        <Card style={s.block} testID="split-plan">
          <Text variant="headline" tone="success">
            {t('compare.split', { saving: f.money(ranked[0].total - split.total) })}
          </Text>
          <Text variant="bodyStrong">{`${names(split)}: ${f.money(split.total)}`}</Text>
          <Costs plan={split} />
          {split.chains.map((chain) => (
            <Text key={chain} variant="caption" tone="muted">
              {`${CHAINS[chain].name}: ${split.items
                .filter((i) => i.chain === chain)
                .map((i) => label(i.line))
                .join(', ')}`}
            </Text>
          ))}
        </Card>
      ) : null}

      {swaps.length > 0 ? (
        <View style={s.block}>
          <SectionHeader title={t('compare.swaps')} />
          {swaps.map((swap) => (
            <Card key={swap.line.id} style={s.block}>
              <Text variant="caption" tone="muted">
                {label(swap.line)}
              </Text>
              <Text variant="bodyStrong" tone="success">
                {t('compare.saving', { saving: f.money(swap.saving) })}
              </Text>
              <Button
                size="sm"
                variant="secondary"
                icon="swap"
                label={t('compare.swap', { name: swap.to.name })}
                onPress={() => replace(swap.line.id, swap.to, swap.packs)}
                testID={`swap-${swap.line.id}`}
              />
            </Card>
          ))}
        </View>
      ) : null}

      {best ? (
        <View>
          <SectionHeader title={t('compare.list')} />
          {best.items.map((item) => (
            <View key={item.line.id} style={s.item}>
              <View style={s.flex}>
                <Text>{`${item.packs} × ${item.offer.name}`}</Text>
                <Text variant="caption" tone="muted">
                  {[item.offer.brand, item.offer.quantity && f.quantity(item.offer.quantity)]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <Text variant="number">{f.money(item.cost)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {ranked.length > 1 ? (
        <View>
          <SectionHeader title={t('compare.others')} />
          {ranked.slice(1).map((plan) => (
            <View key={plan.chains[0]} style={s.item} testID={`ranked-${plan.chains[0]}`}>
              <Text variant="bodyStrong" style={s.flex}>
                {names(plan)}
              </Text>
              <Text variant="number">{f.money(plan.total)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {incomplete.length > 0 ? (
        <View>
          <SectionHeader title={t('compare.incomplete')} />
          {incomplete.map((plan) => (
            <View key={plan.chains[0]} style={s.item} testID={`incomplete-${plan.chains[0]}`}>
              <View style={s.flex}>
                <Text variant="bodyStrong">{names(plan)}</Text>
                <Text variant="caption" tone="muted">
                  {t('compare.missing', {
                    count: plan.missing.length,
                    names: plan.missing.map(label).join(', '),
                  })}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <Text variant="caption" tone="faint">
        {t('compare.note')}
      </Text>
    </Screen>
  );
}

function Costs({ plan }: { plan: Plan }) {
  const t = useT();
  const f = useFormat();
  return (
    <Text tone="muted">
      {`${t('compare.products')} ${f.money(plan.products)} · ${
        plan.travel === null
          ? t('compare.noTravel')
          : `${t('compare.travel')} ${f.money(plan.travel)}`
      }`}
    </Text>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    content: { gap: space.lg },
    best: { gap: space.sm, borderColor: c.accent, borderWidth: 1 },
    block: { gap: space.sm },
    store: { gap: space.sm, marginTop: space.sm },
    flex: { flex: 1 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.borderStrong,
    },
  }),
);

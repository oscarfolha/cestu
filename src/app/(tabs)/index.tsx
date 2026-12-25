import { router } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarcodeScanner } from '@/components/BarcodeScanner';
import { OfferRow } from '@/components/OfferRow';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  Text,
  TextField,
  WEB_TAB_BAR,
} from '@/components/ui';
import { CHAINS } from '@/domain/chains';
import { MAX_AGE_HOURS } from '@/domain/freshness';
import { classify, PRODUCT_TYPES, productType } from '@/domain/productTypes';
import { searchOffers } from '@/domain/search';
import { CHAIN_IDS, type ChainId } from '@/domain/types';
import { useOffers } from '@/hooks/useData';
import { useNow } from '@/hooks/useNow';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { useCart } from '@/stores/cart';
import { useCatalog } from '@/stores/catalog';
import { useSettings } from '@/stores/settings';
import { makeStyles, space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

export default function SearchScreen() {
  const s = useStyles();
  const t = useT();
  const f = useFormat();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const offers = useOffers();
  const locale = useSettings((st) => st.locale);
  const generatedAt = useCatalog((st) => st.catalog.generatedAt);
  const addAny = useCart((st) => st.addAny);
  const lines = useCart((st) => st.lines);
  const [query, setQuery] = useState('');
  const [chain, setChain] = useState<ChainId | null>(null);
  const [scanning, setScanning] = useState(false);

  const search = useDeferredValue(query.trim());
  const results = useMemo(
    () => searchOffers(offers, search, { now, chains: chain ? [chain] : [] }),
    [offers, search, now, chain],
  );
  const typeId = classify(search) ?? typeByName(search);
  const type = typeId ? productType(typeId) : undefined;
  const inCart = lines.some((l) => l.kind === 'any' && l.type === typeId);
  const old = now - Date.parse(generatedAt) > MAX_AGE_HOURS.site * 3_600_000;

  const header = (
    <View style={s.header}>
      <View style={s.titleRow}>
        <Text variant="display" accessibilityRole="header" style={s.flex}>
          {t('search.title')}
        </Text>
      </View>
      <Text variant="caption" tone={old ? 'danger' : 'muted'} testID="feed-status">
        {old ? t('feed.old') : t('feed.updated', { when: f.when(generatedAt, now) })}
      </Text>
      <View style={s.searchRow}>
        <View style={s.flex}>
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder={t('search.placeholder')}
            accessibilityLabel={t('search.title')}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            testID="search-input"
          />
        </View>
        <IconButton
          icon="barcode"
          size={48}
          label={t('search.scan')}
          onPress={() => setScanning(true)}
          testID="search-scan"
        />
      </View>
      {search ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={s.chips}>
              <Chip
                label={t('search.allChains')}
                selected={!chain}
                onPress={() => setChain(null)}
                testID="chain-all"
              />
              {CHAIN_IDS.map((id) => (
                <Chip
                  key={id}
                  label={CHAINS[id].name}
                  selected={chain === id}
                  onPress={() => setChain(chain === id ? null : id)}
                  testID={`chain-${id}`}
                />
              ))}
            </View>
          </ScrollView>
          {type ? (
            <Card style={s.any}>
              <View style={s.flex}>
                <Text variant="bodyStrong">
                  {t('search.anyBrand', { name: type.names[locale] })}
                </Text>
                <Text variant="caption" tone="muted">
                  {t('search.anyBrandHint')}
                </Text>
              </View>
              <Button
                size="sm"
                icon={inCart ? 'check' : 'add'}
                label={t('common.add')}
                onPress={() => addAny(type.id)}
                testID="add-any"
              />
            </Card>
          ) : null}
          {results.length > 0 ? (
            <Text variant="caption" tone="muted" testID="result-count">
              {t('search.results', { count: results.length })}
            </Text>
          ) : null}
        </>
      ) : (
        <View style={s.common}>
          <Text variant="overline" tone="muted">
            {t('search.common')}
          </Text>
          <View style={s.wrap}>
            {PRODUCT_TYPES.map((p) => (
              <Chip
                key={p.id}
                label={p.names[locale]}
                // Product names in the shops are Portuguese in every app language.
                onPress={() => setQuery(p.names.pt)}
                testID={`common-${p.id}`}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={s.root}>
      <FlatList
        data={results}
        keyExtractor={(o) => o.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[
          s.content,
          { paddingTop: insets.top + space.lg + WEB_TAB_BAR, paddingBottom: insets.bottom + 120 },
        ]}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !search ? undefined : (
            <EmptyState
              icon="search"
              title={t('search.emptyTitle', { query: search })}
              body={t('search.emptyBody')}
              action={
                <Button
                  label={t('product.register')}
                  icon="tag"
                  onPress={() =>
                    router.push({
                      pathname: '/price/new',
                      params: /^\d{8,14}$/.test(search) ? { ean: search } : { name: search },
                    })
                  }
                  testID="empty-register"
                />
              }
            />
          )
        }
        renderItem={({ item, index }) => (
          <OfferRow
            offer={item}
            now={now}
            testID={`offer-${index}`}
            onPress={() =>
              router.push({ pathname: '/product/[group]', params: { group: item.group } })
            }
          />
        )}
      />
      {scanning ? (
        <BarcodeScanner
          onCode={(code) => {
            setScanning(false);
            setChain(null);
            setQuery(code);
          }}
          onClose={() => setScanning(false)}
        />
      ) : null}
    </View>
  );
}

/** "leite meio-gordo" typed in full, or the English name ("butter"). */
function typeByName(query: string): string | undefined {
  const q = query.toLowerCase();
  if (q.length < 3) return undefined;
  return PRODUCT_TYPES.find((p) => Object.values(p.names).some((n) => n.toLowerCase() === q))?.id;
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    flex: { flex: 1 },
    content: { paddingHorizontal: space.xl },
    header: { gap: space.md, marginBottom: space.sm },
    titleRow: { flexDirection: 'row', alignItems: 'center' },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    chips: { flexDirection: 'row', gap: space.sm },
    any: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    common: { gap: space.md, marginTop: space.md },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  }),
);

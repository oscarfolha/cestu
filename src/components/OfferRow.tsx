import { Pressable, StyleSheet, View } from 'react-native';

import { CHAINS } from '@/domain/chains';
import { isStale } from '@/domain/freshness';
import type { Offer } from '@/domain/types';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { makeStyles, space } from '@/theme';

import { PriceTag } from './PriceTag';
import { Text } from './ui';

interface Props {
  offer: Offer;
  now: number;
  onPress?: () => void;
  /** Lead with the supermarket (product screen) instead of the product (search). */
  byChain?: boolean;
  testID?: string;
}

export function OfferRow({ offer, now, onPress, byChain, testID }: Props) {
  const s = useStyles();
  const t = useT();
  const f = useFormat();
  const stale = isStale(offer, now);
  const chain = CHAINS[offer.chain].name;
  const details = [offer.brand, offer.quantity && f.quantity(offer.quantity)].filter(Boolean);
  return (
    <Pressable
      testID={testID}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && s.pressed]}>
      <View style={s.text}>
        <Text variant="caption" tone="accent">
          {byChain ? t(`price.source.${offer.source}`) : chain}
        </Text>
        <Text variant="bodyStrong" numberOfLines={2}>
          {byChain ? chain : offer.name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {byChain ? t('price.seen', { date: f.date(offer.observedAt) }) : details.join(' · ')}
        </Text>
        {stale ? (
          <Text variant="caption" tone="danger">
            {`${t('price.old')} · ${t('price.seen', { date: f.date(offer.observedAt) })}`}
          </Text>
        ) : offer.promo ? (
          <Text variant="caption" tone="success">
            {[
              t('price.promo'),
              offer.oldPrice && t('price.before', { price: f.money(offer.oldPrice) }),
            ]
              .filter(Boolean)
              .join(', ')}
          </Text>
        ) : null}
      </View>
      <PriceTag offer={offer} dim={stale} />
    </Pressable>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.borderStrong,
    },
    pressed: { opacity: 0.6 },
    text: { flex: 1, gap: 2 },
  }),
);

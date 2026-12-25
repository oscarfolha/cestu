import { StyleSheet, View } from 'react-native';

import type { Offer } from '@/domain/types';
import { useFormat } from '@/i18n/format';
import { makeStyles, radius, useTheme } from '@/theme';

import { Text } from './ui';

/** Shelf-label price: the pack price on yellow, the price per measure below. */
export function PriceTag({ offer, dim }: { offer: Offer; dim?: boolean }) {
  const c = useTheme();
  const s = useStyles();
  const f = useFormat();
  return (
    <View style={s.wrap}>
      <View style={[s.tag, dim && s.dim]}>
        <Text variant="number" color={dim ? c.textMuted : c.accentInk}>
          {f.money(offer.price)}
        </Text>
      </View>
      {offer.quantity ? (
        <Text variant="caption" tone="muted">
          {f.unitPrice(offer.price, offer.quantity)}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    wrap: { alignItems: 'flex-end', gap: 4 },
    tag: {
      backgroundColor: c.accent,
      borderRadius: radius.sm / 2,
      paddingHorizontal: 9,
      paddingVertical: 3,
    },
    dim: { backgroundColor: c.cardHigh },
  }),
);

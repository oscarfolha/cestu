import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Chip, Screen, Text, TextField } from '@/components/ui';
import { CHAINS } from '@/domain/chains';
import { parseQuantity } from '@/domain/quantity';
import { CHAIN_IDS, type ChainId } from '@/domain/types';
import { useOffers } from '@/hooks/useData';
import { useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { useManualPrices } from '@/stores/manualPrices';
import { space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

export default function RegisterPriceScreen() {
  const params = useLocalSearchParams<{ group?: string; name?: string; ean?: string }>();
  const t = useT();
  const f = useFormat();
  const register = useManualPrices((s) => s.register);
  const known = useOffers().find((o) => params.group && o.group === params.group);

  // The two chains without automatic prices are the usual reason to be here.
  const [chain, setChain] = useState<ChainId>('continente');
  const [name, setName] = useState(known?.name ?? params.name ?? '');
  const [brand, setBrand] = useState(known?.brand ?? '');
  const [quantity, setQuantity] = useState(known?.quantity ? f.quantity(known.quantity) : '');
  const [price, setPrice] = useState('');
  const [tried, setTried] = useState(false);

  // A known product keeps its exact size: the formatted text is rounded.
  const size = known?.quantity ?? parseQuantity(quantity);
  const amount = /^\d{1,3}([.,]\d{1,2})?$/.test(price.trim()) ? Number(price.replace(',', '.')) : 0;
  const errors = {
    name: !name.trim() && t('register.nameError'),
    quantity: !size && t('register.quantityError'),
    price: !(amount > 0) && t('register.priceError'),
  };
  const shown = (e: string | false) => (tried && e ? e : undefined);

  const save = () => {
    setTried(true);
    if (errors.name || errors.quantity || errors.price || !size) return;
    register({
      chain,
      name: name.trim(),
      brand: brand.trim(),
      quantity: size,
      price: amount,
      group: known?.group,
      ean: known?.ean ?? params.ean,
    });
    router.back();
  };

  return (
    <Screen nativeHeader contentContainerStyle={styles.content}>
      <View style={styles.block}>
        <Text variant="overline" tone="muted">
          {t('register.chain')}
        </Text>
        <View style={styles.chips}>
          {CHAIN_IDS.map((id) => (
            <Chip
              key={id}
              label={CHAINS[id].name}
              selected={id === chain}
              onPress={() => setChain(id)}
              testID={`register-chain-${id}`}
            />
          ))}
        </View>
      </View>
      <TextField
        label={t('register.name')}
        value={name}
        onChangeText={setName}
        editable={!known}
        error={shown(errors.name)}
        testID="register-name"
      />
      <TextField
        label={t('register.brand')}
        value={brand}
        onChangeText={setBrand}
        editable={!known}
        testID="register-brand"
      />
      <TextField
        label={t('register.quantity')}
        value={quantity}
        onChangeText={setQuantity}
        editable={!known?.quantity}
        autoCapitalize="none"
        error={shown(errors.quantity)}
        testID="register-quantity"
      />
      <TextField
        label={t('register.price')}
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        suffix="€"
        error={shown(errors.price)}
        testID="register-price"
      />
      <Text variant="caption" tone="muted">
        {t('register.hint')}
      </Text>
      <Button label={t('common.save')} icon="check" onPress={save} testID="register-save" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.lg },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});

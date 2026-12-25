import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { makeStyles, radius, space } from '@/theme';

import { Button, IconButton, Text, TextField } from './ui';

/** Retail barcodes: EAN-13/8, UPC-A/E. */
const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e'] as const;

/**
 * Full-screen barcode scanner over the search screen. Reports each code once. A
 * typed barcode works too (no camera, damaged label).
 */
export function BarcodeScanner({
  onCode,
  onClose,
}: {
  onCode: (code: string) => void;
  onClose: () => void;
}) {
  const s = useStyles();
  const t = useT();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const last = useRef<string | null>(null);

  const onScanned = ({ data }: BarcodeScanningResult) => {
    // The camera fires many times per second: report each code once.
    if (data === last.current) return;
    last.current = data;
    onCode(data);
  };

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(150)}
      style={[
        s.root,
        { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.lg },
      ]}>
      <View style={s.header}>
        <Text variant="title">{t('scan.title')}</Text>
        <IconButton icon="close" label={t('common.cancel')} onPress={onClose} testID="scan-close" />
      </View>

      <View style={s.viewfinder}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
            onBarcodeScanned={onScanned}
          />
        ) : (
          <View style={s.permission}>
            <Text tone="muted" align="center">
              {t('scan.permission')}
            </Text>
            <Button
              label={t('scan.allow')}
              icon="barcode"
              variant="secondary"
              onPress={() => requestPermission()}
              testID="scan-allow"
            />
          </View>
        )}
        {permission?.granted ? <View style={s.frame} pointerEvents="none" /> : null}
      </View>

      <Text variant="caption" tone="muted">
        {t('scan.hint')}
      </Text>

      <View style={s.manual}>
        <View style={s.flex}>
          <TextField
            label={t('scan.manual')}
            value={manual}
            onChangeText={(v) => setManual(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={14}
            testID="scan-code"
          />
        </View>
        <Button
          label={t('scan.lookup')}
          disabled={manual.length < 8}
          onPress={() => {
            last.current = manual;
            onCode(manual);
          }}
          testID="scan-lookup"
        />
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    root: {
      ...StyleSheet.absoluteFill,
      backgroundColor: c.bgElevated,
      paddingHorizontal: space.xl,
      gap: space.lg,
    },
    flex: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    viewfinder: {
      flex: 1,
      maxHeight: 360,
      borderRadius: radius.xl,
      overflow: 'hidden',
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    frame: {
      position: 'absolute',
      width: '72%',
      height: 120,
      borderRadius: radius.md,
      borderWidth: 2,
      borderColor: c.accent,
    },
    permission: { alignItems: 'center', gap: space.md, padding: space.xl },
    manual: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  }),
);

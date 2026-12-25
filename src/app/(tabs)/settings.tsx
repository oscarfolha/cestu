import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, SectionHeader, Segmented, Text, TextField } from '@/components/ui';
import { CHAINS } from '@/domain/chains';
import { CHAIN_IDS } from '@/domain/types';
import { useNow } from '@/hooks/useNow';
import { LANGUAGES, LOCALES, useT } from '@/i18n';
import { useFormat } from '@/i18n/format';
import { readToken, saveToken } from '@/services/feedToken';
import { useCatalog } from '@/stores/catalog';
import { useManualPrices } from '@/stores/manualPrices';
import { useSettings } from '@/stores/settings';
import { space } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/RouteErrorBoundary';

export default function SettingsScreen() {
  const t = useT();
  const f = useFormat();
  const now = useNow();
  const settings = useSettings();
  const { catalog, loading, error, refresh } = useCatalog();
  const manual = useManualPrices();
  const [cost, setCost] = useState(f.number(settings.costPerKm));
  const [url, setUrl] = useState(settings.feedUrl);
  const [token, setToken] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    void readToken().then((saved) => setHasToken(!!saved));
  }, []);

  const update = async () => {
    settings.set({ feedUrl: url.trim() });
    if (token.trim()) {
      await saveToken(token.trim());
      setToken('');
      setHasToken(true);
    }
    setUpdated(await refresh());
  };

  return (
    <Screen title={t('settings.title')} contentContainerStyle={styles.content}>
      <View style={styles.block}>
        <SectionHeader title={t('settings.language')} />
        <Segmented
          value={settings.locale}
          options={LOCALES.map((l) => ({ value: l, label: LANGUAGES[l].name }))}
          onChange={(locale) => settings.set({ locale })}
        />
      </View>

      <View style={styles.block}>
        <TextField
          label={t('settings.costPerKm')}
          value={cost}
          keyboardType="decimal-pad"
          suffix="€"
          onChangeText={(v) => {
            setCost(v);
            const n = Number(v.replace(',', '.'));
            if (v.trim() && n >= 0 && n <= 5) settings.set({ costPerKm: n });
          }}
          testID="settings-cost"
        />
        <Text variant="caption" tone="muted">
          {t('settings.costHint')}
        </Text>
      </View>

      <View style={styles.block}>
        <SectionHeader title={t('settings.chains')} />
        <Card style={styles.block}>
          {CHAIN_IDS.map((id) => {
            const state = catalog.chains[id];
            const when = state.observedAt ? f.when(state.observedAt, now) : t('settings.never');
            return (
              <View key={id} testID={`status-${id}`}>
                <Text variant="bodyStrong">{CHAINS[id].name}</Text>
                <Text variant="caption" tone={state.status === 'failed' ? 'danger' : 'muted'}>
                  {state.status === 'manual'
                    ? t('settings.chainManual')
                    : state.status === 'failed'
                      ? t('settings.chainFailed', { when })
                      : t('settings.chainOk', { count: state.count, when })}
                </Text>
              </View>
            );
          })}
        </Card>
      </View>

      <View style={styles.block}>
        <SectionHeader title={t('settings.feed')} />
        <TextField
          label={t('settings.feedUrl')}
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          testID="settings-url"
        />
        <TextField
          label={t('settings.feedToken')}
          value={token}
          onChangeText={setToken}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          testID="settings-token"
        />
        {hasToken ? (
          <Text variant="caption" tone="muted">
            {t('settings.feedTokenSaved')}
          </Text>
        ) : null}
        <Button
          variant="secondary"
          icon="refresh"
          label={t('settings.refresh')}
          loading={loading}
          onPress={() => void update()}
          testID="settings-refresh"
        />
        {error ? (
          <Text tone="danger" testID="refresh-error">
            {t('settings.refreshFailed', { reason: error })}
          </Text>
        ) : updated ? (
          <Text tone="success" testID="refresh-ok">
            {t('settings.refreshOk')}
          </Text>
        ) : null}
      </View>

      {manual.offers.length > 0 ? (
        <View style={styles.block}>
          <Text>{t('settings.manual', { count: manual.offers.length })}</Text>
          <Button
            size="sm"
            variant="danger"
            icon="trash"
            label={t('settings.clearManual')}
            onPress={manual.clear}
            testID="settings-clear-manual"
          />
        </View>
      ) : null}
      <Text variant="caption" tone="faint">
        {t('settings.sources')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({ content: { gap: space.xl }, block: { gap: space.sm } });

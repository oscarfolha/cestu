import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { KeyboardDoneBar } from '@/components/ui';
import { useT } from '@/i18n';
import { useCart } from '@/stores/cart';
import { useCatalog } from '@/stores/catalog';
import { useManualPrices } from '@/stores/manualPrices';
import { useSettings } from '@/stores/settings';
import { fonts, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

const PERSISTED = [useSettings, useCart, useManualPrices];

/** true once saved settings, basket and prices are back in memory. */
function useHydrated(): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const check = () => setDone(PERSISTED.every((s) => s.persist.hasHydrated()));
    const stops = PERSISTED.map((s) => s.persist.onFinishHydration(check));
    check();
    // Damaged storage must not leave the app on the splash screen.
    const timer = setTimeout(() => setDone(true), 3000);
    return () => {
      clearTimeout(timer);
      stops.forEach((stop) => stop());
    };
  }, []);
  return done;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const hydrated = useHydrated();
  const ready = hydrated && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (hydrated) void useCatalog.getState().boot();
  }, [hydrated]);
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return ready ? <App /> : null;
}

function App() {
  const c = useTheme();
  const t = useT();
  const base = c.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: c.accentText,
      background: c.bg,
      card: c.bg,
      text: c.text,
      border: c.border,
    },
  };
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={theme}>
        <StatusBar style={c.scheme === 'dark' ? 'light' : 'dark'} />
        <KeyboardDoneBar />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: c.bg },
            headerTintColor: c.text,
            headerTitleStyle: { fontFamily: fonts.bodyBold },
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: c.bg },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Cestu' }} />
          <Stack.Screen name="compare" options={{ title: t('compare.title') }} />
          <Stack.Screen name="product/[group]" options={{ title: t('product.title') }} />
          <Stack.Screen
            name="price/new"
            options={{ title: t('register.title'), presentation: 'modal' }}
          />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

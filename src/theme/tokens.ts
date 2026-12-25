export interface Palette {
  scheme: 'dark' | 'light';
  bg: string;
  bgElevated: string;
  card: string;
  cardHigh: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  accentText: string;
  /** Money saved. */
  success: string;
  danger: string;
  warning: string;
  track: string;
  scrim: string;
  shadow: string;
  /** Selected segment in a Segmented control. */
  segmentActive: string;
  /** Switch thumb; undefined keeps the platform default. */
  switchThumb: string | undefined;
}

const dark: Palette = {
  scheme: 'dark',
  bg: '#0C0F14',
  bgElevated: '#12161D',
  card: '#171C24',
  cardHigh: '#212733',
  border: 'rgba(255,255,255,0.07)',
  borderStrong: 'rgba(255,255,255,0.14)',
  text: '#F4F6FA',
  textMuted: '#9BA1A9',
  textFaint: '#60666F',
  accent: '#FFD02E',
  accentInk: '#0C0F14',
  accentSoft: 'rgba(255,208,46,0.14)',
  accentText: '#FFD02E',
  success: '#5BE0A0',
  danger: '#FF6363',
  warning: '#FFB35C',
  track: 'rgba(255,255,255,0.08)',
  scrim: 'rgba(0,0,0,0.6)',
  shadow: '#000000',
  segmentActive: '#2A2E35',
  switchThumb: '#FFFFFF',
};

const light: Palette = {
  scheme: 'light',
  bg: '#F4F5F7',
  bgElevated: '#FFFFFF',
  card: '#FFFFFF',
  cardHigh: '#E9ECF1',
  border: 'rgba(10,11,13,0.07)',
  borderStrong: 'rgba(10,11,13,0.14)',
  text: '#0E1013',
  textMuted: '#5A6069',
  textFaint: '#9AA0A8',
  accent: '#FFD02E',
  accentInk: '#0C0F14',
  accentSoft: 'rgba(190,140,0,0.14)',
  accentText: '#7A5600',
  success: '#0B7A4B',
  danger: '#D93B3B',
  warning: '#C77712',
  track: 'rgba(10,11,13,0.07)',
  scrim: 'rgba(0,0,0,0.35)',
  shadow: '#000000',
  segmentActive: '#FFFFFF',
  switchThumb: undefined,
};

export const palettes = { dark, light } as const;

export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_600SemiBold',
  body: 'Manrope_500Medium',
  bodyRegular: 'Manrope_400Regular',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
  bodyHeavy: 'Manrope_800ExtraBold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

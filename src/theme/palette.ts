export type Palette = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryAlt: string;
  onPrimary: string;
  danger: string;
  success: string;
  warning: string;
  accent: string;
  gradient: [string, string];
  shadow: string;
};

export const lightPalette: Palette = {
  bg: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#E8EEFB',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  primary: '#2563EB',
  primaryAlt: '#3B82F6',
  onPrimary: '#FFFFFF',
  danger: '#DC2626',
  success: '#059669',
  warning: '#D97706',
  accent: '#0EA5E9',
  gradient: ['#1E3A8A', '#3B82F6'],
  shadow: '#1E3A8A',
};

export const darkPalette: Palette = {
  bg: '#0B1220',
  surface: '#131C2E',
  surfaceAlt: '#1C2840',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  border: '#24324D',
  primary: '#60A5FA',
  primaryAlt: '#93C5FD',
  onPrimary: '#0B1220',
  danger: '#F87171',
  success: '#34D399',
  warning: '#FBBF24',
  accent: '#38BDF8',
  gradient: ['#1E3A8A', '#2563EB'],
  shadow: '#000000',
};

export const radius = { sm: 14, md: 20, lg: 28, pill: 999 };
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from '../store/settingsStore';
import { darkPalette, lightPalette, Palette } from './palette';

type Theme = { colors: Palette; isDark: boolean };
const ThemeContext = createContext<Theme>({
  colors: lightPalette,
  isDark: false,
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const system = useColorScheme();
  const mode = useSettings(s => s.themeMode);
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
  const value = useMemo(
    () => ({ colors: isDark ? darkPalette : lightPalette, isDark }),
    [isDark],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);

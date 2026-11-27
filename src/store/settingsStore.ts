import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Language = 'en' | 'ur';

const KEY = 'settings.v1';

type SettingsState = {
  loaded: boolean;
  themeMode: ThemeMode;
  language: Language;
  load: () => Promise<void>;
  setThemeMode: (m: ThemeMode) => void;
  /** Resolves once the choice is saved, so a reload right after keeps it. */
  setLanguage: (l: Language) => Promise<void>;
};

const persist = (s: SettingsState) =>
  AsyncStorage.setItem(
    KEY,
    JSON.stringify({ themeMode: s.themeMode, language: s.language }),
  ).catch(() => {});

export const useSettings = create<SettingsState>((set, get) => ({
  loaded: false,
  themeMode: 'system',
  language: 'en',
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const { themeMode, language } = JSON.parse(raw);
        set({ themeMode, language });
      }
    } catch {}
    set({ loaded: true });
  },
  setThemeMode: themeMode => {
    set({ themeMode });
    persist(get());
  },
  setLanguage: async language => {
    set({ language });
    await persist(get());
  },
}));

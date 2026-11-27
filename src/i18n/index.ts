import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager, NativeModules } from 'react-native';
import en from './en';
import ur from './ur';
import type { Language } from '../store/settingsStore';

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ur: { translation: ur } },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

/** Applies language + layout direction. Returns true if a restart is needed. */
export const applyLanguage = (lang: Language): boolean => {
  i18n.changeLanguage(lang);
  const rtl = lang === 'ur';
  if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
    return true;
  }
  return false;
};

export default i18n;

/**
 * Reloads the app so a new layout direction (LTR ↔ RTL) takes effect.
 * Returns false where the native module isn't available (e.g. iOS for now): the caller asks for a manual restart.
 */
export const reloadForLayout = (): boolean => {
  const m = NativeModules.AppRestart;
  if (!m?.restart) return false;
  m.restart();
  return true;
};

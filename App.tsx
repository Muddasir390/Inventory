import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { AnimatedSplash } from './src/components/AnimatedSplash';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/i18n';
import { applyLanguage } from './src/i18n';
import { RootNavigation } from './src/navigation';
import { useAuth } from './src/store/authStore';
import { useSettings } from './src/store/settingsStore';
import { useShop } from './src/store/shopStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

function Gate() {
  const { isDark } = useTheme();
  const loaded = useSettings(s => s.loaded);
  const language = useSettings(s => s.language);
  const initializing = useAuth(s => s.initializing);
  const signedIn = useAuth(s => !!s.session);
  const shopLoaded = useShop(s => !!s.shop);
  const [shopWaitOver, setShopWaitOver] = useState(false);
  // Signed in: keep the splash until the shop has loaded, so the dashboard doesn't open on
  // placeholder text and then jump to the real shop name. Never wait more than 3 s for it.
  const ready = loaded && !initializing && (!signedIn || shopLoaded || shopWaitOver);
  const [splash, setSplash] = useState(true);
  const hideSplash = useCallback(() => setSplash(false), []);

  useEffect(() => {
    if (initializing || !signedIn) return;
    useShop.getState().load().catch(() => {}).finally(() => setShopWaitOver(true));
    const timer = setTimeout(() => setShopWaitOver(true), 3000);
    return () => clearTimeout(timer);
  }, [initializing, signedIn]);

  useEffect(() => {
    useSettings.getState().load();
    return useAuth.getState().init();
  }, []);
  useEffect(() => {
    if (loaded) applyLanguage(language);
  }, [loaded, language]);

  return (
    <>
      <StatusBar barStyle={splash || isDark ? 'light-content' : 'dark-content'} />
      {/* the app renders underneath as soon as it's ready, so the splash fades straight into it */}
      {ready ? <RootNavigation /> : null}
      {splash ? <AnimatedSplash ready={ready} onDone={hideSplash} /> : null}
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Gate />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

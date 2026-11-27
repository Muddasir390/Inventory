import React, { useEffect } from 'react';
import { StatusBar, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Logo } from './src/components/Logo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/i18n';
import { applyLanguage } from './src/i18n';
import { RootNavigation } from './src/navigation';
import { useAuth } from './src/store/authStore';
import { useSettings } from './src/store/settingsStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

function Gate() {
  const { colors, isDark } = useTheme();
  const loaded = useSettings(s => s.loaded);
  const language = useSettings(s => s.language);
  const initializing = useAuth(s => s.initializing);

  useEffect(() => {
    useSettings.getState().load();
    return useAuth.getState().init();
  }, []);
  useEffect(() => {
    if (loaded) applyLanguage(language);
  }, [loaded, language]);

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      {!loaded || initializing ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
          <Animated.View entering={FadeIn.duration(400)}>
            <Logo size={96} />
          </Animated.View>
        </View>
      ) : (
        <RootNavigation />
      )}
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

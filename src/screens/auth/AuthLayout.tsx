import React from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '../../components/Logo';
import { GradientBackground } from '../../components/GradientBackground';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/palette';

type Props = { title: string; subtitle: string; children: React.ReactNode };

export const AuthLayout = ({ title, subtitle, children }: Props) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior="padding">
      <GradientBackground decor cubes
        style={[styles.hero, { paddingTop: insets.top + 24 }]}>
        <Animated.View entering={FadeIn.duration(350)} style={styles.logo}>
          <Logo size={64} />
        </Animated.View>
        <Animated.Text
          entering={FadeInDown.delay(80).duration(320)}
          style={styles.title}>
          {title}
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(140).duration(320)}
          style={styles.sub}>
          {subtitle}
        </Animated.Text>
      </GradientBackground>
      <Animated.View
        entering={FadeInDown.delay(180).duration(340)}
        style={[styles.sheet, { backgroundColor: colors.bg }]}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 24 }}>
          {children}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
};

export const ErrorText = ({ text }: { text: string | null }) =>
  text ? (
    <View style={styles.errBox}>
      <Text style={styles.errTxt}>{text}</Text>
    </View>
  ) : null;

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 60 },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  title: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  sub: { color: 'rgba(255,255,255,0.85)', fontSize: 15, marginTop: 4 },
  sheet: {
    flex: 1,
    marginTop: -28,
    borderTopLeftRadius: radius.lg + 8,
    borderTopRightRadius: radius.lg + 8,
    overflow: 'hidden',
  },
  errBox: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    padding: 12,
    borderRadius: radius.sm,
    marginBottom: 14,
  },
  errTxt: { color: '#EF4444', fontSize: 13, fontWeight: '600' },
});

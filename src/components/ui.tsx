import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Package } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/palette';
import { GradientBackground } from './GradientBackground';

export const Header = ({
  title,
  right,
  back = true,
}: {
  title: string;
  right?: React.ReactNode;
  back?: boolean;
}) => {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      {back ? (
        <Pressable
          onPress={() => nav.goBack()}
          hitSlop={10}
          style={[styles.hBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ArrowLeft color={colors.text} size={20} />
        </Pressable>
      ) : null}
      <Text style={[styles.hTitle, { color: colors.text }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.hRight}>{right}</View>
    </View>
  );
};

export const Chip = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? colors.primary : colors.surfaceAlt },
      ]}>
      <Text style={{ color: active ? colors.onPrimary : colors.textMuted, fontWeight: '700' }}>
        {label}
      </Text>
    </Pressable>
  );
};

export const Empty = ({ text }: { text: string }) => {
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeIn} style={styles.empty}>
      <Package size={44} color={colors.border} />
      <Text style={{ color: colors.textMuted, marginTop: 10 }}>{text}</Text>
    </Animated.View>
  );
};

export const Loading = () => {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
};

export const Thumb = ({ uri, size = 48 }: { uri?: string | null; size?: number }) => {
  const { colors } = useTheme();
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius.sm }} />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Package size={size / 2} color={colors.textMuted} />
    </View>
  );
};

export const Row = ({
  children,
  style,
  index = 0,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  index?: number;
}) => {
  const { colors } = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 35).duration(280).easing(Easing.out(Easing.cubic))}
      style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      {children}
    </Animated.View>
  );
};

export const Label = ({ children }: { children: string }) => {
  const { colors } = useTheme();
  return <Text style={{ color: colors.textMuted, fontWeight: '700', marginBottom: 8 }}>{children}</Text>;
};

export const Fab = ({ onPress, children }: { onPress: () => void; children: React.ReactNode }) => (
  <Pressable onPress={onPress} style={styles.fab}>
    <GradientBackground style={styles.fabIn}>{children}</GradientBackground>
  </Pressable>
);

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hBtn: { width: 42, height: 42, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  hTitle: { flex: 1, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  hRight: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 16, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center', padding: 48 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  fab: { position: 'absolute', right: 18, bottom: 18, borderRadius: 22, elevation: 8 },
  fabIn: { width: 60, height: 60, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/palette';
import { GradientBackground } from './GradientBackground';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'ghost';
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const Button = ({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: Props) => {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const isPrimary = variant === 'primary';
  const inactive = disabled || loading;

  const label = loading ? (
    <ActivityIndicator color={isPrimary ? '#FFFFFF' : colors.primary} />
  ) : (
    <Text
      style={[
        styles.label,
        { color: isPrimary ? '#FFFFFF' : colors.primary },
      ]}>
      {title}
    </Text>
  );

  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => (scale.value = withTiming(0.97, { duration: 90 }))}
      onPressOut={() => (scale.value = withTiming(1, { duration: 140 }))}
      style={[style, { opacity: inactive ? 0.6 : 1 }]}>
      {isPrimary ? (
        <GradientBackground style={styles.btn}>{label}</GradientBackground>
      ) : (
        <Animated.View style={styles.btn}>{label}</Animated.View>
      )}
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  btn: {
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
});

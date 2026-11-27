import React from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/palette';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  delay?: number;
};

export const Card = ({ children, style, delay = 0 }: Props) => {
  const { colors, isDark } = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(delay, 240)).duration(300).easing(Easing.out(Easing.cubic))}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          shadowColor: colors.shadow,
          shadowOpacity: isDark ? 0 : 0.14,
          borderColor: colors.border,
        },
        style,
      ]}>
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: 18,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 22,
    elevation: 3,
  },
});

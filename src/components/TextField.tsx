import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/palette';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  icon?: React.ReactNode;
};

export const TextField = ({ label, error, icon, style, ...rest }: Props) => {
  const { colors } = useTheme();
  const focus = useSharedValue(0);
  const [, force] = useState(0);
  const box = useAnimatedStyle(() => ({
    borderColor: error
      ? colors.danger
      : interpolateColor(focus.value, [0, 1], ['transparent', colors.primary]),
  }));

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Animated.View
        style={[styles.box, { backgroundColor: colors.surfaceAlt }, box]}>
        {icon}
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          onFocus={e => {
            focus.value = withTiming(1, { duration: 180 });
            rest.onFocus?.(e);
            force(n => n + 1);
          }}
          onBlur={e => {
            focus.value = withTiming(0, { duration: 180 });
            rest.onBlur?.(e);
          }}
          style={[styles.input, { color: colors.text }, style]}
        />
      </Animated.View>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    gap: 10,
  },
  input: { flex: 1, height: 52, fontSize: 16, textAlign: undefined },
  error: { fontSize: 12, marginTop: 4 },
});

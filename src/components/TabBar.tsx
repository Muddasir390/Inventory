import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, Home, Package, Settings, ShoppingCart } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { GradientBackground } from './GradientBackground';

const ICONS: Record<string, any> = { Home, Products: Package, Sell: ShoppingCart, Profit: BarChart3, Settings };

const Item = ({ focused, label, name, onPress }: { focused: boolean; label: string; name: string; onPress: () => void }) => {
  const { colors } = useTheme();
  const Icon = ICONS[name];
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(focused ? -3 : 0, { duration: 180 }) }, { scale: withTiming(focused ? 1.12 : 1, { duration: 180 }) }],
  }));
  const dot = useAnimatedStyle(() => ({ opacity: withTiming(focused ? 1 : 0, { duration: 200 }), transform: [{ scale: withTiming(focused ? 1 : 0.7, { duration: 200 }) }] }));

  if (name === 'Sell') {
    return (
      <Pressable onPress={onPress} style={styles.item} accessibilityLabel={label}>
        <View style={[styles.sellWrap, { shadowColor: colors.primary }]}>
          <GradientBackground style={styles.sell} decor>
            <Icon size={26} color="#fff" />
          </GradientBackground>
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} style={styles.item} accessibilityLabel={label}>
      <Animated.View style={[styles.pill, { backgroundColor: colors.primary + '22' }, dot]} />
      <Animated.View style={iconStyle}>
        <Icon size={22} color={focused ? colors.primary : colors.textMuted} />
      </Animated.View>
      <Text style={[styles.label, { color: focused ? colors.primary : colors.textMuted }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
};

export const TabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.surface, marginBottom: Math.max(insets.bottom, 10), shadowColor: colors.shadow, borderColor: colors.border, shadowOpacity: isDark ? 0.5 : 0.22 },
      ]}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const label = descriptors[route.key].options.title ?? route.name;
        const onPress = () => {
          const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigation.navigate(route.name as never);
        };
        return <Item key={route.key} focused={focused} label={label} name={route.name} onPress={onPress} />;
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingVertical: 8,
    marginHorizontal: 14,
    borderRadius: 32,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 14,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 3, minHeight: 52 },
  label: { fontSize: 11, fontWeight: '700' },
  pill: { position: 'absolute', top: -4, bottom: -4, left: 6, right: 6, borderRadius: 22 },
  sellWrap: { marginTop: -30, borderRadius: 32, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 10 },
  sell: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
});

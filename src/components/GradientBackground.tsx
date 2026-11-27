import React from 'react';
import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop, Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { Cubes3D } from './Cubes3D';

type Props = {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  colors?: [string, string];
  decor?: boolean;
  cubes?: boolean;
};

export const GradientBackground = ({ style, children, colors, decor, cubes }: Props) => {
  const { colors: c } = useTheme();
  const [from, to] = colors ?? c.gradient;
  return (
    <View style={[styles.wrap, style]}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
          <RadialGradient id="glowA" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#93C5FD" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#93C5FD" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glowB" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#38BDF8" stopOpacity="0.4" />
            <Stop offset="1" stopColor="#38BDF8" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#g)" />
        {decor ? (
          <>
            <Circle cx="88%" cy="8%" r="170" fill="url(#glowA)" />
            <Circle cx="6%" cy="105%" r="150" fill="url(#glowB)" />
          </>
        ) : null}
      </Svg>
      {cubes ? <Cubes3D /> : null}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({ wrap: { overflow: 'hidden' } });

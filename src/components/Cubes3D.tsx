import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

type Kind = 'gem' | 'cube' | 'prism';
export type GemSpec = { x: string | number; y: string | number; size: number; kind: Kind; spin: number; float: number; opacity?: number; tilt?: number };

/** Flat-shaded, pre-drawn solids. Each is ONE static SVG, so the GPU only has to move a single texture. */
const Solid = ({ kind, size, id }: { kind: Kind; size: number; id: string }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.25" />
      </LinearGradient>
    </Defs>
    {kind === 'gem' ? (
      <>
        <Polygon points="50,6 86,38 50,94 14,38" fill="#FFFFFF" fillOpacity={0.28} />
        <Polygon points="50,6 86,38 50,44" fill="#FFFFFF" fillOpacity={0.85} />
        <Polygon points="50,6 14,38 50,44" fill="#FFFFFF" fillOpacity={0.55} />
        <Polygon points="14,38 50,44 50,94" fill="#FFFFFF" fillOpacity={0.3} />
        <Polygon points="86,38 50,44 50,94" fill="#FFFFFF" fillOpacity={0.15} />
      </>
    ) : kind === 'cube' ? (
      <>
        <Polygon points="50,10 88,30 50,50 12,30" fill="#FFFFFF" fillOpacity={0.9} />
        <Polygon points="12,30 50,50 50,92 12,70" fill="#FFFFFF" fillOpacity={0.45} />
        <Polygon points="50,50 88,30 88,70 50,92" fill="#FFFFFF" fillOpacity={0.22} />
      </>
    ) : (
      <>
        <Polygon points="50,8 92,86 8,86" fill="#FFFFFF" fillOpacity={0.3} />
        <Polygon points="50,8 92,86 50,70" fill="#FFFFFF" fillOpacity={0.7} />
        <Polygon points="50,8 8,86 50,70" fill="#FFFFFF" fillOpacity={0.45} />
      </>
    )}
  </Svg>
);

const Gem = ({ x, y, size, kind, spin, float, opacity = 1, tilt = 18, i }: GemSpec & { i: number }) => {
  const ry = useSharedValue(0);
  const dy = useSharedValue(0);
  useEffect(() => {
    ry.value = withRepeat(withTiming(360, { duration: spin, easing: Easing.linear }), -1, false);
    dy.value = withRepeat(withTiming(float, { duration: 3600 + spin / 5, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [ry, dy, spin, float]);
  // one animated style per solid (translate + a single perspective rotation) — cheap and fully on the UI thread
  const st = useAnimatedStyle(() => ({
    transform: [{ translateY: dy.value }, { perspective: 600 }, { rotateX: `${tilt}deg` }, { rotateY: `${ry.value}deg` }],
  }));
  return (
    <Animated.View style={[styles.abs, { left: x as any, top: y as any, width: size, height: size, opacity }, st]} renderToHardwareTextureAndroid>
      <Solid kind={kind} size={size} id={`s${i}`} />
    </Animated.View>
  );
};

const DEFAULT: GemSpec[] = [
  { x: '72%', y: '9%', size: 58, kind: 'gem', spin: 14000, float: -12, opacity: 0.9 },
  { x: '56%', y: '16%', size: 28, kind: 'cube', spin: 11000, float: 9, opacity: 0.85, tilt: 28 },
  { x: '90%', y: '30%', size: 30, kind: 'prism', spin: 16000, float: 10, opacity: 0.75 },
  { x: '66%', y: '62%', size: 24, kind: 'gem', spin: 12000, float: -8, opacity: 0.7 },
];

/** Decorative 3D solids. 4 views total, no per-frame JS, no extra layers per face. */
export const Cubes3D = ({ items = DEFAULT }: { items?: GemSpec[] }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    {items.map((c, i) => (
      <Gem key={i} i={i} {...c} />
    ))}
  </View>
);

const styles = StyleSheet.create({ abs: { position: 'absolute' } });

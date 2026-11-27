import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NativeModules, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BARS, FACES, ICON_COLORS as C, SHADOW, SPARK1, SPARK2, TAPE_SIDE, TAPE_TOP } from './brandShapes';

/** Same size as the Android 12+ system splash icon (288dp for a 108-unit canvas), so the handoff is seamless. */
const ICON = 288;
const MIN_SHOW_MS = 1300;

const Box = () => (
  <Svg width={ICON} height={ICON} viewBox="0 0 108 108">
    <Ellipse cx={SHADOW.cx} cy={SHADOW.cy} rx={SHADOW.rx} ry={SHADOW.ry} fill={C.shadow} opacity={C.shadowAlpha} />
    <Path d={FACES.top} fill={C.top} />
    <Path d={FACES.left} fill={C.left} />
    <Path d={FACES.right} fill={C.right} />
    <Path d={TAPE_TOP} fill={C.tapeTop} />
    <Path d={TAPE_SIDE} fill={C.tapeSide} />
    <Path d={BARS} fill={C.bars} opacity={C.barsAlpha} />
  </Svg>
);

const Sparkle = ({ d }: { d: string }) => (
  <Svg width={ICON} height={ICON} viewBox="0 0 108 108" style={StyleSheet.absoluteFill}>
    <Path d={d} fill={C.spark} />
  </Svg>
);

/**
 * Brand splash shown while the app starts. Starts exactly where the native splash ends (same colour,
 * same box), adds sparkles and the app name, and leaves once `ready` and the minimum time has passed.
 * Tapping the box makes it bounce. Respects the system "reduce motion" setting.
 */
export const AnimatedSplash = ({ ready, onDone }: { ready: boolean; onDone: () => void }) => {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [minPassed, setMinPassed] = useState(false);
  const leaving = useRef(false);

  const glow = useSharedValue(0);
  const boxY = useSharedValue(0);
  const boxScale = useSharedValue(1);
  const boxTilt = useSharedValue(0);
  const spark = useSharedValue(1); // already visible on the native splash
  const twinkle = useSharedValue(1);
  const text = useSharedValue(reduce ? 1 : 0);
  const bar = useSharedValue(0);
  const out = useSharedValue(1);

  useEffect(() => {
    // the native splash is waiting for this first frame before it gets out of the way
    NativeModules.SplashScreen?.hide?.();
    const timer = setTimeout(() => setMinPassed(true), reduce ? 400 : MIN_SHOW_MS);
    glow.value = withTiming(1, { duration: 700 });
    if (!reduce) {
      spark.value = withDelay(150, withSequence(withTiming(1.35, { duration: 180 }), withSpring(1, { damping: 6 })));
      twinkle.value = withDelay(900, withRepeat(withSequence(withTiming(0.75, { duration: 600 }), withTiming(1, { duration: 600 })), -1));
      boxY.value = withDelay(500, withRepeat(withSequence(
        withTiming(-5, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
      ), -1));
      text.value = withDelay(250, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
      bar.value = withTiming(0.85, { duration: MIN_SHOW_MS, easing: Easing.out(Easing.quad) });
    }
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = useCallback(() => {
    NativeModules.SplashScreen?.finish?.(); // window goes back to the normal theme background
    onDone();
  }, [onDone]);

  useEffect(() => {
    if (!ready || !minPassed || leaving.current) return;
    leaving.current = true;
    bar.value = withTiming(1, { duration: 180 });
    boxScale.value = withTiming(reduce ? 1 : 1.12, { duration: 380, easing: Easing.in(Easing.cubic) });
    out.value = withDelay(120, withTiming(0, { duration: 380 }, done => {
      if (done) runOnJS(finish)();
    }));
  }, [ready, minPassed, reduce, finish, bar, boxScale, out]);

  const poke = () => {
    if (reduce || leaving.current) return;
    boxScale.value = withSequence(withTiming(0.9, { duration: 90 }), withSpring(1, { damping: 4, stiffness: 260 }));
    boxTilt.value = withSequence(withTiming(-8, { duration: 90 }), withSpring(0, { damping: 3, stiffness: 220 }));
    spark.value = withSequence(withTiming(1.6, { duration: 140 }), withSpring(1, { damping: 6 }));
  };

  const rootStyle = useAnimatedStyle(() => ({ opacity: out.value }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));
  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: boxY.value }, { scale: boxScale.value }, { rotate: `${boxTilt.value}deg` }],
  }));
  const spark1Style = useAnimatedStyle(() => ({
    opacity: Math.min(spark.value, 1) * twinkle.value,
    transform: [{ scale: spark.value }, { rotate: `${(1 - Math.min(spark.value, 1)) * -90}deg` }],
  }));
  const spark2Style = useAnimatedStyle(() => ({
    opacity: Math.min(spark.value, 1) * (1.75 - twinkle.value),
    transform: [{ scale: spark.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateY: (1 - text.value) * 14 }],
  }));
  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, rootStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, glowStyle]} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="g" cx="50%" cy="46%" r="65%">
              <Stop offset="0" stopColor={C.bg1} stopOpacity={0.55} />
              <Stop offset="1" stopColor={C.bg0} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#g)" />
        </Svg>
      </Animated.View>

      <View style={styles.center}>
        <Pressable onPress={poke} accessibilityRole="image" accessibilityLabel={t('appName')}>
          <Animated.View style={boxStyle}>
            <Box />
          </Animated.View>
          {/* sparkles sit on the same 108-unit canvas; scale around their own centres via the wrapper */}
          <Animated.View style={[StyleSheet.absoluteFill, spark1Style, styles.spark1Origin]} pointerEvents="none">
            <Sparkle d={SPARK1} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, spark2Style, styles.spark2Origin]} pointerEvents="none">
            <Sparkle d={SPARK2} />
          </Animated.View>
        </Pressable>
      </View>

      <Animated.View style={[styles.textWrap, textStyle]} pointerEvents="none">
        <Text style={styles.name}>{t('appName')}</Text>
        <Text style={styles.tag}>{t('tagline')}</Text>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, barStyle]} />
        </View>
      </Animated.View>
    </Animated.View>
  );
};

// transformOrigin in canvas units → points: the sparkle centres (73,32) and (82,44.5) on a 108 canvas
const k = ICON / 108;
const styles = StyleSheet.create({
  root: { backgroundColor: C.bg0, zIndex: 100 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  spark1Origin: { transformOrigin: [73 * k, 32 * k, 0] },
  spark2Origin: { transformOrigin: [82 * k, 44.5 * k, 0] },
  textWrap: { position: 'absolute', left: 0, right: 0, top: '50%', marginTop: ICON * 0.34, alignItems: 'center' },
  name: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  tag: { color: 'rgba(255,255,255,0.75)', fontSize: 15, fontWeight: '600', marginTop: 4 },
  track: { width: 120, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 22, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2, backgroundColor: C.spark },
});

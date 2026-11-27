import React from 'react';
import Svg, { Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';

/** Inventory Pro mark. `tile` draws the gradient rounded-square behind the box (like the app icon). */
export const Logo = ({ size = 64, tile = true }: { size?: number; tile?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Defs>
      <LinearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#1E3A8A" />
        <Stop offset="1" stopColor="#3B82F6" />
      </LinearGradient>
    </Defs>
    {tile ? <Rect width="100" height="100" rx="22" fill="url(#lg)" /> : null}
    <Polygon points="50,24 72,36.5 50,49 28,36.5" fill="#FFFFFF" />
    <Polygon points="28,36.5 50,49 50,76 28,63.5" fill="#DBEAFE" />
    <Polygon points="50,49 72,36.5 72,63.5 50,76" fill="#93C5FD" />
    <Polygon points="80,18 82,25 88,26.5 82,28 80,35 78,28 72,26.5 78,25" fill="#FDE68A" />
  </Svg>
);

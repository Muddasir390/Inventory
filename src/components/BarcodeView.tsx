import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { encodeBars } from '../utils/barcode';

export const BarcodeView = ({ value, height = 70 }: { value: string; height?: number }) => {
  const bars = useMemo(() => encodeBars(value), [value]);
  if (!bars) return null;
  return (
    <View style={{ alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 12 }}>
      <Svg width={bars.total * 2} height={height} viewBox={`0 0 ${bars.total} ${height}`}>
        {bars.widths.map(r => (
          <Rect key={r.x} x={r.x} y={0} width={r.w} height={height} fill="#000" />
        ))}
      </Svg>
      <Text style={{ color: '#000', marginTop: 6, letterSpacing: 2 }}>{value}</Text>
    </View>
  );
};

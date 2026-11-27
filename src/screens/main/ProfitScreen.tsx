import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { GradientBackground } from '../../components/GradientBackground';
import { Chip, Header, Loading } from '../../components/ui';
import { getReport } from '../../data/api';
import { useTheme } from '../../theme/ThemeContext';
import { dayLabel, money } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

type R = 'today' | '7d' | '30d' | 'month';
const rangeOf = (r: R): [Date, Date] => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start.getTime() + 86400000);
  if (r === '7d') return [new Date(start.getTime() - 6 * 86400000), end];
  if (r === '30d') return [new Date(start.getTime() - 29 * 86400000), end];
  if (r === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), end];
  return [start, end];
};

/** Owner-only profit screen: purchase cost is visible here and nowhere else. */
export const ProfitScreen = () => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [range, setRange] = useState<R>('today');
  const { data, loading } = useFocusLoad(() => getReport(...rangeOf(range)), [range]);
  const net = (data?.gross_profit ?? 0) - (data?.expenses ?? 0);

  const maxV = useMemo(() => Math.max(1, ...(data?.daily ?? []).map(d => Math.abs(d.profit))), [data]);
  const stat = (k: string, v: number, color?: string) => (
    <View style={styles.stat}>
      <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>{k}</Text>
      <Text style={{ color: color ?? colors.text, fontWeight: '800', fontSize: 16 }}>{money(v)}</Text>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header title={t('profit.title')} back={false} />
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={styles.chips}>
          {(['today', '7d', '30d', 'month'] as R[]).map(r => (
            <Chip key={r} label={t(`profit.${r}`)} active={range === r} onPress={() => setRange(r)} />
          ))}
        </View>
        {loading && !data ? <Loading /> : data ? (
          <>
            <GradientBackground colors={net >= 0 ? ['#059669', '#10B981'] : ['#DC2626', '#F87171']} style={styles.hero}>
              <Text style={styles.heroK}>{t('profit.net')}</Text>
              <Text style={styles.heroV}>{money(net)}</Text>
              <Text style={styles.heroS}>{data.sales_count} {t('profit.sales')}</Text>
            </GradientBackground>
            <Card delay={60}>
              <View style={styles.grid}>
                {stat(t('profit.revenue'), data.revenue)}
                {stat(t('profit.cost'), data.cost)}
                {stat(t('profit.gross'), data.gross_profit, colors.success)}
                {stat(t('profit.expenses'), data.expenses, colors.danger)}
                {stat(t('profit.discounts'), data.discount)}
              </View>
            </Card>
            {data.daily.length > 0 ? (
              <Card delay={120}>
                <Text style={[styles.h, { color: colors.textMuted }]}>{t('profit.daily')}</Text>
                <Svg height={120} width="100%">
                  {data.daily.map((d, i) => {
                    const w = 100 / data.daily.length;
                    const h = (Math.abs(d.profit) / maxV) * 100;
                    return <Rect key={d.day} x={`${i * w + w * 0.15}%`} y={110 - h} width={`${w * 0.7}%`} height={Math.max(h, 2)} rx={4} fill={d.profit >= 0 ? colors.primary : colors.danger} />;
                  })}
                </Svg>
                <View style={styles.axis}>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{dayLabel(data.daily[0].day)}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{dayLabel(data.daily[data.daily.length - 1].day)}</Text>
                </View>
              </Card>
            ) : null}
            {data.top.length > 0 ? (
              <Card delay={180}>
                <Text style={[styles.h, { color: colors.textMuted }]}>{t('profit.top')}</Text>
                {data.top.map(p => (
                  <View key={p.name} style={styles.topRow}>
                    <Text style={[styles.flex, { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>{p.name}</Text>
                    <Text style={{ color: colors.textMuted }}>×{p.qty}</Text>
                    <Text style={{ color: colors.success, fontWeight: '800', minWidth: 90, textAlign: 'right' }}>{money(p.profit)}</Text>
                  </View>
                ))}
              </Card>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, gap: 14, paddingBottom: 40 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  hero: { borderRadius: 24, padding: 22 },
  heroK: { color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  heroV: { color: '#fff', fontSize: 34, fontWeight: '800', marginVertical: 4 },
  heroS: { color: 'rgba(255,255,255,0.85)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  stat: { width: '45%', gap: 2 },
  h: { fontWeight: '700', marginBottom: 10 },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
});

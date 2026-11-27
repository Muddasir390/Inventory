import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, BookOpen, ChevronRight, Package, Receipt, ScanSearch, ShoppingCart, TrendingUp, Wallet } from 'lucide-react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Card } from '../../components/Card';
import { GradientBackground } from '../../components/GradientBackground';
import { getReport, listCustomers, listProducts } from '../../data/api';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { money } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

const loadHome = async () => {
  const s = new Date(); s.setHours(0, 0, 0, 0);
  const [r, p, c] = await Promise.all([
    getReport(s, new Date(s.getTime() + 86400000)),
    listProducts(),
    listCustomers().catch(() => []), // the udhaar card must never break the dashboard
  ]);
  return {
    r,
    products: p.length,
    low: p.filter(x => x.stock <= x.low_stock_level).length,
    udhaar: c.reduce((sum, x) => sum + Math.max(x.balance, 0), 0),
    owing: c.filter(x => x.balance > 0).length,
  };
};

const enter = (i: number) => FadeInDown.delay(i * 60).duration(320).easing(Easing.out(Easing.cubic));

export const HomeScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { shop, load } = useShop();
  const { data } = useFocusLoad(async () => { await load(); return loadHome(); });
  const net = (data?.r.gross_profit ?? 0) - (data?.r.expenses ?? 0);

  const actions = [
    { label: t('tabs.sell'), Icon: ShoppingCart, color: colors.primary, go: () => navigation.navigate('Sell') },
    { label: t('home.check'), Icon: ScanSearch, color: colors.accent, go: () => navigation.navigate('CheckItem') },
    { label: t('sales.title'), Icon: Receipt, color: '#0EA5E9', go: () => navigation.navigate('Sales') },
  ];
  const tiles = [
    { label: t('home.products'), value: data ? data.products : '–', Icon: Package, color: colors.primary, go: () => navigation.navigate('Products') },
    { label: t('home.lowStock'), value: data ? data.low : '–', Icon: AlertTriangle, color: colors.warning, go: () => navigation.navigate('Products', { lowOnly: true }) },
  ];

  return (
    <ScrollView style={[styles.flex, { backgroundColor: colors.bg }]} contentContainerStyle={styles.pb} showsVerticalScrollIndicator={false}>
      <GradientBackground decor cubes style={[styles.hero, { paddingTop: insets.top + 22 }]}>
        <View style={styles.topRow}>
          <View style={styles.flex}>
            <Text style={styles.hello}>{t('home.hello')} 👋</Text>
            <Text style={styles.shop} numberOfLines={1}>{shop?.name ?? t('appName')}</Text>
            <Text style={styles.tag} numberOfLines={1}>{shop?.tagline || t('tagline')}</Text>
          </View>
          <View style={styles.avatar}><Text style={styles.avatarTxt}>{(shop?.name ?? 'I').charAt(0).toUpperCase()}</Text></View>
        </View>
        <View style={styles.glass}>
          <View style={styles.flex}>
            <View style={styles.gl}><Wallet size={16} color="#fff" /><Text style={styles.glK}>{t('home.todaySales')}</Text></View>
            <Text style={styles.glV}>{money(data?.r.revenue)}</Text>
          </View>
          <View style={styles.sep} />
          <View style={styles.flex}>
            <View style={styles.gl}><TrendingUp size={16} color="#fff" /><Text style={styles.glK}>{t('home.todayProfit')}</Text></View>
            <Text style={styles.glV}>{money(net)}</Text>
          </View>
        </View>
      </GradientBackground>

      <View style={styles.body}>
        <View style={styles.row}>
          {actions.map((a, i) => (
            <Animated.View key={a.label} entering={enter(i)} style={styles.flex}>
              <Pressable onPress={a.go} style={({ pressed }) => [styles.action, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}>
                <View style={[styles.bubble, { backgroundColor: a.color + '22' }]}><a.Icon color={a.color} size={22} /></View>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }} numberOfLines={1}>{a.label}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>
        <View style={styles.row}>
          {tiles.map((x, i) => (
            <Pressable key={x.label} style={styles.flex} onPress={x.go}>
              <Card delay={180 + i * 60}>
                <View style={[styles.bubble, { backgroundColor: x.color + '22' }]}><x.Icon color={x.color} size={20} /></View>
                <Text style={[styles.v2, { color: colors.text }]}>{x.value}</Text>
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{x.label}</Text>
              </Card>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => navigation.navigate('Khata')}>
          <Card delay={300} style={styles.khata}>
            <View style={[styles.bubble, { backgroundColor: colors.danger + '22' }]}><BookOpen color={colors.danger} size={20} /></View>
            <View style={styles.flex}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{t('khata.title')}</Text>
              <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{data ? t('khata.homeSub', { count: data.owing }) : '–'}</Text>
            </View>
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 16 }}>{data ? money(data.udhaar) : ''}</Text>
            <ChevronRight color={colors.textMuted} size={18} />
          </Card>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pb: { paddingBottom: 24 },
  hero: { paddingHorizontal: 22, paddingBottom: 26, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { color: 'rgba(255,255,255,0.85)', fontSize: 15 },
  shop: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 2, letterSpacing: -0.5 },
  tag: { color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: '#fff', fontSize: 22, fontWeight: '800' },
  glass: { flexDirection: 'row', marginTop: 22, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 26, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  gl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  glK: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600' },
  glV: { color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 6 },
  sep: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 14 },
  body: { padding: 16, gap: 14 },
  row: { flexDirection: 'row', gap: 12 },
  action: { alignItems: 'center', gap: 8, paddingVertical: 18, borderRadius: 26, borderWidth: 1 },
  bubble: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  v2: { fontSize: 28, fontWeight: '800', marginTop: 10 },
  khata: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

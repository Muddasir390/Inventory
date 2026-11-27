import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Pencil, Printer, ScanLine } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { QuickStockModal } from '../../components/QuickStockModal';
import { Header, Loading, Thumb } from '../../components/ui';
import { getProductDetail } from '../../data/api';
import { useCart } from '../../store/cartStore';
import { useTheme } from '../../theme/ThemeContext';
import { dateTime, money, unitOf } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

/** Read-only overview of one product: price, stock and recent sales, with quick actions. */
export const ProductDetailScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id, fromScan } = route.params as { id: string; fromScan?: boolean };
  const { data, error, reload } = useFocusLoad(() => getProductDetail(id), [id]);
  const [stockOpen, setStockOpen] = useState(false);
  const add = useCart(s => s.add);
  const inBill = useCart(s => s.items.find(i => i.product.id === id)?.qty ?? 0);

  if (!data) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.bg }]}>
        <Header title={t('detail.title')} />
        {error ? <Text style={[styles.err, { color: colors.danger }]}>{error}</Text> : <Loading />}
      </View>
    );
  }

  const { product: p, category, sold, lastSoldAt, lastRestock } = data;
  const unit = unitOf(p.unit);
  const isLow = p.stock <= p.low_stock_level;
  const perUnit = p.sale_price - p.purchase_price;
  const margin = p.sale_price > 0 ? Math.round((perUnit / p.sale_price) * 100) : 0;

  const addToBill = () => {
    if (!add(p)) Alert.alert(t('common.error'), p.stock <= 0 ? t('stock.outOf') : t('stock.onlyLeft', { n: p.stock }));
  };

  const Stat = ({ k, v, color }: { k: string; v: string; color?: string }) => (
    <View style={styles.flex}>
      <Text style={[styles.k, { color: colors.textMuted }]}>{k}</Text>
      <Text style={[styles.v, { color: color ?? colors.text }]} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
    </View>
  );
  const Line = ({ k, v, color }: { k: string; v: string; color?: string }) => (
    <View style={styles.line}>
      <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{k}</Text>
      <Text style={{ color: color ?? colors.text, fontWeight: '700', flexShrink: 1, textAlign: 'right' }}>{v}</Text>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header
        title={t('detail.title')}
        right={
          <Pressable onPress={() => navigation.navigate('ProductForm', { id })} hitSlop={10}
            style={[styles.hBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Pencil color={colors.primary} size={18} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.pad}>
        <Card>
          <View style={styles.top}>
            <Thumb uri={p.image_url} size={72} />
            <View style={styles.flex}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>{p.name}</Text>
              {category ? <Text style={{ color: colors.textMuted, fontWeight: '600' }} numberOfLines={1}>{category}</Text> : null}
              <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>
                {[p.barcode, p.sku].filter(Boolean).join(' · ') || '—'}
              </Text>
            </View>
          </View>
        </Card>

        <Card delay={40}>
          <Text style={[styles.h, { color: colors.text }]}>{t('detail.price')}</Text>
          <View style={styles.row}>
            <Stat k={t('detail.salePrice')} v={money(p.sale_price)} />
            <Stat k={t('detail.cost')} v={money(p.purchase_price)} />
            <Stat k={`${t('detail.perUnit')} (${margin}%)`} v={money(perUnit)} color={perUnit < 0 ? colors.danger : colors.success} />
          </View>
        </Card>

        <Card delay={80}>
          <View style={styles.stockHead}>
            <View style={styles.flex}>
              <Text style={[styles.h, { color: colors.text }]}>{t('stock.inStockNow')}</Text>
              <Text style={[styles.big, { color: isLow ? colors.danger : colors.text }]}>
                {p.stock} <Text style={styles.unit}>{unit}</Text>
              </Text>
            </View>
            <Pressable onPress={() => setStockOpen(true)} style={[styles.pill, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>{t('stock.addMore')}</Text>
            </Pressable>
          </View>
          {isLow ? (
            <View style={[styles.warn, { backgroundColor: colors.danger + '1A' }]}>
              <AlertTriangle color={colors.danger} size={16} />
              <Text style={{ color: colors.danger, fontWeight: '700' }}>
                {p.stock <= 0 ? t('stock.outOf') : t('detail.lowWarn', { n: p.low_stock_level })}
              </Text>
            </View>
          ) : null}
          <Line k={t('products.lowLevel')} v={`${p.low_stock_level} ${unit}`} />
          <Line
            k={t('detail.lastRestock')}
            v={lastRestock ? `+${lastRestock.qty} ${unit} · ${dateTime(lastRestock.at)}${lastRestock.supplier ? ` · ${lastRestock.supplier}` : ''}` : t('detail.never')}
          />
        </Card>

        <Card delay={120}>
          <Text style={[styles.h, { color: colors.text }]}>{t('detail.sold')}</Text>
          <View style={styles.row}>
            <Stat k={t('profit.today')} v={`${sold.today} ${unit}`} />
            <Stat k={t('profit.7d')} v={`${sold.d7} ${unit}`} />
            <Stat k={t('profit.30d')} v={`${sold.d30} ${unit}`} />
          </View>
          <Line k={t('detail.revenue30')} v={money(sold.revenue30)} />
          <Line k={t('detail.profit30')} v={money(sold.profit30)} color={sold.profit30 < 0 ? colors.danger : colors.success} />
          <Line k={t('detail.lastSold')} v={lastSoldAt ? dateTime(lastSoldAt) : t('detail.never')} />
        </Card>

        <View style={styles.actions}>
          <Button
            title={inBill > 0 ? `${t('scan.addToBill')}  •  ${inBill} ${t('scan.inBill')}` : t('scan.addToBill')}
            disabled={p.stock <= inBill}
            onPress={addToBill}
          />
          {inBill > 0 ? (
            <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Sell' })} style={styles.link}>
              <Text style={{ color: colors.primary, fontWeight: '800' }}>{t('scan.viewBill')}</Text>
            </Pressable>
          ) : null}
          {p.barcode ? (
            <Pressable onPress={() => navigation.navigate('Labels', { productId: id })} style={styles.link}>
              <Printer color={colors.primary} size={18} />
              <Text style={{ color: colors.primary, fontWeight: '800' }}>{t('labels.print')}</Text>
            </Pressable>
          ) : null}
          {fromScan ? (
            <Pressable onPress={() => navigation.replace('Scanner', { mode: 'lookup' })} style={styles.link}>
              <ScanLine color={colors.primary} size={18} />
              <Text style={{ color: colors.primary, fontWeight: '800' }}>{t('detail.scanAnother')}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <QuickStockModal
        product={stockOpen ? p : null}
        onClose={() => setStockOpen(false)}
        onDone={() => { setStockOpen(false); reload(); }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, paddingBottom: 40, gap: 14 },
  err: { padding: 24, textAlign: 'center', fontWeight: '600' },
  hBtn: { width: 42, height: 42, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: 20, fontWeight: '800' },
  h: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  k: { fontSize: 12, fontWeight: '600' },
  v: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  stockHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { fontSize: 32, fontWeight: '800', marginTop: -6 },
  unit: { fontSize: 15, fontWeight: '600' },
  pill: { paddingHorizontal: 18, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, marginTop: 10 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 10 },
  actions: { gap: 4, marginTop: 4 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44 },
});

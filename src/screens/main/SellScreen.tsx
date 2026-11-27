import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Minus, Plus, ScanLine, Search, Trash2 } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { QuickStockModal } from '../../components/QuickStockModal';
import { Product } from '../../data/types';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Empty, Header, Row, Thumb } from '../../components/ui';
import { listProducts } from '../../data/api';
import { useCart } from '../../store/cartStore';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/palette';
import { computeTotals } from '../../utils/calc';
import { money, num } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

export const SellScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data } = useFocusLoad(listProducts);
  const cart = useCart();
  const taxPct = useShop(s => s.shop?.tax_percent ?? 0);
  const [q, setQ] = useState('');
  const [warn, setWarn] = useState<string | null>(null);
  const [stockFor, setStockFor] = useState<Product | null>(null);

  // the bill keeps product copies; refresh them so price/stock edits elsewhere apply here
  useEffect(() => {
    if (data) useCart.getState().sync(data);
  }, [data]);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return (data ?? [])
      .filter(p => p.name.toLowerCase().includes(s) || p.barcode?.toLowerCase() === s || p.sku?.toLowerCase() === s)
      .slice(0, 6);
  }, [data, q]);

  const totals = computeTotals(
    cart.items.map(i => ({ qty: i.qty, unit_price: i.product.sale_price, discount: i.discount })),
    cart.discountType, cart.discountValue, taxPct,
  );
  const count = cart.items.reduce((s, i) => s + i.qty, 0);

  const tryAdd = (p: Product) => {
    if (p.stock <= 0) {
      setStockFor(p); // out of stock → add stock right here
    } else if (!cart.add(p)) {
      setWarn(`${p.name}: ${t('stock.onlyLeft', { n: p.stock })}`);
      setTimeout(() => setWarn(null), 2200);
    }
    setQ('');
  };

  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header
        title={t('tabs.sell')}
        back={false}
        right={cart.items.length ? (
          <Pressable onPress={cart.clear} hitSlop={10}><Text style={[styles.link, { color: colors.primary }]}>{t('sell.clear')}</Text></Pressable>
        ) : undefined}
      />
      <View style={styles.pad}>
        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={q} onChangeText={setQ} placeholder={t('sell.searchHint')} placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }]}
            onSubmitEditing={() => { if (matches[0]) tryAdd(matches[0]); }}
          />
          <Pressable onPress={() => navigation.navigate('Scanner', { mode: 'sell' })} hitSlop={8}>
            <ScanLine size={22} color={colors.primary} />
          </Pressable>
        </View>
        {warn ? <Text style={{ color: colors.danger, marginTop: 8, fontWeight: '600' }}>{warn}</Text> : null}
        {matches.length ? (
          <View style={[styles.drop, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {matches.map(p => (
              <Pressable key={p.id} onPress={() => tryAdd(p)} style={styles.dropRow}>
                <Thumb uri={p.image_url} size={36} />
                <Text style={[styles.flex, { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>{p.name}</Text>
                <Text style={{ color: colors.textMuted }}>{p.stock}</Text>
                <Text style={{ color: colors.primary, fontWeight: '800' }}>{money(p.sale_price)}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <FlatList
        data={cart.items}
        keyExtractor={i => i.product.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={<Empty text={t('sell.empty')} />}
        renderItem={({ item, index }) => (
          <Row index={index} style={styles.cartRow}>
            <View style={styles.cartTop}>
              <View style={styles.flex}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }} numberOfLines={1}>{item.product.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{money(item.product.sale_price)} × {item.qty}</Text>
              </View>
              <Text style={{ color: colors.text, fontWeight: '800' }}>
                {money(Math.max(item.qty * item.product.sale_price - item.discount, 0))}
              </Text>
              <Pressable onPress={() => cart.remove(item.product.id)} hitSlop={10}><Trash2 size={18} color={colors.danger} /></Pressable>
            </View>
            <View style={styles.cartBottom}>
              <View style={[styles.stepper, { backgroundColor: colors.surfaceAlt }]}>
                <Pressable onPress={() => item.qty <= 1 ? cart.remove(item.product.id) : cart.setQty(item.product.id, item.qty - 1)} style={styles.stepBtn}><Minus size={16} color={colors.text} /></Pressable>
                <QtyInput
                  qty={item.qty}
                  max={item.product.stock}
                  color={colors.text}
                  onChange={n => cart.setQty(item.product.id, n)}
                  onOverMax={() => {
                    setWarn(`${item.product.name}: ${t('stock.onlyLeft', { n: item.product.stock })}`);
                    setTimeout(() => setWarn(null), 2200);
                  }}
                />
                <Pressable onPress={() => cart.setQty(item.product.id, item.qty + 1)} style={styles.stepBtn}><Plus size={16} color={colors.text} /></Pressable>
              </View>
              <View style={styles.flex} />
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t('sell.discount')}</Text>
              <TextInput
                defaultValue={item.discount ? String(item.discount) : ''}
                onChangeText={v => cart.setLineDiscount(item.product.id, num(v))}
                keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.textMuted}
                style={[styles.disc, { color: colors.text, backgroundColor: colors.surfaceAlt }]}
              />
            </View>
          </Row>
        )}
      />

      {cart.items.length ? (
        <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.flex}>
            <Text style={{ color: colors.textMuted }}>{count} {t('sell.items')}</Text>
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{money(totals.total)}</Text>
          </View>
          <View style={{ width: 160 }}>
            <Button title={t('sell.checkout')} onPress={() => navigation.navigate('Checkout')} />
          </View>
        </View>
      ) : null}
      <QuickStockModal
        product={stockFor}
        reason={stockFor ? t('stock.outOf') : undefined}
        actionLabel={t('stock.addAndSell')}
        onClose={() => setStockFor(null)}
        onDone={p => { setStockFor(null); cart.add(p); }}
      />
    </KeyboardScreen>
  );
};

/**
 * Quantity box between the − / + buttons. Typing updates the bill as you go (capped at stock);
 * leaving it empty or 0 puts the previous quantity back, so a line is only removed with − or the bin.
 */
const QtyInput = ({ qty, max, color, onChange, onOverMax }: {
  qty: number; max: number; color: string; onChange: (n: number) => void; onOverMax: () => void;
}) => {
  const [text, setText] = useState(String(qty));
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setText(String(qty));
  }, [qty]);
  return (
    <TextInput
      value={text}
      onFocus={() => { editing.current = true; }}
      onChangeText={v => {
        const clean = v.replace(',', '.').replace(/[^0-9.]/g, '').replace(/^(\d*\.\d{0,2}).*$/, '$1');
        setText(clean);
        const n = parseFloat(clean);
        if (!(n > 0)) return;
        if (n > max) {
          onOverMax();
          setText(String(max));
          onChange(max);
        } else onChange(n);
      }}
      onEndEditing={() => {
        editing.current = false;
        const n = parseFloat(text);
        if (!(n > 0)) setText(String(qty));
      }}
      keyboardType="decimal-pad"
      selectTextOnFocus
      maxLength={7}
      style={[styles.qty, { color }]}
    />
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  link: { color: '#fff', fontWeight: '700' },
  pad: { padding: 16, paddingBottom: 4, zIndex: 5 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1 },
  input: { flex: 1, height: 50, fontSize: 15 },
  drop: { marginTop: 8, borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  dropRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
  list: { padding: 16, paddingBottom: 24, flexGrow: 1 },
  sep: { height: 10 },
  cartRow: { flexDirection: 'column', alignItems: 'stretch', gap: 10 },
  cartTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 12 },
  stepBtn: { width: 36, height: 34, alignItems: 'center', justifyContent: 'center' },
  qty: { minWidth: 44, height: 34, paddingVertical: 0, paddingHorizontal: 4, textAlign: 'center', fontWeight: '800', fontSize: 15 },
  disc: { width: 72, height: 34, borderRadius: 10, textAlign: 'center', paddingVertical: 0 },
  bar: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, borderTopWidth: 1 },
});

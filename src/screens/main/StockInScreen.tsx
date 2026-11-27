import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { PackPrice, PackPriceField, unitCost } from '../../components/PackPriceField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Chip, Header, Row, Thumb } from '../../components/ui';
import { addStock, listProducts } from '../../data/api';
import { Product } from '../../data/types';
import { useTheme } from '../../theme/ThemeContext';
import { money, num, unitOf } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

/** Purchase / stock-in screen: this is where the owner records the (private) purchase rate. */
export const StockInScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data } = useFocusLoad(listProducts);
  const [sel, setSel] = useState<Product | null>(null);
  const [q, setQ] = useState('');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState<PackPrice>({ price: '', per: '1' });
  const [supplier, setSupplier] = useState('');
  const [mode, setMode] = useState<'purchase' | 'adjustment'>('purchase');
  const [busy, setBusy] = useState(false);

  const preset = route.params?.productId;
  const product = sel ?? data?.find(p => p.id === preset) ?? null;
  useEffect(() => {
    if (product && !cost.price) setCost({ price: product.purchase_price ? String(product.purchase_price) : '', per: '1' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? (data ?? []).filter(p => p.name.toLowerCase().includes(s) || p.barcode?.includes(s)).slice(0, 6) : [];
  }, [data, q]);

  const save = async () => {
    if (!product || !num(qty)) return Alert.alert(t('common.error'), t('stock.needQty'));
    setBusy(true);
    try {
      const signed = mode === 'adjustment' ? num(qty) : Math.abs(num(qty));
      await addStock({
        product: product.id, qty: signed, type: mode,
        cost: mode === 'purchase' && cost.price.trim() ? unitCost(cost) : null,
        supplier: supplier.trim() || null,
      });
      navigation.goBack();
    } catch (e: any) { Alert.alert(t('common.error'), e.message); } finally { setBusy(false); }
  };

  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header title={t('stock.title')} />
      <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <View style={styles.chips}>
          <Chip label={t('stock.purchase')} active={mode === 'purchase'} onPress={() => setMode('purchase')} />
          <Chip label={t('stock.adjustment')} active={mode === 'adjustment'} onPress={() => setMode('adjustment')} />
        </View>
        {product ? (
          <Pressable onPress={() => { setSel(null); navigation.setParams({ productId: undefined }); }}>
            <Row style={styles.mb}>
              <Thumb uri={product.image_url} />
              <View style={styles.flex}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{product.name}</Text>
                <Text style={{ color: colors.textMuted }}>
                  {t('stock.current')}: {product.stock} {product.unit} · {t('products.purchasePrice')}: {money(product.purchase_price)}
                </Text>
              </View>
            </Row>
          </Pressable>
        ) : (
          <>
            <TextField label={t('products.search')} value={q} onChangeText={setQ} />
            <FlatList
              scrollEnabled={false}
              data={matches}
              keyExtractor={p => p.id}
              ItemSeparatorComponent={() => <View style={styles.sep} />}
              renderItem={({ item }) => (
                <Pressable onPress={() => { setSel(item); setCost({ price: item.purchase_price ? String(item.purchase_price) : '', per: '1' }); }}>
                  <Row><Thumb uri={item.image_url} size={40} /><Text style={{ color: colors.text, fontWeight: '700' }}>{item.name}</Text></Row>
                </Pressable>
              )}
            />
          </>
        )}
        <TextField label={mode === 'purchase' ? t('stock.qtyIn') : t('stock.qtyAdjust')} value={qty} onChangeText={setQty} keyboardType="numbers-and-punctuation" />
        {mode === 'purchase' ? (
          <>
            <PackPriceField value={cost} onChange={setCost} unit={unitOf(product?.unit)} />
            <TextField label={t('stock.supplier')} value={supplier} onChangeText={setSupplier} />
          </>
        ) : null}
        <Button title={t('common.save')} onPress={save} loading={busy} />
      </ScrollView>
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 20 },
  chips: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  mb: { marginBottom: 16 },
  sep: { height: 8 },
});

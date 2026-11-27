import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera, ScanLine, Sparkles } from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { QuickStockModal } from '../../components/QuickStockModal';
import { Button } from '../../components/Button';
import { BarcodeView } from '../../components/BarcodeView';
import { TextField } from '../../components/TextField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Chip, Header, Label, Loading, Thumb } from '../../components/ui';
import {
  archiveProduct,
  createCategory,
  createProduct,
  getProduct,
  listCategories,
  updateProduct,
} from '../../data/api';
import { Category, Product } from '../../data/types';
import { useScan } from '../../store/scanStore';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { generateBarcode } from '../../utils/barcode';
import { num, unitOf } from '../../utils/format';
import { pickAndUploadImage } from '../../utils/upload';

const UNITS = ['pcs', 'kg', 'g', 'litre', 'm', 'box', 'pair', 'dozen'];

export const ProductFormScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const id: string | undefined = route.params?.id;
  const shop = useShop(s => s.shop);
  const [ready, setReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [cats, setCats] = useState<Category[]>([]);
  const [newCat, setNewCat] = useState('');
  const [prod, setProd] = useState<Product | null>(null);
  const [stockOpen, setStockOpen] = useState(false);
  const [f, setF] = useState({
    name: '', barcode: '', sku: '', sale: '', purchase: '', stock: '', low: '5', unit: 'pcs',
    category_id: null as string | null, image_url: null as string | null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (v: any) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    listCategories().then(setCats).catch(() => {});
    if (id) {
      getProduct(id).then(p => {
        setProd(p);
        setF({
          name: p.name, barcode: p.barcode ?? '', sku: p.sku ?? '',
          sale: String(p.sale_price), purchase: String(p.purchase_price),
          stock: String(p.stock), low: String(p.low_stock_level), unit: unitOf(p.unit),
          category_id: p.category_id, image_url: p.image_url,
        });
        setReady(true);
      }).catch(e => Alert.alert(t('common.error'), e.message));
    }
  }, [id, t]);

  // pick up a barcode returned from the scanner
  useFocusEffect(
    React.useCallback(() => {
      const code = useScan.getState().code;
      if (code) {
        setF(p => ({ ...p, barcode: code }));
        useScan.getState().set(null);
      }
    }, []),
  );

  const addCategory = async () => {
    if (!newCat.trim()) return;
    try {
      const c = await createCategory(newCat.trim());
      setCats(p => [...p, c].sort((a, b) => a.name.localeCompare(b.name)));
      set('category_id')(c.id);
      setNewCat('');
    } catch (e: any) { Alert.alert(t('common.error'), e.message); }
  };

  const pickImage = async () => {
    if (!shop) return;
    try {
      const url = await pickAndUploadImage(shop.id);
      if (url) set('image_url')(url);
    } catch (e: any) { Alert.alert(t('common.error'), e.message); }
  };

  const save = async () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = t('validation.required');
    if (!f.sale.trim()) e.sale = t('validation.required');
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const payload = {
      name: f.name.trim(),
      barcode: f.barcode.trim() || null,
      sku: f.sku.trim() || null,
      sale_price: num(f.sale),
      purchase_price: num(f.purchase),
      low_stock_level: num(f.low),
      unit: f.unit.trim() || 'pcs',
      category_id: f.category_id,
      image_url: f.image_url,
    };
    try {
      if (id) await updateProduct(id, payload);
      else await createProduct(payload, num(f.stock));
      navigation.goBack();
    } catch (err: any) {
      const m = String(err.message);
      Alert.alert(t('common.error'), m.includes('products_shop_barcode_uq') ? t('products.dupBarcode') : m);
    } finally { setSaving(false); }
  };

  const remove = () =>
    Alert.alert(t('products.deleteTitle'), t('products.deleteMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => {
          try { await archiveProduct(id!); navigation.goBack(); } catch (e: any) { Alert.alert(t('common.error'), e.message); }
      } },
    ]);

  if (!ready) return <Loading />;

  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header title={id ? t('products.edit') : t('products.add')} />
      <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <Pressable onPress={pickImage} style={styles.photo}>
          <Thumb uri={f.image_url} size={96} />
          <View style={[styles.cam, { backgroundColor: colors.primary }]}><Camera size={14} color="#fff" /></View>
        </Pressable>

        {id && prod ? (
          <View style={[styles.stockCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.flex}>
              <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{t('stock.inStockNow')}</Text>
              <Text style={{ color: prod.stock <= prod.low_stock_level ? colors.danger : colors.text, fontSize: 28, fontWeight: '800' }}>
                {prod.stock} <Text style={{ fontSize: 14, fontWeight: '600' }}>{unitOf(prod.unit)}</Text>
              </Text>
            </View>
            <Pressable onPress={() => setStockOpen(true)} style={[styles.stockBtn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>{t('stock.addMore')}</Text>
            </Pressable>
          </View>
        ) : null}

        <TextField label={t('products.name')} value={f.name} onChangeText={set('name')} error={errors.name} />

        <Label>{t('products.category')}</Label>
        <View style={styles.wrap}>
          <Chip label={t('products.none')} active={!f.category_id} onPress={() => set('category_id')(null)} />
          {cats.map(c => <Chip key={c.id} label={c.name} active={f.category_id === c.id} onPress={() => set('category_id')(c.id)} />)}
        </View>
        <View style={styles.inline}>
          <View style={styles.flex}><TextField label={t('products.newCategory')} value={newCat} onChangeText={setNewCat} /></View>
          <Pressable onPress={addCategory} style={[styles.addBtn, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>{t('common.add')}</Text>
          </Pressable>
        </View>

        <TextField
          label={t('products.barcode')} value={f.barcode} onChangeText={set('barcode')} keyboardType="default" autoCapitalize="none"
          icon={
            <View style={styles.inline}>
              <Pressable hitSlop={8} onPress={() => navigation.navigate('Scanner', { mode: 'form' })}><ScanLine size={20} color={colors.primary} /></Pressable>
              <Pressable hitSlop={8} onPress={() => set('barcode')(generateBarcode())}><Sparkles size={20} color={colors.primaryAlt} /></Pressable>
            </View>
          }
        />
        {f.barcode ? (
          <View style={styles.bc}>
            <BarcodeView value={f.barcode} height={60} />
            {id ? (
              <Pressable onPress={() => navigation.navigate('Labels', { productId: id })} style={{ marginTop: 10 }}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('labels.print')}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <TextField label={t('products.sku')} value={f.sku} onChangeText={set('sku')} />
        <TextField label={t('products.salePrice')} value={f.sale} onChangeText={set('sale')} keyboardType="decimal-pad" error={errors.sale} />
        <TextField label={t('products.purchasePrice')} value={f.purchase} onChangeText={set('purchase')} keyboardType="decimal-pad" />
        {!id ? <TextField label={t('products.openingStock')} value={f.stock} onChangeText={set('stock')} keyboardType="decimal-pad" /> : null}
        <Label>{t('products.unit')}</Label>
        <View style={styles.wrap}>
          {UNITS.map(u => <Chip key={u} label={u} active={f.unit === u} onPress={() => set('unit')(u)} />)}
        </View>
        <TextField label={t('products.lowLevel')} value={f.low} onChangeText={set('low')} keyboardType="decimal-pad" />

        <Button title={t('common.save')} onPress={save} loading={saving} />
        {id ? (
          <>
            <View style={{ height: 10 }} />
            <Button variant="ghost" title={t('stock.adjust')} onPress={() => navigation.navigate('StockIn', { productId: id })} />
            <Pressable onPress={remove} style={{ alignSelf: 'center', marginTop: 14 }}>
              <Text style={{ color: colors.danger, fontWeight: '700' }}>{t('common.delete')}</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
      <QuickStockModal
        product={stockOpen ? prod : null}
        onClose={() => setStockOpen(false)}
        onDone={p => { setProd(p); setStockOpen(false); set('purchase')(String(p.purchase_price)); }}
      />
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 20, paddingBottom: 48 },
  photo: { alignSelf: 'center', marginBottom: 18 },
  cam: { position: 'absolute', right: -4, bottom: -4, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addBtn: { height: 52, paddingHorizontal: 16, borderRadius: 16, justifyContent: 'center', marginTop: 6 },
  stockCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 18 },
  stockBtn: { paddingHorizontal: 18, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bc: { alignItems: 'center', marginBottom: 16 },
});

import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PackagePlus, X } from 'lucide-react-native';
import { addStock } from '../data/api';
import { Product } from '../data/types';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/palette';
import { num, unitOf } from '../utils/format';
import { Button } from './Button';
import { TextField } from './TextField';

type Props = {
  product: Product | null;
  /** Optional heading line, e.g. "Out of stock". */
  reason?: string;
  actionLabel?: string;
  onClose: () => void;
  onDone: (updated: Product) => void;
};

/** One-tap stock entry used from the scanner, the sell screen, the product list and the product form. */
export const QuickStockModal = ({ product, reason, actionLabel, onClose, onDone }: Props) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (product) {
      setQty('');
      setCost(product.purchase_price ? String(product.purchase_price) : '');
    }
  }, [product]);

  const save = async () => {
    const q = num(qty);
    if (!product || q <= 0) return Alert.alert(t('common.error'), t('stock.needQty'));
    setBusy(true);
    try {
      const stock = await addStock({
        product: product.id,
        qty: q,
        type: 'purchase',
        cost: cost.trim() ? num(cost) : null,
        supplier: null,
      });
      onDone({ ...product, stock: Number(stock), purchase_price: cost.trim() ? num(cost) : product.purchase_price });
    } catch (e: any) {
      Alert.alert(t('common.error'), e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={!!product} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        {product ? (
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <View style={styles.top}>
              <View style={[styles.icon, { backgroundColor: colors.primary + '22' }]}>
                <PackagePlus color={colors.primary} size={22} />
              </View>
              <View style={styles.fill}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{product.name}</Text>
                <Text style={{ color: reason ? colors.danger : colors.textMuted, fontWeight: '600' }}>
                  {reason ?? `${t('stock.current')}: ${product.stock} ${unitOf(product.unit)}`}
                </Text>
              </View>
              <Pressable onPress={onClose} hitSlop={10}><X color={colors.textMuted} size={22} /></Pressable>
            </View>
            <TextField label={t('stock.qtyToAdd')} value={qty} onChangeText={setQty} keyboardType="decimal-pad" autoFocus />
            <TextField label={t('products.purchasePrice')} value={cost} onChangeText={setCost} keyboardType="decimal-pad" />
            <Button title={actionLabel ?? t('stock.addStock')} onPress={save} loading={busy} />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' } as object,
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingBottom: 28, borderTopLeftRadius: radius.lg + 4, borderTopRightRadius: radius.lg + 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
});

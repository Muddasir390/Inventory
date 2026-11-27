import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Segmented } from '../../components/Segmented';
import { TextField } from '../../components/TextField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Header, Label } from '../../components/ui';
import { createSale } from '../../data/api';
import { useCart } from '../../store/cartStore';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { computeTotals } from '../../utils/calc';
import { money, num } from '../../utils/format';

export const CheckoutScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const cart = useCart();
  const taxPct = useShop(s => s.shop?.tax_percent ?? 0);
  const [method, setMethod] = useState('cash');
  const [paid, setPaid] = useState('');
  const [busy, setBusy] = useState(false);

  const totals = computeTotals(
    cart.items.map(i => ({ qty: i.qty, unit_price: i.product.sale_price, discount: i.discount })),
    cart.discountType, cart.discountValue, taxPct,
  );
  const paidNum = paid.trim() === '' ? totals.total : num(paid);

  const complete = async () => {
    setBusy(true);
    try {
      const id = await createSale({
        items: cart.items.map(i => ({
          product_id: i.product.id, qty: i.qty, unit_price: i.product.sale_price, discount: i.discount,
        })),
        discount: totals.discount,
        customer_name: cart.customerName.trim() || null,
        customer_phone: cart.customerPhone.trim() || null,
        payment_method: method,
        paid: paidNum,
      });
      cart.clear();
      navigation.replace('Receipt', { saleId: id });
    } catch (e: any) {
      Alert.alert(t('common.error'), e.message);
    } finally { setBusy(false); }
  };

  const line = (k: string, v: string, bold?: boolean) => (
    <View style={styles.line}>
      <Text style={{ color: bold ? colors.text : colors.textMuted, fontWeight: bold ? '800' : '500', fontSize: bold ? 18 : 14 }}>{k}</Text>
      <Text style={{ color: colors.text, fontWeight: bold ? '800' : '600', fontSize: bold ? 18 : 14 }}>{v}</Text>
    </View>
  );

  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header title={t('sell.checkout')} />
      <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <Card>
          <Label>{t('sell.customer')}</Label>
          <TextField label={t('sell.customerName')} value={cart.customerName} onChangeText={v => cart.setCustomer(v, cart.customerPhone)} />
          <TextField label={t('sell.customerPhone')} value={cart.customerPhone} onChangeText={v => cart.setCustomer(cart.customerName, v)} keyboardType="phone-pad" />
        </Card>
        <Card delay={80}>
          <Label>{t('sell.billDiscount')}</Label>
          <Segmented
            value={cart.discountType}
            onChange={v => cart.setBillDiscount(v, cart.discountValue)}
            options={[{ value: 'amount', label: 'PKR' }, { value: 'percent', label: '%' }]}
          />
          <View style={{ height: 12 }} />
          <TextField
            label={t('sell.discount')}
            defaultValue={cart.discountValue ? String(cart.discountValue) : ''}
            onChangeText={v => cart.setBillDiscount(cart.discountType, num(v))}
            keyboardType="decimal-pad"
          />
        </Card>
        <Card delay={160}>
          <Label>{t('sell.payment')}</Label>
          <Segmented
            value={method} onChange={setMethod}
            options={[
              { value: 'cash', label: t('sell.cash') },
              { value: 'card', label: t('sell.card') },
              { value: 'online', label: t('sell.online') },
              { value: 'credit', label: t('sell.credit') },
            ]}
          />
          <View style={{ height: 12 }} />
          <TextField label={t('sell.paidAmount')} value={paid} onChangeText={setPaid} keyboardType="decimal-pad" placeholder={String(totals.total)} />
        </Card>
        <Card delay={240}>
          {line(t('sell.subtotal'), money(totals.subtotal))}
          {totals.discount > 0 ? line(t('sell.discount'), `- ${money(totals.discount)}`) : null}
          {totals.tax > 0 ? line(`${t('sell.tax')} (${taxPct}%)`, money(totals.tax)) : null}
          {line(t('sell.total'), money(totals.total), true)}
          {paidNum < totals.total ? line(t('sell.balance'), money(totals.total - paidNum)) : null}
        </Card>
        <Button title={t('sell.complete')} onPress={complete} loading={busy} />
      </ScrollView>
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, gap: 14, paddingBottom: 40 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
});

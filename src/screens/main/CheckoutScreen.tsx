import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Segmented } from '../../components/Segmented';
import { TextField } from '../../components/TextField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Header, Label } from '../../components/ui';
import { createSale, findCustomerByPhone, listProducts } from '../../data/api';
import { Customer } from '../../data/types';
import { isPhone } from '../../utils/phone';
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
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  // undefined = not looked up yet, null = no khata for this number
  const [match, setMatch] = useState<Customer | null | undefined>(undefined);
  const credit = method === 'credit';

  // prices or stock may have changed since items were added; show the bill that will really be charged
  useEffect(() => {
    listProducts().then(ps => useCart.getState().sync(ps)).catch(() => {});
    useShop.getState().load().catch(() => {});
  }, []);

  // find an existing khata as soon as a full phone number is typed
  useEffect(() => {
    setMatch(undefined);
    if (!credit || !isPhone(cart.customerPhone)) return;
    let live = true;
    const timer = setTimeout(() => {
      findCustomerByPhone(cart.customerPhone)
        .then(c => {
          if (!live) return;
          setMatch(c);
          if (c && !useCart.getState().customerName.trim()) cart.setCustomer(c.name, useCart.getState().customerPhone);
        })
        .catch(() => live && setMatch(undefined));
    }, 350);
    return () => { live = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credit, cart.customerPhone]);

  const totals = computeTotals(
    cart.items.map(i => ({ qty: i.qty, unit_price: i.product.sale_price, discount: i.discount })),
    cart.discountType, cart.discountValue, taxPct,
  );
  // a credit sale with the box left empty means nothing was paid now
  const paidNum = Math.min(paid.trim() === '' ? (credit ? 0 : totals.total) : num(paid), totals.total);
  const extraNum = credit ? Math.max(num(extra), 0) : 0;
  const toKhata = credit ? Math.max(totals.total - paidNum, 0) + extraNum : 0;

  const complete = async () => {
    if (credit) {
      const e: typeof errors = {};
      if (!cart.customerName.trim()) e.name = t('validation.required');
      if (!isPhone(cart.customerPhone)) e.phone = t('validation.phone');
      setErrors(e);
      if (Object.keys(e).length) return;
    }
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
        // empty box on a cash/card sale means paid in full; let the server use its own total
        paid: !credit && paid.trim() === '' ? null : paidNum,
        khataExtra: extraNum,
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
          <TextField
            label={credit ? t('khata.nameReq') : t('sell.customerName')} value={cart.customerName} error={credit ? errors.name : null}
            onChangeText={v => cart.setCustomer(v, cart.customerPhone)}
          />
          <TextField
            label={credit ? t('khata.phoneReq') : t('sell.customerPhone')} value={cart.customerPhone} error={credit ? errors.phone : null}
            onChangeText={v => cart.setCustomer(cart.customerName, v)} keyboardType="phone-pad"
          />
          {credit && match !== undefined ? (
            <View style={[styles.khata, { backgroundColor: colors.surfaceAlt }]}>
              <BookOpen size={16} color={colors.primary} />
              <Text style={[styles.flex, { color: colors.text, fontWeight: '600' }]}>
                {match
                  ? t('khata.existing', { name: match.name, amount: money(match.balance) })
                  : t('khata.willCreate')}
              </Text>
            </View>
          ) : null}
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
              { value: 'credit', label: t('sell.credit') },
            ]}
          />
          <View style={{ height: 12 }} />
          <TextField
            label={credit ? t('khata.paidNow') : t('sell.paidAmount')} value={paid} onChangeText={setPaid}
            keyboardType="decimal-pad" placeholder={credit ? '0' : String(totals.total)}
          />
          {credit ? (
            <TextField label={t('khata.extra')} value={extra} onChangeText={setExtra} keyboardType="decimal-pad" placeholder="0" />
          ) : null}
        </Card>
        <Card delay={240}>
          {line(t('sell.subtotal'), money(totals.subtotal))}
          {totals.discount > 0 ? line(t('sell.discount'), `- ${money(totals.discount)}`) : null}
          {totals.tax > 0 ? line(`${t('sell.tax')} (${taxPct}%)`, money(totals.tax)) : null}
          {line(t('sell.total'), money(totals.total), true)}
          {paidNum < totals.total ? line(t('sell.balance'), money(totals.total - paidNum)) : null}
          {credit && extraNum > 0 ? line(t('khata.extraLine'), money(extraNum)) : null}
          {credit ? line(t('khata.toKhata'), money(toKhata), true) : null}
          {credit && match ? line(t('khata.newBalance'), money(match.balance + toKhata)) : null}
        </Card>
        <Button title={t('sell.complete')} onPress={complete} loading={busy} disabled={cart.items.length === 0} />
      </ScrollView>
    </KeyboardScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, gap: 14, paddingBottom: 40 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  khata: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, marginTop: -2 },
});

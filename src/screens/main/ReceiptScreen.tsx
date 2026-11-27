import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Header, Loading } from '../../components/ui';
import { getSale, voidSale } from '../../data/api';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { printHtml, receiptHtml, sharePdf } from '../../utils/documents';
import { dateTime, money } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

export const ReceiptScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const shop = useShop(s => s.shop);
  const id: string = route.params.saleId;
  const { data: sale, error, reload } = useFocusLoad(() => getSale(id), [id]);
  if (error && !sale) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.bg }]}>
        <Header title={t('receipt.invoice')} />
        <Text style={{ color: colors.danger, padding: 24, textAlign: 'center', fontWeight: '600' }}>{error}</Text>
      </View>
    );
  }
  if (!sale || !shop) return <Loading />;
  const items = sale.sale_items ?? [];
  const html = () => receiptHtml(shop, sale, items);
  const run = (fn: () => Promise<any>) => fn().catch(e => Alert.alert(t('common.error'), e.message));

  const doVoid = () =>
    Alert.alert(t('receipt.voidTitle'), t('receipt.voidMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('receipt.void'), style: 'destructive', onPress: () => run(async () => { await voidSale(id); await reload(); }) },
    ]);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header title={`${t('receipt.invoice')} #${sale.invoice_no}`} />
      <ScrollView contentContainerStyle={styles.pad}>
        <Card>
          <View style={styles.center}>
            {sale.status === 'void' ? <XCircle size={40} color={colors.danger} /> : <CheckCircle2 size={40} color={colors.success} />}
            <Text style={[styles.shop, { color: colors.text }]}>{shop.name}</Text>
            {shop.tagline ? <Text style={{ color: colors.textMuted }}>{shop.tagline}</Text> : null}
            <Text style={{ color: colors.textMuted, marginTop: 6 }}>{dateTime(sale.created_at)}</Text>
            {sale.status === 'void' ? <Text style={{ color: colors.danger, fontWeight: '800', marginTop: 4 }}>VOID</Text> : null}
          </View>
          {sale.customer_name ? <Text style={{ color: colors.text, marginTop: 10 }}>{t('sell.customer')}: {sale.customer_name}</Text> : null}
          <View style={[styles.hr, { backgroundColor: colors.border }]} />
          {items.map(i => (
            <View key={i.id} style={styles.item}>
              <View style={styles.flex}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{i.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{i.qty} × {money(i.unit_price)}{i.discount > 0 ? `  (−${money(i.discount)})` : ''}</Text>
              </View>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{money(i.line_total)}</Text>
            </View>
          ))}
          <View style={[styles.hr, { backgroundColor: colors.border }]} />
          <Row2 k={t('sell.subtotal')} v={money(sale.subtotal)} />
          {sale.discount > 0 ? <Row2 k={t('sell.discount')} v={`- ${money(sale.discount)}`} /> : null}
          {sale.tax > 0 ? <Row2 k={t('sell.tax')} v={money(sale.tax)} /> : null}
          <Row2 k={t('sell.total')} v={money(sale.total)} bold />
          <Row2 k={`${t('sell.paidAmount')} (${sale.payment_method})`} v={money(sale.paid)} />
          {sale.paid < sale.total ? <Row2 k={t('sell.balance')} v={money(sale.total - sale.paid)} /> : null}
        </Card>

        <Button title={t('common.print')} onPress={() => run(() => printHtml(html()))} />
        <Button variant="ghost" title={t('common.share')} onPress={() => run(() => sharePdf(html(), `invoice-${sale.invoice_no}`))} />
        {sale.status === 'completed' ? (
          <Text onPress={doVoid} style={[styles.void, { color: colors.danger }]}>{t('receipt.void')}</Text>
        ) : null}
        <Text onPress={() => navigation.popToTop()} style={[styles.void, { color: colors.primary }]}>{t('receipt.done')}</Text>
      </ScrollView>
    </View>
  );
};

const Row2 = ({ k, v, bold }: { k: string; v: string; bold?: boolean }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.item}>
      <Text style={{ color: bold ? colors.text : colors.textMuted, fontWeight: bold ? '800' : '500', fontSize: bold ? 18 : 14 }}>{k}</Text>
      <Text style={{ color: colors.text, fontWeight: bold ? '800' : '600', fontSize: bold ? 18 : 14 }}>{v}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, gap: 12, paddingBottom: 40 },
  center: { alignItems: 'center', gap: 2 },
  shop: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  hr: { height: 1, marginVertical: 12 },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4, gap: 8 },
  void: { textAlign: 'center', fontWeight: '700', padding: 10 },
});

import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Download, Receipt, Store, Wallet } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Segmented } from '../../components/Segmented';
import { listProducts, listSales } from '../../data/api';
import { applyLanguage } from '../../i18n';
import { useAuth } from '../../store/authStore';
import { useShop } from '../../store/shopStore';
import { useSettings } from '../../store/settingsStore';
import { useTheme } from '../../theme/ThemeContext';
import { shareCsv } from '../../utils/documents';

export const SettingsScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { themeMode, setThemeMode, language, setLanguage } = useSettings();
  const signOut = useAuth(s => s.signOut);
  const clearShop = useShop(s => s.clear);
  const h = { color: colors.textMuted, fontWeight: '700' as const, marginBottom: 10 };

  const exportProducts = () =>
    listProducts().then(ps =>
      shareCsv('products.csv', ['Name', 'Barcode', 'SKU', 'Sale price', 'Purchase price', 'Stock', 'Unit'],
        ps.map(p => [p.name, p.barcode, p.sku, p.sale_price, p.purchase_price, p.stock, p.unit])),
    ).catch(e => Alert.alert(t('common.error'), e.message));
  const exportSales = () =>
    listSales().then(ss =>
      shareCsv('sales.csv', ['Invoice', 'Date', 'Customer', 'Total', 'Discount', 'Profit', 'Payment', 'Status'],
        ss.map(s => [s.invoice_no, s.created_at, s.customer_name, s.total, s.discount, s.profit, s.payment_method, s.status])),
    ).catch(e => Alert.alert(t('common.error'), e.message));

  const link = (label: string, Icon: any, go: () => void) => (
    <Pressable onPress={go} style={styles.link}>
      <Icon size={20} color={colors.primary} />
      <Text style={[styles.flex, { color: colors.text, fontWeight: '600' }]}>{label}</Text>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );

  return (
    <ScrollView style={[styles.flex, { backgroundColor: colors.bg }]} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 14, paddingBottom: 40 }}>
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800' }}>{t('settings.title')}</Text>
      <Card>
        {link(t('shop.title'), Store, () => navigation.navigate('ShopProfile'))}
        {link(t('sales.title'), Receipt, () => navigation.navigate('Sales'))}
        {link(t('expenses.title'), Wallet, () => navigation.navigate('Expenses'))}
        {link(t('settings.exportProducts'), Download, exportProducts)}
        {link(t('settings.exportSales'), Download, exportSales)}
      </Card>
      <Card delay={60}>
        <Text style={h}>{t('settings.theme')}</Text>
        <Segmented value={themeMode} onChange={setThemeMode} options={[
          { value: 'system', label: t('settings.system') },
          { value: 'light', label: t('settings.light') },
          { value: 'dark', label: t('settings.dark') },
        ]} />
      </Card>
      <Card delay={120}>
        <Text style={h}>{t('settings.language')}</Text>
        <Segmented value={language} onChange={l => {
          setLanguage(l);
          if (applyLanguage(l)) Alert.alert(t('settings.language'), t('settings.restartRtl'));
        }} options={[{ value: 'en', label: 'English' }, { value: 'ur', label: 'اردو' }]} />
      </Card>
      <Card delay={180}>
        <Text style={h}>{t('settings.account')}</Text>
        <Button variant="ghost" title={t('settings.signOut')} onPress={async () => { clearShop(); await signOut(); }} />
      </Card>
      <View />
    </ScrollView>
  );
};
const styles = StyleSheet.create({ flex: { flex: 1 }, link: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 } });

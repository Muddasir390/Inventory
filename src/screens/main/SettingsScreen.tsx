import React, { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { BookOpen, ChevronRight, Download, Receipt, ShieldCheck, Store, Trash2, Wallet } from 'lucide-react-native';
import { PRIVACY_POLICY_URL } from '../../config';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Segmented } from '../../components/Segmented';
import { deleteMyAccount, listProducts, listSales } from '../../data/api';
import { supabase } from '../../lib/supabase';
import { useCart } from '../../store/cartStore';
import { applyLanguage, reloadForLayout } from '../../i18n';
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
  const shopId = useShop(s => s.shop?.id);
  const [deleting, setDeleting] = useState(false);
  const h = { color: colors.textMuted, fontWeight: '700' as const, marginBottom: 10 };

  const deleteAccount = () =>
    Alert.alert(t('settings.deleteTitle'), t('settings.deleteMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.deleteYes'),
        style: 'destructive',
        onPress: async () => {
          if (!shopId) return;
          setDeleting(true);
          try {
            await deleteMyAccount(shopId);
            useCart.getState().clear();
            clearShop();
            // the user no longer exists on the server, so only drop the local session
            await supabase.auth.signOut({ scope: 'local' });
          } catch (e: any) {
            setDeleting(false);
            Alert.alert(t('common.error'), e.message);
          }
        },
      },
    ]);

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
        {link(t('khata.title'), BookOpen, () => navigation.navigate('Khata'))}
        {link(t('sales.title'), Receipt, () => navigation.navigate('Sales'))}
        {link(t('expenses.title'), Wallet, () => navigation.navigate('Expenses'))}
        {link(t('settings.exportProducts'), Download, exportProducts)}
        {link(t('settings.exportSales'), Download, exportSales)}
        {link(t('settings.privacy'), ShieldCheck, () => Linking.openURL(PRIVACY_POLICY_URL))}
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
        <Segmented value={language} onChange={async l => {
          await setLanguage(l);
          // switching LTR ↔ RTL needs React to restart; do it for the user instead of asking them to
          if (applyLanguage(l) && !reloadForLayout()) Alert.alert(t('settings.language'), t('settings.restartRtl'));
        }} options={[{ value: 'en', label: 'English' }, { value: 'ur', label: 'اردو' }]} />
      </Card>
      <Card delay={180}>
        <Text style={h}>{t('settings.account')}</Text>
        <Button variant="ghost" title={t('settings.signOut')} onPress={async () => { useCart.getState().clear(); clearShop(); await signOut(); }} />
        <Pressable onPress={deleteAccount} disabled={deleting} style={[styles.del, { opacity: deleting ? 0.5 : 1 }]}>
          <Trash2 size={18} color={colors.danger} />
          <Text style={{ color: colors.danger, fontWeight: '700' }}>{deleting ? t('settings.deleting') : t('settings.deleteAccount')}</Text>
        </Pressable>
      </Card>
      <View />
    </ScrollView>
  );
};
const styles = StyleSheet.create({
  flex: { flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  del: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, marginTop: 8 },
});

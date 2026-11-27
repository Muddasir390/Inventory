import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Header, Loading, Thumb } from '../../components/ui';
import { updateShop } from '../../data/api';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { num } from '../../utils/format';
import { pickAndUploadImage } from '../../utils/upload';

export const ShopProfileScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { shop, load } = useShop();
  const [f, setF] = useState(() => ({
    name: shop?.name ?? '', tagline: shop?.tagline ?? '', address: shop?.address ?? '',
    phone: shop?.phone ?? '', tax: String(shop?.tax_percent ?? 0),
    footer: shop?.receipt_footer ?? '', logo: shop?.logo_url ?? null as string | null,
  }));
  const [busy, setBusy] = useState(false);
  if (!shop) return <Loading />;
  const set = (k: keyof typeof f) => (v: any) => setF(p => ({ ...p, [k]: v }));

  const pick = async () => {
    try { const u = await pickAndUploadImage(shop.id); if (u) set('logo')(u); }
    catch (e: any) { Alert.alert(t('common.error'), e.message); }
  };
  const save = async () => {
    if (!f.name.trim()) return Alert.alert(t('common.error'), t('validation.required'));
    setBusy(true);
    try {
      await updateShop(shop.id, {
        name: f.name.trim(), tagline: f.tagline.trim() || null, address: f.address.trim() || null,
        phone: f.phone.trim() || null, logo_url: f.logo, tax_percent: Math.min(Math.max(num(f.tax), 0), 100),
        receipt_footer: f.footer.trim() || 'Thank you for shopping with us!',
      });
      await load();
      navigation.goBack();
    } catch (e: any) { Alert.alert(t('common.error'), e.message); } finally { setBusy(false); }
  };

  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header title={t('shop.title')} />
      <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <Pressable onPress={pick} style={styles.logo}>
          <Thumb uri={f.logo} size={96} />
          <View style={[styles.cam, { backgroundColor: colors.primary }]}><Camera size={14} color="#fff" /></View>
        </Pressable>
        <TextField label={t('auth.shopName')} value={f.name} onChangeText={set('name')} />
        <TextField label={t('shop.tagline')} value={f.tagline} onChangeText={set('tagline')} />
        <TextField label={t('shop.address')} value={f.address} onChangeText={set('address')} />
        <TextField label={t('shop.phone')} value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <TextField label={t('shop.tax')} value={f.tax} onChangeText={set('tax')} keyboardType="decimal-pad" />
        <TextField label={t('shop.footer')} value={f.footer} onChangeText={set('footer')} />
        <Button title={t('common.save')} onPress={save} loading={busy} />
      </ScrollView>
    </KeyboardScreen>
  );
};
const styles = StyleSheet.create({
  flex: { flex: 1 }, pad: { padding: 20, paddingBottom: 48 }, logo: { alignSelf: 'center', marginBottom: 18 },
  cam: { position: 'absolute', right: -4, bottom: -4, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});

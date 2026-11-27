import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BarcodeView } from '../../components/BarcodeView';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Header, Loading } from '../../components/ui';
import { getProduct } from '../../data/api';
import { Product } from '../../data/types';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { labelsHtml, printHtml, sharePdf } from '../../utils/documents';
import { num } from '../../utils/format';

export const LabelsScreen = ({ route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const shop = useShop(s => s.shop);
  const [p, setP] = useState<Product | null>(null);
  const [copies, setCopies] = useState('12');
  useEffect(() => { getProduct(route.params.productId).then(setP).catch(e => Alert.alert(t('common.error'), e.message)); }, [route.params.productId, t]);
  if (!p || !p.barcode) return <Loading />;
  const html = () => labelsHtml(shop?.name ?? '', p.name, p.sale_price, p.barcode!, Math.min(Math.max(Math.round(num(copies)) || 1, 1), 200));
  const run = (fn: () => Promise<any>) => fn().catch(e => Alert.alert(t('common.error'), e.message));
  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header title={t('labels.title')} />
      <ScrollView contentContainerStyle={styles.pad}>
        <BarcodeView value={p.barcode} />
        <View style={{ height: 20 }} />
        <TextField label={t('labels.copies')} value={copies} onChangeText={setCopies} keyboardType="number-pad" />
        <Button title={t('common.print')} onPress={() => run(() => printHtml(html()))} />
        <View style={{ height: 10 }} />
        <Button variant="ghost" title={t('common.share')} onPress={() => run(() => sharePdf(html(), `labels-${p.name}`))} />
      </ScrollView>
    </KeyboardScreen>
  );
};
const styles = StyleSheet.create({ flex: { flex: 1 }, pad: { padding: 20 } });

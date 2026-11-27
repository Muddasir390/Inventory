import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ScanLine, Search, X } from 'lucide-react-native';
import { Empty, Header, Loading, Row, Thumb } from '../../components/ui';
import { GradientBackground } from '../../components/GradientBackground';
import { listProducts } from '../../data/api';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/palette';
import { money, unitOf } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

/** "Check item" from the dashboard: scan a barcode or search, then open the product's details. */
export const CheckItemScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, loading } = useFocusLoad(listProducts);
  const [q, setQ] = useState('');

  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return data ?? [];
    return (data ?? []).filter(
      p => p.name.toLowerCase().includes(s) || p.barcode?.toLowerCase().includes(s) || p.sku?.toLowerCase().includes(s),
    );
  }, [data, q]);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header title={t('home.check')} />
      <View style={styles.pad}>
        <Pressable onPress={() => navigation.navigate('Scanner', { mode: 'lookup' })} accessibilityRole="button">
          <GradientBackground style={styles.scan}>
            <View style={styles.scanIcon}><ScanLine color="#fff" size={26} /></View>
            <View style={styles.flex}>
              <Text style={styles.scanTitle}>{t('lookup.scan')}</Text>
              <Text style={styles.scanSub}>{t('lookup.scanSub')}</Text>
            </View>
            <ChevronRight color="#fff" size={20} />
          </GradientBackground>
        </Pressable>

        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('products.search')}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }]}
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => { if (items.length === 1) navigation.navigate('ProductDetail', { id: items[0].id }); }}
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel={t('common.cancel')}>
              <X size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading && !data ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          keyExtractor={p => p.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={Sep}
          ListEmptyComponent={<Empty text={q ? t('lookup.noMatch') : t('products.empty')} />}
          renderItem={({ item: p, index }) => {
            const isLow = p.stock <= p.low_stock_level;
            return (
              <Pressable onPress={() => navigation.navigate('ProductDetail', { id: p.id })}>
                <Row index={index}>
                  <Thumb uri={p.image_url} />
                  <View style={styles.flex}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{p.name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>{p.barcode || p.sku || '—'}</Text>
                  </View>
                  <View style={styles.end}>
                    <Text style={[styles.price, { color: colors.text }]}>{money(p.sale_price)}</Text>
                    <Text style={{ color: isLow ? colors.danger : colors.success, fontWeight: '700', fontSize: 12 }}>
                      {p.stock} {unitOf(p.unit)}
                    </Text>
                  </View>
                </Row>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
};

const Sep = () => <View style={styles.sep} />;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, paddingBottom: 4, gap: 12 },
  scan: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.md },
  scanIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  scanTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  scanSub: { color: 'rgba(255,255,255,0.85)', fontWeight: '600', marginTop: 2 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1 },
  input: { flex: 1, height: 48, fontSize: 15 },
  list: { padding: 16, paddingBottom: 40 },
  sep: { height: 10 },
  name: { fontSize: 16, fontWeight: '700' },
  end: { alignItems: 'flex-end', gap: 4 },
  price: { fontWeight: '800' },
});

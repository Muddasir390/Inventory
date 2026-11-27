import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Plus, ScanLine, Search } from 'lucide-react-native';
import { QuickStockModal } from '../../components/QuickStockModal';
import { Product } from '../../data/types';
import { Chip, Empty, Fab, Header, Loading, Row, Thumb } from '../../components/ui';
import { listProducts } from '../../data/api';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/palette';
import { money, unitOf } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

export const ProductsScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, loading, reload } = useFocusLoad(listProducts);
  const [q, setQ] = useState('');
  const [low, setLow] = useState(false);
  const [stockFor, setStockFor] = useState<Product | null>(null);
  const lowOnly = low || route.params?.lowOnly;

  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (data ?? []).filter(
      p =>
        (!lowOnly || p.stock <= p.low_stock_level) &&
        (!s ||
          p.name.toLowerCase().includes(s) ||
          p.barcode?.includes(s) ||
          p.sku?.toLowerCase().includes(s)),
    );
  }, [data, q, lowOnly]);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header
        title={t('tabs.products')}
        back={false}
        right={
          <Pressable onPress={() => navigation.navigate('StockIn')} hitSlop={10}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('stock.title')}</Text>
          </Pressable>
        }
      />
      <View style={styles.pad}>
        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('products.search')}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }]}
          />
          <Pressable onPress={() => navigation.navigate('Scanner', { mode: 'lookup' })} hitSlop={8}>
            <ScanLine size={20} color={colors.primary} />
          </Pressable>
        </View>
        <View style={styles.chips}>
          <Chip label={t('products.all')} active={!lowOnly} onPress={() => { setLow(false); navigation.setParams({ lowOnly: false }); }} />
          <Chip label={t('home.lowStock')} active={!!lowOnly} onPress={() => setLow(true)} />
        </View>
      </View>
      {loading && !data ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          keyExtractor={p => p.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={<Empty text={t('products.empty')} />}
          onRefresh={reload}
          refreshing={false}
          renderItem={({ item: p, index }) => {
            const isLow = p.stock <= p.low_stock_level;
            return (
              <Pressable onPress={() => navigation.navigate('ProductDetail', { id: p.id })}>
                <Row index={index}>
                  <Thumb uri={p.image_url} />
                  <View style={styles.flex}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{p.name}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>{p.barcode || p.sku || '—'}</Text>
                  </View>
                  <View style={styles.end}>
                    <Text style={[styles.price, { color: colors.text }]}>{money(p.sale_price)}</Text>
                    <View style={[styles.badge, { backgroundColor: isLow ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)' }]}>
                      <Text style={{ color: isLow ? colors.danger : colors.success, fontWeight: '700', fontSize: 12 }}>
                        {p.stock} {unitOf(p.unit)}
                      </Text>
                    </View>
                    {isLow ? (
                      <Pressable onPress={() => setStockFor(p)} hitSlop={6} style={[styles.addPill, { backgroundColor: colors.primary }]}>
                        <Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: 11 }}>{t('stock.addMore')}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </Row>
              </Pressable>
            );
          }}
        />
      )}
      <QuickStockModal
        product={stockFor}
        onClose={() => setStockFor(null)}
        onDone={() => { setStockFor(null); reload(); }}
      />
      <Fab onPress={() => navigation.navigate('ProductForm')}>
        <Plus color="#fff" size={28} />
      </Fab>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, paddingBottom: 4, gap: 10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1 },
  input: { flex: 1, height: 48, fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8 },
  list: { padding: 16, paddingBottom: 100 },
  sep: { height: 10 },
  name: { fontSize: 16, fontWeight: '700' },
  end: { alignItems: 'flex-end', gap: 4 },
  price: { fontWeight: '800' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  addPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  link: { color: '#fff', fontWeight: '700' },
});

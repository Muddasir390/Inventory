import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react-native';
import { Empty, Header, Loading, Row } from '../../components/ui';
import { listSales, searchSales } from '../../data/api';
import { Sale } from '../../data/types';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/palette';
import { dateTime, money } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

export const SalesScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, loading, reload } = useFocusLoad(listSales);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Sale[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // search the server (all sales, not just the latest 200), a moment after typing stops
  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults(null);
      setError(null);
      return;
    }
    let live = true;
    setSearching(true);
    const timer = setTimeout(() => {
      searchSales(term)
        .then(r => { if (live) { setResults(r); setError(null); } })
        .catch(e => { if (live) setError(e.message); })
        .finally(() => { if (live) setSearching(false); });
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);

  const open = (s: Sale) => navigation.navigate('Receipt', { saleId: s.id });
  const list = results ?? data ?? [];

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header title={t('sales.title')} />
      <View style={styles.pad}>
        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('sales.search')}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }]}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={() => { if (results?.length === 1) open(results[0]); }}
          />
          {searching ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          {q && !searching ? (
            <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel={t('common.cancel')}>
              <X size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        {error ? <Text style={[styles.err, { color: colors.danger }]}>{error}</Text> : null}
      </View>
      {loading && !data ? <Loading /> : (
        <FlatList
          data={list} keyExtractor={s => s.id} contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ItemSeparatorComponent={Sep}
          ListEmptyComponent={searching ? undefined : <Empty text={q.trim() ? t('sales.noMatch') : t('sales.empty')} />}
          onRefresh={q.trim() ? undefined : reload} refreshing={false}
          renderItem={({ item: s, index }) => (
            <Pressable onPress={() => open(s)}>
              <Row index={index}>
                <View style={styles.flex}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>#{s.invoice_no} {s.customer_name ? `· ${s.customer_name}` : ''}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{dateTime(s.created_at)} · {s.payment_method}</Text>
                </View>
                <View style={styles.end}>
                  <Text style={{ color: s.status === 'void' ? colors.danger : colors.text, fontWeight: '800', textDecorationLine: s.status === 'void' ? 'line-through' : 'none' }}>{money(s.total)}</Text>
                  {s.status === 'completed' ? <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>+{money(s.profit)}</Text> : <Text style={{ color: colors.danger, fontSize: 12 }}>VOID</Text>}
                </View>
              </Row>
            </Pressable>
          )}
        />
      )}
    </View>
  );
};

const Sep = () => <View style={styles.sep} />;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { paddingHorizontal: 16, paddingTop: 4 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1 },
  input: { flex: 1, height: 48, fontSize: 15 },
  err: { marginTop: 8, fontWeight: '600' },
  list: { padding: 16 },
  sep: { height: 10 },
  end: { alignItems: 'flex-end' },
});

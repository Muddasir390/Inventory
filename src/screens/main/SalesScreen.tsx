import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Empty, Header, Loading, Row } from '../../components/ui';
import { listSales } from '../../data/api';
import { useTheme } from '../../theme/ThemeContext';
import { dateTime, money } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

export const SalesScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, loading, reload } = useFocusLoad(listSales);
  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header title={t('sales.title')} />
      {loading && !data ? <Loading /> : (
        <FlatList
          data={data ?? []} keyExtractor={s => s.id} contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={<Empty text={t('sales.empty')} />}
          onRefresh={reload} refreshing={false}
          renderItem={({ item: s, index }) => (
            <Pressable onPress={() => navigation.navigate('Receipt', { saleId: s.id })}>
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
const styles = StyleSheet.create({ flex: { flex: 1 }, list: { padding: 16 }, sep: { height: 10 }, end: { alignItems: 'flex-end' } });

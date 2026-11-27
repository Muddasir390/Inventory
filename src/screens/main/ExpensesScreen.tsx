import React, { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { TextField } from '../../components/TextField';
import { KeyboardScreen } from '../../components/KeyboardScreen';
import { Empty, Fab, Header, Loading, Row } from '../../components/ui';
import { addExpense, deleteExpense, listExpenses } from '../../data/api';
import { useTheme } from '../../theme/ThemeContext';
import { dayLabel, money, num } from '../../utils/format';
import { useFocusLoad } from '../../utils/useFocusLoad';

export const ExpensesScreen = () => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, loading, reload } = useFocusLoad(listExpenses);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!title.trim() || !num(amount)) return Alert.alert(t('common.error'), t('expenses.need'));
    setBusy(true);
    try {
      await addExpense({ title: title.trim(), amount: num(amount), category: null });
      setTitle(''); setAmount(''); setOpen(false); await reload();
    } catch (e: any) { Alert.alert(t('common.error'), e.message); } finally { setBusy(false); }
  };
  const del = (id: string) =>
    Alert.alert(t('common.delete'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => {
        try { await deleteExpense(id); } catch (e: any) { Alert.alert(t('common.error'), e.message); }
        reload();
      } },
    ]);

  return (
    <KeyboardScreen style={{ backgroundColor: colors.bg }}>
      <Header title={t('expenses.title')} />
      {open ? (
        <View style={styles.form}>
          <Card>
            <TextField label={t('expenses.name')} value={title} onChangeText={setTitle} />
            <TextField label={t('expenses.amount')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
            <Button title={t('common.save')} onPress={save} loading={busy} />
          </Card>
        </View>
      ) : null}
      {loading && !data ? <Loading /> : (
        <FlatList
          data={data ?? []} keyExtractor={e => e.id} contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={<Empty text={t('expenses.empty')} />}
          renderItem={({ item: e, index }) => (
            <Row index={index}>
              <View style={styles.flex}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{e.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{dayLabel(e.spent_on)}</Text>
              </View>
              <Text style={{ color: colors.danger, fontWeight: '800' }}>-{money(e.amount)}</Text>
              <Pressable onPress={() => del(e.id)} hitSlop={10}><Trash2 size={18} color={colors.textMuted} /></Pressable>
            </Row>
          )}
        />
      )}
      <Fab onPress={() => setOpen(o => !o)}><Plus color="#fff" size={28} /></Fab>
    </KeyboardScreen>
  );
};
const styles = StyleSheet.create({ flex: { flex: 1 }, form: { padding: 16, paddingBottom: 0 }, list: { padding: 16, paddingBottom: 100 }, sep: { height: 10 } });

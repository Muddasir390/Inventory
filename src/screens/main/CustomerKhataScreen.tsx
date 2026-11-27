import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowDownLeft, ArrowUpRight, MessageCircle, Pencil, Trash2 } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Sheet } from '../../components/Sheet';
import { TextField } from '../../components/TextField';
import { Empty, Header, Loading } from '../../components/ui';
import { addKhataEntry, deleteCustomer, deleteKhataEntry, getCustomer, listKhata } from '../../data/api';
import { KhataEntry } from '../../data/types';
import { useShop } from '../../store/shopStore';
import { useTheme } from '../../theme/ThemeContext';
import { dateTime, money, num } from '../../utils/format';
import { khataMessage, openWhatsApp } from '../../utils/khata';
import { showPhone } from '../../utils/phone';
import { useFocusLoad } from '../../utils/useFocusLoad';
import { CustomerFormSheet } from './KhataScreen';

type Kind = 'gave' | 'got';

const EntrySheet = ({ kind, customerId, onClose, onSaved }: {
  kind: Kind | null; customerId: string; onClose: () => void; onSaved: () => void;
}) => {
  const { t } = useTranslation();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (kind) { setAmount(''); setNote(''); setError(null); }
  }, [kind]);

  const save = async () => {
    if (!kind) return;
    if (!(num(amount) > 0)) return setError(t('khata.needAmount'));
    setBusy(true);
    try {
      await addKhataEntry({ customer_id: customerId, type: kind, amount: num(amount), note: note.trim() || null });
      onSaved();
    } catch (e: any) {
      Alert.alert(t('common.error'), e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={!!kind} title={kind === 'gave' ? t('khata.gaveTitle') : t('khata.gotTitle')} onClose={onClose}>
      <TextField label={t('khata.amount')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" error={error} autoFocus />
      <TextField label={t('khata.note')} value={note} onChangeText={setNote} />
      <Button title={t('common.save')} onPress={save} loading={busy} />
    </Sheet>
  );
};

/** One customer's khata: balance, every entry with a running balance, and WhatsApp sharing. */
export const CustomerKhataScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const id: string = route.params.id;
  const shopName = useShop(s => s.shop?.name ?? '');
  const { data, error, reload } = useFocusLoad(
    async () => {
      const [customer, entries] = await Promise.all([getCustomer(id), listKhata(id)]);
      return { customer, entries };
    },
    [id],
  );
  const [kind, setKind] = useState<Kind | null>(null);
  const [editing, setEditing] = useState(false);

  if (!data) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.bg }]}>
        <Header title={t('khata.title')} />
        {error ? <Text style={[styles.err, { color: colors.danger }]}>{error}</Text> : <Loading />}
      </View>
    );
  }

  const { customer: c, entries } = data;
  // entries are newest first; the balance after each entry is the total minus everything newer
  const running: number[] = [];
  entries.reduce((bal, e) => {
    running.push(bal);
    return bal - (e.type === 'gave' ? e.amount : -e.amount);
  }, c.balance);

  const tone = c.balance === 0 ? colors.textMuted : c.balance > 0 ? colors.danger : colors.success;

  const share = () =>
    openWhatsApp(c.phone, khataMessage(t, shopName, c, entries)).catch(() =>
      Alert.alert(t('common.error'), t('khata.noWhatsApp')),
    );

  const removeEntry = (e: KhataEntry) =>
    Alert.alert(t('khata.deleteEntry'), `${e.type === 'gave' ? t('khata.gave') : t('khata.got')} ${money(e.amount)}`, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => deleteKhataEntry(e.id).then(reload).catch(err => Alert.alert(t('common.error'), err.message)) },
    ]);

  const removeCustomer = () =>
    Alert.alert(t('khata.deleteCustomer'), t('khata.deleteCustomerMsg', { name: c.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => deleteCustomer(c.id).then(() => navigation.goBack()).catch(err => Alert.alert(t('common.error'), err.message)) },
    ]);

  const head = (
    <View style={styles.headWrap}>
      <Card>
        <Text style={[styles.cName, { color: colors.text }]} numberOfLines={1}>{c.name}</Text>
        <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{showPhone(c.phone)}</Text>
        <View style={[styles.balBox, { backgroundColor: tone + '1A' }]}>
          <Text style={{ color: tone, fontWeight: '700' }}>
            {c.balance === 0 ? t('khata.settled') : c.balance > 0 ? t('khata.willGet') : t('khata.willGive')}
          </Text>
          <Text style={[styles.bal, { color: tone }]}>{money(Math.abs(c.balance))}</Text>
        </View>
        <Pressable onPress={share} style={[styles.wa, { borderColor: '#25D366' }]}>
          <MessageCircle size={18} color="#25D366" />
          <Text style={styles.waTxt}>{t('khata.sendWhatsApp')}</Text>
        </Pressable>
      </Card>
      {entries.length ? <Text style={[styles.listH, { color: colors.textMuted }]}>{t('khata.entries')}</Text> : null}
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header
        title={t('khata.title')}
        right={
          <>
            <Pressable onPress={() => setEditing(true)} hitSlop={8} style={[styles.hBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Pencil color={colors.primary} size={18} />
            </Pressable>
            <Pressable onPress={removeCustomer} hitSlop={8} style={[styles.hBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Trash2 color={colors.danger} size={18} />
            </Pressable>
          </>
        }
      />
      <FlatList
        data={entries}
        keyExtractor={e => e.id}
        ListHeaderComponent={head}
        ListEmptyComponent={<Empty text={t('khata.noEntries')} />}
        contentContainerStyle={styles.list}
        onRefresh={reload}
        refreshing={false}
        renderItem={({ item: e, index }) => {
          const gave = e.type === 'gave';
          return (
            <Pressable onLongPress={() => removeEntry(e)} delayLongPress={350}>
              <View style={[styles.entry, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.eIcon, { backgroundColor: (gave ? colors.danger : colors.success) + '1A' }]}>
                  {gave ? <ArrowUpRight size={18} color={colors.danger} /> : <ArrowDownLeft size={18} color={colors.success} />}
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.eTitle, { color: colors.text }]} numberOfLines={1}>
                    {gave ? t('khata.gave') : t('khata.got')}{e.note ? ` · ${e.note}` : ''}
                  </Text>
                  <Text style={[styles.eSub, { color: colors.textMuted }]}>{dateTime(e.created_at)}</Text>
                </View>
                <View style={styles.end}>
                  <Text style={[styles.eAmt, { color: gave ? colors.danger : colors.success }]}>
                    {gave ? '+' : '−'} {money(e.amount)}
                  </Text>
                  <Text style={[styles.eSub, { color: colors.textMuted }]}>{t('khata.bal')} {money(running[index])}</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={entries.length ? <Text style={[styles.hint, { color: colors.textMuted }]}>{t('khata.longPress')}</Text> : undefined}
      />
      <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: 16 + insets.bottom }]}>
        <Pressable onPress={() => setKind('gave')} style={[styles.barBtn, { backgroundColor: colors.danger }]}>
          <ArrowUpRight size={18} color="#fff" />
          <Text style={styles.barTxt} numberOfLines={1}>{t('khata.gaveBtn')}</Text>
        </Pressable>
        <Pressable onPress={() => setKind('got')} style={[styles.barBtn, { backgroundColor: colors.success }]}>
          <ArrowDownLeft size={18} color="#fff" />
          <Text style={styles.barTxt} numberOfLines={1}>{t('khata.gotBtn')}</Text>
        </Pressable>
      </View>
      <EntrySheet kind={kind} customerId={c.id} onClose={() => setKind(null)} onSaved={() => { setKind(null); reload(); }} />
      <CustomerFormSheet visible={editing} customer={c} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  err: { padding: 24, textAlign: 'center', fontWeight: '600' },
  hBtn: { width: 42, height: 42, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headWrap: { gap: 14, marginBottom: 10 },
  cName: { fontSize: 22, fontWeight: '800' },
  balBox: { marginTop: 14, padding: 14, borderRadius: 16, gap: 2 },
  bal: { fontSize: 28, fontWeight: '800' },
  wa: { marginTop: 12, height: 46, borderRadius: 23, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  waTxt: { color: '#1DA851', fontWeight: '800' },
  listH: { fontWeight: '700' },
  list: { padding: 16, paddingBottom: 24, gap: 10 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1 },
  eIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  eTitle: { fontWeight: '700', fontSize: 15 },
  eSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  end: { alignItems: 'flex-end' },
  eAmt: { fontWeight: '800', fontSize: 15 },
  hint: { textAlign: 'center', fontSize: 12, marginTop: 6 },
  bar: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1 },
  barBtn: { flex: 1, height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  barTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
});

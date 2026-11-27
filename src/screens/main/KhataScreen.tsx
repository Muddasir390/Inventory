import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Plus, Search } from 'lucide-react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Sheet } from '../../components/Sheet';
import { TextField } from '../../components/TextField';
import { Empty, Fab, Header, Loading, Row } from '../../components/ui';
import { createCustomer, listCustomers, updateCustomer } from '../../data/api';
import { Customer } from '../../data/types';
import { useTheme } from '../../theme/ThemeContext';
import { radius } from '../../theme/palette';
import { dateTime, money } from '../../utils/format';
import { isPhone, normPhone, showPhone } from '../../utils/phone';
import { useFocusLoad } from '../../utils/useFocusLoad';

/** Add or edit a customer. Phone numbers are unique per shop, so a duplicate shows a clear message. */
export const CustomerFormSheet = ({
  visible, customer, onClose, onSaved,
}: {
  visible: boolean;
  customer?: Customer | null;
  onClose: () => void;
  onSaved: (id: string) => void;
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(customer?.name ?? '');
      setPhone(customer ? showPhone(customer.phone) : '');
      setErrors({});
    }
  }, [visible, customer]);

  const save = async () => {
    const e: typeof errors = {};
    if (!name.trim()) e.name = t('validation.required');
    if (!isPhone(phone)) e.phone = t('validation.phone');
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const p = normPhone(phone)!;
      if (customer) {
        await updateCustomer(customer.id, name, p);
        onSaved(customer.id);
      } else {
        onSaved(await createCustomer(name, p));
      }
    } catch (err: any) {
      const m = String(err.message);
      Alert.alert(t('common.error'), m.includes('customers_shop_id_phone_key') ? t('khata.dupPhone') : m);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} title={customer ? t('khata.editCustomer') : t('khata.addCustomer')} onClose={onClose}>
      <TextField label={t('khata.nameReq')} value={name} onChangeText={setName} error={errors.name} autoFocus={!customer} />
      <TextField label={t('khata.phoneReq')} value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" />
      <Button title={t('common.save')} onPress={save} loading={busy} />
    </Sheet>
  );
};

/** Udhaar book: every customer with a khata and how much they owe. */
export const KhataScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, loading, error, reload } = useFocusLoad(listCustomers);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const digits = s.replace(/\D/g, '');
    return (data ?? []).filter(
      c => !s || c.name.toLowerCase().includes(s) || (digits.length >= 3 && (c.phone.includes(digits) || showPhone(c.phone).replace(/\D/g, '').includes(digits))),
    );
  }, [data, q]);

  const toGet = (data ?? []).reduce((s, c) => s + Math.max(c.balance, 0), 0);
  const toGive = (data ?? []).reduce((s, c) => s + Math.max(-c.balance, 0), 0);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <Header title={t('khata.title')} />
      <View style={styles.pad}>
        <Card>
          <View style={styles.sumRow}>
            <View style={styles.flex}>
              <Text style={[styles.k, { color: colors.textMuted }]}>{t('khata.youGet')}</Text>
              <Text style={[styles.sumV, { color: colors.danger }]} numberOfLines={1} adjustsFontSizeToFit>{money(toGet)}</Text>
            </View>
            <View style={[styles.vsep, { backgroundColor: colors.border }]} />
            <View style={styles.flex}>
              <Text style={[styles.k, { color: colors.textMuted }]}>{t('khata.youGive')}</Text>
              <Text style={[styles.sumV, { color: colors.success }]} numberOfLines={1} adjustsFontSizeToFit>{money(toGive)}</Text>
            </View>
          </View>
        </Card>
        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('khata.search')}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }]}
          />
        </View>
      </View>
      {loading && !data ? (
        <Loading />
      ) : (
        <FlatList
          data={list}
          keyExtractor={c => c.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={Sep}
          ListEmptyComponent={<Empty text={error ?? t('khata.empty')} />}
          onRefresh={reload}
          refreshing={false}
          renderItem={({ item: c, index }) => {
            const owes = c.balance > 0;
            const tone = c.balance === 0 ? colors.textMuted : owes ? colors.danger : colors.success;
            return (
              <Pressable onPress={() => navigation.navigate('CustomerKhata', { id: c.id })}>
                <Row index={index}>
                  <View style={[styles.avatar, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.avatarTxt, { color: colors.primary }]}>{c.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{c.name}</Text>
                    <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
                      {showPhone(c.phone)}{c.last_entry_at ? ` · ${dateTime(c.last_entry_at)}` : ''}
                    </Text>
                  </View>
                  <View style={styles.end}>
                    <Text style={[styles.amt, { color: tone }]}>{money(Math.abs(c.balance))}</Text>
                    <Text style={[styles.sub, { color: tone }]}>
                      {c.balance === 0 ? t('khata.settled') : owes ? t('khata.willGet') : t('khata.willGive')}
                    </Text>
                  </View>
                </Row>
              </Pressable>
            );
          }}
        />
      )}
      <Fab onPress={() => setAdding(true)}>
        <Plus color="#fff" size={28} />
      </Fab>
      <CustomerFormSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onSaved={id => { setAdding(false); navigation.navigate('CustomerKhata', { id }); }}
      />
    </View>
  );
};

const Sep = () => <View style={styles.sep} />;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: 16, paddingBottom: 4, gap: 12 },
  sumRow: { flexDirection: 'row', alignItems: 'center' },
  vsep: { width: 1, alignSelf: 'stretch', marginHorizontal: 14 },
  k: { fontSize: 12, fontWeight: '600' },
  sumV: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1 },
  input: { flex: 1, height: 48, fontSize: 15 },
  list: { padding: 16, paddingBottom: 100 },
  sep: { height: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 18, fontWeight: '800' },
  name: { fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 12, fontWeight: '600' },
  end: { alignItems: 'flex-end', gap: 2 },
  amt: { fontSize: 16, fontWeight: '800' },
});

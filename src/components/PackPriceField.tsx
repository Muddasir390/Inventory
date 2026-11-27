import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { money, num } from '../utils/format';
import { TextField } from './TextField';

export type PackPrice = { price: string; per: string };

/** Cost of one unit from "paid PRICE for PER units", rounded to paisa like the DB column. */
export const unitCost = (v: PackPrice) => {
  const per = num(v.per) > 0 ? num(v.per) : 1;
  return Math.round((num(v.price) / per) * 100) / 100;
};

/**
 * Purchase price entry for goods bought in packs: "I paid 6000 for 12" → 500 per unit.
 * Only the per-unit cost is stored; profit on each sale is worked out from it.
 */
export const PackPriceField = ({
  value,
  onChange,
  unit,
}: {
  value: PackPrice;
  onChange: (v: PackPrice) => void;
  unit: string;
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const per = num(value.per);
  const showPerUnit = value.price.trim() !== '' && per > 0 && per !== 1;
  return (
    <View>
      <View style={styles.row}>
        <View style={styles.price}>
          <TextField
            label={t('pack.price')}
            value={value.price}
            onChangeText={price => onChange({ ...value, price })}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.per}>
          <TextField
            label={t('pack.for', { unit })}
            value={value.per}
            onChangeText={p => onChange({ ...value, per: p })}
            onEndEditing={() => { if (!(num(value.per) > 0)) onChange({ ...value, per: '1' }); }}
            keyboardType="decimal-pad"
            selectTextOnFocus
          />
        </View>
      </View>
      {showPerUnit ? (
        <Text style={[styles.hint, { color: colors.success }]}>
          = {money(unitCost(value))} {t('pack.perUnit', { unit })}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  price: { flex: 3 },
  per: { flex: 2 },
  hint: { fontWeight: '700', marginTop: -6, marginBottom: 14 },
});

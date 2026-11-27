import { Linking } from 'react-native';
import { TFunction } from 'i18next';
import { Customer, KhataEntry } from '../data/types';
import { money } from './format';

const MAX_LINES = 25; // keeps the wa.me link well under URL length limits

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Plain-text khata statement for WhatsApp (oldest → newest, last MAX_LINES entries). */
export const khataMessage = (t: TFunction, shopName: string, c: Customer, entries: KhataEntry[]) => {
  const recent = entries.slice(0, MAX_LINES).reverse();
  const lines = recent.map(e => {
    const sign = e.type === 'gave' ? '+' : '−';
    const label = e.type === 'gave' ? t('khata.gave') : t('khata.got');
    return `${day(e.created_at)}  ${label}  ${sign}${money(e.amount)}${e.note ? `  (${e.note})` : ''}`;
  });
  const status =
    c.balance > 0 ? t('khata.msgDue', { amount: money(c.balance) })
    : c.balance < 0 ? t('khata.msgAdvance', { amount: money(-c.balance) })
    : t('khata.msgSettled');
  return [
    `*${shopName}*`,
    t('khata.msgHello', { name: c.name }),
    '',
    entries.length > MAX_LINES ? t('khata.msgRecent', { n: MAX_LINES }) : t('khata.msgAll'),
    ...lines,
    '',
    `*${status}*`,
  ].join('\n');
};

/** Opens a WhatsApp chat with the number and the message typed in; falls back to wa.me in the browser. */
export const openWhatsApp = async (phone: string, text: string) => {
  const msg = encodeURIComponent(text);
  try {
    await Linking.openURL(`whatsapp://send?phone=${phone}&text=${msg}`);
  } catch {
    await Linking.openURL(`https://wa.me/${phone}?text=${msg}`);
  }
};

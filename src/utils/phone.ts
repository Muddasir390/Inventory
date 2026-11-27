/** Canonical phone form, mirroring public.norm_phone in SQL: digits only, Pakistani numbers as 92XXXXXXXXXX. */
export const normPhone = (raw: string | null | undefined): string | null => {
  const d = (raw ?? '').replace(/\D/g, '');
  if (!d) return null;
  if (d.startsWith('0092')) return d.slice(2);
  if (d.startsWith('0') && d.length === 11) return `92${d.slice(1)}`;
  if (d.startsWith('3') && d.length === 10) return `92${d}`;
  return d;
};

/** 923001234567 → 0300 1234567 for display; anything else is shown as stored. */
export const showPhone = (p: string) =>
  /^92\d{10}$/.test(p) ? `0${p.slice(2, 5)} ${p.slice(5)}` : p;

/** A plausible mobile number: at least 10 digits once normalised. */
export const isPhone = (raw: string) => (normPhone(raw) ?? '').length >= 10;

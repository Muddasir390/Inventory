export const money = (n: number | null | undefined) =>
  `PKR ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

export const num = (v: string) => {
  const n = parseFloat(v.replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/** Units are labels like pcs/kg; ignore accidental numeric values. */
export const unitOf = (u?: string | null) => (u && !/^[\d.,\s]+$/.test(u) ? u : 'pcs');

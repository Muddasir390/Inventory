export type CartLine = { qty: number; unit_price: number; discount: number };

export const lineTotal = (l: CartLine) =>
  Math.max(l.qty * l.unit_price - (l.discount || 0), 0);

export type DiscountType = 'amount' | 'percent';

export const computeTotals = (
  lines: CartLine[],
  discountType: DiscountType,
  discountValue: number,
  taxPercent: number,
) => {
  const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0);
  const raw =
    discountType === 'percent' ? (subtotal * discountValue) / 100 : discountValue;
  const discount = Math.min(Math.max(raw, 0), subtotal);
  const taxable = subtotal - discount;
  const tax = Math.round(taxable * taxPercent) / 100;
  return { subtotal, discount, tax, total: taxable + tax };
};

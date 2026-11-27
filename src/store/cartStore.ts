import { create } from 'zustand';
import { Product } from '../data/types';
import { DiscountType } from '../utils/calc';

export type CartItem = { product: Product; qty: number; discount: number };

type CartState = {
  items: CartItem[];
  discountType: DiscountType;
  discountValue: number;
  customerName: string;
  customerPhone: string;
  add: (p: Product) => boolean; // false when out of stock
  /** Refresh cart lines with the latest product data (price, stock); drops deleted products. */
  sync: (products: Product[]) => void;
  setQty: (id: string, qty: number) => void;
  setLineDiscount: (id: string, d: number) => void;
  remove: (id: string) => void;
  setBillDiscount: (t: DiscountType, v: number) => void;
  setCustomer: (name: string, phone: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>((set, get) => ({
  items: [],
  discountType: 'amount',
  discountValue: 0,
  customerName: '',
  customerPhone: '',
  add: p => {
    const existing = get().items.find(i => i.product.id === p.id);
    // add one unit, or whatever is left when less than one unit remains (e.g. 0.5 kg)
    const left = Math.round((p.stock - (existing?.qty ?? 0)) * 100) / 100;
    if (left <= 0) return false;
    const nextQty = Math.round(((existing?.qty ?? 0) + Math.min(1, left)) * 100) / 100;
    set({
      items: existing
        ? get().items.map(i => (i.product.id === p.id ? { ...i, product: p, qty: nextQty } : i))
        : [...get().items, { product: p, qty: 1, discount: 0 }],
    });
    return true;
  },
  sync: products => {
    const byId = new Map(products.map(p => [p.id, p]));
    const items = get().items
      .filter(i => byId.has(i.product.id))
      .map(i => {
        const product = byId.get(i.product.id)!;
        return { ...i, product, qty: Math.min(i.qty, Math.max(product.stock, 0)) };
      })
      .filter(i => i.qty > 0);
    set({ items });
  },
  setQty: (id, qty) =>
    set({
      items: get().items.map(i =>
        i.product.id === id
          ? { ...i, qty: Math.max(0, Math.min(Math.round(qty * 100) / 100, i.product.stock)) }
          : i,
      ),
    }),
  setLineDiscount: (id, d) =>
    set({ items: get().items.map(i => (i.product.id === id ? { ...i, discount: d } : i)) }),
  remove: id => set({ items: get().items.filter(i => i.product.id !== id) }),
  setBillDiscount: (discountType, discountValue) => set({ discountType, discountValue }),
  setCustomer: (customerName, customerPhone) => set({ customerName, customerPhone }),
  clear: () =>
    set({ items: [], discountType: 'amount', discountValue: 0, customerName: '', customerPhone: '' }),
}));

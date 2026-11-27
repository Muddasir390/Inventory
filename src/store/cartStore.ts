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
    const nextQty = (existing?.qty ?? 0) + 1;
    if (nextQty > p.stock) return false;
    set({
      items: existing
        ? get().items.map(i => (i.product.id === p.id ? { ...i, product: p, qty: nextQty } : i))
        : [...get().items, { product: p, qty: 1, discount: 0 }],
    });
    return true;
  },
  setQty: (id, qty) =>
    set({
      items: get().items.map(i =>
        i.product.id === id
          ? { ...i, qty: Math.max(0, Math.min(qty, i.product.stock)) }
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

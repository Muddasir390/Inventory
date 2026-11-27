import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export type Shop = {
  id: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  tax_percent: number;
  receipt_footer: string;
};

type ShopState = {
  shop: Shop | null;
  load: () => Promise<void>;
  clear: () => void;
};

export const useShop = create<ShopState>(set => ({
  shop: null,
  load: async () => {
    const { data } = await supabase.from('shops').select('*').maybeSingle();
    if (data) set({ shop: data as Shop });
  },
  clear: () => set({ shop: null }),
}));

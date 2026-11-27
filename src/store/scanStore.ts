import { create } from 'zustand';

/** Hand-off for a barcode scanned from the product form. */
export const useScan = create<{ code: string | null; set: (c: string | null) => void }>(set => ({
  code: null,
  set: code => set({ code }),
}));

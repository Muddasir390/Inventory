import { create } from 'zustand';

/** Hand-off of a scanned barcode to the product form (from its own scan button, or "Add as new product" in lookup mode). */
export const useScan = create<{ code: string | null; set: (c: string | null) => void }>(set => ({
  code: null,
  set: code => set({ code }),
}));

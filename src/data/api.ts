import { supabase } from '../lib/supabase';
import { Category, Expense, Product, Report, Sale } from './types';

const unwrap = <T,>(res: { data: T | null; error: { message: string } | null }): T => {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
};

// ---------- products ----------
export const listProducts = async (): Promise<Product[]> =>
  unwrap(
    await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('name')
      .limit(2000),
  );

export const getProduct = async (id: string): Promise<Product> =>
  unwrap(await supabase.from('products').select('*').eq('id', id).single());

export const findByBarcode = async (raw: string): Promise<Product | null> => {
  const c = raw.trim();
  // scanners report UPC-A as EAN-13 with a leading 0 (and vice versa)
  const variants = Array.from(
    new Set([c, c.length === 13 && c[0] === '0' ? c.slice(1) : '', c.length === 12 ? `0${c}` : ''].filter(Boolean)),
  );
  const rows = unwrap<Product[]>(
    await supabase.from('products').select('*').in('barcode', variants).eq('is_active', true).limit(1),
  );
  return rows[0] ?? null;
};

export type ProductInput = Partial<Omit<Product, 'id' | 'is_active' | 'stock'>> & {
  name: string;
  sale_price: number;
};

export const createProduct = async (p: ProductInput, openingStock: number) => {
  const row = unwrap<Product>(
    await supabase.from('products').insert(p).select().single(),
  );
  if (openingStock > 0) {
    unwrap(
      await supabase.rpc('adjust_stock', {
        p_product: row.id,
        p_change: openingStock,
        p_type: 'opening',
      }),
    );
  }
  return row;
};

export const updateProduct = async (id: string, p: Partial<ProductInput>) =>
  unwrap(await supabase.from('products').update(p).eq('id', id));

export const archiveProduct = async (id: string) =>
  unwrap(await supabase.from('products').update({ is_active: false, barcode: null }).eq('id', id));

export const addStock = async (p: {
  product: string;
  qty: number;
  cost: number | null;
  supplier: string | null;
  type: 'purchase' | 'adjustment';
  note?: string | null;
}) =>
  unwrap(
    await supabase.rpc('adjust_stock', {
      p_product: p.product,
      p_change: p.qty,
      p_type: p.type,
      p_unit_cost: p.cost,
      p_supplier: p.supplier,
      p_note: p.note ?? null,
    }),
  );

// ---------- categories ----------
export const listCategories = async (): Promise<Category[]> =>
  unwrap(await supabase.from('categories').select('id,name').order('name'));

export const createCategory = async (name: string): Promise<Category> =>
  unwrap(await supabase.from('categories').insert({ name }).select('id,name').single());

// ---------- sales ----------
export const createSale = async (a: {
  items: { product_id: string; qty: number; unit_price: number; discount: number }[];
  discount: number;
  customer_name: string | null;
  customer_phone: string | null;
  payment_method: string;
  paid: number | null;
}): Promise<string> =>
  unwrap(
    await supabase.rpc('create_sale', {
      p_items: a.items,
      p_discount: a.discount,
      p_customer_name: a.customer_name,
      p_customer_phone: a.customer_phone,
      p_payment_method: a.payment_method,
      p_paid: a.paid,
    }),
  );

export const listSales = async (): Promise<Sale[]> =>
  unwrap(
    await supabase
      .from('sales')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200),
  );

export const getSale = async (id: string): Promise<Sale> =>
  unwrap(
    await supabase.from('sales').select('*, sale_items(*)').eq('id', id).single(),
  );

export const voidSale = async (id: string) =>
  unwrap(await supabase.rpc('void_sale', { p_sale: id }));

// ---------- expenses ----------
export const listExpenses = async (): Promise<Expense[]> =>
  unwrap(
    await supabase
      .from('expenses')
      .select('*')
      .order('spent_on', { ascending: false })
      .limit(300),
  );

export const addExpense = async (e: { title: string; amount: number; category: string | null }) =>
  unwrap(await supabase.from('expenses').insert(e));

export const deleteExpense = async (id: string) =>
  unwrap(await supabase.from('expenses').delete().eq('id', id));

// ---------- reports ----------
export const getReport = async (from: Date, to: Date): Promise<Report> =>
  unwrap(
    await supabase.rpc('report_summary', {
      p_from: from.toISOString(),
      p_to: to.toISOString(),
    }),
  );

// ---------- shop ----------
export const updateShop = async (
  id: string,
  s: Partial<{
    name: string;
    tagline: string | null;
    address: string | null;
    phone: string | null;
    logo_url: string | null;
    tax_percent: number;
    receipt_footer: string;
  }>,
) => unwrap(await supabase.from('shops').update(s).eq('id', id));

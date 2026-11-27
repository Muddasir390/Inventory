import { supabase } from '../lib/supabase';
import { Category, Customer, Expense, KhataEntry, Product, ProductDetail, Report, Sale } from './types';
import { normPhone } from '../utils/phone';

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

/** Everything the product detail screen shows: the product plus its sales and restock history. */
export const getProductDetail = async (id: string): Promise<ProductDetail> => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysAgo = (n: number) => new Date(today.getTime() - n * 86400000);
  const since30 = daysAgo(29); // today + the 29 days before it

  const [prodRes, itemsRes, lastSaleRes, restockRes] = await Promise.all([
    supabase.from('products').select('*, categories(name)').eq('id', id).single(),
    supabase
      .from('sale_items')
      .select('qty, line_total, purchase_price, sales!inner(created_at, status)')
      .eq('product_id', id)
      .eq('sales.status', 'completed')
      .gte('sales.created_at', since30.toISOString())
      .limit(5000),
    supabase
      .from('sales')
      .select('created_at, sale_items!inner(product_id)')
      .eq('sale_items.product_id', id)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('stock_movements')
      .select('change, created_at, supplier')
      .eq('product_id', id)
      .in('type', ['opening', 'purchase'])
      .order('created_at', { ascending: false })
      .limit(1),
  ]);

  const row = unwrap<Product & { categories: { name: string } | null }>(prodRes as any);
  const items = unwrap<{ qty: number; line_total: number; purchase_price: number; sales: { created_at: string } }[]>(
    itemsRes as any,
  );
  const lastSale = unwrap<{ created_at: string }[]>(lastSaleRes as any)[0];
  const restock = unwrap<{ change: number; created_at: string; supplier: string | null }[]>(restockRes as any)[0];

  const t7 = daysAgo(6).getTime();
  const t1 = today.getTime();
  const stats = { today: 0, d7: 0, d30: 0, revenue30: 0, profit30: 0 };
  for (const it of items) {
    const at = new Date(it.sales.created_at).getTime();
    const qty = Number(it.qty);
    stats.d30 += qty;
    if (at >= t7) stats.d7 += qty;
    if (at >= t1) stats.today += qty;
    stats.revenue30 += Number(it.line_total);
    stats.profit30 += Number(it.line_total) - qty * Number(it.purchase_price);
  }

  const { categories, ...product } = row;
  return {
    product,
    category: categories?.name ?? null,
    sold: stats,
    lastSoldAt: lastSale?.created_at ?? null,
    lastRestock: restock ? { qty: Number(restock.change), at: restock.created_at, supplier: restock.supplier } : null,
  };
};

export type ProductInput =Partial<Omit<Product, 'id' | 'is_active' | 'stock'>> & {
  name: string;
  sale_price: number;
};

export const createProduct = async (p: ProductInput, openingStock: number) => {
  const row = unwrap<Product>(
    await supabase.from('products').insert(p).select().single(),
  );
  if (openingStock > 0) {
    const res = await supabase.rpc('adjust_stock', { p_product: row.id, p_change: openingStock, p_type: 'opening' });
    if (res.error) {
      // otherwise a retry would create the product a second time
      await supabase.from('products').delete().eq('id', row.id);
      throw new Error(res.error.message);
    }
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

/** Products in this category stay, just without a category (FK is ON DELETE SET NULL). */
export const deleteCategory = async (id: string) =>
  unwrap(await supabase.from('categories').delete().eq('id', id));

// ---------- sales ----------
export const createSale = async (a: {
  items: { product_id: string; qty: number; unit_price: number; discount: number }[];
  discount: number;
  customer_name: string | null;
  customer_phone: string | null;
  payment_method: string;
  paid: number | null;
  /** Credit sales only: an extra amount the customer asked to add to their khata. */
  khataExtra?: number;
}): Promise<string> =>
  unwrap(
    await supabase.rpc('create_sale', {
      p_items: a.items,
      p_discount: a.discount,
      p_customer_name: a.customer_name,
      p_customer_phone: a.customer_phone,
      p_payment_method: a.payment_method,
      p_paid: a.paid,
      p_khata_extra: a.khataExtra ?? 0,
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

/**
 * Server-side search over all sales (not just the latest 200 the list loads).
 *  - "#125": invoice 125 only
 *  - "125": invoice 125; from 4 digits up also customer phones containing it (e.g. "4567")
 *  - text: customer name or phone
 */
export const searchSales = async (raw: string): Promise<Sale[]> => {
  const invoiceOnly = raw.trim().startsWith('#');
  // characters that would break PostgREST's or() filter syntax
  const q = raw.trim().replace(/^#/, '').replace(/[,()*%\\]/g, ' ').trim();
  if (!q) return [];
  let query = supabase.from('sales').select('*');
  if (/^\d+$/.test(q)) {
    const n = Number(q);
    const isInvoice = Number.isSafeInteger(n) && n <= 2147483647;
    if (invoiceOnly || q.length < 4) {
      if (!isInvoice) return [];
      query = query.eq('invoice_no', n);
    } else {
      query = isInvoice
        ? query.or(`invoice_no.eq.${n},customer_phone.ilike.*${q}*`)
        : query.ilike('customer_phone', `%${q}%`);
    }
  } else {
    query = query.or(`customer_name.ilike.*${q}*,customer_phone.ilike.*${q}*`);
  }
  const rows = unwrap<Sale[]>(await query.order('created_at', { ascending: false }).limit(100));
  // an exact invoice-number hit goes first
  return rows.sort((a, b) => Number(String(b.invoice_no) === q) - Number(String(a.invoice_no) === q));
};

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

const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** spent_on is the phone's local date; the DB default would use UTC and file late-night expenses under yesterday. */
export const addExpense = async (e: { title: string; amount: number; category: string | null }) =>
  unwrap(await supabase.from('expenses').insert({ ...e, spent_on: localDay() }));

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

// ---------- udhaar book (khata) ----------
const asCustomer = (c: any): Customer => ({ ...c, balance: Number(c.balance) });

export const listCustomers = async (): Promise<Customer[]> =>
  unwrap<any[]>(
    await supabase.from('customer_balances').select('*').order('last_entry_at', { ascending: false, nullsFirst: false }).limit(2000),
  ).map(asCustomer);

export const getCustomer = async (id: string): Promise<Customer> =>
  asCustomer(unwrap(await supabase.from('customer_balances').select('*').eq('id', id).single()));

export const findCustomerByPhone = async (phone: string): Promise<Customer | null> => {
  const p = normPhone(phone);
  if (!p) return null;
  const rows = unwrap<any[]>(await supabase.from('customer_balances').select('*').eq('phone', p).limit(1));
  return rows[0] ? asCustomer(rows[0]) : null;
};

export const createCustomer = async (name: string, phone: string): Promise<string> =>
  unwrap<{ id: string }>(
    await supabase.from('customers').insert({ name: name.trim(), phone }).select('id').single(),
  ).id;

export const updateCustomer = async (id: string, name: string, phone: string) =>
  unwrap(await supabase.from('customers').update({ name: name.trim(), phone }).eq('id', id));

export const deleteCustomer = async (id: string) =>
  unwrap(await supabase.from('customers').delete().eq('id', id));

export const listKhata = async (customerId: string): Promise<KhataEntry[]> =>
  unwrap<KhataEntry[]>(
    await supabase.from('khata_entries').select('*').eq('customer_id', customerId).order('created_at', { ascending: false }).limit(1000),
  ).map(e => ({ ...e, amount: Number(e.amount) }));

export const addKhataEntry = async (e: { customer_id: string; type: 'gave' | 'got'; amount: number; note: string | null }) =>
  unwrap(await supabase.from('khata_entries').insert(e));

export const deleteKhataEntry = async (id: string) =>
  unwrap(await supabase.from('khata_entries').delete().eq('id', id));

// ---------- account ----------
/** Permanently deletes the signed-in user, their shop and every record that belongs to it. */
export const deleteMyAccount = async (shopId: string) => {
  // storage can't be cleared from SQL, so remove the shop's photos first (best effort)
  const bucket = supabase.storage.from('shop-assets');
  for (let i = 0; i < 20; i++) {
    const { data } = await bucket.list(shopId, { limit: 100 });
    if (!data?.length) break;
    const { error } = await bucket.remove(data.map(f => `${shopId}/${f.name}`));
    if (error) break;
  }
  unwrap(await supabase.rpc('delete_my_account'));
};

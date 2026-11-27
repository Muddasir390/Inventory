export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  sku: string | null;
  barcode: string | null;
  sale_price: number;
  purchase_price: number;
  stock: number;
  low_stock_level: number;
  unit: string;
  image_url: string | null;
  is_active: boolean;
};
export type Category = { id: string; name: string };
export type ProductDetail = {
  product: Product;
  category: string | null;
  /** Units sold (completed sales only); revenue/profit are line totals before bill-level discounts. */
  sold: { today: number; d7: number; d30: number; revenue30: number; profit30: number };
  lastSoldAt: string | null;
  lastRestock: { qty: number; at: string; supplier: string | null } | null;
};
export type Sale = {
  id: string;
  invoice_no: number;
  customer_name: string | null;
  customer_phone: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  payment_method: string;
  profit: number;
  status: 'completed' | 'void';
  created_at: string;
  sale_items?: SaleItem[];
};
export type SaleItem = {
  id: string;
  name: string;
  qty: number;
  unit_price: number;
  discount: number;
  line_total: number;
};
export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: string | null;
  spent_on: string;
};
export type Report = {
  sales_count: number;
  revenue: number;
  discount: number;
  cost: number;
  gross_profit: number;
  expenses: number;
  daily: { day: string; revenue: number; profit: number }[];
  top: { name: string; qty: number; profit: number }[];
};
export type Customer = {
  id: string;
  name: string;
  phone: string;
  created_at: string;
  /** Positive: the customer owes the shop. Negative: the shop holds the customer's advance. */
  balance: number;
  last_entry_at: string | null;
};
export type KhataEntry = {
  id: string;
  customer_id: string;
  type: 'gave' | 'got';
  amount: number;
  note: string | null;
  sale_id: string | null;
  created_at: string;
};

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

export type RootParams = {
  Tabs: undefined;
  ProductForm: { id?: string } | undefined;
  Scanner: { mode: 'sell' | 'form' | 'lookup' };
  ProductDetail: { id: string; fromScan?: boolean };
  Khata: undefined;
  CheckItem: undefined;
  CustomerKhata: { id: string };
  Checkout: undefined;
  Receipt: { saleId: string };
  Sales: undefined;
  Expenses: undefined;
  ShopProfile: undefined;
  StockIn: { productId?: string } | undefined;
  Labels: { productId: string };
  Login: undefined;
  Signup: undefined;
  Forgot: undefined;
};

import type en from './en';

const ur: typeof en = {
  appName: 'انوینٹری پرو',
  tagline: 'اپنی دکان کو سمارٹ چلائیں',
  common: {
    email: 'ای میل', password: 'پاس ورڈ', cancel: 'منسوخ', ok: 'ٹھیک ہے', error: 'کچھ غلط ہو گیا',
    add: 'شامل کریں', save: 'محفوظ کریں', delete: 'حذف کریں', print: 'پرنٹ', share: 'PDF شیئر کریں',
  },
  auth: {
    welcomeBack: 'خوش آمدید', signInSub: 'اپنی دکان کا انتظام کرنے کے لیے سائن اِن کریں', signIn: 'سائن اِن',
    createAccount: 'اکاؤنٹ بنائیں', signUpSub: 'ایک منٹ میں اپنی دکان سیٹ کریں', signUp: 'سائن اَپ',
    ownerName: 'آپ کا نام', shopName: 'دکان کا نام', confirmPassword: 'پاس ورڈ کی تصدیق',
    forgot: 'پاس ورڈ بھول گئے؟', noAccount: 'اکاؤنٹ نہیں ہے؟', haveAccount: 'پہلے سے اکاؤنٹ ہے؟',
    resetTitle: 'پاس ورڈ ری سیٹ', resetSub: 'اپنی ای میل درج کریں، ہم ری سیٹ لنک بھیجیں گے',
    sendLink: 'ری سیٹ لنک بھیجیں', linkSent: 'ری سیٹ لنک کے لیے اپنی ای میل دیکھیں۔',
    checkEmail: 'اکاؤنٹ بن گیا! تصدیق کے لیے ای میل دیکھیں، پھر سائن اِن کریں۔',
    backToSignIn: 'سائن اِن پر واپس',
    notConfigured: 'Supabase ابھی سیٹ نہیں ہے۔ src/config.ts میں URL اور anon key ڈالیں۔',
  },
  validation: {
    required: 'یہ خانہ ضروری ہے', email: 'درست ای میل درج کریں',
    passwordShort: 'کم از کم 6 حروف استعمال کریں', passwordMatch: 'پاس ورڈ مماثل نہیں',
  },
  tabs: { home: 'ہوم', products: 'مصنوعات', sell: 'فروخت', profit: 'منافع', settings: 'سیٹنگز' },
  home: {
    hello: 'السلام علیکم', todaySales: 'آج کی فروخت', todayProfit: 'آج کا خالص منافع',
    products: 'مصنوعات', lowStock: 'کم اسٹاک', scan: 'اسکین',
  },
  products: {
    search: 'نام، بارکوڈ یا SKU تلاش کریں', all: 'تمام', empty: 'ابھی کوئی پروڈکٹ نہیں۔ + دبا کر شامل کریں۔',
    add: 'پروڈکٹ شامل کریں', edit: 'پروڈکٹ میں ترمیم', name: 'پروڈکٹ کا نام', category: 'زمرہ', none: 'کوئی نہیں',
    newCategory: 'نیا زمرہ', barcode: 'بارکوڈ', sku: 'SKU (اختیاری)', salePrice: 'فروخت قیمت (PKR)',
    purchasePrice: 'خرید ریٹ (PKR)', openingStock: 'ابتدائی اسٹاک (اس وقت کتنا ہے)', lowLevel: 'کم اسٹاک الرٹ',
    unit: 'اکائی', deleteTitle: 'پروڈکٹ حذف کریں؟', deleteMsg: 'یہ فہرست سے ہٹ جائے گی۔ پرانی فروخت محفوظ رہے گی۔',
    dupBarcode: 'یہ بارکوڈ کسی اور پروڈکٹ میں استعمال ہو رہا ہے۔',
  },
  stock: {
    title: 'اسٹاک اِن', purchase: 'خریداری', adjustment: 'ایڈجسٹ', current: 'اسٹاک میں',
    qtyIn: 'خریدی گئی مقدار', qtyAdjust: 'تبدیلی (+ / −)', supplier: 'سپلائر (اختیاری)',
    qtyToAdd: 'شامل کرنے کی مقدار', addStock: 'اسٹاک شامل کریں', outOf: 'اسٹاک ختم', addAndSell: 'اسٹاک ڈالیں اور بیچیں',
    addMore: '+ اسٹاک', onlyLeft: 'صرف {{n}} اسٹاک میں ہیں', inStockNow: 'اسٹاک میں',
    needQty: 'پروڈکٹ چنیں اور مقدار لکھیں۔', adjust: 'اسٹاک شامل / ایڈجسٹ کریں',
  },
  labels: { title: 'بارکوڈ لیبل', copies: 'لیبلز کی تعداد', print: 'بارکوڈ لیبل پرنٹ کریں' },
  scan: {
    addToBill: 'بل میں شامل کریں', scanNext: 'اگلا اسکین', yourBill: 'آپ کا بل', checkout: 'چیک آؤٹ', emptyBill: 'ابھی کوئی آئٹم نہیں', inBill: 'بل میں',
    hint: 'کیمرہ بارکوڈ پر رکھیں', permission: 'بارکوڈ اسکین کے لیے کیمرے کی اجازت درکار ہے۔',
    viewBill: 'بل دیکھیں', added: 'بل میں شامل', total: 'کل',
    noCamera: 'کیمرہ نہیں ملا۔', openSettings: 'سیٹنگز کھولیں', notFound: 'نہیں ملا',
  },
  sell: {
    searchHint: 'پروڈکٹ تلاش یا اسکین کریں', empty: 'کارٹ خالی ہے۔ آئٹم شامل کرنے کے لیے تلاش یا اسکین کریں۔',
    clear: 'صاف کریں', items: 'آئٹم', checkout: 'چیک آؤٹ', noStock: 'کافی اسٹاک نہیں', discount: 'رعایت',
    customer: 'گاہک', customerName: 'نام (اختیاری)', customerPhone: 'فون (اختیاری)',
    billDiscount: 'بل پر رعایت', payment: 'ادائیگی', cash: 'نقد', card: 'کارڈ', online: 'آن لائن', credit: 'ادھار',
    paidAmount: 'ادا شدہ رقم', subtotal: 'ذیلی کل', tax: 'ٹیکس', total: 'کل', balance: 'باقی رقم',
    complete: 'فروخت مکمل کریں',
  },
  receipt: {
    invoice: 'انوائس', void: 'فروخت منسوخ کریں', voidTitle: 'یہ فروخت منسوخ کریں؟',
    voidMsg: 'اسٹاک واپس ہو جائے گا اور منافع سے نکل جائے گی۔', done: 'مکمل',
  },
  sales: { title: 'فروخت کی تاریخ', empty: 'ابھی کوئی فروخت نہیں۔' },
  expenses: { title: 'اخراجات', name: 'کس کے لیے؟', amount: 'رقم (PKR)', empty: 'کوئی خرچہ درج نہیں۔', need: 'نام اور رقم درج کریں۔' },
  profit: {
    title: 'منافع', today: 'آج', '7d': '7 دن', '30d': '30 دن', month: 'اس مہینے',
    net: 'خالص منافع', sales: 'فروخت', revenue: 'فروخت (رعایت کے بعد)', cost: 'خرید لاگت',
    gross: 'مجموعی منافع', expenses: 'اخراجات', discounts: 'دی گئی رعایت', daily: 'روزانہ منافع', top: 'منافع کے لحاظ سے ٹاپ پروڈکٹس',
  },
  shop: {
    title: 'دکان کی پروفائل', tagline: 'ٹیگ لائن', address: 'پتہ', phone: 'فون',
    tax: 'بل پر ٹیکس %', footer: 'رسید کا اختتامی پیغام',
  },
  settings: {
    title: 'سیٹنگز', theme: 'تھیم', system: 'سسٹم', light: 'لائٹ', dark: 'ڈارک',
    language: 'زبان', account: 'اکاؤنٹ', signOut: 'سائن آؤٹ',
    exportProducts: 'پروڈکٹس ایکسپورٹ (CSV)', exportSales: 'فروخت ایکسپورٹ (CSV)',
    restartRtl: 'زبان کا لے آؤٹ لاگو کرنے کے لیے ایپ بند کر کے دوبارہ کھولیں۔',
  },
};
export default ur;

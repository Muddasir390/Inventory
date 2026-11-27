import RNPrint from 'react-native-print';
import { generatePDF } from 'react-native-html-to-pdf';
import Share from 'react-native-share';
import { encode } from 'base64-arraybuffer';
import { Sale, SaleItem } from '../data/types';
import { Shop } from '../store/shopStore';
import { barcodeSvg } from './barcode';
import { dateTime, money } from './format';

const esc = (s: string | null | undefined) =>
  (s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Customer-facing receipt. Never includes purchase price or profit. */
export const receiptHtml = (shop: Shop, sale: Sale, items: SaleItem[]) => `
<html><head><meta charset="utf-8"/><style>
 body{font-family:sans-serif;color:#111;padding:24px;max-width:480px;margin:auto}
 h1{margin:0;font-size:24px;text-align:center} .c{text-align:center;color:#555;font-size:13px;margin:2px 0}
 table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}
 th{text-align:left;border-bottom:2px solid #111;padding:6px 0} td{padding:6px 0;border-bottom:1px dashed #bbb}
 .r{text-align:right} .tot td{border:none;padding:3px 0} .grand td{font-size:17px;font-weight:bold;border-top:2px solid #111;padding-top:8px}
 .void{color:#c00;text-align:center;font-weight:bold;font-size:20px;margin-top:8px}
</style></head><body>
 ${shop.logo_url ? `<div class="c"><img src="${esc(shop.logo_url)}" style="height:64px"/></div>` : ''}
 <h1>${esc(shop.name)}</h1>
 ${shop.tagline ? `<p class="c"><i>${esc(shop.tagline)}</i></p>` : ''}
 ${shop.address ? `<p class="c">${esc(shop.address)}</p>` : ''}
 ${shop.phone ? `<p class="c">Tel: ${esc(shop.phone)}</p>` : ''}
 <hr/>
 <p style="font-size:13px">Invoice #${sale.invoice_no}<br/>${dateTime(sale.created_at)}
 ${sale.customer_name ? `<br/>Customer: ${esc(sale.customer_name)}` : ''}
 ${sale.customer_phone ? ` (${esc(sale.customer_phone)})` : ''}</p>
 ${sale.status === 'void' ? '<div class="void">VOID</div>' : ''}
 <table><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Total</th></tr>
 ${items
   .map(
     i => `<tr><td>${esc(i.name)}${i.discount > 0 ? `<br/><small>Discount -${money(i.discount)}</small>` : ''}</td>
 <td class="r">${i.qty}</td><td class="r">${money(i.unit_price)}</td><td class="r">${money(i.line_total)}</td></tr>`,
   )
   .join('')}</table>
 <table class="tot">
  <tr><td>Subtotal</td><td class="r">${money(sale.subtotal)}</td></tr>
  ${sale.discount > 0 ? `<tr><td>Discount</td><td class="r">-${money(sale.discount)}</td></tr>` : ''}
  ${sale.tax > 0 ? `<tr><td>Tax</td><td class="r">${money(sale.tax)}</td></tr>` : ''}
  <tr class="grand"><td>Total</td><td class="r">${money(sale.total)}</td></tr>
  <tr><td>Paid (${esc(sale.payment_method)})</td><td class="r">${money(sale.paid)}</td></tr>
  ${sale.paid < sale.total ? `<tr><td>Balance due</td><td class="r">${money(sale.total - sale.paid)}</td></tr>` : ''}
 </table>
 <p class="c" style="margin-top:18px">${esc(shop.receipt_footer)}</p>
</body></html>`;

export const labelsHtml = (shopName: string, name: string, price: number, code: string, copies: number) => {
  const cell = `<div class="l"><div class="s">${esc(shopName)}</div><div class="n">${esc(name)}</div>${barcodeSvg(code, 46)}<div class="c">${esc(code)}</div><div class="p">${money(price)}</div></div>`;
  return `<html><head><meta charset="utf-8"/><style>
   body{font-family:sans-serif;margin:12px} .g{display:flex;flex-wrap:wrap;gap:8px}
   .l{width:190px;border:1px dashed #999;padding:6px;text-align:center;box-sizing:border-box}
   .s{font-size:9px;color:#555}.n{font-size:12px;font-weight:bold;margin:2px 0}.c{font-size:10px;letter-spacing:1px}.p{font-size:14px;font-weight:bold}
  </style></head><body><div class="g">${Array.from({ length: copies }, () => cell).join('')}</div></body></html>`;
};

export const printHtml = (html: string) => RNPrint.print({ html });

export const sharePdf = async (html: string, fileName: string) => {
  const file = await generatePDF({ html, fileName, base64: false });
  await Share.open({
    url: `file://${file.filePath}`,
    type: 'application/pdf',
    failOnCancel: false,
  });
};

declare const TextEncoder: any;
const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export const shareCsv = async (name: string, header: string[], rows: unknown[][]) => {
  const csv = [header, ...rows].map(r => r.map(csvCell).join(',')).join('\n');
  const b64 = encode(new TextEncoder().encode(csv).buffer as ArrayBuffer);
  await Share.open({
    url: `data:text/csv;base64,${b64}`,
    filename: name,
    type: 'text/csv',
    failOnCancel: false,
  });
};

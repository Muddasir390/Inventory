import JsBarcode from 'jsbarcode';

export type Bars = { widths: { x: number; w: number }[]; total: number };

const ean13Check = (d12: string) => {
  let s = 0;
  for (let i = 0; i < 12; i++) s += +d12[i] * (i % 2 === 0 ? 1 : 3);
  return String((10 - (s % 10)) % 10);
};

/** Unique-enough EAN-13 in the "in-store" 20-29 prefix range. */
export const generateBarcode = () => {
  let d = '2' + Math.floor(Math.random() * 10);
  for (let i = 0; i < 10; i++) d += Math.floor(Math.random() * 10);
  return d + ean13Check(d);
};

export const encodeBars = (value: string): Bars | null => {
  if (!value) return null;
  const tries = /^\d{13}$/.test(value) ? ['EAN13', 'CODE128'] : ['CODE128'];
  for (const format of tries) {
    try {
      const o: any = {};
      JsBarcode(o, value, { format, valid: () => {} });
      const bits: string = o.encodings.map((e: any) => e.data).join('');
      const widths: Bars['widths'] = [];
      let i = 0;
      while (i < bits.length) {
        let j = i;
        while (j < bits.length && bits[j] === bits[i]) j++;
        if (bits[i] === '1') widths.push({ x: i, w: j - i });
        i = j;
      }
      return { widths, total: bits.length };
    } catch {}
  }
  return null;
};

/** SVG markup used inside printed labels / PDFs. */
export const barcodeSvg = (value: string, height = 50) => {
  const b = encodeBars(value);
  if (!b) return '';
  const rects = b.widths
    .map(r => `<rect x="${r.x}" y="0" width="${r.w}" height="${height}" fill="#000"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b.total} ${height}" width="${b.total * 1.6}" height="${height}" preserveAspectRatio="none">${rects}</svg>`;
};

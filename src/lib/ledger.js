// Lập sổ doanh thu theo mẫu S1a-HKD (dưới ngưỡng) hoặc S2a-HKD (nộp thuế theo tỷ lệ trên doanh thu),
// Thông tư 152/2025/TT-BTC. Trả về dữ liệu ô cho thư viện ghi Excel; không phụ thuộc trình duyệt.
import { CATEGORIES, THRESHOLD, VAT_REDUCTION } from './tax-rules.js';

const viDate = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const MONEY = '#,##0';

const t = (value, extra = {}) => ({ value: String(value), type: String, ...extra });
const n = (value, extra = {}) => ({ value: Math.round(value), type: Number, format: MONEY, ...extra });
const bold = { fontWeight: 'bold' };

/** Các dòng chi tiết: mỗi ngày, mỗi kênh một dòng (ghi theo định kỳ ngày). */
export function ledgerLines(sources) {
  const lines = [];
  for (const src of sources) {
    for (const d of src.days) {
      if (!d.revenue) continue;
      lines.push({ date: d.date, channel: src.channel, revenue: d.revenue, orders: d.orders });
    }
  }
  return lines.sort((a, b) => a.date.localeCompare(b.date) || a.channel.localeCompare(b.channel));
}

/**
 * @param {{ kind: 'S1a'|'S2a', sources: {channel: string, days: any[]}[], info?: Record<string,string>,
 *   from: string, to: string, category?: string, vatReduction?: boolean }} p
 * @returns {{ sheetData: any[][], columns: {width:number}[], totals: { revenue: number, gtgt?: number, tncn?: number } }}
 */
export function buildLedger({ kind, sources, info = {}, from, to, category = 'hang_hoa', vatReduction = false }) {
  const lines = ledgerLines(sources);
  const revenue = lines.reduce((s, l) => s + l.revenue, 0);
  const s2a = kind === 'S2a';
  const width = s2a ? 4 : 3;
  const pad = (cells) => [...cells, ...Array(Math.max(0, width - cells.length)).fill(null)];
  const full = (cell) => pad([{ ...cell, columnSpan: width }]);
  const rows = [];

  rows.push(pad([t(`HỘ, CÁ NHÂN KINH DOANH: ${info.ten || '……………………'}`, bold)]));
  rows.push(pad([t(`Địa chỉ: ${info.diaChi || '……………………'}`)]));
  rows.push(pad([t(`Mã số thuế: ${info.mst || '……………………'}`)]));
  rows.push(full(t(`Mẫu số ${s2a ? 'S2a-HKD' : 'S1a-HKD'} (Kèm theo Thông tư số 152/2025/TT-BTC)`, { align: 'right' })));
  rows.push(pad([]));
  rows.push(full(t('SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ', { ...bold, align: 'center', fontSize: 14 })));
  rows.push(full(t(`Địa điểm kinh doanh: ${info.diaDiem || 'Bán hàng trên sàn thương mại điện tử'}`, { align: 'center' })));
  rows.push(full(t(`Kỳ kê khai: từ ${viDate(from)} đến ${viDate(to)}`, { align: 'center' })));
  rows.push(pad([]));

  const head = { ...bold, align: 'center', wrap: true, alignVertical: 'center' };
  if (s2a) {
    rows.push([t('Số hiệu chứng từ', head), t('Ngày, tháng', head), t('Diễn giải', head), t('Số tiền', head)]);
    rows.push([t('A', { align: 'center' }), t('B', { align: 'center' }), t('C', { align: 'center' }), t('1', { align: 'center' })]);
  } else {
    rows.push([t('Ngày, tháng ghi sổ', head), t('Giao dịch', head), t('Số tiền', head)]);
    rows.push([t('A', { align: 'center' }), t('B', { align: 'center' }), t('1', { align: 'center' })]);
  }

  const desc = (l) => `Doanh thu bán hàng qua ${l.channel} ngày ${viDate(l.date)} (${l.orders} đơn)`;
  const totals = { revenue };

  if (!s2a) {
    for (const l of lines) rows.push([t(viDate(l.date)), t(desc(l)), n(l.revenue)]);
    rows.push([t('', bold), t('Tổng cộng', bold), n(revenue, bold)]);
  } else {
    const cat = CATEGORIES[category] ?? CATEGORIES.hang_hoa;
    const vatRate = cat.khauTru.gtgt * (vatReduction ? 1 - VAT_REDUCTION.tyLeGiam : 1);
    const pitRate = cat.tncnTrenDoanhThu;
    const pct = (r) => `${String(+(r * 100).toFixed(2)).replace('.', ',')}%`;
    rows.push([t(''), t(''), t(`1. Ngành nghề: ${cat.nhan}`, bold), t('')]);
    for (const l of lines) rows.push([t(''), t(viDate(l.date)), t(desc(l)), n(l.revenue)]);
    totals.gtgt = Math.round(revenue * vatRate);
    totals.tncn = Math.round(Math.max(0, revenue - THRESHOLD) * pitRate);
    rows.push([t(''), t(''), t('Tổng cộng (1)', bold), n(revenue, bold)]);
    rows.push([t(''), t(''), t(`Thuế GTGT phải nộp (tỷ lệ ${pct(vatRate)}${vatReduction ? ', đã giảm 20% theo NĐ 174/2025' : ''})`), n(totals.gtgt)]);
    rows.push([t(''), t(''), t(`Thuế TNCN phải nộp (tỷ lệ ${pct(pitRate)} trên phần doanh thu vượt 1 tỷ đồng)`), n(totals.tncn)]);
  }

  rows.push(pad([]));
  rows.push(full(t('Ngày …… tháng …… năm ……', { align: 'right' })));
  rows.push(full(t('NGƯỜI ĐẠI DIỆN HỘ KINH DOANH/CÁ NHÂN KINH DOANH', { ...bold, align: 'right' })));
  rows.push(full(t('(Ký, họ tên, đóng dấu nếu có)', { align: 'right' })));
  rows.push(pad([]));
  rows.push(full(t('Lập từ báo cáo của sàn bằng công cụ tại thuebanhang.vn. Hãy đối chiếu với báo cáo gốc trước khi dùng; số liệu chỉ để tham khảo.', { wrap: true })));

  const columns = s2a ? [{ width: 16 }, { width: 14 }, { width: 62 }, { width: 18 }] : [{ width: 16 }, { width: 62 }, { width: 18 }];
  return { sheetData: rows, columns, totals };
}

/** Sổ nào phù hợp: tổng doanh thu năm từ 1 tỷ trở xuống dùng S1a, trên 1 tỷ dùng S2a. */
export const suggestLedger = (yearRevenue) => (yearRevenue > THRESHOLD ? 'S2a' : 'S1a');

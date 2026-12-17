// Đọc bảng doanh thu xuất từ sàn (Shopee, TikTok Shop, Lazada…), tự nhận diện cột, cộng theo ngày, tháng, quý.
// Hàm thuần, không phụ thuộc trình duyệt: nhận mảng hàng (mỗi hàng là mảng ô) do thư viện đọc Excel trả về.
// File của người dùng chỉ được xử lý trên máy họ, không gửi đi đâu.

/** Bỏ dấu, đưa về chữ thường, gộp khoảng trắng để so khớp tên cột. */
export function normalize(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Vai trò của cột và các từ khóa nhận diện, xếp theo độ ưu tiên (từ khóa đứng trước được chọn trước).
 * Tên cột thật của sàn có thể đổi theo thời gian, nên người dùng luôn được chọn lại.
 */
export const ROLES = {
  order: { nhan: 'Mã đơn hàng', batBuoc: false, keys: ['ma don hang', 'order/adjustment id', 'order id', 'ma don', 'order number'] },
  date: {
    nhan: 'Ngày ghi nhận doanh thu',
    batBuoc: true,
    keys: [
      'ngay hoan thanh thanh toan', 'ngay thanh toan', 'ngay hoan thanh', 'thoi gian hoan thanh', 'order completed', 'completed time',
      'statement date', 'settled time', 'ngay quyet toan', 'ngay dat hang', 'thoi gian dat hang', 'order created', 'order create time', 'created time', 'ngay',
    ],
  },
  revenue: {
    nhan: 'Doanh thu (tiền hàng)',
    batBuoc: true,
    keys: [
      'tong doanh thu', 'doanh thu', 'gia tri hang hoa', 'tong gia ban (san pham)', 'tong gia ban', 'gia san pham', 'subtotal after seller discount',
      'gross sales', 'net sales', 'revenue', 'tong so tien nguoi mua thanh toan', 'thanh tien',
    ],
  },
  vat: { nhan: 'Thuế GTGT sàn đã trừ', batBuoc: false, keys: ['thue gtgt', 'thue gia tri gia tang', 'vat withheld', 'vat'] },
  pit: { nhan: 'Thuế TNCN sàn đã trừ', batBuoc: false, keys: ['thue tncn', 'thue thu nhap ca nhan', 'pit withheld', 'personal income tax', 'pit'] },
  status: { nhan: 'Trạng thái đơn', batBuoc: false, keys: ['trang thai don hang', 'trang thai', 'order status', 'status'] },
};

/** Trạng thái đơn bị loại khỏi doanh thu. */
const EXCLUDED_STATUS = ['huy', 'cancel', 'tra hang', 'hoan tien', 'return', 'refund', 'that bai', 'failed'];
export const isExcludedStatus = (s) => {
  const n = normalize(s);
  return n !== '' && EXCLUDED_STATUS.some((k) => n.includes(k));
};

function matchScore(header, key) {
  const h = normalize(header);
  if (!h) return 0;
  if (h === key) return 3;
  if (h.startsWith(key)) return 2;
  // So khớp nguyên từ để "vat" không khớp với "van chuyen".
  return new RegExp(`(^|[^a-z])${key.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^a-z])`).test(h) ? 1 : 0;
}

/** Tìm cột cho từng vai trò. Mỗi cột chỉ gán cho một vai trò. Trả về { role: chỉ số cột | -1 }. */
export function detectColumns(headers) {
  const used = new Set();
  const result = {};
  for (const [role, def] of Object.entries(ROLES)) {
    let best = { idx: -1, rank: Infinity, score: 0 };
    def.keys.forEach((key, rank) => {
      headers.forEach((h, idx) => {
        if (used.has(idx)) return;
        const score = matchScore(h, key);
        if (score && (rank < best.rank || (rank === best.rank && score > best.score))) best = { idx, rank, score };
      });
    });
    result[role] = best.idx;
    if (best.idx >= 0) used.add(best.idx);
  }
  return result;
}

/** Hàng tiêu đề: trong 20 hàng đầu, hàng khớp được nhiều vai trò nhất (cần ít nhất ngày và doanh thu). */
export function detectHeaderRow(rows) {
  let best = { row: -1, count: 0 };
  rows.slice(0, 20).forEach((r, i) => {
    const cols = detectColumns(r.map((c) => (typeof c === 'string' ? c : '')));
    const count = Object.values(cols).filter((v) => v >= 0).length;
    if (cols.date >= 0 && cols.revenue >= 0 && count > best.count) best = { row: i, count };
  });
  return best.row;
}

/** Đọc số tiền: số, hoặc chuỗi kiểu "1.234.000", "1,234,000.50", "1.234.000 ₫". */
export function parseAmount(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v ?? '').replace(/[^\d.,-]/g, '');
  if (!s || s === '-') return 0;
  const neg = s.startsWith('-');
  s = s.replace(/-/g, '');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? '.' : ',';
    s = s.replace(dec === '.' ? /,/g : /\./g, '').replace(dec, '.');
  } else if (lastDot >= 0 || lastComma >= 0) {
    const sep = lastDot >= 0 ? '.' : ',';
    const parts = s.split(sep);
    // Nhiều dấu, hoặc phần sau đúng 3 chữ số: dấu phân cách hàng nghìn.
    s = parts.length > 2 || parts[parts.length - 1].length === 3 ? parts.join('') : parts.join('.');
  }
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : 0;
}

/** Đọc ngày: Date, số sê-ri Excel, "2026-03-15 10:22", "15/03/2026". Trả về "YYYY-MM-DD" hoặc null. */
export function parseDate(v) {
  const iso = (y, m, d) => {
    if (!(y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  if (v instanceof Date && !Number.isNaN(v.getTime())) return iso(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  if (typeof v === 'number' && v > 30000 && v < 80000) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86_400_000);
    return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return iso(+m[3], +m[2], +m[1]); // kiểu Việt Nam: ngày/tháng/năm
  return null;
}

/**
 * Cộng doanh thu từ một bảng.
 * @param {any[][]} rows toàn bộ hàng của sheet
 * @param {number} headerRow chỉ số hàng tiêu đề
 * @param {Record<string, number>} cols chỉ số cột theo vai trò (-1 nếu không có)
 * @param {{ excludeStatus?: boolean, year?: number|null }} opts
 */
export function aggregate(rows, headerRow, cols, { excludeStatus = true, year = null } = {}) {
  const byDay = new Map();
  const seenOrders = new Set();
  const stats = { rows: 0, used: 0, skippedStatus: 0, skippedDate: 0, skippedYear: 0, duplicateOrderLines: 0 };
  let minDate = null;
  let maxDate = null;

  for (const r of rows.slice(headerRow + 1)) {
    if (!r || r.every((c) => c === null || c === undefined || c === '')) continue;
    stats.rows++;
    if (excludeStatus && cols.status >= 0 && isExcludedStatus(r[cols.status])) { stats.skippedStatus++; continue; }
    const date = parseDate(r[cols.date]);
    if (!date) { stats.skippedDate++; continue; }
    if (year && !date.startsWith(String(year))) { stats.skippedYear++; continue; }

    // File đơn hàng theo dòng sản phẩm lặp lại thuế của cả đơn trên mỗi dòng; chỉ tính thuế một lần cho mỗi mã đơn.
    const order = cols.order >= 0 ? String(r[cols.order] ?? '').trim() : '';
    const firstLineOfOrder = !order || !seenOrders.has(order);
    if (order) { if (!firstLineOfOrder) stats.duplicateOrderLines++; seenOrders.add(order); }

    const day = byDay.get(date) ?? { date, revenue: 0, vat: 0, pit: 0, orders: 0 };
    day.revenue += parseAmount(r[cols.revenue]);
    if (firstLineOfOrder) {
      if (cols.vat >= 0) day.vat += Math.abs(parseAmount(r[cols.vat]));
      if (cols.pit >= 0) day.pit += Math.abs(parseAmount(r[cols.pit]));
      day.orders++;
    }
    byDay.set(date, day);
    stats.used++;
    if (!minDate || date < minDate) minDate = date;
    if (!maxDate || date > maxDate) maxDate = date;
  }

  const days = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
  for (const d of days) { d.revenue = Math.round(d.revenue); d.vat = Math.round(d.vat); d.pit = Math.round(d.pit); }
  return { days, stats, minDate, maxDate };
}

/** Gộp nhiều nguồn (mỗi file một kênh) thành bảng theo tháng và tổng. */
export function summarize(sources) {
  const months = new Map();
  const total = { revenue: 0, vat: 0, pit: 0, orders: 0 };
  for (const src of sources) {
    for (const d of src.days) {
      const key = d.date.slice(0, 7);
      const m = months.get(key) ?? { month: key, revenue: 0, vat: 0, pit: 0, orders: 0 };
      for (const k of ['revenue', 'vat', 'pit', 'orders']) { m[k] += d[k]; total[k] += d[k]; }
      months.set(key, m);
    }
  }
  const list = [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
  const quarters = new Map();
  for (const m of list) {
    const q = `${m.month.slice(0, 4)}-Q${Math.ceil(Number(m.month.slice(5, 7)) / 3)}`;
    const e = quarters.get(q) ?? { quarter: q, revenue: 0, vat: 0, pit: 0, orders: 0 };
    for (const k of ['revenue', 'vat', 'pit', 'orders']) e[k] += m[k];
    quarters.set(q, e);
  }
  return { months: list, quarters: [...quarters.values()], total };
}

/** Phân tích CSV đơn giản (dấu phẩy hoặc chấm phẩy, có ngoặc kép). */
export function parseCsv(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.replace(/^﻿/, '')));
}

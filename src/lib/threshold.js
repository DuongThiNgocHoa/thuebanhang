// Theo dõi doanh thu cộng dồn trong năm so với ngưỡng 1 tỷ và hạn đăng ký hóa đơn điện tử.
// Nghị định 141/2026: doanh thu cộng dồn trong năm vượt 1 tỷ thì phải đăng ký dùng hóa đơn điện tử
// trong 30 ngày kể từ ngày cuối cùng của kỳ tính thuế có doanh thu vượt ngưỡng.
import { THRESHOLD } from './tax-rules.js';

export const INVOICE_DEADLINE_DAYS = 30;

const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
const lastDayOfMonth = (year, month /* 1-12 */) => new Date(Date.UTC(year, month, 0));
const addDays = (d, n) => new Date(d.getTime() + n * 86_400_000);

/** Hạn đăng ký hóa đơn khi khai theo tháng và theo quý, cho tháng vượt ngưỡng. */
export function invoiceDeadlines(year, month) {
  const quarterEndMonth = Math.ceil(month / 3) * 3;
  return {
    theoThang: fmtDate(addDays(lastDayOfMonth(year, month), INVOICE_DEADLINE_DAYS)),
    theoQuy: fmtDate(addDays(lastDayOfMonth(year, quarterEndMonth), INVOICE_DEADLINE_DAYS)),
    quy: Math.ceil(month / 3),
  };
}

/**
 * @param {number[]} months doanh thu 12 tháng (mọi kênh); tháng chưa có số để 0 hoặc rỗng
 * @param {number} year
 * @param {number} enteredUpTo số tháng đã có số liệu thật (1–12), các tháng sau được dự báo
 */
export function trackThreshold(months, year = 2026, enteredUpTo = 12) {
  const actual = Array.from({ length: 12 }, (_, k) => {
    const n = Number(months?.[k] ?? 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  const known = actual.slice(0, enteredUpTo);
  const avg = known.length ? known.reduce((s, v) => s + v, 0) / known.length : 0;
  const series = actual.map((v, k) => (k < enteredUpTo ? v : Math.round(avg)));

  let cum = 0;
  let crossMonth = null;
  const cumulative = series.map((v, k) => {
    cum += v;
    if (crossMonth === null && cum > THRESHOLD) crossMonth = k + 1;
    return cum;
  });

  const actualTotal = known.reduce((s, v) => s + v, 0);
  return {
    series,
    cumulative,
    actualTotal,
    projectedTotal: cum,
    averagePerMonth: Math.round(avg),
    crossMonth,
    crossIsProjected: crossMonth !== null && crossMonth > enteredUpTo,
    remainingBeforeThreshold: Math.max(0, THRESHOLD - actualTotal),
    deadlines: crossMonth ? invoiceDeadlines(year, crossMonth) : null,
  };
}

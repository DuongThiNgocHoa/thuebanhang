import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, detectColumns, detectHeaderRow, parseAmount, parseDate, aggregate, summarize, parseCsv } from './import-sales.js';
import { buildLedger, suggestLedger } from './ledger.js';

// Bảng giả lập kiểu báo cáo đơn hàng Shopee: có dòng tiêu đề phụ phía trên, mỗi sản phẩm một dòng.
const shopeeLike = [
  ['Báo cáo doanh thu', null, null],
  [],
  ['Mã đơn hàng', 'Ngày đặt hàng', 'Ngày hoàn thành thanh toán', 'Trạng thái Đơn hàng', 'Tên sản phẩm', 'Tổng giá bán (sản phẩm)', 'Phí vận chuyển', 'Thuế GTGT', 'Thuế TNCN'],
  ['A1', '2026-03-01 10:00', '2026-03-05 08:00', 'Hoàn thành', 'Áo', '200.000', '15.000', '3.000', '1.500'],
  ['A1', '2026-03-01 10:00', '2026-03-05 08:00', 'Hoàn thành', 'Quần', '100.000', '15.000', '3.000', '1.500'],
  ['A2', '2026-03-02 11:00', '', 'Đã hủy', 'Áo', '200.000', '15.000', '0', '0'],
  ['A3', '2026-03-30 09:00', '2026-04-02 08:00', 'Hoàn thành', 'Mũ', 1000000, 0, 10000, 5000],
];

test('bỏ dấu tiếng Việt', () => {
  assert.equal(normalize('  Ngày  Hoàn Thành Thanh Toán '), 'ngay hoan thanh thanh toan');
  assert.equal(normalize('Đơn'), 'don');
});

test('nhận diện hàng tiêu đề và cột, ưu tiên ngày hoàn thành thanh toán; "vat" không khớp "vận chuyển"', () => {
  const h = detectHeaderRow(shopeeLike);
  assert.equal(h, 2);
  const c = detectColumns(shopeeLike[h]);
  assert.equal(c.order, 0);
  assert.equal(c.date, 2);
  assert.equal(c.status, 3);
  assert.equal(c.revenue, 5);
  assert.equal(c.vat, 7);
  assert.equal(c.pit, 8);
});

test('nhận diện cột tiếng Anh kiểu TikTok', () => {
  const c = detectColumns(['Statement Date', 'Order/adjustment ID', 'Type', 'Total settlement amount', 'Subtotal after seller discount', 'Transaction fee']);
  assert.equal(c.date, 0);
  assert.equal(c.order, 1);
  assert.equal(c.revenue, 4);
  assert.equal(c.vat, -1);
});

test('đọc số tiền và ngày nhiều kiểu', () => {
  assert.equal(parseAmount('1.234.000'), 1_234_000);
  assert.equal(parseAmount('1,234,000.50'), 1_234_000.5);
  assert.equal(parseAmount('1.234.000,5 ₫'), 1_234_000.5);
  assert.equal(parseAmount('12,5'), 12.5);
  assert.equal(parseAmount('-15.000'), -15_000);
  assert.equal(parseAmount(''), 0);
  assert.equal(parseDate('15/03/2026'), '2026-03-15');
  assert.equal(parseDate('2026-03-15 10:22:00'), '2026-03-15');
  assert.equal(parseDate(new Date(Date.UTC(2026, 2, 15))), '2026-03-15');
  assert.equal(parseDate(46096), '2026-03-15'); // số sê-ri Excel
  assert.equal(parseDate('abc'), null);
});

test('cộng doanh thu: bỏ đơn hủy, thuế chỉ tính một lần mỗi đơn, nhóm theo ngày', () => {
  const h = detectHeaderRow(shopeeLike);
  const r = aggregate(shopeeLike, h, detectColumns(shopeeLike[h]));
  assert.equal(r.stats.used, 3);
  assert.equal(r.stats.skippedStatus, 1);
  assert.equal(r.stats.duplicateOrderLines, 1);
  assert.deepEqual(r.days.map((d) => [d.date, d.revenue, d.vat, d.pit, d.orders]), [
    ['2026-03-05', 300_000, 3_000, 1_500, 1],
    ['2026-04-02', 1_000_000, 10_000, 5_000, 1],
  ]);
  const s = summarize([{ channel: 'Shopee', ...r }]);
  assert.equal(s.total.revenue, 1_300_000);
  assert.equal(s.total.vat + s.total.pit, 19_500);
  assert.deepEqual(s.quarters.map((q) => q.quarter), ['2026-Q1', '2026-Q2']);
});

test('lọc theo năm', () => {
  const h = detectHeaderRow(shopeeLike);
  const r = aggregate(shopeeLike, h, detectColumns(shopeeLike[h]), { year: 2025 });
  assert.equal(r.stats.used, 0);
  assert.equal(r.stats.skippedYear, 3);
});

test('đọc CSV có dấu chấm phẩy và ngoặc kép', () => {
  const rows = parseCsv('﻿Mã đơn hàng;Ngày;Doanh thu\n"X;1";01/02/2026;"1.000"\r\nX2;02/02/2026;2000\n');
  assert.deepEqual(rows[0], ['Mã đơn hàng', 'Ngày', 'Doanh thu']);
  assert.deepEqual(rows[1], ['X;1', '01/02/2026', '1.000']);
  assert.equal(rows.length, 3);
});

test('lập sổ S1a và S2a', () => {
  const src = [{ channel: 'Shopee', days: [{ date: '2026-03-05', revenue: 300_000, orders: 1 }, { date: '2026-04-02', revenue: 1_200_000_000, orders: 900 }] }];
  const s1 = buildLedger({ kind: 'S1a', sources: src, from: '2026-01-01', to: '2026-12-31' });
  assert.equal(s1.totals.revenue, 1_200_300_000);
  assert.ok(s1.sheetData.every((r) => r.length === 3));
  assert.ok(s1.sheetData.some((r) => r[1]?.value === 'Tổng cộng'));
  const s2 = buildLedger({ kind: 'S2a', sources: src, from: '2026-01-01', to: '2026-12-31', vatReduction: true });
  assert.ok(s2.sheetData.every((r) => r.length === 4));
  assert.equal(s2.totals.gtgt, Math.round(1_200_300_000 * 0.008));
  assert.equal(s2.totals.tncn, Math.round(200_300_000 * 0.005));
  assert.equal(suggestLedger(900_000_000), 'S1a');
  assert.equal(suggestLedger(1_100_000_000), 'S2a');
});

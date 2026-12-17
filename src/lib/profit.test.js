import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profitPerOrder, priceForTarget } from './profit.js';
import { trackThreshold, invoiceDeadlines } from './threshold.js';

const base = { price: 200_000, cost: 100_000, commission: 16.1, payment: 0, service: 0, ads: 0, shipping: 0, packaging: 0, perOrderFee: 0, includeTax: true, category: 'hang_hoa' };

test('lãi mỗi đơn: hoa hồng 16,1% + thuế khấu trừ 1,5%', () => {
  const r = profitPerOrder(base);
  assert.equal(r.lines.commission, 32_200);
  assert.equal(r.lines.tax, 3_000);
  assert.equal(r.profit, 64_800);
  assert.ok(Math.abs(r.margin - 0.324) < 1e-9);
});

test('tắt thuế thì không trừ khấu trừ', () => {
  const r = profitPerOrder({ ...base, includeTax: false });
  assert.equal(r.lines.tax, 0);
  assert.equal(r.profit, 67_800);
});

test('giá hòa vốn khớp với lãi bằng 0', () => {
  const r = profitPerOrder(base);
  const be = profitPerOrder({ ...base, price: r.breakEvenPrice });
  assert.ok(be.profit >= 0 && be.profit < 200, `lãi tại giá hòa vốn: ${be.profit}`);
});

test('tính giá bán theo lãi mong muốn (đồng) quay ngược ra đúng lãi', () => {
  const p = priceForTarget({ ...base, targetAmount: 50_000 });
  const r = profitPerOrder({ ...base, price: p.price });
  assert.ok(r.profit >= 50_000 && r.profit < 50_200);
});

test('tính giá bán theo lãi mong muốn (%)', () => {
  const p = priceForTarget({ ...base, targetPercent: 20 });
  const r = profitPerOrder({ ...base, price: p.price });
  assert.ok(r.margin >= 0.2 && r.margin < 0.201);
});

test('tỷ lệ quá cao thì không có giá', () => {
  const p = priceForTarget({ ...base, commission: 60, targetPercent: 45 });
  assert.equal(p.price, null);
});

test('ngưỡng: vượt 1 tỷ ở tháng 9 khi mỗi tháng 120 triệu', () => {
  const r = trackThreshold(Array(12).fill(120_000_000), 2026, 12);
  assert.equal(r.crossMonth, 9);
  assert.equal(r.crossIsProjected, false);
  assert.deepEqual(r.deadlines, { theoThang: '30/10/2026', theoQuy: '30/10/2026', quy: 3 });
});

test('ngưỡng: dự báo từ trung bình các tháng đã nhập', () => {
  const months = [100e6, 100e6, 100e6, 100e6];
  const r = trackThreshold(months, 2026, 4);
  assert.equal(r.averagePerMonth, 100_000_000);
  assert.equal(r.crossMonth, 11);
  assert.equal(r.crossIsProjected, true);
  assert.equal(r.remainingBeforeThreshold, 600_000_000);
});

test('ngưỡng: không vượt trong năm', () => {
  const r = trackThreshold(Array(12).fill(50_000_000), 2026, 12);
  assert.equal(r.crossMonth, null);
  assert.equal(r.deadlines, null);
});

test('hạn hóa đơn: vượt tháng 5, khai theo quý thì tính từ 30/6', () => {
  assert.deepEqual(invoiceDeadlines(2026, 5), { theoThang: '30/06/2026', theoQuy: '30/07/2026', quy: 2 });
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressiveTax, salaryRoute, businessRoute, compareRoutes, monthlySalaryTax } from './pit.js';
import { youtubeIncome } from './youtube.js';

test('biểu lũy tiến theo tháng', () => {
  assert.equal(progressiveTax(0, 1), 0);
  assert.equal(progressiveTax(10_000_000, 1), 500_000);
  assert.equal(progressiveTax(24_500_000, 1), 500_000 + 1_450_000); // ví dụ lương 40 triệu, không người phụ thuộc
  assert.equal(progressiveTax(150_000_000, 1), 500_000 + 2_000_000 + 6_000_000 + 12_000_000 + 17_500_000);
});

test('biểu lũy tiến cả năm bằng 12 lần biểu tháng khi thu nhập đều', () => {
  assert.equal(progressiveTax(24_500_000 * 12, 12), (500_000 + 1_450_000) * 12);
});

test('tính như tiền lương: 500 triệu/năm, 1 người phụ thuộc', () => {
  const r = salaryRoute({ income: 500_000_000, dependents: 1 });
  assert.equal(r.totalDeduction, 186_000_000 + 74_400_000);
  assert.equal(r.taxable, 239_600_000);
  assert.equal(r.tax, 120_000_000 * 0.05 + 119_600_000 * 0.1);
});

test('giảm trừ y tế, giáo dục có trần', () => {
  const r = salaryRoute({ income: 400_000_000, health: 50_000_000, education: 10_000_000 });
  assert.equal(r.deductions.yTe, 23_000_000);
  assert.equal(r.deductions.giaoDuc, 10_000_000);
});

test('theo doanh thu: dưới ngưỡng 0; 1,5 tỷ nội dung số; trên 3 tỷ ngoài phạm vi', () => {
  assert.equal(businessRoute({ revenue: 900_000_000, activity: 'dich_vu' }).tax, 0);
  const r = businessRoute({ revenue: 1_500_000_000, activity: 'noi_dung_so' });
  assert.equal(r.gtgt, 75_000_000);
  assert.equal(r.tncn, 25_000_000);
  assert.equal(businessRoute({ revenue: 3_500_000_000 }).tax, null);
});

test('so sánh: 500 triệu/năm thì đăng ký kinh doanh nộp ít hơn', () => {
  const c = compareRoutes({ income: 500_000_000, activity: 'dich_vu' });
  assert.equal(c.business.tax, 0);
  assert.ok(c.diff > 20_000_000);
});

test('lương remote 40 triệu/tháng', () => {
  const r = monthlySalaryTax({ monthlyGross: 40_000_000 });
  assert.equal(r.taxMonth, 1_950_000);
  assert.equal(r.taxQuarter, 5_850_000);
  assert.equal(r.taxYear, 23_400_000);
});

test('YouTube: thuế Mỹ khi có và không có thông tin thuế', () => {
  const a = youtubeIncome({ monthlyUsd: 1000, usShare: 0.2, taxInfo: true, rate: 26000 });
  assert.equal(a.grossUsd, 12000);
  assert.equal(a.usTaxUsd, 720);
  assert.equal(a.netVnd, 11280 * 26000);
  const b = youtubeIncome({ monthlyUsd: 1000, usShare: 0.2, taxInfo: false, rate: 26000 });
  assert.equal(b.usTaxUsd, 2880);
});

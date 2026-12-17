import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, parseVnd, formatVnd, THRESHOLD } from './tax-rules.js';

test('dưới ngưỡng: toàn bộ số sàn đã trừ có thể đề nghị hoàn', () => {
  const r = analyze({ revenue: { shopee: 900_000_000 }, category: 'hang_hoa' });
  assert.equal(r.status, 'duoi_nguong');
  assert.equal(r.withheld.gtgt, 9_000_000);
  assert.equal(r.withheld.tncn, 4_500_000);
  assert.equal(r.refundable, 13_500_000);
  assert.equal(r.invoiceRequired, false);
});

test('đúng 1 tỷ vẫn là dưới ngưỡng', () => {
  const r = analyze({ revenue: { shopee: THRESHOLD } });
  assert.equal(r.status, 'duoi_nguong');
});

test('Shopee 700 triệu + TikTok 450 triệu: vượt ngưỡng, nộp thừa 5 triệu', () => {
  const r = analyze({ revenue: { shopee: 700_000_000, tiktok: 450_000_000 }, category: 'hang_hoa' });
  assert.equal(r.status, 'tren_nguong');
  assert.equal(r.total, 1_150_000_000);
  assert.equal(r.withheld.tong, 17_250_000);
  assert.equal(r.owed.gtgt, 11_500_000);
  assert.equal(r.owed.tncn, 750_000);
  assert.equal(r.balance, -5_000_000);
  assert.equal(r.refundable, 5_000_000);
  assert.equal(r.invoiceRequired, true);
  assert.equal(r.assumptions.length, 3); // gồm ghi chú số khấu trừ là ước tính
});

test('có kênh tự kê khai: còn phải nộp thêm', () => {
  const r = analyze({ revenue: { shopee: 800_000_000, social: 400_000_000 }, category: 'hang_hoa' });
  assert.equal(r.withheld.tong, 12_000_000);
  assert.equal(r.owed.tong, 13_000_000);
  assert.equal(r.balance, 1_000_000);
  assert.equal(r.refundable, 0);
});

test('trên 3 tỷ: chuyển sang phương pháp thu nhập, không ước tính', () => {
  const r = analyze({ revenue: { shopee: 3_500_000_000 } });
  assert.equal(r.status, 'phuong_phap_thu_nhap');
  assert.equal(r.owed, null);
});

test('dịch vụ dưới ngưỡng: sàn trừ 7%', () => {
  const r = analyze({ revenue: { shopee: 500_000_000 }, category: 'dich_vu' });
  assert.equal(r.refundable, 35_000_000);
});

test('bỏ qua số âm và giá trị rỗng; nhóm ngành sai thì báo lỗi', () => {
  const r = analyze({ revenue: { shopee: -5, tiktok: '' } });
  assert.equal(r.total, 0);
  assert.throws(() => analyze({ revenue: {}, category: 'khong_co' }));
});

test('đọc và định dạng tiền', () => {
  assert.equal(parseVnd('1.150.000.000 đ'), 1_150_000_000);
  assert.equal(parseVnd(''), 0);
  assert.match(formatVnd(5_000_000), /^5[. ]000[. ]000 đ$/);
});

test('nhập số thực tế sàn đã trừ: dùng số này thay ước tính', () => {
  const r = analyze({ revenue: { shopee: 900_000_000 }, withheldActual: 11_700_000 });
  assert.equal(r.withheld.actual, true);
  assert.equal(r.withheld.tong, 11_700_000);
  assert.equal(r.withheld.estimated, 13_500_000);
  assert.equal(r.refundable, 11_700_000);
  assert.equal(r.assumptions.length, 0);
});

test('giảm 20% GTGT (NĐ 174/2025) khi trên ngưỡng', () => {
  const r = analyze({ revenue: { shopee: 700_000_000, tiktok: 450_000_000 }, vatReduction: true });
  assert.equal(r.owed.gtgt, 9_200_000); // 1.150.000.000 × 1% × 0,8
  assert.equal(r.owed.tncn, 750_000);
  assert.equal(r.refundable, 17_250_000 - 9_950_000);
});

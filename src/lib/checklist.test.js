import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChecklist, toIcs, googleCalendarUrl, nextWorkingDay, DEFAULT_ANSWERS } from './checklist.js';

const ids = (items) => items.map((i) => i.id);

test('dưới 1 tỷ, chỉ bán trên sàn, đang kinh doanh: thông báo năm, hoàn thuế, có ghi chú chưa rõ', () => {
  const items = buildChecklist(DEFAULT_ANSWERS);
  assert.ok(ids(items).includes('hoan'));
  assert.ok(ids(items).includes('so-s1a'));
  const tb = items.find((i) => i.id === 'thong-bao-nam');
  assert.equal(tb.han, '2027-02-01'); // 31/1/2027 là Chủ nhật
  assert.match(tb.chiTiet, /chưa nói rõ/);
  assert.ok(!ids(items).includes('khai-quy'));
});

test('mới bắt đầu nửa đầu 2026: hai lần thông báo', () => {
  const items = buildChecklist({ ...DEFAULT_ANSWERS, batDau: 'nua_dau_2026' });
  assert.equal(items.find((i) => i.id === 'thong-bao-h1').han, '2026-07-31');
  assert.equal(items.find((i) => i.id === 'thong-bao-h2').han, '2027-02-01');
});

test('1–3 tỷ, có kênh tự bán, bán lẻ: khai quý, máy tính tiền, chọn phương pháp', () => {
  const items = buildChecklist({ san: true, tuBan: true, doanhThu: '1_3ty', batDau: 'truoc_2026', banLe: true });
  const i = ids(items);
  assert.ok(i.includes('khai-quy') && i.includes('han-quy-3') && i.includes('chon-pp') && i.includes('kenh-tu-ban'));
  assert.match(items.find((x) => x.id === 'hoa-don').tieuDe, /máy tính tiền/);
  assert.ok(!i.includes('hoan') && !i.includes('so-s1a'));
});

test('trên 3 tỷ: bắt buộc theo thu nhập; không bán sàn thì không có việc chứng từ sàn', () => {
  const items = buildChecklist({ san: false, tuBan: true, doanhThu: 'tren_3ty', batDau: 'truoc_2026', banLe: false });
  const i = ids(items);
  assert.ok(i.includes('pp-thu-nhap') && !i.includes('chon-pp') && !i.includes('chung-tu'));
});

test('tệp .ics và link Google Calendar', () => {
  const items = buildChecklist({ ...DEFAULT_ANSWERS, doanhThu: '1_3ty' });
  const ics = toIcs(items);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, items.filter((x) => x.han).length);
  assert.match(ics, /DTSTART;VALUE=DATE:20261102/); // 31/10/2026 là thứ Bảy
  const url = googleCalendarUrl(items.find((x) => x.id === 'han-quy-4'));
  assert.match(url, /dates=20270201%2F20270202/);
});

test('lùi hạn khi rơi vào cuối tuần hoặc lễ', () => {
  assert.equal(nextWorkingDay('2026-04-30'), '2026-05-04'); // 30/4, 1/5 lễ; 2–3/5 cuối tuần
  assert.equal(nextWorkingDay('2026-07-31'), '2026-07-31'); // thứ Sáu
  assert.equal(nextWorkingDay('2027-03-31'), '2027-03-31');
});

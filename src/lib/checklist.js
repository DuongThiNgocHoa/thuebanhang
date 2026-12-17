// "Tôi cần làm gì?": từ vài câu trả lời, lập danh sách việc và hạn thuế năm 2026 cho người bán online.
// Căn cứ: Nghị định 68/2026 (Điều 8, 9, 10) sửa bởi Nghị định 141/2026; Thông tư 152/2025 (sổ sách);
// Nghị định 117/2025 (sàn khấu trừ). Những điểm chưa rõ được ghi thẳng trong nội dung từng việc.

export const CHECKLIST_SOURCES = [
  {
    ten: 'Loạt mốc thời gian về thuế đối với hộ kinh doanh mới năm 2026 – Báo Đại biểu Nhân dân',
    url: 'https://daibieunhandan.vn/loat-moc-thoi-gian-ve-thue-doi-voi-ho-kinh-doanh-moi-nam-2026-10424760.html',
  },
  {
    ten: 'Chính thức bỏ thuế khoán từ 1/1/2026: hộ kinh doanh cần chuẩn bị gì – Báo Pháp luật',
    url: 'https://doanhnhan.baophapluat.vn/chinh-thuc-bo-thue-khoan-tu-112026-ho-kinh-doanh-can-chuan-bi-gi-de-chuyen-sang-tu-ke-khai-89247.html',
  },
  {
    ten: 'Hộ kinh doanh nhóm 2 (trên 1 tỷ đến 3 tỷ): sổ sách, hóa đơn, hạn khai – MISA eShop',
    url: 'https://www.misaeshop.vn/39611/ho-kinh-doanh-nhom-2/',
  },
  {
    ten: 'Mẫu sổ S1a-HKD và S2a-HKD theo Thông tư 152/2025 – Thư Viện Pháp Luật',
    url: 'https://thuvienphapluat.vn/phap-luat-nha-dat/mau-excel-mau-so-s2a-hkd-so-doanh-thu-ban-hang-danh-cho-ho-kinh-doanh-ca-nhan-kinh-doanh-theo-thong-13929.html',
  },
];

/** Hạn khai thuế quý năm 2026: ngày cuối cùng của tháng đầu quý sau. */
export const QUARTER_DEADLINES_2026 = [
  { quy: 1, han: '2026-04-30' },
  { quy: 2, han: '2026-07-31' },
  { quy: 3, han: '2026-10-31' },
  { quy: 4, han: '2027-01-31' },
];

/** Ngày lễ cố định (tháng-ngày). Tết âm lịch thay đổi theo năm nên không có ở đây. */
const FIXED_HOLIDAYS = ['01-01', '04-30', '05-01', '09-02'];

/**
 * Hạn rơi vào thứ Bảy, Chủ nhật hoặc ngày lễ cố định thì lùi sang ngày làm việc kế tiếp
 * (Luật Quản lý thuế). Trả về ngày đã điều chỉnh, dạng YYYY-MM-DD.
 */
export function nextWorkingDay(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  for (;;) {
    const dow = d.getUTCDay();
    const md = d.toISOString().slice(5, 10);
    if (dow !== 0 && dow !== 6 && !FIXED_HOLIDAYS.includes(md)) return d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 1);
  }
}

export const DEFAULT_ANSWERS = { san: true, tuBan: false, doanhThu: 'duoi_1ty', batDau: 'truoc_2026', banLe: false };

/**
 * @param {{ san: boolean, tuBan: boolean, doanhThu: 'duoi_1ty'|'1_3ty'|'tren_3ty',
 *   batDau: 'truoc_2026'|'nua_dau_2026'|'nua_cuoi_2026', banLe: boolean }} a
 * @returns {{ id: string, tieuDe: string, chiTiet: string, han: string|null, lienKet: {href: string, nhan: string}|null }[]}
 */
export function buildChecklist(a) {
  const items = [];
  const add = (id, tieuDe, chiTiet, hanGoc = null, lienKet = null) => {
    const han = hanGoc ? nextWorkingDay(hanGoc) : null;
    const doi = han && han !== hanGoc ? ` Hạn gốc ${fmtDateVi(hanGoc)} rơi vào ngày nghỉ nên được lùi sang ${fmtDateVi(han)}.` : '';
    items.push({ id, tieuDe, chiTiet: chiTiet + doi, han, lienKet });
  };
  const onlySan = a.san && !a.tuBan;

  // Việc chung cho mọi người.
  add(
    'theo-doi',
    'Theo dõi doanh thu cộng dồn mọi kênh mỗi tháng',
    'Ngưỡng 1 tỷ xét trên tổng doanh thu của tất cả các kênh trong năm, không xét riêng từng sàn. Vượt ngưỡng giữa năm thì nghĩa vụ thay đổi ngay từ kỳ đó.',
    null,
    { href: '/cong-cu/theo-doi-nguong-1-ty', nhan: 'Mở công cụ theo dõi ngưỡng' },
  );
  if (a.san) {
    add(
      'chung-tu',
      'Tải và lưu chứng từ khấu trừ thuế của từng sàn',
      'Chứng từ cho biết số thuế GTGT và TNCN sàn đã trừ, dùng để đề nghị hoàn hoặc trừ vào số phải nộp. Lưu kèm báo cáo doanh thu của sàn.',
      null,
      { href: '/huong-dan/chung-tu-khau-tru-thue-san', nhan: 'Cách tải chứng từ' },
    );
  }

  if (a.doanhThu === 'duoi_1ty') {
    add(
      'so-s1a',
      'Ghi sổ doanh thu mẫu S1a-HKD',
      'Thông tư 152/2025 có mẫu S1a-HKD cho hộ, cá nhân không phải nộp thuế GTGT, TNCN: ghi ngày, nội dung và số tiền doanh thu. Sổ giúp chứng minh bạn dưới ngưỡng khi cơ quan thuế đối chiếu dòng tiền.',
    );

    const note = onlySan
      ? ' Nếu bạn chỉ bán trên sàn đã khấu trừ thay, quy định chưa nói rõ có phải tự thông báo hay không; hãy hỏi cơ quan thuế quản lý.'
      : '';
    if (a.batDau === 'nua_dau_2026') {
      add(
        'thong-bao-h1',
        'Thông báo doanh thu từ lúc bắt đầu đến 30/6/2026',
        `Người mới kinh doanh trong 6 tháng đầu năm 2026 thông báo doanh thu thực tế với cơ quan thuế quản lý trực tiếp.${note}`,
        '2026-07-31',
      );
      add(
        'thong-bao-h2',
        'Thông báo doanh thu từ 1/7 đến 31/12/2026',
        `Lần thông báo thứ hai trong năm đầu kinh doanh.${note}`,
        '2027-01-31',
      );
    } else {
      add(
        'thong-bao-nam',
        'Thông báo doanh thu thực tế năm 2026',
        `Doanh thu cả năm từ 1 tỷ trở xuống không phải nộp thuế GTGT, TNCN nhưng vẫn phải thông báo doanh thu với cơ quan thuế.${note}`,
        '2027-01-31',
      );
    }
    add(
      'bang-ke-tk',
      'Nộp bảng kê tài khoản nhận tiền (mẫu 01/BK-STK)',
      'Kê các tài khoản ngân hàng, ví điện tử dùng để nhận tiền bán hàng. Nộp cùng lần thông báo doanh thu đầu tiên của năm 2026.',
    );
    if (a.san) {
      add(
        'hoan',
        'Đề nghị hoàn số thuế sàn đã khấu trừ',
        'Doanh thu cả năm từ 1 tỷ trở xuống thì số sàn đã trừ là tiền nộp thừa. Sau khi kết thúc năm và có đủ chứng từ, làm thủ tục xử lý tiền nộp thừa (hoàn hoặc bù trừ) với cơ quan thuế.',
        null,
        { href: '/cong-cu/hoan-thue-san', nhan: 'Tính số có thể được hoàn' },
      );
    }
  } else {
    // Trên 1 tỷ: khai thuế theo quý, hóa đơn điện tử, sổ sách theo phương pháp tính TNCN.
    const vuot3 = a.doanhThu === 'tren_3ty';
    add(
      'khai-quy',
      'Khai và nộp thuế theo quý',
      'Khai từ quý có doanh thu cộng dồn vượt 1 tỷ, bằng mẫu 01/CNKD. Hạn là ngày cuối cùng của tháng đầu quý sau; nếu rơi vào ngày nghỉ thì lùi sang ngày làm việc kế tiếp.' +
        (a.san ? ' Số sàn đã khấu trừ được tính vào số đã nộp.' : ''),
      null,
      { href: '/cong-cu/thue-ban-nhieu-san', nhan: 'Ước tính số còn phải nộp' },
    );
    for (const q of QUARTER_DEADLINES_2026) {
      add(`han-quy-${q.quy}`, `Hạn khai thuế quý ${q.quy}/2026`, 'Áp dụng nếu bạn đã vượt 1 tỷ từ quý này hoặc trước đó.', q.han);
    }
    add(
      'hoa-don',
      a.banLe ? 'Dùng hóa đơn điện tử khởi tạo từ máy tính tiền' : 'Đăng ký và dùng hóa đơn điện tử',
      (a.banLe
        ? 'Bán lẻ trực tiếp hoặc ăn uống với doanh thu trên 1 tỷ dùng hóa đơn điện tử khởi tạo từ máy tính tiền, kết nối dữ liệu với cơ quan thuế. '
        : 'Doanh thu trên 1 tỷ phải dùng hóa đơn điện tử có mã của cơ quan thuế, kể cả khi sàn đã khấu trừ. ') +
        'Hạn đăng ký: trong 30 ngày kể từ ngày kết thúc kỳ tính thuế có doanh thu vượt 1 tỷ.',
      null,
      { href: '/huong-dan/hoa-don-dien-tu-doanh-thu-tren-1-ty', nhan: 'Đọc hướng dẫn hóa đơn điện tử' },
    );
    if (vuot3) {
      add(
        'pp-thu-nhap',
        'Tính thuế TNCN theo thu nhập (bắt buộc trên 3 tỷ)',
        'Thuế TNCN tính trên doanh thu trừ chi phí hợp lý, cần đủ hóa đơn, chứng từ chi phí. Ghi các sổ S2b, S2c, S2d, S2e-HKD theo Thông tư 152/2025. Trường hợp này nên nhờ kế toán hoặc đại lý thuế.',
      );
    } else {
      add(
        'chon-pp',
        'Chọn cách tính thuế TNCN và ghi sổ tương ứng',
        'Từ 1 đến 3 tỷ được chọn: tính theo tỷ lệ trên phần doanh thu vượt 1 tỷ (chỉ cần sổ doanh thu S2a-HKD), hoặc tính 15% trên thu nhập (cần 4 sổ S2b đến S2e-HKD). Người bán hàng hóa biên lợi nhuận thấp nên so sánh hai cách trước khi chọn.',
      );
    }
    add(
      'quyet-toan',
      'Quyết toán thuế TNCN năm 2026 (nếu tính theo thu nhập)',
      'Nếu bạn tính thuế TNCN theo thu nhập, quyết toán năm chậm nhất ngày cuối cùng của tháng thứ 3 sau năm tính thuế. Tính theo tỷ lệ trên doanh thu thì không phải quyết toán.',
      '2027-03-31',
    );
    add(
      'bang-ke-tk',
      'Nộp bảng kê tài khoản nhận tiền (mẫu 01/BK-STK)',
      'Kê các tài khoản ngân hàng, ví điện tử dùng để nhận tiền bán hàng. Nộp cùng tờ khai thuế đầu tiên của năm 2026.',
    );
  }

  if (a.tuBan) {
    add(
      'kenh-tu-ban',
      'Tự kê khai doanh thu ngoài sàn',
      'Bán qua Facebook, Zalo, website hay cửa hàng thì không ai khấu trừ thay. Doanh thu này vẫn cộng vào để xét ngưỡng, và nếu vượt 1 tỷ thì bạn tự khai, tự nộp phần thuế tương ứng.',
    );
  }
  return items;
}

const ymd = (iso) => iso.replaceAll('-', '');
const nextDay = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
export const fmtDateVi = (iso) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

/** Đường dẫn thêm một việc có hạn vào Google Calendar (sự kiện cả ngày). */
export function googleCalendarUrl(item) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: item.tieuDe,
    dates: `${ymd(item.han)}/${ymd(nextDay(item.han))}`,
    details: `${item.chiTiet}\n\nNguồn: thuebanhang.vn`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

const icsEscape = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** Tệp lịch .ics cho mọi việc có hạn, nhắc trước 7 ngày. */
export function toIcs(items, stamp = '20260101T000000Z') {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//thuebanhang.vn//Lich thue//VI', 'CALSCALE:GREGORIAN'];
  for (const it of items.filter((x) => x.han)) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${it.id}-${ymd(it.han)}@thuebanhang.vn`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(it.han)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(it.han))}`,
      `SUMMARY:${icsEscape(it.tieuDe)}`,
      `DESCRIPTION:${icsEscape(it.chiTiet)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(it.tieuDe)}`,
      'TRIGGER:-P7D',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

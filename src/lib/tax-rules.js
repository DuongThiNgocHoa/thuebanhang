// Quy tắc thuế 2026 cho hộ, cá nhân bán hàng trên sàn thương mại điện tử.
// MỌI con số pháp lý nằm trong file này. Khi luật đổi, chỉ sửa ở đây và chạy `npm test`.
// Kết quả chỉ mang tính tham khảo, không thay thế tư vấn thuế.

export const RULES_VERSION = '2026-10-26';

export const LEGAL_BASIS = [
  {
    ten: 'Nghị định 141/2026/NĐ-CP',
    noiDung: 'Nâng ngưỡng doanh thu không chịu thuế GTGT, TNCN của hộ, cá nhân kinh doanh từ 500 triệu lên 1 tỷ đồng/năm (sửa Nghị định 68/2026); hóa đơn điện tử bắt buộc khi doanh thu trên 1 tỷ.',
    url: 'https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-dinh-so-141-2026-nd-cp-nang-nguong-doanh-thu-khong-phai-chiu-thue-len-1-ty-dong-119260504154326455.htm',
  },
  {
    ten: 'Nghị định 68/2026/NĐ-CP',
    noiDung: 'Chính sách thuế và quản lý thuế đối với hộ, cá nhân kinh doanh: phương pháp tính TNCN theo tỷ lệ trên doanh thu hoặc theo thu nhập.',
    url: 'https://thuvienphapluat.vn/phap-luat-nha-dat/cach-tinh-thue-tncn-doi-voi-ho-ca-nhan-kinh-doanh-moi-nhat-2026-theo-nghi-dinh-682026ndcp-15993.html',
  },
  {
    ten: 'Nghị định 117/2025/NĐ-CP',
    noiDung: 'Sàn thương mại điện tử có chức năng thanh toán khấu trừ, nộp thay thuế GTGT và TNCN trên từng giao dịch của hộ, cá nhân kinh doanh.',
    url: 'https://nhanh.vn/moi-ty-le-doanh-thu-san-tmdt-khau-tru-thue-thay-nguoi-ban-hang-n167987.html',
  },
  {
    ten: 'Nghị định 174/2025/NĐ-CP',
    noiDung: 'Giảm 20% mức tỷ lệ % tính thuế GTGT cho hộ, cá nhân kinh doanh từ 01/7/2025 đến hết 31/12/2026, trừ một số nhóm (sản phẩm kim loại, khai khoáng, hàng chịu thuế tiêu thụ đặc biệt, viễn thông, tài chính, bất động sản).',
    url: 'https://einvoice.vn/tin-tuc/toan-van-nghi-dinh-174-2025-nd-cp-quy-dinh-muc-giam-pham-vi-va-doi-tuong-ap-dung-thue-gtgt-theo-nghi-quyet-204-2025-qh15',
  },
];

/** Giảm 20% mức tỷ lệ % thuế GTGT (Nghị định 174/2025), áp dụng đến hết 31/12/2026. */
export const VAT_REDUCTION = { tyLeGiam: 0.2, den: '2026-12-31' };

/** Ngưỡng doanh thu năm không chịu thuế GTGT, TNCN (Nghị định 141/2026). */
export const THRESHOLD = 1_000_000_000;

/** Trên mức này bắt buộc tính TNCN theo thu nhập (doanh thu trừ chi phí), ngoài phạm vi công cụ. */
export const INCOME_METHOD_ABOVE = 3_000_000_000;

/**
 * Nhóm ngành: tỷ lệ sàn khấu trừ (Nghị định 117/2025) và tỷ lệ TNCN trên doanh thu
 * theo phương pháp tỷ lệ (Nghị định 68/2026), cho cá nhân cư trú.
 */
export const CATEGORIES = {
  hang_hoa: {
    nhan: 'Bán hàng hóa (quần áo, mỹ phẩm, đồ gia dụng…)',
    khauTru: { gtgt: 0.01, tncn: 0.005 },
    tncnTrenDoanhThu: 0.005,
  },
  dich_vu: {
    nhan: 'Dịch vụ',
    khauTru: { gtgt: 0.05, tncn: 0.02 },
    tncnTrenDoanhThu: 0.02,
  },
  van_tai: {
    nhan: 'Sản xuất, vận tải, dịch vụ gắn với hàng hóa',
    khauTru: { gtgt: 0.03, tncn: 0.015 },
    tncnTrenDoanhThu: 0.015,
  },
};

/** Kênh bán: kênh `khauTru: true` là sàn có chức năng thanh toán, sàn khấu trừ thay. */
export const CHANNELS = [
  { id: 'shopee', nhan: 'Shopee', khauTru: true },
  { id: 'tiktok', nhan: 'TikTok Shop', khauTru: true },
  { id: 'lazada', nhan: 'Lazada', khauTru: true },
  { id: 'social', nhan: 'Facebook, Zalo, website', khauTru: false },
  { id: 'store', nhan: 'Cửa hàng, bán trực tiếp', khauTru: false },
];

/** Những điểm luật chưa có hướng dẫn rõ, công cụ dùng giả định và phải hiển thị cho người dùng. */
export const ASSUMPTIONS = {
  gtgtTrenToanBoDoanhThu:
    'Khi doanh thu vượt 1 tỷ, công cụ giả định thuế GTGT tính trên toàn bộ doanh thu; điểm này chưa có hướng dẫn rõ.',
  truNguongTncn:
    'Thuế TNCN theo tỷ lệ được tính trên phần doanh thu vượt 1 tỷ (trừ phần ngưỡng trước khi tính).',
  khauTruUocTinh:
    'Số sàn đã khấu trừ đang được ước tính theo tỷ lệ 1% GTGT, 0,5% TNCN (với hàng hóa). Hãy nhập số thực tế trên chứng từ khấu trừ của sàn để có kết quả chính xác.',
  giamGtgt:
    'Thuế GTGT đã giảm 20% theo Nghị định 174/2025 (áp dụng đến 31/12/2026). Sản phẩm kim loại, khai khoáng và hàng chịu thuế tiêu thụ đặc biệt không được giảm.',
};

const round = (n) => Math.round(n);

/**
 * Phân tích nghĩa vụ thuế cả năm.
 * @param {{ revenue: Record<string, number>, category: keyof CATEGORIES,
 *   withheldActual?: number, vatReduction?: boolean }} input
 *   withheldActual: tổng số sàn đã khấu trừ theo chứng từ (nếu người dùng nhập), thay cho ước tính.
 *   vatReduction: áp dụng giảm 20% tỷ lệ GTGT (Nghị định 174/2025) khi tính thuế phải nộp.
 */
export function analyze({ revenue, category = 'hang_hoa', withheldActual = 0, vatReduction = false }) {
  const cat = CATEGORIES[category];
  if (!cat) throw new Error(`Nhóm ngành không hợp lệ: ${category}`);

  const val = (id) => {
    const n = Number(revenue?.[id] ?? 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const platform = CHANNELS.filter((c) => c.khauTru).reduce((s, c) => s + val(c.id), 0);
  const selfDeclared = CHANNELS.filter((c) => !c.khauTru).reduce((s, c) => s + val(c.id), 0);
  const total = platform + selfDeclared;

  const estimated = {
    gtgt: round(platform * cat.khauTru.gtgt),
    tncn: round(platform * cat.khauTru.tncn),
  };
  estimated.tong = estimated.gtgt + estimated.tncn;
  const actual = Number(withheldActual);
  const hasActual = Number.isFinite(actual) && actual > 0;
  const withheld = hasActual
    ? { gtgt: null, tncn: null, tong: round(actual), actual: true, estimated: estimated.tong }
    : { ...estimated, actual: false, estimated: estimated.tong };

  const base = { total, platform, selfDeclared, withheld, category };
  const estimateNote = !hasActual && platform > 0 ? [ASSUMPTIONS.khauTruUocTinh] : [];

  if (total <= THRESHOLD) {
    return {
      ...base,
      status: 'duoi_nguong',
      invoiceRequired: false,
      owed: { gtgt: 0, tncn: 0, tong: 0 },
      // Toàn bộ số sàn đã khấu trừ trở thành tiền nộp thừa, có thể đề nghị hoàn hoặc bù trừ.
      refundable: withheld.tong,
      balance: -withheld.tong,
      assumptions: estimateNote,
    };
  }

  if (total > INCOME_METHOD_ABOVE) {
    return {
      ...base,
      status: 'phuong_phap_thu_nhap',
      invoiceRequired: true,
      owed: null,
      refundable: null,
      balance: null,
      assumptions: [],
    };
  }

  const vatFactor = vatReduction ? 1 - VAT_REDUCTION.tyLeGiam : 1;
  const owed = {
    gtgt: round(total * cat.khauTru.gtgt * vatFactor),
    tncn: round((total - THRESHOLD) * cat.tncnTrenDoanhThu),
  };
  owed.tong = owed.gtgt + owed.tncn;
  const balance = owed.tong - withheld.tong; // dương: còn phải nộp; âm: nộp thừa

  return {
    ...base,
    status: 'tren_nguong',
    invoiceRequired: true,
    owed,
    refundable: balance < 0 ? -balance : 0,
    balance,
    assumptions: [
      ASSUMPTIONS.gtgtTrenToanBoDoanhThu,
      ASSUMPTIONS.truNguongTncn,
      ...(vatReduction ? [ASSUMPTIONS.giamGtgt] : []),
      ...estimateNote,
    ],
  };
}

export const formatVnd = (n) => `${Math.round(n).toLocaleString('vi-VN')} đ`;

/** Đọc số tiền người dùng gõ (có thể có dấu chấm, chữ "đ"). */
export const parseVnd = (s) => Number(String(s ?? '').replace(/\D/g, '')) || 0;

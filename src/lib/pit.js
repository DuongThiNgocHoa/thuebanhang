// Thuế TNCN cho freelancer, KOC, người làm nội dung, người làm remote, năm 2026.
// Hai cách tính:
//  1) Như tiền lương, tiền công: biểu lũy tiến 5 bậc sau giảm trừ (Luật Thuế TNCN 2025; Nghị định 253/2026,
//     điểm c khoản 2 Điều 8: thù lao dịch vụ của cá nhân không đăng ký kinh doanh có thể bị xác định là tiền lương, tiền công).
//  2) Theo doanh thu khi đã đăng ký kinh doanh hoặc đăng ký thuế: ngưỡng 1 tỷ, tỷ lệ theo Nghị định 68/2026.
// Kết quả chỉ để tham khảo; cách xếp loại thu nhập do cơ quan thuế quyết định theo bản chất giao dịch.
import { THRESHOLD, INCOME_METHOD_ABOVE } from './tax-rules.js';

export const PIT_SOURCES = [
  { ten: 'Có thu nhập từ affiliate, freelance nhưng không đăng ký kinh doanh sẽ bị tính thuế như tiền lương, tiền công – LuatVietnam', url: 'https://luatvietnam.vn/tin-van-ban-moi/co-thu-nhap-tu-affilate-freelance-nhung-khong-dang-ky-kinh-doanh-se-bi-tinh-thue-nhu-tien-luong-tien-cong-186-110143-article.html' },
  { ten: 'Nghị định 253/2026/NĐ-CP: những điểm mới – Sapo', url: 'https://www.sapo.vn/blog/nghi-dinh-253-2026-nd-cp' },
  { ten: 'Cục Thuế có thể đánh thuế TNCN đến 35% với cá nhân làm dịch vụ, KOL, KOC không đăng ký – CafeF', url: 'https://cafef.vn/tu-thang-nay-cuc-thue-co-the-danh-thue-tncn-len-den-35-neu-nhu-phat-hien-ca-nhan-lam-dich-vu-kol-koc-khong-lam-viec-sau-18826073110423512.chn' },
  { ten: 'Bán hàng online, tiếp thị liên kết: khi nào thuế theo doanh thu, khi nào theo biểu lũy tiến – Tạp chí Kinh tế Tài chính', url: 'https://thuehaiquan.tapchikinhtetaichinh.vn/ban-hang-online-tiep-thi-lien-ket-khi-nao-ap-dung-thue-theo-doanh-thu-khi-nao-tinh-theo-bieu-luy-tien-163087.html' },
  { ten: 'Chi trả từ 5 triệu đồng/lần mới phải khấu trừ thuế TNCN 10% – Tạp chí Kinh tế Tài chính', url: 'https://thuehaiquan.tapchikinhtetaichinh.vn/chi-tra-tu-5-trieu-dong-lan-moi-phai-khau-tru-thue-thu-nhap-ca-nhan-10-163891.html' },
];

/** Biểu lũy tiến theo tháng: [trần thu nhập tính thuế, thuế suất]. */
export const BRACKETS_MONTH = [
  [10_000_000, 0.05],
  [30_000_000, 0.1],
  [60_000_000, 0.2],
  [100_000_000, 0.3],
  [Infinity, 0.35],
];

export const DEDUCTION = {
  banThan: 15_500_000, // mỗi tháng
  phuThuoc: 6_200_000, // mỗi người phụ thuộc mỗi tháng
  yTeNam: 23_000_000, // tối đa mỗi năm (Nghị định 253/2026)
  giaoDucNam: 24_000_000, // tối đa mỗi năm (Nghị định 253/2026)
};

/** Mức chi trả mỗi lần từ đây trở lên thì bên trả phải khấu trừ 10% (Nghị định 253/2026). */
export const WITHHOLD_FROM = 5_000_000;
export const WITHHOLD_RATE = 0.1;

/** Tỷ lệ theo doanh thu khi đăng ký kinh doanh (Nghị định 68/2026), cá nhân cư trú. */
export const ACTIVITIES = {
  dich_vu: { nhan: 'Dịch vụ: thiết kế, lập trình, viết, dạy học, marketing, tư vấn', gtgt: 0.05, tncn: 0.02 },
  noi_dung_so: { nhan: 'Nội dung số: YouTube, TikTok, Facebook, quảng cáo số', gtgt: 0.05, tncn: 0.05 },
  hoa_hong: { nhan: 'Tiếp thị liên kết (affiliate), hoa hồng giới thiệu', gtgt: 0.05, tncn: 0.02 },
};

const round = (n) => Math.round(n);

/** Thuế theo biểu lũy tiến cho thu nhập tính thuế trong `months` tháng (biểu quy đổi theo số tháng). */
export function progressiveTax(taxable, months = 12) {
  let tax = 0;
  let prev = 0;
  for (const [capMonth, rate] of BRACKETS_MONTH) {
    const cap = capMonth * months;
    if (taxable <= prev) break;
    tax += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  return round(tax);
}

/**
 * Cách 1: tính như tiền lương, tiền công cho cả năm.
 * @param {{ income: number, dependents?: number, insurance?: number, health?: number, education?: number, months?: number }} p
 *   income: tổng thu nhập trong năm (VND); insurance: bảo hiểm bắt buộc tự đóng cả năm; health, education: chi phí cả năm.
 */
export function salaryRoute({ income, dependents = 0, insurance = 0, health = 0, education = 0, months = 12 }) {
  const inc = Math.max(0, Number(income) || 0);
  const deductions = {
    banThan: DEDUCTION.banThan * months,
    phuThuoc: DEDUCTION.phuThuoc * months * Math.max(0, Math.floor(dependents)),
    baoHiem: Math.max(0, insurance),
    yTe: Math.min(Math.max(0, health), DEDUCTION.yTeNam),
    giaoDuc: Math.min(Math.max(0, education), DEDUCTION.giaoDucNam),
  };
  const totalDeduction = Object.values(deductions).reduce((s, v) => s + v, 0);
  const taxable = Math.max(0, inc - totalDeduction);
  const tax = progressiveTax(taxable, months);
  return { income: inc, deductions, totalDeduction, taxable, tax, effectiveRate: inc ? tax / inc : 0 };
}

/**
 * Cách 2: theo doanh thu khi đã đăng ký kinh doanh hoặc đăng ký thuế.
 * Trên 1 tỷ: GTGT tính trên toàn bộ doanh thu (giả định, như công cụ bán hàng), TNCN trên phần vượt 1 tỷ.
 */
export function businessRoute({ revenue, activity = 'dich_vu' }) {
  const a = ACTIVITIES[activity] ?? ACTIVITIES.dich_vu;
  const rev = Math.max(0, Number(revenue) || 0);
  if (rev <= THRESHOLD) return { status: 'duoi_nguong', revenue: rev, gtgt: 0, tncn: 0, tax: 0, effectiveRate: 0 };
  if (rev > INCOME_METHOD_ABOVE) return { status: 'phuong_phap_thu_nhap', revenue: rev, gtgt: null, tncn: null, tax: null, effectiveRate: null };
  const gtgt = round(rev * a.gtgt);
  const tncn = round((rev - THRESHOLD) * a.tncn);
  return { status: 'tren_nguong', revenue: rev, gtgt, tncn, tax: gtgt + tncn, effectiveRate: (gtgt + tncn) / rev };
}

/** So sánh hai cách tính cho cùng một khoản thu nhập năm. */
export function compareRoutes({ income, activity, dependents = 0, insurance = 0, health = 0, education = 0 }) {
  const salary = salaryRoute({ income, dependents, insurance, health, education });
  const business = businessRoute({ revenue: income, activity });
  const diff = business.tax === null ? null : salary.tax - business.tax; // dương: đăng ký kinh doanh nộp ít hơn
  return { salary, business, diff };
}

/** Thuế lương tháng (cho người làm remote tự khai): thuế mỗi tháng, mỗi quý, cả năm. */
export function monthlySalaryTax({ monthlyGross, dependents = 0, monthlyInsurance = 0, months = 12 }) {
  const gross = Math.max(0, Number(monthlyGross) || 0);
  const taxableMonth = Math.max(0, gross - monthlyInsurance - DEDUCTION.banThan - DEDUCTION.phuThuoc * Math.max(0, Math.floor(dependents)));
  const taxMonth = progressiveTax(taxableMonth, 1);
  return { taxableMonth, taxMonth, taxQuarter: taxMonth * 3, taxYear: taxMonth * months, net: gross - monthlyInsurance - taxMonth };
}

// Thu nhập YouTube (Google AdSense) thực nhận: thuế Mỹ Google giữ lại, rồi nghĩa vụ thuế ở Việt Nam.
// Chính sách của Google (từ 2021): người có thông tin thuế hợp lệ bị giữ lại tới 30% trên phần thu nhập
// từ người xem ở Mỹ (Việt Nam và Mỹ chưa có hiệp định thuế đang có hiệu lực); chưa nộp thông tin thuế
// có thể bị giữ tới 24% tổng thu nhập trên toàn cầu.
import { compareRoutes } from './pit.js';

export const US_RATE_WITH_INFO = 0.3;
export const US_RATE_NO_INFO = 0.24;

export const YOUTUBE_SOURCES = [
  { ten: 'Cách giúp YouTuber Việt Nam tránh bị Google trừ thuế nặng – Doanh nghiệp và Hội nhập', url: 'https://doanhnghiephoinhap.vn/cach-giup-cac-youtuber-viet-nam-tranh-khong-bi-google-tru-thue-nang-5454.html' },
  { ten: 'YouTuber Việt Nam xôn xao về thông báo khấu lưu thuế 30% từ Google – VietNamNet', url: 'https://vietnamnet.vn/youtuber-viet-nam-xon-xao-ve-thong-bao-khau-luu-thue-30-tu-google-i279007.html' },
  { ten: 'Thu nhập của người làm sáng tạo nội dung số sẽ bị tính thuế ra sao – Báo Pháp luật', url: 'https://doanhnhan.baophapluat.vn/thu-nhap-cua-nguoi-lam-sang-tao-noi-dung-so-se-bi-tinh-thue-ra-sao.html' },
];

/**
 * @param {{ monthlyUsd: number, usShare: number, taxInfo: boolean, rate: number, months?: number,
 *   dependents?: number, otherIncome?: number }} p
 *   usShare: tỷ lệ doanh thu từ người xem ở Mỹ (0–1); rate: tỷ giá VND/USD; otherIncome: thu nhập nội dung số khác cả năm (VND).
 */
export function youtubeIncome({ monthlyUsd, usShare, taxInfo, rate, months = 12, dependents = 0, otherIncome = 0 }) {
  const gross = Math.max(0, Number(monthlyUsd) || 0) * months;
  const share = Math.min(1, Math.max(0, Number(usShare) || 0));
  const usTax = taxInfo ? gross * share * US_RATE_WITH_INFO : gross * US_RATE_NO_INFO;
  const netUsd = gross - usTax;
  const vnd = Math.round(netUsd * (Number(rate) || 0));
  // Thu nhập tính thuế ở Việt Nam: giả định là số tiền thực nhận sau thuế Mỹ (thuế Mỹ không được trừ vào thuế Việt Nam).
  const vn = compareRoutes({ income: vnd + Math.max(0, otherIncome), activity: 'noi_dung_so', dependents });
  return { grossUsd: gross, usTaxUsd: usTax, netUsd, netVnd: vnd, usTaxIfInfo: gross * share * US_RATE_WITH_INFO, usTaxIfNoInfo: gross * US_RATE_NO_INFO, vn };
}

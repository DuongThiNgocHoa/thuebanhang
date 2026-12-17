// Lãi thực mỗi đơn và tính giá bán ngược từ lãi mong muốn.
// Phí sàn thay đổi liên tục nên người dùng tự nhập tỷ lệ; các mức gợi ý ghi rõ nguồn và ngày.
import { CATEGORIES } from './tax-rules.js';

export const FEE_HINTS = [
  {
    nhan: 'TikTok Shop, ngành thời trang: hoa hồng nền tảng 16,1% (từ 9/5/2026)',
    field: 'commission',
    value: 16.1,
  },
  {
    nhan: 'Shopee, thanh toán trả trước: phí xử lý giao dịch 6% (từ tháng 5/2026)',
    field: 'payment',
    value: 6,
  },
];

export const FEE_SOURCE = {
  ten: 'VnBusiness – phí sàn Shopee, TikTok Shop năm 2026',
  url: 'https://vnbusiness.vn/hai-ong-lon-shopee-va-tiktok-shop-cung-day-phi-san-cham-nguong-ky-luc-25-doanh-thu.html',
  ngay: '2026-10-21',
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Tổng tỷ lệ (phần trăm → số thập phân) tính trên giá bán. */
function variableRate(i) {
  const fee = (num(i.commission) + num(i.payment) + num(i.service) + num(i.ads)) / 100;
  const tax = i.includeTax ? CATEGORIES[i.category ?? 'hang_hoa'].khauTru.gtgt + CATEGORIES[i.category ?? 'hang_hoa'].khauTru.tncn : 0;
  return { fee, tax, total: fee + tax };
}

/** Chi phí cố định mỗi đơn (đồng). */
function fixedCost(i) {
  return num(i.cost) + num(i.shipping) + num(i.packaging) + num(i.perOrderFee);
}

/**
 * @param {{ price:number, cost:number, commission:number, payment:number, service:number, ads:number,
 *   shipping:number, packaging:number, perOrderFee:number, includeTax:boolean, category?:string, orders?:number }} i
 */
export function profitPerOrder(i) {
  const price = num(i.price);
  const r = variableRate(i);
  const lines = {
    commission: Math.round((price * num(i.commission)) / 100),
    payment: Math.round((price * num(i.payment)) / 100),
    service: Math.round((price * num(i.service)) / 100),
    ads: Math.round((price * num(i.ads)) / 100),
    perOrderFee: Math.round(num(i.perOrderFee)),
    tax: Math.round(price * r.tax),
    cost: Math.round(num(i.cost)),
    shipping: Math.round(num(i.shipping)),
    packaging: Math.round(num(i.packaging)),
  };
  const platformFees = lines.commission + lines.payment + lines.service + lines.perOrderFee;
  const totalCost = Object.values(lines).reduce((s, v) => s + v, 0);
  const profit = price - totalCost;
  const orders = Math.max(0, Math.round(num(i.orders)));
  return {
    price,
    lines,
    platformFees,
    platformFeeShare: price ? platformFees / price : 0,
    totalCost,
    profit,
    margin: price ? profit / price : 0,
    breakEvenPrice: priceForTarget({ ...i, targetAmount: 0, targetPercent: 0 }).price,
    monthly: orders ? { orders, revenue: price * orders, profit: profit * orders } : null,
  };
}

/**
 * Giá bán cần đặt để đạt lãi mong muốn.
 * Giá = (chi phí cố định + lãi mong muốn theo đồng) / (1 − tổng tỷ lệ − lãi mong muốn theo %).
 */
export function priceForTarget(i) {
  const r = variableRate(i);
  const pct = num(i.targetPercent) / 100;
  const denom = 1 - r.total - pct;
  if (denom <= 0) return { price: null, reason: 'Tổng tỷ lệ phí, thuế và lãi mong muốn từ 100% trở lên: không có giá nào đạt được.' };
  const price = Math.ceil((fixedCost(i) + num(i.targetAmount)) / denom);
  return { price, roundedUp: Math.ceil(price / 1000) * 1000, variableRate: r.total };
}

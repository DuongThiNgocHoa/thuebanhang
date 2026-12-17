// Dữ liệu mẫu cho nút "Dùng dữ liệu mẫu": một shop giả định bán quần áo trên Shopee và TikTok Shop,
// từ tháng 1 đến tháng 10/2026. Cấu trúc cột mô phỏng báo cáo của sàn, không phải dữ liệu thật.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const pad = (n) => String(n).padStart(2, '0');
const PRODUCTS = [['Áo thun basic', 159000], ['Quần jean ống suông', 329000], ['Váy hoa nhí', 279000], ['Áo sơ mi linen', 249000], ['Chân váy xếp ly', 199000]];

export function makeDemoFiles() {
  const rand = rng(2026);
  const shopee = [
    ['Báo cáo đơn hàng (dữ liệu mẫu)'],
    [],
    ['Mã đơn hàng', 'Ngày đặt hàng', 'Ngày hoàn thành thanh toán', 'Trạng thái Đơn hàng', 'Tên sản phẩm', 'Số lượng', 'Tổng giá bán (sản phẩm)', 'Phí cố định', 'Phí thanh toán', 'Thuế GTGT', 'Thuế TNCN'],
  ];
  const tiktok = [['Statement Date', 'Order/adjustment ID', 'Type', 'Subtotal after seller discount', 'TikTok Shop commission fee', 'Transaction fee', 'Total settlement amount']];

  let id = 1;
  for (let m = 1; m <= 10; m++) {
    const days = new Date(Date.UTC(2026, m, 0)).getUTCDate();
    for (let d = 1; d <= days; d++) {
      const nShopee = 4 + Math.floor(rand() * 5) + Math.floor(m / 4);
      for (let k = 0; k < nShopee; k++) {
        const order = `26${pad(m)}${pad(d)}SP${String(id++).padStart(5, '0')}`;
        const lines = 1 + (rand() < 0.3 ? 1 : 0);
        const cancelled = rand() < 0.06;
        const items = Array.from({ length: lines }, () => {
          const [name, price] = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];
          const qty = rand() < 0.2 ? 2 : 1;
          return [name, qty, price * qty];
        });
        const total = items.reduce((s, it) => s + it[2], 0);
        const paidDay = Math.min(d + 3, days);
        for (const [name, qty, amount] of items) {
          shopee.push([
            order, `${pad(d)}/${pad(m)}/2026 ${pad(8 + Math.floor(rand() * 12))}:${pad(Math.floor(rand() * 60))}`,
            cancelled ? '' : `${pad(paidDay)}/${pad(m)}/2026`, cancelled ? 'Đã hủy' : 'Hoàn thành', name, qty, amount,
            cancelled ? 0 : Math.round(amount * 0.12), cancelled ? 0 : Math.round(amount * 0.06),
            cancelled ? 0 : Math.round(total * 0.01), cancelled ? 0 : Math.round(total * 0.005),
          ]);
        }
      }
      const nTiktok = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < nTiktok; k++) {
        const [, price] = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];
        const settle = Math.min(d + 7, days);
        tiktok.push([`${2026}/${pad(m)}/${pad(settle)}`, `57${String(id++).padStart(12, '0')}`, 'Order', price,
          -Math.round(price * 0.161), -Math.round(price * 0.05), Math.round(price * 0.789)]);
      }
    }
  }
  return [
    { name: 'shopee-bao-cao-mau.xlsx', sheet: 'Đơn hàng', data: shopee },
    { name: 'tiktok-statement-mau.xlsx', sheet: 'Order details', data: tiktok },
  ];
}

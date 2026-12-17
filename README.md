# thuebanhang.vn

Web công cụ tính thuế cho người bán hàng online (Shopee, TikTok Shop, Lazada, mạng xã hội), theo quy định 2026.
Web tĩnh dựng bằng Astro; mọi phép tính chạy trên trình duyệt, không có máy chủ, không lưu dữ liệu người dùng.

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
npm run dev      # mở http://localhost:4321
npm test         # kiểm thử quy tắc thuế
npm run build    # xuất web tĩnh ra thư mục dist/
```

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `src/lib/tax-rules.js` | **Toàn bộ quy tắc thuế**: ngưỡng, tỷ lệ, căn cứ pháp lý, giả định, hàm `analyze()`. Luật đổi thì chỉ sửa file này. |
| `src/lib/tax-rules.test.js` | Tình huống kiểm thử. Thêm tình huống mỗi khi sửa quy tắc. |
| `src/lib/form-state.js` | Đọc biểu mẫu, đồng bộ đường dẫn để chia sẻ kết quả. |
| `src/pages/index.astro` | Trang chủ |
| `src/pages/cong-cu/hoan-thue-san.astro` | Công cụ "Sàn đã trừ thuế, có được hoàn không?" |
| `src/pages/cong-cu/thue-ban-nhieu-san.astro` | Công cụ tính thuế bán nhiều sàn |
| `src/pages/dieu-khoan.astro`, `quyen-rieng-tu.astro` | Trang pháp lý |
| `src/components/` | Biểu mẫu kênh bán, khối căn cứ pháp lý |
| `src/styles/global.css` | Giao diện chung |

## Khi luật thay đổi

1. Sửa `src/lib/tax-rules.js`: con số, `LEGAL_BASIS`, `ASSUMPTIONS`, và `RULES_VERSION` (ngày kiểm tra).
2. Cập nhật hoặc thêm tình huống trong `tax-rules.test.js`, chạy `npm test`.
3. `npm run build` rồi đưa lên.

## Đưa lên mạng (Cloudflare Pages hoặc Vercel)

- Lệnh build: `npm run build`
- Thư mục xuất bản: `dist`
- Sau khi có địa chỉ tạm, thêm tên miền `thuebanhang.vn` trong phần Custom domain, rồi làm theo hướng dẫn thêm bản ghi DNS ở iNET.

## Điểm luật còn mở (xem `ASSUMPTIONS`)

- Thuế GTGT khi doanh thu vượt 1 tỷ: công cụ giả định tính trên toàn bộ doanh thu.
- Thu nhập affiliate và creator: chưa có công cụ, chờ hướng dẫn chính thức.

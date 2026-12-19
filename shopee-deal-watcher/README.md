# Săn giá Shopee

Theo dõi giá, tính giá sau voucher, báo khi có giá tốt, nút "Mua ngay" mở thẳng sản phẩm.

## Chạy
```bash
npm install
npm run demo          # thử với dữ liệu giả → http://localhost:3000
npm test
```

## Dùng thật
1. Đăng ký **Shopee Affiliate** (affiliate.shopee.vn) → Open API → lấy AppID và Secret.
2. Chạy:
```bash
SHOPEE_APP_ID=xxx SHOPEE_SECRET=yyy \
TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=... \
CHECK_MINUTES=15 npm start
```
Không có khóa API thì app chạy chế độ `manual` (bạn nhập giá tay).

## Thiết kế có chủ đích
- **Voucher**: bạn nhập voucher thấy trên Shopee; app chọn voucher cho giá cuối thấp nhất. Bấm "Mở trang voucher" để tự lưu trong app Shopee. Shopee không có API công khai để tự lưu voucher.
- **Mua**: nút mở trang sản phẩm (link affiliate nếu có), bạn tự xác nhận thanh toán. Không tự đặt hàng, không lưu mật khẩu.
- Luật báo: đạt giá mục tiêu (sau voucher), giá thấp nhất từng ghi, hoặc giảm ≥ X%. Chống báo lặp 6 giờ.

## Chưa kiểm thử
`providers/affiliate.js` chưa gọi được API thật trong môi trường dựng. Nếu Shopee đổi tên trường GraphQL, chỉnh biến `q` trong `getProduct`.

// Chọn nguồn giá:
//  - SHOPEE_APP_ID + SHOPEE_SECRET  → API chính thức Shopee Affiliate (khuyến nghị)
//  - MOCK=1                         → dữ liệu giả để thử
//  - mặc định                       → "manual": bạn nhập giá tay trên giao diện
module.exports = function pick() {
  if (process.env.SHOPEE_APP_ID && process.env.SHOPEE_SECRET) return require('./affiliate');
  if (process.env.MOCK) return require('./mock');
  return require('./manual');
};

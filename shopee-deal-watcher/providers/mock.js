// Dữ liệu giả: giá dao động ngẫu nhiên, thỉnh thoảng giảm sâu
const state = new Map();
async function getProduct({ itemId, shopId }) {
  const k = itemId;
  let base = state.get(k) ?? (200000 + (Number(itemId) % 50) * 10000);
  const r = Math.random();
  base = r < 0.15 ? base * 0.8 : r < 0.5 ? base * 1.03 : base * 0.99;
  base = Math.max(50000, Math.round(base / 1000) * 1000);
  state.set(k, base);
  return { name: `Sản phẩm mẫu #${itemId}`, price: base, image: '', shop: `Shop ${shopId}`,
           buyUrl: `https://shopee.vn/product/${shopId}/${itemId}` };
}
module.exports = { name: 'mock', getProduct };

// Shopee Affiliate Open API (GraphQL) – nguồn dữ liệu chính thức, không cần scrape.
// Đăng ký tại https://affiliate.shopee.vn → Open API để lấy AppID + Secret.
// LƯU Ý: chưa kiểm thử với API thật trong môi trường dựng; nếu Shopee đổi tên trường, sửa QUERY bên dưới.
const crypto = require('crypto');
const ENDPOINT = process.env.SHOPEE_ENDPOINT || 'https://open-api.affiliate.shopee.vn/graphql';

async function gql(query) {
  const appId = process.env.SHOPEE_APP_ID, secret = process.env.SHOPEE_SECRET;
  const ts = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({ query });
  const sig = crypto.createHash('sha256').update(appId + ts + payload + secret).digest('hex');
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `SHA256 Credential=${appId}, Timestamp=${ts}, Signature=${sig}` },
    body: payload,
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map(e => e.message).join('; '));
  return json.data;
}

async function getProduct({ itemId, shopId }) {
  const q = `{ productOfferV2(itemId: ${Number(itemId)}, shopId: ${Number(shopId)}, limit: 1) {
    nodes { productName priceMin priceMax imageUrl shopName productLink offerLink priceDiscountRate } } }`;
  const data = await gql(q);
  const n = data.productOfferV2.nodes[0];
  if (!n) throw new Error('Không tìm thấy sản phẩm (có thể ngoài chương trình affiliate)');
  return {
    name: n.productName, price: Number(n.priceMin), image: n.imageUrl, shop: n.shopName,
    buyUrl: n.offerLink || n.productLink,
  };
}
module.exports = { name: 'shopee-affiliate', getProduct };

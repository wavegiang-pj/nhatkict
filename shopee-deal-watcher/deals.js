// Logic thuần: đọc link Shopee, tính voucher, quyết định có nên báo hay không

// Hỗ trợ: shopee.vn/ten-san-pham-i.{shopId}.{itemId} và shopee.vn/product/{shopId}/{itemId}
function parseShopeeUrl(url) {
  try {
    const u = new URL(url);
    if (!/(^|\.)shopee\.vn$/.test(u.hostname)) return null;
    let m = u.pathname.match(/-i\.(\d+)\.(\d+)/);
    if (m) return { shopId: m[1], itemId: m[2] };
    m = u.pathname.match(/\/product\/(\d+)\/(\d+)/);
    if (m) return { shopId: m[1], itemId: m[2] };
  } catch {}
  return null;
}

// voucher: {type:'percent'|'fixed', value, cap, minSpend, expiresAt, shopId?}
function discountOf(price, v) {
  if (v.minSpend && price < v.minSpend) return 0;
  let d = v.type === 'percent' ? price * v.value / 100 : v.value;
  if (v.cap) d = Math.min(d, v.cap);
  return Math.max(0, Math.min(Math.round(d), price));
}

function usable(v, item, now = Date.now()) {
  if (v.expiresAt && new Date(v.expiresAt).getTime() < now) return false;
  if (v.shopId && String(v.shopId) !== String(item.shopId)) return false;
  return true;
}

function bestVoucher(price, vouchers, item, now = Date.now()) {
  let best = null;
  for (const v of vouchers) {
    if (v.type === 'freeship' || !usable(v, item, now)) continue;
    const d = discountOf(price, v);
    if (d > 0 && (!best || d > best.discount)) best = { voucher: v, discount: d };
  }
  return { price, voucher: best?.voucher || null, discount: best?.discount || 0, final: price - (best?.discount || 0) };
}

// Trả về danh sách lý do nên báo. Mỗi lý do có key để chống báo lặp.
function reasons(item, effective) {
  const out = [];
  const hist = item.history.slice(0, -1).map(h => h.price);
  const minBefore = hist.length ? Math.min(...hist) : Infinity;
  const last = item.history.length > 1 ? item.history[item.history.length - 2].price : null;
  const cur = item.price;
  if (item.targetPrice && effective.final <= item.targetPrice)
    out.push({ key: 'target', text: `Giá sau voucher ${fmt(effective.final)} ≤ mức mong muốn ${fmt(item.targetPrice)}` });
  if (cur < minBefore && hist.length >= 3)
    out.push({ key: 'lowest', text: `Giá thấp nhất từng ghi nhận: ${fmt(cur)} (trước đó ${fmt(minBefore)})` });
  if (last && (last - cur) / last >= (item.dropPercent || 10) / 100)
    out.push({ key: 'drop', text: `Giảm ${Math.round((last - cur) / last * 100)}% so với lần trước (${fmt(last)} → ${fmt(cur)})` });
  return out;
}

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(n)) + '₫';

module.exports = { parseShopeeUrl, discountOf, usable, bestVoucher, reasons, fmt };

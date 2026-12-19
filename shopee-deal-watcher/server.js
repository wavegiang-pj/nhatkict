const express = require('express');
const path = require('path');
const { load, save, nextId } = require('./db');
const provider = require('./providers')();
const { notify } = require('./notifier');
const { parseShopeeUrl, bestVoucher, reasons, fmt } = require('./deals');

const crypto = require('crypto');
const app = express();

// Mật khẩu: đặt qua biến môi trường APP_PASSWORD (không ghi cứng trong code vì repo công khai).
const PASSWORD = process.env.APP_PASSWORD || '';
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
let fails = 0;
app.use((req, res, next) => {
  if (!PASSWORD) return next();
  const [scheme, b64] = (req.headers.authorization || '').split(' ');
  const given = scheme === 'Basic' ? Buffer.from(b64 || '', 'base64').toString().split(':').slice(1).join(':') : '';
  if (crypto.timingSafeEqual(sha(given), sha(PASSWORD))) { fails = 0; return next(); }
  const wait = Math.min(fails++ * 500, 5000);           // chậm dần khi đoán sai
  setTimeout(() => res.set('WWW-Authenticate', 'Basic realm="Shopee Deal Watcher"').sendStatus(401), wait);
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const INTERVAL_MIN = Number(process.env.CHECK_MINUTES || 15);
const COOLDOWN_MS = 6 * 3600 * 1000;

// ---------- helpers ----------
function view(db, it) {
  const eff = bestVoucher(it.price ?? 0, db.vouchers, it);
  const prices = it.history.map(h => h.price);
  return { ...it, effective: eff, lowest: prices.length ? Math.min(...prices) : null };
}

async function recordPrice(db, it, price, extra = {}) {
  Object.assign(it, extra);
  const last = it.history[it.history.length - 1];
  it.price = price;
  it.checkedAt = new Date().toISOString();
  if (!last || last.price !== price || Date.now() - new Date(last.t) > 3600e3)
    it.history.push({ t: it.checkedAt, price });
  if (it.history.length > 500) it.history.shift();

  const eff = bestVoucher(price, db.vouchers, it);
  for (const r of reasons(it, eff)) {
    const sig = r.key + ':' + eff.final;
    if (it.lastAlert?.sig === sig || (it.lastAlert?.key === r.key && Date.now() - it.lastAlert.t < COOLDOWN_MS)) continue;
    it.lastAlert = { key: r.key, sig, t: Date.now() };
    const text = `🔥 ${it.name}\n${r.text}` + (eff.voucher ? `\nDùng voucher ${eff.voucher.code}: còn ${fmt(eff.final)}` : '');
    db.alerts.unshift({ id: nextId(db), t: new Date().toISOString(), itemId: it.id, text, link: it.buyUrl });
    db.alerts.length = Math.min(db.alerts.length, 100);
    await notify(text, it.buyUrl);
  }
}

async function checkAll() {
  const db = load();
  for (const it of db.items) {
    try {
      const p = await provider.getProduct(it);
      if (p) await recordPrice(db, it, p.price, { name: p.name, image: p.image, shop: p.shop, buyUrl: p.buyUrl });
    } catch (e) { it.error = e.message; console.error(`[${it.id}]`, e.message); continue; }
    delete it.error;
  }
  save(db);
  return db.items.length;
}

// ---------- API ----------
app.get('/api/state', (req, res) => {
  const db = load();
  res.json({ provider: provider.name, intervalMin: INTERVAL_MIN,
             items: db.items.map(i => view(db, i)), vouchers: db.vouchers, alerts: db.alerts });
});

app.post('/api/items', async (req, res) => {
  const { url, targetPrice, dropPercent } = req.body;
  const ids = parseShopeeUrl(url || '');
  if (!ids) return res.status(400).json({ error: 'Link không đúng dạng shopee.vn/...-i.{shop}.{item}' });
  const db = load();
  if (db.items.some(i => i.itemId === ids.itemId)) return res.status(409).json({ error: 'Đã theo dõi sản phẩm này' });
  const it = { id: nextId(db), ...ids, url, name: `Sản phẩm ${ids.itemId}`, buyUrl: url,
               targetPrice: Number(targetPrice) || null, dropPercent: Number(dropPercent) || 10,
               price: null, history: [], createdAt: new Date().toISOString() };
  db.items.push(it);
  try { const p = await provider.getProduct(it); if (p) await recordPrice(db, it, p.price, { name: p.name, image: p.image, shop: p.shop, buyUrl: p.buyUrl }); }
  catch (e) { it.error = e.message; }
  save(db);
  res.json(view(db, it));
});

app.patch('/api/items/:id', (req, res) => {
  const db = load(); const it = db.items.find(i => i.id == req.params.id);
  if (!it) return res.sendStatus(404);
  if ('targetPrice' in req.body) it.targetPrice = Number(req.body.targetPrice) || null;
  if ('name' in req.body) it.name = String(req.body.name).slice(0, 200);
  save(db); res.json(view(db, it));
});

app.post('/api/items/:id/price', async (req, res) => {   // nhập giá tay (provider manual)
  const db = load(); const it = db.items.find(i => i.id == req.params.id);
  const price = Number(req.body.price);
  if (!it || !(price > 0)) return res.sendStatus(400);
  await recordPrice(db, it, price); save(db); res.json(view(db, it));
});

app.delete('/api/items/:id', (req, res) => {
  const db = load(); db.items = db.items.filter(i => i.id != req.params.id); save(db); res.sendStatus(204);
});

app.post('/api/vouchers', (req, res) => {
  const b = req.body;
  if (!b.code || !['percent', 'fixed', 'freeship'].includes(b.type)) return res.status(400).json({ error: 'Thiếu mã hoặc loại voucher' });
  const db = load();
  const v = { id: nextId(db), code: String(b.code).trim(), type: b.type, value: Number(b.value) || 0,
              cap: Number(b.cap) || 0, minSpend: Number(b.minSpend) || 0,
              expiresAt: b.expiresAt || null, shopId: b.shopId || null, link: b.link || null };
  db.vouchers.push(v); save(db); res.json(v);
});
app.delete('/api/vouchers/:id', (req, res) => {
  const db = load(); db.vouchers = db.vouchers.filter(v => v.id != req.params.id); save(db); res.sendStatus(204);
});

app.post('/api/check', async (req, res) => res.json({ checked: await checkAll() }));

// ---------- chạy ----------
const PORT = process.env.PORT || 3000;
if (require.main === module) {
  // Không có mật khẩu → chỉ nhận kết nối từ chính máy này, an toàn khi chưa bảo vệ.
  const HOST = PASSWORD ? '0.0.0.0' : '127.0.0.1';
  app.listen(PORT, HOST, () => console.log(`Mở http://localhost:${PORT} | nguồn giá: ${provider.name} | mật khẩu: ${PASSWORD ? 'BẬT' : 'tắt (chỉ localhost)'}`));
  if (provider.name !== 'manual') setInterval(() => checkAll().catch(console.error), INTERVAL_MIN * 60e3);
}
module.exports = app;

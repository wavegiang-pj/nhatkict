const assert = require('assert');
const { parseShopeeUrl, discountOf, bestVoucher, reasons } = require('./deals');

assert.deepStrictEqual(parseShopeeUrl('https://shopee.vn/Ao-thun-i.123.456?sp=1'), { shopId: '123', itemId: '456' });
assert.deepStrictEqual(parseShopeeUrl('https://shopee.vn/product/123/456'), { shopId: '123', itemId: '456' });
assert.strictEqual(parseShopeeUrl('https://evil.com/x-i.1.2'), null);

const pct = { code: 'A', type: 'percent', value: 10, cap: 30000, minSpend: 100000 };
assert.strictEqual(discountOf(500000, pct), 30000);   // bị chặn bởi cap
assert.strictEqual(discountOf(200000, pct), 20000);
assert.strictEqual(discountOf(90000, pct), 0);         // chưa đủ đơn tối thiểu

const item = { shopId: '9' };
const vs = [pct, { code: 'B', type: 'fixed', value: 25000, minSpend: 0 },
            { code: 'OLD', type: 'fixed', value: 99999, expiresAt: '2000-01-01' },
            { code: 'OTHERSHOP', type: 'fixed', value: 99999, shopId: '1' }];
const b = bestVoucher(200000, vs, item);
assert.strictEqual(b.voucher.code, 'B'); assert.strictEqual(b.final, 175000);

const it = { targetPrice: 180000, dropPercent: 10, price: 150000,
  history: [{ price: 200000 }, { price: 210000 }, { price: 205000 }, { price: 150000 }] };
const keys = reasons(it, { final: 150000 }).map(r => r.key).sort();
assert.deepStrictEqual(keys, ['drop', 'lowest', 'target']);
console.log('OK – tất cả test đạt');

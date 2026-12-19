// Lưu trữ JSON đơn giản, ghi nguyên tử (không cần cài DB)
const fs = require('fs');
const path = require('path');
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

const empty = () => ({ items: [], vouchers: [], alerts: [], seq: 1 });

function load() {
  try { return Object.assign(empty(), JSON.parse(fs.readFileSync(FILE, 'utf8'))); }
  catch { return empty(); }
}
function save(db) {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE);
}
const nextId = (db) => db.seq++;

module.exports = { load, save, nextId };

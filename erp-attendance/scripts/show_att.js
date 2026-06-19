const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, '..', 'data.db');
const db = new sqlite3.Database(dbPath);
const emp = process.argv[2] || '12';
db.all("SELECT id, emp_id, action, ts FROM attendance WHERE emp_id = ? ORDER BY ts DESC LIMIT 10", [emp], (err, rows) => {
  if (err) { console.error('ERR', err.message); process.exit(1); }
  console.log(JSON.stringify(rows, null, 2));
  db.close();
});

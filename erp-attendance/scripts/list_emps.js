const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const dbPath = path.join(__dirname, '..', 'data.db');
const db = new sqlite3.Database(dbPath);
console.log('DB:', dbPath);
db.all("SELECT emp_id, name, token, role FROM employees ORDER BY emp_id", (err, rows) => {
  if (err) { console.error('ERR', err.message); process.exit(1); }
  console.log(JSON.stringify(rows, null, 2));
  db.close();
});

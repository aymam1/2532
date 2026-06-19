const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const dbPath = path.join(__dirname, '..', 'data.db');
const db = new sqlite3.Database(dbPath);
db.get("SELECT token, emp_id, name FROM employees WHERE role = 'admin' LIMIT 1", (err, row) => {
  if (err) { console.error('ERR', err.message); process.exit(1); }
  console.log(JSON.stringify(row || {}));
  db.close();
});

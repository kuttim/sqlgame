// Wraps sql.js: creates the player's own SQLite database in the browser
// from data/udusoo.sql and runs the SQL the player writes.

let SQL = null;
let seedSql = null;

export async function loadEngine() {
  if (!SQL) {
    // initSqlJs comes from vendor/sqljs/sql-wasm.js (a classic script).
    SQL = await window.initSqlJs({ locateFile: (file) => `vendor/sqljs/${file}` });
  }
  if (seedSql === null) {
    const res = await fetch("data/udusoo.sql");
    if (!res.ok) throw new Error(`Could not load game data: HTTP ${res.status}`);
    seedSql = await res.text();
  }
}

export function createFreshDb() {
  const db = new SQL.Database();
  db.exec(seedSql);
  return db;
}

export function dbFromBytes(bytes) {
  return new SQL.Database(bytes);
}

export function sqliteVersion(db) {
  return db.exec("SELECT sqlite_version()")[0].values[0][0];
}

// Runs every statement in `sql` and returns one entry per statement:
// { sql, columns, rows, changes } for success. On the first error, stops and
// returns { results, error } so earlier statements' results are still shown.
export function runSql(db, sql) {
  const results = [];
  try {
    for (const stmt of db.iterateStatements(sql)) {
      const text = stmt.getSQL().trim();
      const columns = stmt.getColumnNames();
      const rows = [];
      while (stmt.step()) rows.push(stmt.get());
      stmt.free();
      results.push({ sql: text, columns, rows, changes: columns.length ? 0 : db.getRowsModified() });
    }
  } catch (err) {
    return { results, error: err.message };
  }
  return { results, error: null };
}

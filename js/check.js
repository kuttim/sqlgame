// Result checking. A task is solved by what the player's query returns
// (or what it changed in the database), never by the text of the SQL, so any
// query that produces the right rows counts.

export function norm(value) {
  return value === null || value === undefined ? "null" : String(value).trim().toLowerCase();
}

// The last statement in the run that returned columns (a SELECT), or null.
export function lastSelect(results) {
  for (let i = results.length - 1; i >= 0; i--) {
    if (results[i].columns.length) return results[i];
  }
  return null;
}

// Rows of a query the game itself runs (expected answers, state checks).
export function queryRows(db, sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.get());
  stmt.free();
  return rows;
}

// Does some column of `result` list exactly the expected entities?
// `entities` is an array; each entity is an array of values that identify it
// (for example its id, name and phone), so the player may select any of them.
// Returns { ok: true } or { ok: false, reason } where reason is one of:
// "empty", "missing", "extra", "duplicates", "order".
const REASON_RANK = { order: 5, duplicates: 4, missing: 3, extra: 2, empty: 1 };

export function matchEntities(result, entities, { ordered = false } = {}) {
  if (!result || !result.rows.length) return { ok: false, reason: "empty" };
  const keys = entities.map((values) => new Set(values.map(norm)));
  let best = null;

  for (let c = 0; c < result.columns.length; c++) {
    const hits = result.rows.map((row) => keys.findIndex((set) => set.has(norm(row[c]))));
    let reason;
    if (hits.some((h) => h === -1)) {
      reason = hits.every((h) => h === -1) ? null : "extra";
    } else {
      const distinct = new Set(hits);
      if (distinct.size < keys.length) reason = "missing";
      else if (hits.length > keys.length) reason = "duplicates";
      else if (ordered && hits.some((h, i) => h !== i)) reason = "order";
      else return { ok: true };
    }
    if (reason && (!best || REASON_RANK[reason] > REASON_RANK[best])) best = reason;
  }
  return { ok: false, reason: best || "extra" };
}

import { loadEngine, createFreshDb, dbFromBytes, runSql, sqliteVersion } from "./db.js";
import { ruleViolation, snapshotWorld } from "./rules.js";
import { attachAutocomplete } from "./autocomplete.js";
import { queryRows } from "./check.js";
import { createGame } from "./game.js";
import { base64ToBytes, bytesToBase64, escapeHtml } from "./util.js";

const els = {
  input: document.getElementById("sql-input"),
  run: document.getElementById("run-btn"),
  reset: document.getElementById("reset-btn"),
  output: document.getElementById("output"),
  dbStatus: document.getElementById("db-status"),
  task: document.getElementById("task"),
  notes: document.getElementById("notes"),
  progress: document.getElementById("progress"),
  progressLabel: document.getElementById("progress-label"),
  map: document.getElementById("map"),
  status: document.getElementById("status"),
};

const SAVE_KEY = "udusoo-oo-save-v1";

let db = null;
const game = createGame(els, { restoreDb });

function restoreDb(bytes) {
  db.close();
  db = dbFromBytes(bytes);
  els.output.innerHTML = '<p class="ok">Peatüki algseis on taastatud.</p>';
  return db;
}

// ---------- saving ----------

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ db: bytesToBase64(db.export()), game: game.exportState() }));
  } catch {
    // Storage full or disabled: the game still works, only without saving.
  }
}

// Returns true if a saved game was loaded.
function loadSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved || !saved.db || !saved.game) return false;
    const restored = dbFromBytes(base64ToBytes(saved.db));
    restored.exec("SELECT COUNT(*) FROM sqlite_master");
    db = restored;
    game.importState(saved.game);
    return true;
  } catch {
    localStorage.removeItem(SAVE_KEY);
    return false;
  }
}

// Tables and columns of the player's database, for autocomplete.
function schema() {
  if (!db) return {};
  const out = {};
  try {
    for (const [name] of queryRows(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")) {
      out[name] = queryRows(db, `PRAGMA table_info("${name.replaceAll('"', '""')}")`).map((c) => c[1]);
    }
  } catch {
    // A broken database simply gives no suggestions.
  }
  return out;
}

// ---------- rendering ----------

function renderCell(value) {
  if (value === null) return '<span class="null">NULL</span>';
  return escapeHtml(value);
}

function renderResult(result) {
  if (!result.columns.length) {
    return `<p class="ok">Käsk täidetud. Muudetud ridu: ${result.changes}.</p>`;
  }
  if (!result.rows.length) {
    return '<p class="muted">Päring ei leidnud ühtegi rida.</p>';
  }
  const head = result.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
  const body = result.rows
    .map((row) => `<tr>${row.map((v) => `<td>${renderCell(v)}</td>`).join("")}</tr>`)
    .join("");
  const count = `<p class="muted">${result.rows.length} rida</p>`;
  return `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${count}`;
}

function renderOutput({ results, error }, extraHtml = "") {
  const parts = results.map(renderResult);
  if (error) {
    parts.push(`<p class="error"><strong>Andmebaasi viga:</strong> ${escapeHtml(error)}</p>`);
  }
  if (!parts.length) parts.push('<p class="muted">Ühtegi käsku ei käivitatud.</p>');
  els.output.innerHTML = parts.join("") + extraHtml;
}

// ---------- actions ----------

function run() {
  const sql = els.input.value.trim();
  if (!sql || !db) return;
  const backup = db.export();
  const before = snapshotWorld(db);
  const outcome = runSql(db, sql);

  // Rules the database cannot check itself: undo the whole run if one broke.
  const broken = ruleViolation(before, snapshotWorld(db));
  if (broken) {
    db.close();
    db = dbFromBytes(backup);
    renderOutput(outcome, `<p class="feedback feedback-no"><strong>Muudatus võeti tagasi.</strong> ${escapeHtml(broken)}</p>`);
    game.renderWorld(db);
    save();
    return;
  }

  const feedback = game.afterRun(db, outcome.results, before);
  renderOutput(outcome, feedback);
  game.renderWorld(db);
  save();
}

function reset() {
  if (!confirm("Kas alustada mängu otsast? Kõik sinu muudatused andmebaasis kaovad.")) return;
  db.close();
  db = createFreshDb();
  game.reset(db);
  localStorage.removeItem(SAVE_KEY);
  els.output.innerHTML = '<p class="ok">Andmebaas ja mäng on taastatud algseisu.</p>';
}

// ---------- start ----------

async function start() {
  try {
    await loadEngine();
    if (!loadSave()) db = createFreshDb();
    els.dbStatus.textContent = `SQLite ${sqliteVersion(db)} töötab sinu brauseris.`;
  } catch (err) {
    els.dbStatus.textContent = "Andmebaasi laadimine ebaõnnestus.";
    els.output.innerHTML = `<p class="error">${escapeHtml(err.message)}</p>`;
    return;
  }
  game.render(db);
  els.task.addEventListener("click", (e) => {
    const action = e.target.closest("[data-action]")?.dataset.action;
    if (action === "start") game.start(db);
    if (action === "next") game.next(db);
    if (action === "retry") game.retry();
    if (action === "restart") reset();
    if (action && action !== "restart") save();
  });
  attachAutocomplete(els.input, schema);
  els.run.addEventListener("click", run);
  els.reset.addEventListener("click", reset);
  els.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      run();
    }
  });
}

start();

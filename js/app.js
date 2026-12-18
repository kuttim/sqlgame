import { loadEngine, createFreshDb, runSql, sqliteVersion } from "./db.js";

const els = {
  input: document.getElementById("sql-input"),
  run: document.getElementById("run-btn"),
  reset: document.getElementById("reset-btn"),
  output: document.getElementById("output"),
  status: document.getElementById("db-status"),
};

let db = null;

// ---------- rendering ----------

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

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

export function renderOutput({ results, error }) {
  const parts = results.map(renderResult);
  if (error) {
    parts.push(`<p class="error"><strong>Andmebaasi viga:</strong> ${escapeHtml(error)}</p>`);
  }
  if (!parts.length) parts.push('<p class="muted">Ühtegi käsku ei käivitatud.</p>');
  els.output.innerHTML = parts.join("");
}

// ---------- actions ----------

function run() {
  const sql = els.input.value.trim();
  if (!sql || !db) return;
  renderOutput(runSql(db, sql));
}

function reset() {
  if (!confirm("Kas alustada mängu otsast? Kõik sinu muudatused andmebaasis kaovad.")) return;
  db.close();
  db = createFreshDb();
  els.output.innerHTML = '<p class="ok">Andmebaas on taastatud algseisu.</p>';
}

// ---------- start ----------

async function start() {
  try {
    await loadEngine();
    db = createFreshDb();
    els.status.textContent = `SQLite ${sqliteVersion(db)} töötab sinu brauseris.`;
  } catch (err) {
    els.status.textContent = "Andmebaasi laadimine ebaõnnestus.";
    els.output.innerHTML = `<p class="error">${escapeHtml(err.message)}</p>`;
    return;
  }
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

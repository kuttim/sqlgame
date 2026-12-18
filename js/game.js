// Game state and the task side of the screen: current chapter, its goal and
// tables, the notebook of findings and the progress bar.

import { CHAPTERS, INTRO } from "./chapters.js";
import { queryRows } from "./check.js";
import { escapeHtml } from "./util.js";
import { renderMap, renderStatus, START_REVEALED } from "./map.js";

// Short explanations of columns, shown next to the schema of each table.
const COLUMN_DOCS = {
  kohad: { tyyp: "jaam, parkla, rist, torn, platvorm, onn, järv, saar" },
  teed: { minutid: "mitu minutit tee läbimine võtab (mõlemas suunas)", seisund: "'kuiv' või 'üleujutatud'" },
  matkajad: { tagasi: "1 = tagasi, 0 = veel rabas" },
  sonumid: { aeg: "kellaaeg kujul 'HH:MM'" },
  loendurid: { aeg: "kellaaeg kujul 'HH:MM'", arv: "mitu korda andur liikumist registreeris" },
  meeskond: { aku: "sinu taskulambi aku minutites" },
};

export function createGame(els) {
  let state = freshState();
  let pendingSuccess = null; // chapter index whose success text is shown

  function freshState() {
    return { chapter: -1, notes: [], finished: false, revealed: [...START_REVEALED], hikers: {} };
  }

  function current() {
    return CHAPTERS[state.chapter] || null;
  }

  // ---------- rendering ----------

  function renderSchema(db, tables) {
    return tables
      .map((table) => {
        const cols = queryRows(db, `PRAGMA table_info(${table})`);
        const fks = queryRows(db, `PRAGMA foreign_key_list(${table})`);
        const fkByCol = new Map(fks.map((fk) => [fk[3], `${fk[2]}.${fk[4]}`]));
        const docs = COLUMN_DOCS[table] || {};
        const items = cols
          .map(([, name, type, , , pk]) => {
            const tags = [];
            if (pk) tags.push('<span class="tag tag-pk">PK</span>');
            if (fkByCol.has(name)) tags.push(`<span class="tag tag-fk">→ ${escapeHtml(fkByCol.get(name))}</span>`);
            const doc = docs[name] ? `<span class="col-doc">${escapeHtml(docs[name])}</span>` : "";
            return `<li><code>${escapeHtml(name)}</code> <span class="col-type">${escapeHtml(type)}</span> ${tags.join(" ")} ${doc}</li>`;
          })
          .join("");
        return `<div class="schema-table"><h4>${escapeHtml(table)}</h4><ul>${items}</ul></div>`;
      })
      .join("");
  }

  function renderProgress() {
    const total = CHAPTERS.length;
    const done = state.finished ? total : Math.max(state.chapter, 0);
    els.progress.innerHTML = CHAPTERS.map((ch, i) => {
      const cls = i < done ? "done" : i === state.chapter && !state.finished ? "active" : "";
      return `<li class="${cls}" title="${escapeHtml(ch.title)}"></li>`;
    }).join("");
    els.progressLabel.textContent = state.finished
      ? "Mäng läbitud!"
      : state.chapter < 0
        ? "Sissejuhatus"
        : `Peatükk ${state.chapter + 1}/${total}`;
  }

  function renderNotes() {
    els.notes.innerHTML = state.notes.length
      ? state.notes.map((n) => `<li>${n}</li>`).join("")
      : '<li class="muted">Siia kogunevad sinu päringutega leitud vihjed.</li>';
  }

  function renderTask(db) {
    if (state.chapter < 0) {
      els.task.innerHTML = `<h2>Udusoo öö</h2>${INTRO}
        <button type="button" class="btn btn-primary" data-action="start">Alusta valvet</button>`;
      return;
    }
    if (pendingSuccess !== null) {
      const ch = CHAPTERS[pendingSuccess];
      const last = pendingSuccess === CHAPTERS.length - 1;
      els.task.innerHTML = `<p class="chapter-kicker">Peatükk ${pendingSuccess + 1} lahendatud</p>
        <h2>${escapeHtml(ch.title)} ✓</h2>${ch.success}
        <button type="button" class="btn btn-primary" data-action="next">${last ? "Vaata lõppu" : "Edasi"}</button>`;
      return;
    }
    if (state.finished) {
      els.task.innerHTML = '<h2>Mäng on läbi</h2>';
      return;
    }
    const ch = current();
    els.task.innerHTML = `<p class="chapter-kicker">Peatükk ${state.chapter + 1}</p>
      <h2>${escapeHtml(ch.title)}</h2>
      ${ch.story}
      <div class="goal"><span class="goal-label">Eesmärk</span>${ch.goal}</div>
      <details class="hint"><summary>Vihje</summary><p>${ch.hint}</p></details>
      <h3 class="panel-title">Tabelid</h3>
      ${renderSchema(db, ch.tables)}`;
  }

  // Map and status depend only on the database and what has been revealed.
  function renderWorld(db) {
    renderMap(els.map, db, state);
    renderStatus(els.status, db);
  }

  function render(db) {
    renderWorld(db);
    renderProgress();
    renderNotes();
    renderTask(db);
  }

  // ---------- flow ----------

  function start(db) {
    state.chapter = 0;
    render(db);
  }

  function next(db) {
    pendingSuccess = null;
    if (state.chapter >= CHAPTERS.length - 1) {
      state.finished = true;
    } else {
      state.chapter += 1;
    }
    render(db);
  }

  // Called after every run of the player's SQL. Returns an HTML note to show
  // under the query result, or "" when there is nothing to say.
  function afterRun(db, results) {
    const ch = current();
    if (!ch || pendingSuccess !== null || state.finished) return "";
    const verdict = ch.check({ results, db });
    if (!verdict) return "";
    if (!verdict.done) {
      return `<p class="feedback feedback-no"><strong>Ülesanne pole veel lahendatud.</strong> ${escapeHtml(verdict.feedback)}</p>`;
    }
    state.notes.push(...(ch.notes ? ch.notes(db) : []));
    for (const id of ch.reveal || []) if (!state.revealed.includes(id)) state.revealed.push(id);
    Object.assign(state.hikers, ch.hikers || {});
    pendingSuccess = state.chapter;
    render(db);
    return '<p class="feedback feedback-yes"><strong>Õige!</strong> Loe vasakult, mis edasi saab.</p>';
  }

  function reset(db) {
    state = freshState();
    pendingSuccess = null;
    render(db);
  }

  return { render, renderWorld, start, next, afterRun, reset };
}

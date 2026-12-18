// Game state and the task side of the screen: current chapter, its goal and
// tables, the notebook of findings and the progress bar.

import { ARRIVALS, CHAPTERS, INTRO } from "./chapters.js";
import { queryRows } from "./check.js";
import { base64ToBytes, bytesToBase64, escapeHtml } from "./util.js";
import { renderMap, renderStatus, START_REVEALED } from "./map.js";
import { canStillWin, snapshotWorld } from "./rules.js";

// Short explanations of columns, shown next to the schema of each table.
const COLUMN_DOCS = {
  kohad: { tyyp: "jaam, parkla, rist, torn, platvorm, onn, järv, saar" },
  teed: { minutid: "mitu minutit tee läbimine võtab (mõlemas suunas)", seisund: "'kuiv' või 'üleujutatud'" },
  matkajad: { tagasi: "1 = tagasi, 0 = veel rabas" },
  sonumid: { aeg: "kellaaeg kujul 'HH:MM'" },
  loendurid: { aeg: "kellaaeg kujul 'HH:MM'", arv: "mitu korda andur liikumist registreeris" },
  meeskond: { aku: "sinu taskulambi aku minutites" },
};

// `restoreDb(bytes)` is provided by app.js: it replaces the player's database
// with a saved copy (used to retry a chapter).
export function createGame(els, { restoreDb }) {
  let state = freshState();

  function freshState() {
    return {
      chapter: -1,
      pendingSuccess: null, // chapter index whose success text is shown
      notes: [],
      finished: false,
      revealed: [...START_REVEALED],
      hikers: {},
      runs: 0,
      stuck: false,
      checkpoint: null, // database bytes at the start of the current chapter
    };
  }

  function current() {
    return CHAPTERS[state.chapter] || null;
  }

  // ---------- rendering ----------

  function renderSchema(db, tables) {
    return tables
      .map((table) => {
        const cols = queryRows(db, `PRAGMA table_info(${table})`);
        if (!cols.length) return `<div class="schema-table"><h4>${escapeHtml(table)}</h4><p class="error">Tabelit pole. Kas kustutasid selle? Alusta peatükki uuesti.</p></div>`;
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
    if (state.pendingSuccess !== null) {
      const ch = CHAPTERS[state.pendingSuccess];
      const last = state.pendingSuccess === CHAPTERS.length - 1;
      els.task.innerHTML = `<p class="chapter-kicker">Peatükk ${state.pendingSuccess + 1} lahendatud</p>
        <h2>${escapeHtml(ch.title)} ✓</h2>${ch.success}
        <button type="button" class="btn btn-primary" data-action="next">${last ? "Vaata lõppu" : "Edasi"}</button>`;
      return;
    }
    if (state.finished) {
      const w = snapshotWorld(db);
      els.task.innerHTML = `<div class="ending">
        <p class="chapter-kicker">Mäng läbitud</p>
        <h2>Udusoo öö on läbi. Kõik on päästetud!</h2>
        <p>Leidsid udusest rabast üles Liisi, Rasmuse ja Kati ning tõid nad koju.
        Kogu päästetöö tegid sa SQL-iga.</p>
        <ul class="stats">
          <li><strong>${escapeHtml(w.saved.length)}</strong> / 3 matkajat päästetud</li>
          <li><strong>${escapeHtml(w.battery ?? "?")}</strong> minutit akut jäi alles</li>
          <li><strong>${state.runs}</strong> SQL-käivitust</li>
        </ul>
        <button type="button" class="btn btn-primary" data-action="restart">Mängi uuesti</button>
      </div>`;
      return;
    }
    const ch = current();
    const stuck = state.stuck
      ? `<div class="stuck"><strong>Aku ei jätku enam.</strong> Praeguse akuga ei jõua sa kõigi matkajateni.
          Proovi seda peatükki uuesti ja planeeri teekond tabeli <code>teed</code> järgi.
          <button type="button" class="btn btn-primary" data-action="retry">Alusta peatükki uuesti</button></div>`
      : "";
    els.task.innerHTML = `${stuck}<p class="chapter-kicker">Peatükk ${state.chapter + 1}</p>
      <h2>${escapeHtml(ch.title)}</h2>
      ${ch.story}
      <div class="goal"><span class="goal-label">Eesmärk</span>${ch.goal}</div>
      <details class="hint"><summary>Vihje</summary><p>${ch.hint}</p></details>
      <h3 class="panel-title">Tabelid</h3>
      ${renderSchema(db, ch.tables)}
      <button type="button" class="btn btn-ghost btn-small" data-action="retry">Alusta peatükki uuesti</button>`;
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

  function enterChapter(db, index) {
    state.chapter = index;
    state.stuck = false;
    state.checkpoint = db.export();
    render(db);
  }

  function start(db) {
    enterChapter(db, 0);
  }

  function next(db) {
    state.pendingSuccess = null;
    if (state.chapter >= CHAPTERS.length - 1) {
      state.finished = true;
      render(db);
    } else {
      enterChapter(db, state.chapter + 1);
    }
  }

  // Puts the database back as it was when the current chapter began.
  function retry() {
    if (!state.checkpoint) return;
    const db = restoreDb(state.checkpoint);
    state.stuck = false;
    render(db);
  }

  // Called after every run of the player's SQL. Returns an HTML note to show
  // under the query result, or "" when there is nothing to say.
  // `before` is snapshotWorld() taken just before the run.
  function afterRun(db, results, before) {
    state.runs += 1;
    const after = snapshotWorld(db);
    let notes = "";
    if (after.place !== null && after.place !== before.place) {
      if (!state.revealed.includes(after.place)) state.revealed.push(after.place);
      const text = ARRIVALS[after.place] || "Jõudsid uude kohta.";
      notes += `<p class="feedback feedback-move"><strong>Kõnnid edasi.</strong> ${escapeHtml(text)}
        Aku: ${escapeHtml(after.battery)} min.</p>`;
    }
    const ch = current();
    if (!ch || state.pendingSuccess !== null || state.finished) return notes;

    state.stuck = !canStillWin(db, after);
    if (state.stuck) {
      render(db);
      return notes;
    }
    const verdict = ch.check({ results, db });
    if (!verdict) return notes;
    if (!verdict.done) {
      return `${notes}<p class="feedback feedback-no"><strong>Ülesanne pole veel lahendatud.</strong> ${escapeHtml(verdict.feedback)}</p>`;
    }
    state.notes.push(...(ch.notes ? ch.notes(db) : []));
    for (const id of ch.reveal || []) if (!state.revealed.includes(id)) state.revealed.push(id);
    Object.assign(state.hikers, ch.hikers || {});
    state.pendingSuccess = state.chapter;
    render(db);
    return `${notes}<p class="feedback feedback-yes"><strong>Õige!</strong> Loe vasakult, mis edasi saab.</p>`;
  }

  function reset(db) {
    state = freshState();
    state.pendingSuccess = null;
    render(db);
  }

  // Saving: the checkpoint database is stored as base64 text.
  function exportState() {
    return { ...state, checkpoint: state.checkpoint ? bytesToBase64(state.checkpoint) : null };
  }

  function importState(saved) {
    state = { ...freshState(), ...saved, checkpoint: saved.checkpoint ? base64ToBytes(saved.checkpoint) : null };
  }

  return { render, renderWorld, start, next, retry, afterRun, reset, exportState, importState };
}

// The bog map (SVG) and the status panel. Both read the player's database,
// so anything the player changes with SQL is visible right away.

import { queryRows } from "./check.js";
import { escapeHtml } from "./util.js";

// Where each place (kohad.id) is drawn. The road network is read from `teed`.
const POSITIONS = {
  1: [70, 320],
  2: [70, 210],
  3: [240, 210],
  4: [340, 250],
  5: [150, 120],
  6: [420, 150],
  7: [130, 30],
  8: [380, 315],
  9: [280, 55],
  10: [220, 320],
  11: [25, 110],
};

const ICONS = { jaam: "⌂", parkla: "P", rist: "+", torn: "▲", platvorm: "▭", onn: "⌂", "järv": "≈", saar: "♣" };

export const START_REVEALED = [1, 2, 10];

// Runs a query but never throws: the player may have broken a table.
function safeRows(db, sql) {
  try {
    return queryRows(db, sql);
  } catch {
    return null;
  }
}

export function renderMap(svg, db, { revealed, hikers = {} }) {
  const shown = new Set(revealed);
  const places = safeRows(db, "SELECT id, nimi, tyyp FROM kohad") || [];
  const roads = safeRows(db, "SELECT algus_id, lopp_id FROM teed") || [];
  const me = safeRows(db, "SELECT koht_id FROM meeskond WHERE id = 1");
  const myPlace = me && me.length ? me[0][0] : null;

  const lines = roads
    .filter(([a, b]) => shown.has(a) && shown.has(b) && POSITIONS[a] && POSITIONS[b])
    .map(([a, b]) => {
      const [x1, y1] = POSITIONS[a];
      const [x2, y2] = POSITIONS[b];
      return `<line class="road" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    });

  const nodes = places
    .filter(([id]) => shown.has(id) && POSITIONS[id])
    .map(([id, name, type]) => {
      const [x, y] = POSITIONS[id];
      const here = id === myPlace;
      const who = hikers[id] ? `<text class="hiker" x="${x + 15}" y="${y - 13}">${escapeHtml(hikers[id])}</text>` : "";
      return `<g class="place${here ? " here" : ""}">
        <circle cx="${x}" cy="${y}" r="${here ? 15 : 12}"/>
        <text class="icon" x="${x}" y="${y + 5}">${escapeHtml(ICONS[type] || "•")}</text>
        <text class="label" x="${x}" y="${y + 31}">${id} · ${escapeHtml(name)}</text>
        ${who}
      </g>`;
    });

  svg.innerHTML = `<g class="fog-layer">${lines.join("")}</g>${nodes.join("")}`;
}

export function renderStatus(el, db) {
  const me = safeRows(db, "SELECT m.aku, k.nimi FROM meeskond m LEFT JOIN kohad k ON k.id = m.koht_id WHERE m.id = 1");
  const saved = safeRows(db, "SELECT COUNT(DISTINCT matkaja_id) FROM paastetud");
  const pack = safeRows(db, "SELECT ese FROM seljakott ORDER BY id");

  const battery = me && me.length ? me[0][0] : null;
  const place = me && me.length ? me[0][1] : null;
  const pct = battery === null ? 0 : Math.max(0, Math.min(100, (battery / 120) * 100));

  el.innerHTML = `
    <div class="stat"><span class="stat-label">Asukoht</span><span>${place ? escapeHtml(place) : "?"}</span></div>
    <div class="stat"><span class="stat-label">Taskulambi aku</span>
      <span class="battery"><span class="battery-fill${pct < 25 ? " low" : ""}" style="width:${pct}%"></span></span>
      <span>${battery === null ? "?" : `${escapeHtml(battery)} min`}</span></div>
    <div class="stat"><span class="stat-label">Päästetud</span><span>${saved ? escapeHtml(saved[0][0]) : "?"} / 3</span></div>
    <div class="stat"><span class="stat-label">Seljakott</span><span>${
      pack === null ? "?" : pack.length ? pack.map(([e]) => escapeHtml(e)).join(", ") : '<span class="muted">tühi</span>'
    }</span></div>`;
}

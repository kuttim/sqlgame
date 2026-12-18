// Game rules that the database cannot enforce itself, because they depend on
// facts the player must not be able to read with SQL: where each hiker really
// is and what they need. Triggers in data/udusoo.sql enforce everything else.

import { queryRows } from "./check.js";

// matkajad.id -> where the hiker is (kohad.id) and the item they need.
export const HIKERS = {
  1: { name: "Liis", place: 3, needs: null },
  2: { name: "Rasmus", place: 3, needs: "lahas", needsPartitive: "lahast" },
  3: { name: "Kati", place: 6, needs: "soojustekk", needsPartitive: "soojustekki" },
};

function safe(db, sql) {
  try {
    return queryRows(db, sql);
  } catch {
    return [];
  }
}

// What the rules need to know about the world, taken before and after a run.
export function snapshotWorld(db) {
  const me = safe(db, "SELECT koht_id, aku FROM meeskond WHERE id = 1");
  return {
    place: me.length ? me[0][0] : null,
    battery: me.length ? me[0][1] : null,
    pack: safe(db, "SELECT ese FROM seljakott").map(([e]) => e),
    saved: safe(db, "SELECT matkaja_id FROM paastetud").map(([id]) => id),
  };
}

// Returns a message if the run broke a rule (the game then undoes the run),
// or null when everything is fine.
export function ruleViolation(before, after) {
  const newlySaved = after.saved.filter((id) => !before.saved.includes(id));
  const counts = new Map();
  for (const id of after.saved) counts.set(id, (counts.get(id) || 0) + 1);

  for (const id of before.saved) {
    if (!after.saved.includes(id)) {
      return "Päästetud inimesi ei saa tagasi rappa saata. Tabelist paastetud ei saa ridu kustutada.";
    }
  }
  for (const [id, n] of counts) {
    if (n > 1) return `Matkaja ${HIKERS[id]?.name || id} on juba päästetute nimekirjas.`;
  }
  for (const id of newlySaved) {
    const hiker = HIKERS[id];
    if (!hiker) return `Matkajat id-ga ${id} ei ole vaja päästa: ta ei ole rabas kadunud.`;
    if (after.place !== hiker.place) {
      return `${hiker.name} ei ole siin. Päästetuks saad kedagi märkida ainult siis, kui oled tema juures.`;
    }
    if (hiker.needs && !before.pack.includes(hiker.needs) && !after.pack.includes(hiker.needs)) {
      return `${hiker.name} vajab abi, mida sul seljakotis ei ole: ${hiker.needs}.`;
    }
  }
  for (const [key, hiker] of Object.entries(HIKERS)) {
    const gone = hiker.needs && before.pack.includes(hiker.needs) && !after.pack.includes(hiker.needs);
    if (gone && !after.saved.includes(Number(key))) {
      return `Ära viska ${hiker.needsPartitive} ära, ${hiker.name} vajab seda veel!`;
    }
  }
  return null;
}

// Shortest walking time between places over dry roads (Dijkstra).
function shortestTimes(db, from) {
  const roads = safe(db, "SELECT algus_id, lopp_id, minutid FROM teed WHERE seisund = 'kuiv'");
  const dist = new Map([[from, 0]]);
  const done = new Set();
  while (true) {
    let node = null;
    for (const [n, d] of dist) if (!done.has(n) && (node === null || d < dist.get(node))) node = n;
    if (node === null) break;
    done.add(node);
    for (const [a, b, m] of roads) {
      const other = a === node ? b : b === node ? a : null;
      if (other === null) continue;
      const nd = dist.get(node) + m;
      if (!dist.has(other) || nd < dist.get(other)) dist.set(other, nd);
    }
  }
  return dist;
}

// Can the player still reach every hiker who is not yet saved?
export function canStillWin(db, world) {
  if (world.place === null || world.battery === null) return true;
  const targets = [...new Set(
    Object.entries(HIKERS)
      .filter(([id]) => !world.saved.includes(Number(id)))
      .map(([, h]) => h.place),
  )];
  if (!targets.length) return true;
  // Few targets: try every visiting order.
  const orders = targets.length === 1 ? [targets] : [targets, [...targets].reverse()];
  let best = Infinity;
  for (const order of orders) {
    let at = world.place;
    let total = 0;
    for (const t of order) {
      const d = shortestTimes(db, at).get(t);
      if (d === undefined) { total = Infinity; break; }
      total += d;
      at = t;
    }
    best = Math.min(best, total);
  }
  return best <= world.battery;
}

// The story, split into chapters. Each chapter says what the player must find
// out or change, which tables help, and how the game recognises success.
//
// check({ results, db }) returns:
//   null                         – nothing to judge (no SELECT etc.)
//   { done: true }               – chapter solved
//   { done: false, feedback }    – not yet; feedback tells the player why

import { lastSelect, matchEntities, queryRows } from "./check.js";
import { escapeHtml as esc } from "./util.js";

function resultFeedback(reason, texts) {
  const generic = {
    empty: "Päring ei tagastanud ühtegi rida.",
    extra: "Tulemuses on ridu, mis ülesandesse ei kuulu.",
    missing: "Mõni vajalik rida on tulemusest puudu.",
    duplicates: "Mõni rida kordub.",
    order: "Read on õiged, kuid järjekord ei ole.",
  };
  return { done: false, feedback: texts[reason] || generic[reason] };
}

export const INTRO = `
  <p>Kell on <strong>20:15</strong>. Udusoo rabale on laskunud nii paks udu, et laudtee lõppu ei paista.
  Sina oled täna valvekorras looduskaitsja Udusoo jaamas. Raadio praksub: matkagrupi
  <strong>Kanarbik</strong> auto seisab ikka veel parklas.</p>
  <p>Sinu eesmärk on leida kõik rappa jäänud matkajad ja nad päästa, enne kui taskulambi aku saab tühjaks.</p>
  <p><strong>Kuidas mängida.</strong> Jaama arvutis on andmebaas: matkajate register, telefonisõnumid,
  rajaloendurite andmed, teede kaart ja jaama ladu. Kirjuta SQL-päring ja käivita see
  (<kbd>Ctrl</kbd>+<kbd>Enter</kbd>). Mäng kontrollib päringu tulemust. Kui see vastab ülesandele,
  liigub lugu edasi ja leitud info jääb märkmikku. Andmeid võid uurida ka omal käel
  ükskõik millise päringuga.</p>
`;

export const CHAPTERS = [
  {
    id: "puudujad",
    title: "Kes on puudu?",
    story: `<p>Matkajad panevad end jaama registris kirja ja märgivad tagasi tulles end tagasi jõudnuks.
      Kanarbiku grupist on keegi juba koju jõudnud, aga mitte kõik.</p>`,
    goal: `Leia registrist kõik grupi <code>'Kanarbik'</code> matkajad, kes ei ole veel tagasi
      (<code>tagasi = 0</code>). Kuva nende nimed ja telefoninumbrid.`,
    tables: ["matkajad"],
    hint: `Kaks tingimust peavad kehtima korraga: <code>WHERE grupp = ... AND tagasi = ...</code>`,
    check({ results, db }) {
      const res = lastSelect(results);
      if (!res) return null;
      const expected = queryRows(db, "SELECT id, nimi, telefon FROM matkajad WHERE grupp = 'Kanarbik' AND tagasi = 0 ORDER BY id");
      const m = matchEntities(res, expected);
      if (m.ok) return { done: true };
      return resultFeedback(m.reason, {
        extra: "Tulemuses on ka keegi, kes on juba tagasi või kes pole Kanarbiku grupis. Kas mõlemad tingimused on täidetud?",
        missing: "Keegi puuduolijatest on tulemusest puudu.",
      });
    },
    notes(db) {
      const rows = queryRows(db, "SELECT nimi, telefon FROM matkajad WHERE grupp = 'Kanarbik' AND tagasi = 0 ORDER BY id");
      return [`Puudu on ${rows.length} matkajat: ${rows.map(([n, t]) => `${esc(n)} (tel ${esc(t)})`).join(", ")}.`];
    },
    success: `<p>Puudu on kolm inimest: Liis, Rasmus ja Kati. Jaan läks juba pärastlõunal koju.
      Nende telefoninumbrid on nüüd sinu märkmikus.</p>`,
  },
  {
    id: "sonumid",
    title: "Viimased sõnumid",
    story: `<p>Mobiililevi rabas on kehv, kuid mõni sõnum jõudis siiski päästeliinile.
      Kõik päästeliinile saabunud sõnumid on tabelis <code>sonumid</code>, ka teistelt matkajatelt.</p>`,
    goal: `Leia kõik sõnumid, mis tulid kolme puuduoleva matkaja telefonidelt (vaata märkmikust).
      Järjesta need nii, et <strong>uusim sõnum on eespool</strong>.`,
    tables: ["sonumid", "matkajad"],
    hint: `Mitme väärtuse kontrolliks sobib <code>telefon IN ('...', '...', '...')</code>.
      Kahanev järjekord: <code>ORDER BY aeg DESC</code>.`,
    check({ results, db }) {
      const res = lastSelect(results);
      if (!res) return null;
      const expected = queryRows(db, `SELECT s.id, s.tekst FROM sonumid s
        WHERE s.telefon IN (SELECT telefon FROM matkajad WHERE grupp = 'Kanarbik' AND tagasi = 0)
        ORDER BY s.aeg DESC, s.id DESC`);
      const m = matchEntities(res, expected, { ordered: true });
      if (m.ok) return { done: true };
      return resultFeedback(m.reason, {
        order: "Sõnumid on õiged, kuid uusim peab olema kõige ees. Järjesta kellaaja järgi kahanevalt.",
        extra: "Tulemuses on sõnumeid ka teistelt telefonidelt. Kasuta ainult kolme puuduoleva matkaja numbreid.",
        missing: "Mõne puuduoleva matkaja sõnumid on tulemusest puudu.",
      });
    },
    notes(db) {
      const rows = queryRows(db, `SELECT s.aeg, m.nimi, s.tekst FROM sonumid s JOIN matkajad m ON m.telefon = s.telefon
        WHERE m.grupp = 'Kanarbik' AND m.tagasi = 0 ORDER BY s.aeg`);
      return rows.map(([aeg, nimi, tekst]) => `<span class="msg-time">${esc(aeg)}</span> <strong>${esc(String(nimi).split(" ")[0])}:</strong> „${esc(tekst)}“`);
    },
    success: `<p>Pilt hakkab selginema. Rasmuse jalg on murdunud ja Liis jäi tema juurde mingisse vaatekohta.
      Kati läks üksi abi otsima ning eksis ära. Ta külmetab.</p>`,
  },
  {
    id: "vaatekoht",
    title: "Milline vaatekoht?",
    story: `<p>Liis kirjutas, et nad on vaatetornis või platvormil ja et sildil oli sõna „soo“.
      Kõik raba kohad on tabelis <code>kohad</code>, kohtade liigid veerus <code>tyyp</code>.</p>`,
    goal: `Leia kõik kohad, mis on kas <strong>torn või platvorm</strong> ja mille nimes esineb <strong>„soo“</strong>.`,
    tables: ["kohad"],
    hint: `Tekstimustri jaoks on <code>nimi LIKE '%soo%'</code>. Kahe liigi jaoks kasuta <code>OR</code>-i,
      ja pane see sulgudesse, et <code>AND</code> ei seoks valesti: <code>(... OR ...) AND ...</code>`,
    check({ results, db }) {
      const res = lastSelect(results);
      if (!res) return null;
      const expected = queryRows(db, "SELECT id, nimi FROM kohad WHERE (tyyp = 'torn' OR tyyp = 'platvorm') AND nimi LIKE '%soo%' ORDER BY id");
      const m = matchEntities(res, expected);
      if (m.ok) return { done: true };
      return resultFeedback(m.reason, {
        extra: "Tulemuses on ka kohti, mis pole torn ega platvorm (Udusoo jaam on sinu enda valvemaja) või mille nimes pole „soo“.",
        missing: "Mõni sobiv torn või platvorm on puudu.",
      });
    },
    notes(db) {
      const rows = queryRows(db, "SELECT nimi FROM kohad WHERE (tyyp = 'torn' OR tyyp = 'platvorm') AND nimi LIKE '%soo%' ORDER BY id");
      return [`Liis ja Rasmus võivad olla siin: ${rows.map(([n]) => esc(n)).join(" või ")}.`];
    },
    reveal: [3, 4],
    success: `<p>Sobivaid kohti on kaks: <strong>Kurgsoo torn</strong> ja <strong>Kotkasoo torn</strong>.
      Need asuvad raba eri otstes. Valesti valides kulub aku asjata tühjaks.</p>`,
  },
  {
    id: "liikumine",
    title: "Kus on liikumist olnud?",
    story: `<p>Laudteede ääres on liikumisandurid. Iga kord, kui keegi neist mööda läheb, lisandub tabelisse
      <code>loendurid</code> rida. Andur teab ainult oma koha <code>koht_id</code>-d, koha nimi on tabelis <code>kohad</code>.</p>`,
    goal: `Leia nende kohtade <strong>nimed</strong>, kus andur registreeris liikumist <strong>pärast kella 17:00</strong>.
      Iga koht võib tulemuses olla ainult üks kord.`,
    tables: ["loendurid", "kohad"],
    hint: `Ühenda tabelid: <code>FROM loendurid INNER JOIN kohad ON kohad.id = loendurid.koht_id</code>.
      Kellaaeg on tekst kujul <code>'HH:MM'</code>, seega <code>aeg > '17:00'</code> töötab.
      Korduste eemaldamiseks kasuta <code>SELECT DISTINCT</code>.`,
    check({ results, db }) {
      const res = lastSelect(results);
      if (!res) return null;
      const expected = queryRows(db, "SELECT DISTINCT k.nimi FROM loendurid l JOIN kohad k ON k.id = l.koht_id WHERE l.aeg > '17:00'");
      const m = matchEntities(res, expected);
      if (m.ok) return { done: true };
      return resultFeedback(m.reason, {
        duplicates: "Kohad on õiged, kuid mõni kordub. Kasuta DISTINCT-i.",
        extra: "Tulemuses on kohti, kus liikumist pärast 17:00 polnud, või on seal numbrid nimede asemel. Vaja on kohtade nimesid.",
        missing: "Mõni koht, kus pärast 17:00 liikumist oli, on puudu.",
      });
    },
    notes(db) {
      const rows = queryRows(db, "SELECT DISTINCT k.nimi FROM loendurid l JOIN kohad k ON k.id = l.koht_id WHERE l.aeg > '17:00' ORDER BY k.id");
      return [`Liikumine pärast 17:00: ${rows.map(([n]) => esc(n)).join(", ")}.`];
    },
    reveal: [6, 7, 9],
    hikers: { 3: "Liis, Rasmus?" },
    success: `<p>Kurgsoo tornis on andur pärast viit liikumist registreerinud, Kotkasoo tornis mitte.
      <strong>Liis ja Rasmus on Kurgsoo tornis.</strong> Peale selle on andurid märganud liikumist Rabajärvel,
      Pohlasaarel ja Murakasaarel. Üks neist võib olla Kati.</p>`,
  },
];

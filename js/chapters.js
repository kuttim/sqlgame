// The story, split into chapters. Each chapter says what the player must find
// out or change, which tables help, and how the game recognises success.
//
// check({ results, db }) returns:
//   null                         – nothing to judge (no SELECT etc.)
//   { done: true }               – chapter solved
//   { done: false, feedback }    – not yet; feedback tells the player why

import { lastSelect, matchEntities, queryRows } from "./check.js";
import { escapeHtml as esc } from "./util.js";
import { snapshotWorld } from "./rules.js";

// Did the run change data (INSERT/UPDATE/DELETE) rather than only read it?
const changedData = (results) => results.some((r) => !r.columns.length);

// What the player sees on arriving at a place (kohad.id).
export const ARRIVALS = {
  1: "Oled tagasi Udusoo jaamas. Mart joob raadio kõrval teed.",
  2: "Kanarbiku parklas seisab grupi auto, klaasid on udused. Kedagi ei ole.",
  3: "Kurgsoo torni trepil kuuled hõikeid: „Siin üleval!“ Liis ja Rasmus on leitud!",
  4: "Kotkasoo torn on tühi ja vaikne. Siin pole kedagi olnud ammu.",
  5: "Laukaserva platvormilt paistab udus vaid tume vesi.",
  6: "Pohlasaarel kustub lõkkease. Männi all istub värisev Kati. Ta on elus!",
  7: "Murakasaarel turtsatab midagi suurt: põder kaob udusse. Inimesi siin pole.",
  8: "Vana karjaonn on tühi. Nurgas on roostes labidas.",
  9: "Rabajärve kaldal on värsked jalajäljed, mis viivad itta.",
  10: "Kurerada ristil on infotahvel. Udu on siin eriti paks.",
  11: "Jõeääre onni aknas põleb küünal. Linnuvaatleja Peeter magab, temaga on kõik korras.",
};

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
  {
    id: "seljakott",
    title: "Seljakott",
    story: `<p>Mart ulatab sulle raba täieliku kaardi: kõik kohad on nüüd kaardil näha.
      Enne väljaminekut pead pakkima. Jaama laos on mitmesugust varustust, aga
      <strong>seljakotti mahub ainult 3 eset</strong> ja võtta saab ainult seal, kus sa parajasti oled.</p>`,
    goal: `Vaata, mis on laos (<code>ladu</code>), ja pane seljakotti (<code>INSERT INTO seljakott</code>)
      need esemed, mida <strong>murtud jalaga Rasmus</strong> ja <strong>külmetav Kati</strong> vajavad.`,
    tables: ["ladu", "seljakott", "meeskond"],
    hint: `Ühe eseme lisamine: <code>INSERT INTO seljakott (ese) VALUES ('...');</code>
      Mitu korraga: <code>VALUES ('...'), ('...')</code>. Ese peab olema kirjutatud täpselt nii nagu laos.`,
    reveal: [5, 8, 11],
    check({ results, db }) {
      const pack = snapshotWorld(db).pack;
      if (pack.includes("lahas") && pack.includes("soojustekk")) return { done: true };
      if (!changedData(results)) return null;
      return {
        done: false,
        feedback: `Seljakotis on praegu: ${pack.length ? pack.join(", ") : "mitte midagi"}. Kas sellest on abi murtud jala ja külmetamise vastu? Loe ladu.kirjeldus veergu.`,
      };
    },
    notes(db) {
      return [`Seljakotti pakitud: ${snapshotWorld(db).pack.map(esc).join(", ")}.`];
    },
    success: `<p>Lahas ja soojustekk on seljakotis. Paned helkurvesti selga ja lülitad taskulambi sisse.
      Aku jätkub <strong>120 minutiks</strong> ja tagavaraakut ei ole.</p>`,
  },
  {
    id: "torni",
    title: "Teekond torni",
    story: `<p>Liis ja Rasmus on <strong>Kurgsoo tornis</strong>. Sinu asukoht on tabelis <code>meeskond</code>
      (sina oled <code>id = 1</code>). Liikumiseks muuda oma <code>koht_id</code> naaberkohaks.
      Iga tee kulutab akut nii mitu minutit, kui pikk tee on. Osa teid on üleujutatud.
      Kati jaoks on vaja hiljem samuti akut, seega <strong>planeeri teekond hoolega</strong>.</p>`,
    goal: `Jõua Kurgsoo torni (<code>kohad.id = 3</code>). Liigu ühe tee kaupa käsuga
      <code>UPDATE meeskond SET koht_id = ... WHERE ...</code>.`,
    tables: ["teed", "kohad", "meeskond"],
    hint: `Vaata enne, kuhu saab minna: <code>SELECT * FROM teed WHERE (algus_id = 1 OR lopp_id = 1) AND seisund = 'kuiv';</code>
      Liigu ainult iseennast: <code>UPDATE meeskond SET koht_id = 2 WHERE id = 1;</code>
      Ilma <code>WHERE</code>-ita prooviksid liigutada kogu meeskonda.`,
    check({ db }) {
      return snapshotWorld(db).place === 3 ? { done: true } : null;
    },
    notes(db) {
      return [`Jõudsid Kurgsoo torni. Akut jäi ${esc(snapshotWorld(db).battery)} minutit.`];
    },
    hikers: { 3: "Liis, Rasmus" },
    success: `<p>Ronid torni. Liis kallistab sind ja Rasmus naeratab läbi valu.
      Nüüd pead neile abi andma ja Mardile raadio teel teatama, et nad on leitud.</p>`,
  },
  {
    id: "esmaabi",
    title: "Esmaabi tornis",
    story: `<p>Kui märgid kellegi tabelisse <code>paastetud</code>, saadab Mart tema järele kanderaamiga
      päästekomando. Rasmuse jalg tuleb enne lahasesse panna.</p>`,
    goal: `Lisa Liis ja Rasmus tabelisse <code>paastetud</code> (nende <code>matkajad.id</code>).
      Seejärel <strong>eemalda lahas seljakotist</strong>, sest see on nüüd Rasmuse jalal.
      Soojustekk peab seljakotti alles jääma.`,
    tables: ["paastetud", "matkajad", "seljakott"],
    hint: `<code>INSERT INTO paastetud (matkaja_id) VALUES (1), (2);</code> ja seejärel
      <code>DELETE FROM seljakott WHERE ese = 'lahas';</code> Ilma <code>WHERE</code>-ita kustutaksid kogu seljakoti!`,
    check({ results, db }) {
      const w = snapshotWorld(db);
      const both = w.saved.includes(1) && w.saved.includes(2);
      if (both && !w.pack.includes("lahas")) return { done: true };
      if (!changedData(results)) return null;
      if (both) return { done: false, feedback: "Liis ja Rasmus on päästetud! Lahas on nüüd Rasmuse jalal, seega eemalda see oma seljakotist." };
      if (w.saved.includes(1) || w.saved.includes(2)) return { done: false, feedback: "Üks on päästetute nimekirjas. Lisa ka teine." };
      return { done: false, feedback: "Liis ja Rasmus ei ole veel päästetute nimekirjas." };
    },
    notes: () => ["Liis ja Rasmus on päästetud. Päästekomando viib nad kanderaamiga parklasse."],
    success: `<p>Päästekomando taskulambid vilguvad udus. Rasmus ja Liis on turvas.
      Liis haarab sul käest: „Kati läks üksi abi otsima. Palun leia ta üles!“</p>`,
  },
  {
    id: "kati",
    title: "Kus on Kati?",
    story: `<p>Kati kirjutas, et ta on saarel ja kõnnib ringiratast, et soojas püsida. Saari on mitu.
      Pärast kella 19:00 on rabas liikunud ainult Kati ja metsloomad. Loendur salvestab mitu
      liikumist korraga ühe reana: veerg <code>arv</code> näitab, mitu korda andur sel hetkel liikumist registreeris.</p>`,
    goal: `Leia koht, kus andurid registreerisid pärast kella 19:00 <strong>kokku kõige rohkem liikumist</strong>.
      Tulemuses peab olema <strong>üks rida</strong>, mis sisaldab koha nime.`,
    tables: ["loendurid", "kohad"],
    hint: `Rühmita koha järgi ja liida arvud: <code>GROUP BY k.nimi</code> ja <code>SUM(l.arv)</code>.
      Seejärel järjesta summa järgi kahanevalt (<code>ORDER BY ... DESC</code>) ja jäta alles esimene rida (<code>LIMIT 1</code>).`,
    check({ results, db }) {
      const res = lastSelect(results);
      if (!res) return null;
      const [[bestName]] = queryRows(db, `SELECT k.nimi FROM loendurid l JOIN kohad k ON k.id = l.koht_id
        WHERE l.aeg > '19:00' GROUP BY k.id ORDER BY SUM(l.arv) DESC LIMIT 1`);
      const mentions = (row, name) => row.some((v) => String(v).trim().toLowerCase() === String(name).toLowerCase());
      if (res.rows.length === 1 && mentions(res.rows[0], bestName)) return { done: true };
      if (res.rows.length > 1 && mentions(res.rows[0], bestName)) {
        return { done: false, feedback: "Õige koht on esimesel real, kuid vaja on ainult üks rida. Piira ridade arvu." };
      }
      if (res.rows.length && mentions(res.rows[0], "Murakasaar")) {
        return { done: false, feedback: "Murakasaarel on küll kõige rohkem ridu, kuid iga rea arv on väike. Loe kokku arvude summa, mitte ridade arv." };
      }
      return { done: false, feedback: "Vaja on üht rida: koht, kus veeru arv summa pärast 19:00 on suurim." };
    },
    notes: () => ["Pärast 19:00 oli kõige rohkem liikumist Pohlasaarel. Kati on seal!"],
    hikers: { 6: "Kati?" },
    success: `<p>Pohlasaar! Kati kõnnib seal ringiratast, et soojas püsida. Kontrolli oma akut:
      kas jõuad tornist Pohlasaarele? Vaata tabelist <code>teed</code>, milline tee on kuiv ja kõige lühem.</p>`,
  },
  {
    id: "kati-juurde",
    title: "Kati juurde",
    story: `<p>Kati on Pohlasaarel, ta on läbi külmunud ja tema telefon on tühi.
      Sinu taskulambi aku on piiratud. Vali tee, mis on kuiv ja võimalikult lühike.</p>`,
    goal: `Jõua Pohlasaarele, märgi Kati päästetuks (<code>paastetud</code>) ja <strong>eemalda soojustekk</strong>
      seljakotist, sest see on nüüd Kati ümber.`,
    tables: ["teed", "meeskond", "paastetud", "seljakott"],
    hint: `Kõigepealt vaata, kuhu sa praegusest kohast minna saad, ja liigu siis samm-sammult edasi:
      <code>UPDATE meeskond SET koht_id = ... WHERE id = 1;</code>
      Kohale jõudes kasuta käske <code>INSERT INTO paastetud ...</code> ja <code>DELETE FROM seljakott WHERE ...</code>.`,
    check({ results, db }) {
      const w = snapshotWorld(db);
      if (w.saved.includes(3) && !w.pack.includes("soojustekk")) return { done: true };
      if (!changedData(results)) return null;
      if (w.saved.includes(3)) return { done: false, feedback: "Kati on päästetud! Soojustekk on nüüd tema ümber, seega eemalda see oma seljakotist." };
      return null;
    },
    hikers: { 6: "Kati" },
    notes: () => ["Kati on päästetud. Ta on soojustekki mähitud ja päästjad on teel."],
    success: `<p>Mähid Kati soojustekki. Ta sosistab: „Ma teadsin, et keegi tuleb.“
      Kaugelt kostab päästekomando ATV mürin.</p>`,
  },
  {
    id: "aruanne",
    title: "Aruanne",
    story: `<p>Päästekeskus soovib enne öövahetuse lõppu ametlikku aruannet.
      Esimene küsimus: mitu inimest täna öösel päästeti?</p>`,
    goal: `Loe kokku tabelis <code>paastetud</code> olevad read ja kuva see arv.`,
    tables: ["paastetud"],
    hint: `Ridade loendamiseks on funktsioon <code>COUNT(*)</code>.`,
    check({ results, db }) {
      const res = lastSelect(results);
      if (!res) return null;
      const [[expected]] = queryRows(db, "SELECT COUNT(*) FROM paastetud");
      if (res.rows.length === 1 && res.columns.length === 1 && Number(res.rows[0][0]) === expected) return { done: true };
      return { done: false, feedback: "Aruandesse on vaja üht arvu: mitu rida on tabelis paastetud." };
    },
    notes: () => ["Aruanne saadetud: 3 inimest päästetud."],
    success: `<p>Raadio praksub: „Udusoo jaam, aitäh. Kõik kolm on soojas ja turvas.“
      Udu hakkab hõrenema ja idas paistab esimene koiduvalge.</p>`,
  },
];

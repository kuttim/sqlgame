# Udusoo öö – SQL-mäng

Brauseris mängitav SQL-mäng, kus pead udusest rabast kadunud matkajad üles leidma ja päästma. Ainus tööriist on SQL: sellega uurid andmeid, pakid seljakoti, liigud rabas ja märgid inimesed päästetuks.

**Mängi siin: <https://mikk.fyi/sqlgame>**

## Lugu ja eesmärk

Kell on 20:15 ja Udusoo raba on mattunud paksu udu sisse. Oled valvekorras looduskaitsja ning matkagrupi Kanarbik auto seisab ikka veel parklas. Kolm noort on rabas: üks neist on jalaluu murdnud ja teine läks üksi abi otsima ning eksis ära.

**Eesmärk:** leia kõik kolm matkajat ja päästa nad, enne kui sinu taskulambi aku saab tühjaks. Mäng on läbi, kui kõik kolm on päästetud ja oled päästekeskusele aruande saatnud. Siis ilmub lõpuekraan „Udusoo öö on läbi. Kõik on päästetud!“.

## Mängujuhend

1. Ava mäng ja vajuta **Alusta valvet**.
2. Vasakul on käimasolev **peatükk**: lugu, **eesmärk**, vihje ning kõik selle peatüki jaoks vajalikud **tabelid** koos veergude, primaarvõtmete (PK) ja võõrvõtmeseostega (→).
3. Kirjuta keskele SQL ja käivita see nupuga **Käivita** või klahvidega <kbd>Ctrl</kbd>+<kbd>Enter</kbd>. Näed päringu päris tulemust või SQLite'i veateadet.
4. Mäng kontrollib, kas päringu **tulemus** (või andmebaasi muutus) vastab eesmärgile. Kontrollitakse tulemust, mitte SQL-i teksti, seega sobib iga päring, mis annab õige tulemuse. Vale tulemuse korral saad selgituse ja võid uuesti proovida.
5. Õige vastuse järel jääb leitud info paremale **märkmikku** ja **kaardile** ilmuvad uued kohad. Neid andmeid on vaja järgmistes otsustes: telefoninumbreid, sõnumeid, kandidaatkohti ja teekonda.
6. Teises pooles muudad SQL-iga maailma: `INSERT` paneb asja seljakotti, `UPDATE` viib sind järgmisse kohta ja `DELETE` eemaldab ära kasutatud eseme. Reeglid kehtivad andmebaasis endas (päästikud), näiteks:
   - liikuda saab ainult mööda olemasolevat ja **kuiva** teed;
   - iga tee kulutab akut nii mitu minutit, kui pikk tee on (aku 120 min);
   - seljakotti mahub 3 eset;
   - Mart ja Eha peavad jääma jaama, nii et `UPDATE` ilma `WHERE`-ita annab vea.
7. Üleval on **edenemisriba** (peatükk x/10), paremal kaart ning olekupaneel, kus on asukoht, aku, päästetud x/3 ja seljakoti sisu.
8. Kui aku ei jätku enam kõigi matkajateni jõudmiseks, annab mäng sellest teada. Siis saad **peatükki uuesti alustada**.
9. Edenemine salvestub brauserisse. Nupp **Alusta otsast** taastab andmebaasi ja mängu algseisu.

### Autocomplete

Redaktor pakub kirjutamise ajal järgmist sobivat sõna ja arvestab, mis päringus juba kirjas on. Päringu alguses pakub see `SELECT`, `INSERT INTO`, `UPDATE` ja `DELETE FROM`, aga mitte `FROM`-i. `FROM`-i järel pakub tabeleid, `WHERE` järel päringu tabelite veerge, veeru järel võrdlusoperaatoreid ja `k.` järel tabeli `k` veerge.
<kbd>Tab</kbd> või <kbd>Enter</kbd> valib pakkumise, nooled liiguvad nimekirjas, <kbd>Esc</kbd> sulgeb nimekirja ja <kbd>Ctrl</kbd>+<kbd>tühik</kbd> näitab kõiki pakkumisi.

## Andmebaasisüsteem

**SQLite 3.54.1**, mis töötab brauseris [sql.js](https://github.com/sql-js/sql.js) 1.17.0 (WebAssembly) abil. Iga mängija saab brauseris oma andmebaasi ja päringud ei lahku tema arvutist. Mängu algandmed on failis [`data/udusoo.sql`](data/udusoo.sql).

## Kohustuslikud SQL-i võimalused

| Nr | Võimalus | Peatükk, kus mängija seda kasutab |
|---:|---|---|
| 1 | `SELECT` | 1. Kes on puudu? (ja kõik uurimispeatükid: 2, 3, 4, 8, 10) |
| 2 | `FROM` | 1. Kes on puudu? (ja kõik teised päringud) |
| 3 | `DISTINCT` | 4. Kus on liikumist olnud? (iga koht üks kord) |
| 4 | `WHERE` | 1. Kes on puudu? (ka 2, 3, 4, 6, 7, 8, 9) |
| 5 | Võrdlused | 1. `tagasi = 0`; 4. ja 8. `aeg > '17:00'` / `'19:00'` |
| 6 | `AND` | 1. Kes on puudu? (`grupp = 'Kanarbik' AND tagasi = 0`); 3. Milline vaatekoht? |
| 7 | `OR` | 3. Milline vaatekoht? (`tyyp = 'torn' OR tyyp = 'platvorm'`) |
| 8 | `IN` | 2. Viimased sõnumid (`telefon IN (...)` kolme puuduoleva numbriga) |
| 9 | `LIKE` | 3. Milline vaatekoht? (`nimi LIKE '%soo%'`) |
| 10 | `ORDER BY` | 2. Viimased sõnumid (`ORDER BY aeg DESC`); 8. Kus on Kati? (`ORDER BY SUM(...) DESC`) |
| 11 | Ridade arvu piiramine | 8. Kus on Kati? (`LIMIT 1`) |
| 12 | `INNER JOIN` | 4. Kus on liikumist olnud? (`loendurid` + `kohad`); 8. Kus on Kati? |
| 13 | `COUNT` | 10. Aruanne (`COUNT(*)` päästetutest) |
| 14 | `SUM` | 8. Kus on Kati? (`SUM(arv)`; `COUNT` viib valesse kohta) |
| 15 | `GROUP BY` | 8. Kus on Kati? (rühmitamine koha järgi) |
| 16 | `INSERT` | 5. Seljakott; 7. Esmaabi tornis; 9. Kati juurde (`INSERT INTO paastetud`) |
| 17 | `UPDATE` | 6. Teekond torni; 9. Kati juurde (`UPDATE meeskond SET koht_id = ... WHERE id = 1`) |
| 18 | `DELETE` | 7. Esmaabi tornis; 9. Kati juurde (`DELETE FROM seljakott WHERE ese = ...`) |

Lisaks kasutab mäng valikulisi võimalusi: sulud tingimustes (peatükk 3), `AS` lühinimed, `DESC` ja päästikud (`CREATE TRIGGER`), mis jõustavad mängureegleid.

## Kuidas mäng infot kasutab

Iga õige päringu tulemust on vaja järgmises sammus. Telefoninumbritega (1) leiad sõnumid (2). Sõnumitest saad vihjed vaatekoha (3) ja vajalike esemete (5) kohta. Kahest kandidaattornist (3) aitavad õige valida liikumisandurid (4). Tabelist `teed` pead ise leidma kuivad ja võimalikult lühikesed teed (6, 9), sest valesse torni või üleujutatud teele minnes jääb aku lühikeseks. Kati asukoha (8) leiad ainult siis, kui liidad anduri arvud kokku. Ridade loendamine viib põtradega Murakasaarele.

## Andmebaas

| Tabel | Sisu |
|---|---|
| `kohad` | raba kohad (jaam, tornid, saared, ...) |
| `rajad` | matkarajad |
| `teed` | kahe koha vaheline laudtee: `algus_id`, `lopp_id` → `kohad.id`, `minutid`, `seisund` |
| `matkajad` | matkajate register, `tagasi` = 0/1 |
| `sonumid` | päästeliinile saabunud SMS-id |
| `loendurid` | liikumisandurite andmed: `koht_id` → `kohad.id`, `aeg`, `arv` |
| `ladu` | varustus: `koht_id` → `kohad.id` |
| `meeskond` | sina (id 1), Mart ja Eha: `koht_id` → `kohad.id`, `aku` |
| `seljakott` | sinu varustus |
| `paastetud` | päästetud matkajad: `matkaja_id` → `matkajad.id` |

## Käivitamine

Mäng koosneb staatilistest failidest ja ei vaja ehitussammu. `fetch` ja WebAssembly vajavad HTTP-serverit, seega lihtsalt faili avamisest ei piisa:

```sh
python -m http.server 8000
# ava http://localhost:8000/
```

Serverisse avaldamiseks kopeeri kogu kaust (`index.html`, `css/`, `js/`, `data/`, `vendor/`) veebiserveri kausta, näiteks `/var/www/html/sqlgame/`. Server peab `.wasm` failid saatma MIME-tüübiga `application/wasm`.

## Projekti ülesehitus

```
index.html            leht
css/style.css         kujundus
data/udusoo.sql       mänguandmed ja mängureeglid (päästikud)
js/app.js             konsool, käivitamine, salvestamine
js/db.js              sql.js ümbris
js/chapters.js        lugu ja peatükkide kontrollid
js/check.js           tulemuse võrdlemine
js/rules.js           reeglid, mida andmebaas ise ei tea (kus matkajad on)
js/game.js            mängu olek ja ülesandepaneel
js/map.js             rabakaart ja olekupaneel
js/autocomplete.js    süntaksiteadlik automaatne lõpetamine
vendor/sqljs/         sql.js 1.17.0 (MIT litsents)
screenshots/          läbimängimise ekraanipildid
```

## Läbimängimine

Mängisin mängu läbi aadressil <https://mikk.fyi/sqlgame>. Pildid on mängimise järjekorras. Igal peatükil on kaks pilti: esimesel on ülesanne ja minu kirjutatud SQL, teisel päringu tulemus ja mängu tagasiside. Kaart, olekupaneel ja märkmik muutuvad peatükkide kaupa.

**1. Algus.** Avakuval on lugu ja mängu eesmärk. Valve algab nupust „Alusta valvet“.
![Mängu algus](screenshots/01-algus.png)

**2. Autocomplete.** Kui kirjutan päringu algusesse `SE`, pakub redaktor `SELECT`-i.
![Autocomplete](screenshots/02-autocomplete.png)

**3–4. Peatükk 1 „Kes on puudu?“** `WHERE` ja `AND` abil leian kolm matkajat, kes pole tagasi tulnud. Nende telefoninumbrid jäävad märkmikku.
![Peatükk 1 ülesanne](screenshots/03-peatykk1-ylesanne.png)
![Peatükk 1 tagasiside](screenshots/04-peatykk1-tagasiside.png)

**5–6. Peatükk 2 „Viimased sõnumid“** `IN` ja `ORDER BY ... DESC` abil loen nende numbrite sõnumid. Sõnumitest saan vihjed vaatekoha ja varustuse kohta.
![Peatükk 2 ülesanne](screenshots/05-peatykk2-ylesanne.png)
![Peatükk 2 tagasiside](screenshots/06-peatykk2-tagasiside.png)

**7–8. Peatükk 3 „Milline vaatekoht?“** `OR`, sulgude ja `LIKE '%soo%'` abil leian kaks kandidaattorni.
![Peatükk 3 ülesanne](screenshots/07-peatykk3-ylesanne.png)
![Peatükk 3 tagasiside](screenshots/08-peatykk3-tagasiside.png)

**9–10. Peatükk 4 „Kus on liikumist olnud?“** `INNER JOIN`, `DISTINCT` ja ajavõrdluse abil näen, kus on pärast kella 17 liikumist olnud. Nii selgub, et matkajad on Kurgsoo tornis.
![Peatükk 4 ülesanne](screenshots/09-peatykk4-ylesanne.png)
![Peatükk 4 tagasiside](screenshots/10-peatykk4-tagasiside.png)

**11–12. Peatükk 5 „Seljakott“** `INSERT` abil panen seljakotti lahase ja soojusteki. Olekupaneel näitab seljakoti sisu.
![Peatükk 5 ülesanne](screenshots/11-peatykk5-ylesanne.png)
![Peatükk 5 tagasiside](screenshots/12-peatykk5-tagasiside.png)

**13–14. Peatükk 6 „Teekond torni“** Tabelist `teed` otsin kuivad teed ja liigun `UPDATE meeskond SET koht_id = ... WHERE id = 1` abil samm-sammult Kurgsoo torni. Iga tee kulutab akut.
![Peatükk 6 ülesanne](screenshots/13-peatykk6-ylesanne.png)
![Peatükk 6 tagasiside](screenshots/14-peatykk6-tagasiside.png)

**15–16. Peatükk 7 „Esmaabi tornis“** `INSERT INTO paastetud` abil märgin Liisi ja Rasmuse päästetuks ning `DELETE` abil eemaldan kasutatud lahase seljakotist. Päästetuid on nüüd 2/3.
![Peatükk 7 ülesanne](screenshots/15-peatykk7-ylesanne.png)
![Peatükk 7 tagasiside](screenshots/16-peatykk7-tagasiside.png)

**17. Peatükk 8, vale vastus.** Kõigepealt loendasin ridu `COUNT(*)` abil. Tulemuseks tuli Murakasaar. Mäng ei lugenud seda õigeks ja selgitas, et loendada tuleb arvude summat, mitte ridu.
![Peatükk 8 vale vastus](screenshots/17-peatykk8-vale-vastus.png)

**18–19. Peatükk 8 „Kus on Kati?“** `SUM`, `GROUP BY`, `ORDER BY` ja `LIMIT 1` abil leian, et Kati on Pohlasaarel.
![Peatükk 8 ülesanne](screenshots/18-peatykk8-ylesanne.png)
![Peatükk 8 tagasiside](screenshots/19-peatykk8-tagasiside.png)

**20–21. Peatükk 9 „Kati juurde“** Lühimat kuiva teed pidi jõuan `UPDATE`-käskudega Pohlasaarele. Seal märgin Kati päästetuks ja eemaldan seljakotist soojusteki. Akut jääb alles 10 minutit.
![Peatükk 9 ülesanne](screenshots/20-peatykk9-ylesanne.png)
![Peatükk 9 tagasiside](screenshots/21-peatykk9-tagasiside.png)

**22–23. Peatükk 10 „Aruanne“** `COUNT(*)` abil loen päästetud kokku ja saadan päästekeskusele aruande: 3 inimest on päästetud.
![Peatükk 10 ülesanne](screenshots/22-peatykk10-ylesanne.png)
![Peatükk 10 tagasiside](screenshots/23-peatykk10-tagasiside.png)

**24. Lõpp.** Lõpuekraan „Udusoo öö on läbi. Kõik on päästetud!“: päästetud on 3/3 matkajat ja edenemisriba näitab „Mäng läbitud!“.
![Mängu lõpp](screenshots/24-lopp.png)

<details>
<summary>Näidislahendused (spoiler!)</summary>

```sql
-- 1. Kes on puudu?
SELECT nimi, telefon FROM matkajad WHERE grupp = 'Kanarbik' AND tagasi = 0;

-- 2. Viimased sõnumid
SELECT aeg, tekst FROM sonumid
WHERE telefon IN ('5551 2034', '5552 7710', '5553 4418')
ORDER BY aeg DESC;

-- 3. Milline vaatekoht?
SELECT id, nimi FROM kohad WHERE (tyyp = 'torn' OR tyyp = 'platvorm') AND nimi LIKE '%soo%';

-- 4. Kus on liikumist olnud?
SELECT DISTINCT k.nimi
FROM loendurid AS l INNER JOIN kohad AS k ON k.id = l.koht_id
WHERE l.aeg > '17:00';

-- 5. Seljakott
INSERT INTO seljakott (ese) VALUES ('lahas'), ('soojustekk');

-- 6. Teekond torni (Rist–Kurgsoo tee on üleujutatud)
SELECT * FROM teed WHERE (algus_id = 1 OR lopp_id = 1) AND seisund = 'kuiv';
UPDATE meeskond SET koht_id = 2 WHERE id = 1;   -- parkla, 10 min
UPDATE meeskond SET koht_id = 5 WHERE id = 1;   -- platvorm, 25 min
UPDATE meeskond SET koht_id = 3 WHERE id = 1;   -- Kurgsoo torn, 20 min

-- 7. Esmaabi tornis
INSERT INTO paastetud (matkaja_id) VALUES (1), (2);
DELETE FROM seljakott WHERE ese = 'lahas';

-- 8. Kus on Kati?
SELECT k.nimi, SUM(l.arv) AS kokku
FROM loendurid AS l INNER JOIN kohad AS k ON k.id = l.koht_id
WHERE l.aeg > '19:00'
GROUP BY k.nimi
ORDER BY kokku DESC
LIMIT 1;

-- 9. Kati juurde (aku: 65 → 10 min)
UPDATE meeskond SET koht_id = 5 WHERE id = 1;
UPDATE meeskond SET koht_id = 9 WHERE id = 1;
UPDATE meeskond SET koht_id = 6 WHERE id = 1;
INSERT INTO paastetud (matkaja_id) VALUES (3);
DELETE FROM seljakott WHERE ese = 'soojustekk';

-- 10. Aruanne
SELECT COUNT(*) FROM paastetud;
```

</details>

-- Udusoo öö – mängu algandmed (SQLite)
-- Mäng loob iga mängija brauseris sellest failist uue andmebaasi.
-- Kellaajad on kõik mängupäeva (17.10.2026) omad, kujul 'HH:MM'.

CREATE TABLE kohad (
  id        INTEGER PRIMARY KEY,
  nimi      TEXT NOT NULL,
  tyyp      TEXT NOT NULL,          -- jaam, parkla, rist, torn, platvorm, onn, järv, saar
  kirjeldus TEXT
);

CREATE TABLE rajad (
  id        INTEGER PRIMARY KEY,
  nimi      TEXT NOT NULL,
  pikkus_km REAL NOT NULL
);

CREATE TABLE teed (
  id       INTEGER PRIMARY KEY,
  algus_id INTEGER NOT NULL REFERENCES kohad(id),
  lopp_id  INTEGER NOT NULL REFERENCES kohad(id),
  rada_id  INTEGER NOT NULL REFERENCES rajad(id),
  minutid  INTEGER NOT NULL,        -- kui kaua võtab tee läbimine (mõlemas suunas)
  seisund  TEXT NOT NULL            -- 'kuiv' või 'üleujutatud'
);

CREATE TABLE matkajad (
  id      INTEGER PRIMARY KEY,
  nimi    TEXT NOT NULL,
  vanus   INTEGER,
  telefon TEXT,
  grupp   TEXT,
  tagasi  INTEGER NOT NULL          -- 1 = on rabast tagasi, 0 = ei ole
);

CREATE TABLE sonumid (
  id      INTEGER PRIMARY KEY,
  telefon TEXT NOT NULL,
  aeg     TEXT NOT NULL,
  tekst   TEXT NOT NULL
);

CREATE TABLE loendurid (
  id      INTEGER PRIMARY KEY,
  koht_id INTEGER NOT NULL REFERENCES kohad(id),
  aeg     TEXT NOT NULL,
  arv     INTEGER NOT NULL          -- mitu korda andur sel hetkel liikumist registreeris
);

CREATE TABLE ladu (
  id        INTEGER PRIMARY KEY,
  koht_id   INTEGER NOT NULL REFERENCES kohad(id),
  ese       TEXT NOT NULL,
  kirjeldus TEXT
);

CREATE TABLE meeskond (
  id      INTEGER PRIMARY KEY,
  nimi    TEXT NOT NULL,
  roll    TEXT,
  koht_id INTEGER NOT NULL REFERENCES kohad(id),
  aku     INTEGER                   -- taskulambi aku minutites (ainult sinul)
);

CREATE TABLE seljakott (
  id  INTEGER PRIMARY KEY,
  ese TEXT NOT NULL
);

CREATE TABLE paastetud (
  id         INTEGER PRIMARY KEY,
  matkaja_id INTEGER NOT NULL REFERENCES matkajad(id)
);

INSERT INTO kohad (id, nimi, tyyp, kirjeldus) VALUES
  (1,  'Udusoo jaam',         'jaam',     'Looduskaitsjate valvemaja. Siin on ladu ja raadio.'),
  (2,  'Kanarbiku parkla',    'parkla',   'Rabarajade algus. Siin seisab Kanarbiku grupi auto.'),
  (3,  'Kurgsoo torn',        'torn',     'Kolmekordne puidust vaatetorn laugaste vahel.'),
  (4,  'Kotkasoo torn',       'torn',     'Kõrge metallist torn raba põhjaservas.'),
  (5,  'Laukaserva platvorm', 'platvorm', 'Madal vaateplatvorm suure laugaste ääres.'),
  (6,  'Pohlasaar',           'saar',     'Männimetsaga rabasaar. Siin on lõkkekoht.'),
  (7,  'Murakasaar',          'saar',     'Väike kidurate mändidega saar. Siin käivad põdrad.'),
  (8,  'Vana karjaonn',       'onn',      'Lagunenud onn, katus peab veel vihma.'),
  (9,  'Rabajärv',            'järv',     'Tume rabajärv, kaldal on laudtee ja pink.'),
  (10, 'Kurerada rist',       'rist',     'Laudteede ristumiskoht, siin on suur infotahvel.'),
  (11, 'Jõeääre onn',         'onn',      'Ööbimisonn jõe kaldal. Broneeritud linnuvaatlejale.');

INSERT INTO rajad (id, nimi, pikkus_km) VALUES
  (1, 'Kanarbiku rada',   4.5),
  (2, 'Kurerada',         6.0),
  (3, 'Pohlarada',        5.2),
  (4, 'Järveäärne rada',  3.8),
  (5, 'Jõerada',          7.1);

INSERT INTO teed (id, algus_id, lopp_id, rada_id, minutid, seisund) VALUES
  (1,  1, 2,  1, 10, 'kuiv'),
  (2,  2, 5,  1, 25, 'kuiv'),
  (3,  5, 3,  1, 20, 'kuiv'),
  (4,  1, 10, 2, 20, 'kuiv'),
  (5,  10, 3, 2, 15, 'üleujutatud'),
  (6,  3, 4,  2, 30, 'kuiv'),
  (7,  10, 8, 3, 15, 'kuiv'),
  (8,  8, 6,  3, 30, 'üleujutatud'),
  (9,  5, 9,  4, 20, 'kuiv'),
  (10, 9, 6,  4, 15, 'kuiv'),
  (11, 9, 7,  4, 20, 'kuiv'),
  (12, 1, 11, 5, 35, 'kuiv'),
  (13, 11, 7, 5, 40, 'kuiv');

INSERT INTO matkajad (id, nimi, vanus, telefon, grupp, tagasi) VALUES
  (1, 'Liis Tamm',     24, '5551 2034', 'Kanarbik', 0),
  (2, 'Rasmus Kask',   26, '5552 7710', 'Kanarbik', 0),
  (3, 'Kati Saar',     23, '5553 4418', 'Kanarbik', 0),
  (4, 'Jaan Kuusk',    31, '5554 0921', 'Kanarbik', 1),
  (5, 'Maarja Lepp',   45, '5120 3381', 'Kotkas',   1),
  (6, 'Toomas Lepp',   47, '5120 3382', 'Kotkas',   1),
  (7, 'Peeter Mänd',   62, '5301 7745', 'Linnuvaatlus', 0),
  (8, 'Anu Pärn',      38, '5677 1290', 'Kotkas',   1),
  (9, 'Kristjan Ilves',29, '5409 6612', 'Jõerada',  1);

INSERT INTO sonumid (id, telefon, aeg, tekst) VALUES
  (1,  '5554 0921', '15:40', 'Mul hakkas paha, lähen autoga koju. Teie jätkate kolmekesi.'),
  (2,  '5551 2034', '16:55', 'Udu tuleb väga kiiresti peale. Laudteed on vaevu näha.'),
  (3,  '5120 3381', '17:02', 'Oleme parklas tagasi, Kotkasoo torn oli ilus!'),
  (4,  '5552 7710', '17:20', 'Kukkusin laudteelt. Jalg on vist murdunud, ei saa sellele astuda.'),
  (5,  '5551 2034', '17:35', 'Oleme mingi vaatetorni või platvormi peal, udu tõttu ei näe isegi trepi lõppu. Sildi nimes oli sõna "soo".'),
  (6,  '5301 7745', '18:00', 'Ööbin Jõeääre onnis, kõik on korras. Homme hommikul tulen tagasi.'),
  (7,  '5553 4418', '18:30', 'Liis jääb Rasmusega torni. Lähen üksi abi otsima.'),
  (8,  '5553 4418', '19:25', 'Eksisin ära. Mul on nii külm, värisen. Kõnnin ringiratast, et soojas püsida.'),
  (9,  '5409 6612', '19:30', 'Kes teab, kas Jõerada on homme lahti?'),
  (10, '5553 4418', '19:58', 'Olen kuskil saarel. Aku 2%. Palun tulge.');

INSERT INTO loendurid (id, koht_id, aeg, arv) VALUES
  (1,  8,  '12:05', 4),
  (2,  7,  '13:30', 2),
  (3,  4,  '14:20', 3),
  (4,  2,  '15:10', 4),
  (5,  4,  '15:35', 3),
  (6,  5,  '15:50', 3),
  (7,  2,  '15:45', 1),
  (8,  5,  '16:30', 3),
  (9,  3,  '17:05', 3),
  (10, 3,  '17:28', 1),
  (11, 3,  '18:31', 1),
  (12, 9,  '18:50', 1),
  (13, 6,  '19:05', 2),
  (14, 9,  '19:12', 1),
  (15, 7,  '19:15', 1),
  (16, 6,  '19:21', 3),
  (17, 7,  '19:33', 1),
  (18, 7,  '19:48', 1),
  (19, 6,  '19:52', 4),
  (20, 7,  '20:01', 1);

INSERT INTO ladu (id, koht_id, ese, kirjeldus) VALUES
  (1, 1, 'lahas',          'Luumurru korral jäseme liikumatuks tegemiseks.'),
  (2, 1, 'soojustekk',     'Fooliumtekk alajahtumise vastu.'),
  (3, 1, 'köis',           '20 meetrit, kui keegi on auku kukkunud.'),
  (4, 1, 'termos',         'Kuum tee. Kahjuks juba poolenisti joodud.'),
  (5, 1, 'helkurvest',     'Et sind udus paremini nähtaks.'),
  (6, 1, 'signaalrakett',  'Ainult siis, kui helikopter juba otsib.'),
  (7, 8, 'vana labidas',   'Roostes. Mitte millekski kasulik.');

INSERT INTO meeskond (id, nimi, roll, koht_id, aku) VALUES
  (1, 'Sina', 'valvekorras looduskaitsja', 1, 120),
  (2, 'Mart', 'raadioside',                1, NULL),
  (3, 'Eha',  'autojuht',                  1, NULL);

-- ---------------------------------------------------------------------------
-- Mängureeglid. Päästikud (triggers) hoolitsevad, et rabas kehtiks füüsika.
-- ---------------------------------------------------------------------------

-- Liikumine: ainult olemasolevat kuiva teed pidi, ainult sina, ja aku peab jätkuma.
CREATE TRIGGER liikumise_reeglid BEFORE UPDATE OF koht_id ON meeskond
WHEN NEW.koht_id IS NOT OLD.koht_id
BEGIN
  SELECT RAISE(ABORT, 'Mart ja Eha peavad jääma jaama, sest keegi peab olema raadio juures. Liiguta ainult iseennast (id = 1).')
    WHERE OLD.id <> 1;
  SELECT RAISE(ABORT, 'Siit ei vii sinna ühtegi teed. Vaata tabelist teed, kuhu praegusest kohast minna saab.')
    WHERE NOT EXISTS (SELECT 1 FROM teed
      WHERE (algus_id = OLD.koht_id AND lopp_id = NEW.koht_id) OR (algus_id = NEW.koht_id AND lopp_id = OLD.koht_id));
  SELECT RAISE(ABORT, 'See tee on üleujutatud ja sealt ei pääse läbi. Otsi teine tee.')
    WHERE NOT EXISTS (SELECT 1 FROM teed
      WHERE ((algus_id = OLD.koht_id AND lopp_id = NEW.koht_id) OR (algus_id = NEW.koht_id AND lopp_id = OLD.koht_id))
        AND seisund = 'kuiv');
  SELECT RAISE(ABORT, 'Taskulambi akust ei jätku selle tee jaoks. Pimedas udus edasi minna ei saa.')
    WHERE OLD.aku < (SELECT MIN(minutid) FROM teed
      WHERE ((algus_id = OLD.koht_id AND lopp_id = NEW.koht_id) OR (algus_id = NEW.koht_id AND lopp_id = OLD.koht_id))
        AND seisund = 'kuiv');
END;

-- Iga läbitud tee kulutab taskulambi akut tee pikkuse (minutite) võrra.
CREATE TRIGGER liikumine_kulutab_akut AFTER UPDATE OF koht_id ON meeskond
WHEN NEW.koht_id IS NOT OLD.koht_id
BEGIN
  UPDATE meeskond
     SET aku = aku - (SELECT MIN(minutid) FROM teed
       WHERE ((algus_id = OLD.koht_id AND lopp_id = NEW.koht_id) OR (algus_id = NEW.koht_id AND lopp_id = OLD.koht_id))
         AND seisund = 'kuiv')
   WHERE id = NEW.id;
END;

CREATE TRIGGER aku_ei_lae_ise BEFORE UPDATE OF aku ON meeskond
WHEN NEW.aku > OLD.aku
BEGIN
  SELECT RAISE(ABORT, 'Aku ei lae end rabas ise täis.');
END;

-- Seljakott: kuni 3 eset, iga ese üks kord, ja ainult selle koha laost, kus sa oled.
CREATE TRIGGER seljakoti_reeglid BEFORE INSERT ON seljakott
BEGIN
  SELECT RAISE(ABORT, 'Seljakotti mahub kuni 3 eset.')
    WHERE (SELECT COUNT(*) FROM seljakott) >= 3;
  SELECT RAISE(ABORT, 'See ese on sul juba seljakotis.')
    WHERE EXISTS (SELECT 1 FROM seljakott WHERE ese = NEW.ese);
  SELECT RAISE(ABORT, 'Seda eset ei ole selle koha laos, kus sa praegu oled. Vaata tabelit ladu.')
    WHERE NOT EXISTS (SELECT 1 FROM ladu
      WHERE ese = NEW.ese AND koht_id = (SELECT koht_id FROM meeskond WHERE id = 1));
END;

-- Teed ja ladu on päris maailm: neid ei saa SQL-iga ümber teha.
CREATE TRIGGER teed_ei_muutu BEFORE UPDATE ON teed
BEGIN SELECT RAISE(ABORT, 'Rabateid ei saa SQL-iga kuivatada ega lühemaks teha.'); END;
CREATE TRIGGER teed_ei_lisandu BEFORE INSERT ON teed
BEGIN SELECT RAISE(ABORT, 'Uut laudteed ei jõua ühe ööga ehitada.'); END;
CREATE TRIGGER teed_ei_kao BEFORE DELETE ON teed
BEGIN SELECT RAISE(ABORT, 'Laudteed ei kao kuhugi.'); END;
CREATE TRIGGER ladu_ei_lisandu BEFORE INSERT ON ladu
BEGIN SELECT RAISE(ABORT, 'Ladu täidetakse ainult hommikuti. Võta seljakotti see, mis laos olemas on.'); END;
CREATE TRIGGER ladu_ei_muutu BEFORE UPDATE ON ladu
BEGIN SELECT RAISE(ABORT, 'Laos olevaid esemeid ei saa SQL-iga teise kohta teleportida.'); END;

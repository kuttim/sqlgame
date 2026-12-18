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
  (7,  4, 7,  2, 25, 'kuiv'),
  (8,  10, 8, 3, 15, 'kuiv'),
  (9,  8, 6,  3, 30, 'üleujutatud'),
  (10, 5, 9,  4, 20, 'kuiv'),
  (11, 9, 6,  4, 15, 'kuiv'),
  (12, 9, 7,  4, 20, 'kuiv'),
  (13, 1, 11, 5, 35, 'kuiv'),
  (14, 11, 7, 5, 40, 'kuiv');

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
  (13, 6,  '19:05', 1),
  (14, 9,  '19:12', 1),
  (15, 7,  '19:15', 2),
  (16, 6,  '19:21', 1),
  (17, 6,  '19:38', 1),
  (18, 6,  '19:52', 1),
  (19, 6,  '20:06', 1);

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

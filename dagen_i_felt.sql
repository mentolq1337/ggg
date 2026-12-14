-- Dagen i felt | SQLite 3.37+ | første migrasjon, kjøres én gang i en tom database.
-- Eksempel fra terminal: sqlite3 -bail dagen_i_felt.db < dagen_i_felt.sql
-- Backend må aktivere PRAGMA foreign_keys = ON på HVER tilkobling, før transaksjoner.
-- Oppbevar database og sikkerhetskopier utenfor webroten, kun tilgjengelig for tjenesten.
PRAGMA foreign_keys = ON;
BEGIN TRANSACTION;

CREATE TABLE bruker (
    id INTEGER PRIMARY KEY,
    brukernavn TEXT NOT NULL UNIQUE CHECK (length(trim(brukernavn)) > 0),
    -- Backend hasher passord før lagring, f.eks. med Argon2id.
    passordhash TEXT NOT NULL CHECK (length(trim(passordhash)) > 0),
    sprak TEXT NOT NULL DEFAULT 'no' CHECK (sprak IN ('no', 'en', 'pl', 'es')),
    varsler INTEGER NOT NULL DEFAULT 1 CHECK (varsler IN (0, 1)),
    utseende TEXT NOT NULL DEFAULT 'system' CHECK (utseende IN ('system', 'lys', 'mork'))
) STRICT;

-- En konto kan registrere flere passnøkler. Biometri behandles på enheten.
-- Backend binder registrering til riktig konto, utsteder en kortlivet engangsutfordring
-- og verifiserer WebAuthn-svaret før registrering eller opprettelse av innlogget sesjon.
CREATE TABLE passnokkel (
    credential_id BLOB PRIMARY KEY CHECK (length(credential_id) > 0),
    bruker_id INTEGER NOT NULL REFERENCES bruker(id) ON DELETE CASCADE,
    offentlig_nokkel BLOB NOT NULL CHECK (length(offentlig_nokkel) > 0), -- COSE_Key
    signaturteller INTEGER NOT NULL DEFAULT 0 CHECK (signaturteller BETWEEN 0 AND 4294967295)
) STRICT;

CREATE TABLE kunde (
    id INTEGER PRIMARY KEY,
    navn TEXT NOT NULL CHECK (length(trim(navn)) > 0)
) STRICT;

-- En kunde kan ha flere arbeidssteder. Et sted kan registreres før adressen er kjent.
-- Geonorge trenger kun gateadresse og postnummer. Koordinater kan utledes ved behov.
-- Ingen felt for telefonposisjon, søkehistorikk, kartutsnitt eller bevegelsesspor.
CREATE TABLE arbeidssted (
    id INTEGER PRIMARY KEY,
    kunde_id INTEGER NOT NULL REFERENCES kunde(id) ON DELETE RESTRICT,
    navn TEXT NOT NULL CHECK (length(trim(navn)) > 0),
    adresse TEXT,
    postnummer TEXT CHECK (postnummer GLOB '[0-9][0-9][0-9][0-9]')
) STRICT;

-- Starttid lagres som Unix-tid i sekunder (UTC). Backend konverterer til/fra Europe/Oslo.
-- 'Hel dag' lagres som brukerens valg, uten en antatt arbeidsdag på åtte timer.
CREATE TABLE jobb (
    id INTEGER PRIMARY KEY,
    arbeidssted_id INTEGER NOT NULL REFERENCES arbeidssted(id) ON DELETE RESTRICT,
    tildelt_bruker_id INTEGER REFERENCES bruker(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN ('Oppfølging', 'Befaring', 'Reparasjon', 'Annet')),
    starttid INTEGER NOT NULL,
    varighet TEXT NOT NULL CHECK (varighet IN ('30 min', '1 time', '2 timer', '3 timer', 'Hel dag')),
    notat TEXT
) STRICT;
CREATE INDEX jobb_kalender ON jobb(tildelt_bruker_id, starttid);

CREATE TABLE avvik (
    id INTEGER PRIMARY KEY,
    arbeidssted_id INTEGER NOT NULL REFERENCES arbeidssted(id) ON DELETE RESTRICT,
    meldt_av INTEGER REFERENCES bruker(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN ('Skade', 'Mangler', 'Ikke stemmer')),
    prioritet TEXT NOT NULL DEFAULT 'Normal' CHECK (prioritet IN ('Lav', 'Normal', 'Haster')),
    notat TEXT,
    opprettet TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;

-- For prosjektets begrensede datamengde lagres bilder sammen med avviket.
-- Backend skal validere og omkode bildet uten metadata (inkl. EXIF/GPS) før lagring.
CREATE TABLE avviksbilde (
    id INTEGER PRIMARY KEY,
    avvik_id INTEGER NOT NULL REFERENCES avvik(id) ON DELETE CASCADE,
    medietype TEXT NOT NULL CHECK (medietype IN ('image/jpeg', 'image/png')),
    innhold BLOB NOT NULL CHECK (length(innhold) BETWEEN 1 AND 10485760)
) STRICT;

CREATE TABLE melding (
    id INTEGER PRIMARY KEY,
    mottaker_id INTEGER NOT NULL REFERENCES bruker(id) ON DELETE CASCADE,
    -- NULL brukes også for systemmeldinger.
    avsender_id INTEGER REFERENCES bruker(id) ON DELETE SET NULL,
    tittel TEXT NOT NULL CHECK (length(trim(tittel)) > 0),
    tekst TEXT NOT NULL,
    ferdig INTEGER NOT NULL DEFAULT 0 CHECK (ferdig IN (0, 1)),
    opprettet TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE INDEX melding_innboks ON melding(mottaker_id, ferdig, opprettet);

-- Kalender: filtrer jobb på tildelt_bruker_id og starttid fra lokal midnatt til
-- neste lokale midnatt (eksklusiv). Kart: hent distinkte arbeidssteder fra disse jobbene.
-- Backend henter bruker-ID fra innlogget sesjon og kontrollerer tilgang til hver post.
-- Personvern ved drift: fastsett formål, behandlingsgrunnlag og lagringstid per datatype.
-- Bruk jobb.starttid og opprettet-feltene til periodisk gjennomgang/sletting.
-- Sletting av konto fjerner mottatte meldinger og personkoblinger til jobb og avvik.
-- Vurder også identifiserende fritekst, bilder, adresser, logger og backup ved sletting.
-- Ikke logg adresseoppslag med brukerkobling. Dokumenter eksterne kartleverandører.
PRAGMA user_version = 1;
COMMIT;

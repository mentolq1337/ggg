ALTER TABLE bruker ADD COLUMN navn TEXT NOT NULL DEFAULT '';
ALTER TABLE bruker ADD COLUMN telefon TEXT NOT NULL DEFAULT '';
ALTER TABLE bruker ADD COLUMN epost TEXT NOT NULL DEFAULT '';
ALTER TABLE bruker ADD COLUMN rolle TEXT NOT NULL DEFAULT 'ansatt' CHECK (rolle IN ('ansatt', 'admin'));
UPDATE bruker SET navn = brukernavn;
UPDATE bruker SET rolle = 'admin' WHERE brukernavn = 'admin';

CREATE TABLE sesjon (
    id TEXT PRIMARY KEY,
    bruker_id INTEGER NOT NULL REFERENCES bruker(id) ON DELETE CASCADE,
    utlop INTEGER NOT NULL
) STRICT;

ALTER TABLE kunde ADD COLUMN telefon TEXT NOT NULL DEFAULT '';
ALTER TABLE jobb ADD COLUMN status TEXT NOT NULL DEFAULT 'Planlagt'
    CHECK (status IN ('Planlagt', 'Pågående', 'Ferdig'));
ALTER TABLE jobb ADD COLUMN tittel TEXT;
ALTER TABLE melding ADD COLUMN ulest INTEGER NOT NULL DEFAULT 1 CHECK (ulest IN (0,1));
ALTER TABLE melding ADD COLUMN kilde TEXT;
UPDATE melding SET ulest = 0 WHERE ferdig = 1;

-- SQLite krever ny tabell for å utvide CHECK. Flytt også bildene før DROP
-- slik at ON DELETE CASCADE ikke fjerner eksisterende vedlegg.
ALTER TABLE avvik RENAME TO avvik_v1;
ALTER TABLE avviksbilde RENAME TO bilde_v1;
CREATE TABLE avvik (
    id INTEGER PRIMARY KEY,
    arbeidssted_id INTEGER NOT NULL REFERENCES arbeidssted(id) ON DELETE RESTRICT,
    meldt_av INTEGER REFERENCES bruker(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN ('Skade','Mangler','Ikke stemmer','Ikke strammet','Feil montert','Ikke ferdig')),
    prioritet TEXT NOT NULL CHECK (prioritet IN ('Lav','Normal','Haster')),
    notat TEXT,
    opprettet TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ferdig INTEGER NOT NULL DEFAULT 0 CHECK (ferdig IN (0,1))
) STRICT;
CREATE TABLE avviksbilde (
    id INTEGER PRIMARY KEY,
    avvik_id INTEGER NOT NULL REFERENCES avvik(id) ON DELETE CASCADE,
    medietype TEXT NOT NULL CHECK (medietype IN ('image/jpeg','image/png')),
    innhold BLOB NOT NULL CHECK (length(innhold) BETWEEN 1 AND 10485760)
) STRICT;
INSERT INTO avvik SELECT *, 0 FROM avvik_v1;
INSERT INTO avviksbilde SELECT * FROM bilde_v1;
DROP TABLE bilde_v1;
DROP TABLE avvik_v1;
CREATE INDEX bilder ON avviksbilde(avvik_id);
CREATE INDEX avvik_bruker ON avvik(meldt_av, id);
PRAGMA user_version = 2;

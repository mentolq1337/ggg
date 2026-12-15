import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Temporal } from "@js-temporal/polyfill";
import { hashPassword, newPassword } from "./password.js";

export const zone = "Europe/Oslo";
export const today = () => Temporal.Now.plainDateISO(zone);
export const seconds = (time) => time.epochMilliseconds / 1000;

// Use only synchronous SQLite operations inside request transactions.
export function transaction(db, write) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = write();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

// The mobile picker represents one worksite. Always return the site ID,
// even when an imported customer has more than one address.
export function createSite(db, navn, adresse, telefon = "") {
  const kunde = db.prepare("INSERT INTO kunde(navn,telefon) VALUES(?,?)").run(navn, telefon);
  return db.prepare("INSERT INTO arbeidssted(kunde_id,navn,adresse) VALUES(?,?,?)")
    .run(kunde.lastInsertRowid, navn, adresse).lastInsertRowid;
}

function importJobs(db, jobs, owner) {
  const insert = db.prepare(`INSERT INTO jobb
    (id,arbeidssted_id,tildelt_bruker_id,type,starttid,varighet,status,tittel)
    VALUES(?,?,?,?,?,?,?,?)`);
  for (const job of jobs) {
    const site = createSite(db, job.kunde, job.adresse);
    const [start, end] = job.tid.split(/\s*[–-]\s*/).map(t => Temporal.PlainTime.from(t));
    const minutes = start.until(end).total("minutes");
    const duration = { 30: "30 min", 60: "1 time", 120: "2 timer", 180: "3 timer" }[minutes];
    if (!duration) throw new Error(`Ukjent varighet i oppdrag ${job.id}`);
    const time = today().toPlainDateTime(start).toZonedDateTime(zone);
    insert.run(job.id, site, owner, job.tittel.startsWith("Befaring") ? "Befaring" : "Annet",
      seconds(time), duration, job.status, job.tittel);
  }
}

const demoJobs = [
  { id: 1, tittel: "Maling - Kari Nilsen", kunde: "Kari Nilsen", adresse: "Storgata 1, Oslo", tid: "07:00 – 08:00", status: "Ferdig" },
  { id: 2, tittel: "Maleoppdrag - Ole Pedersen", kunde: "Ole Pedersen", adresse: "Kirkegata 25, Oslo", tid: "08:00 – 11:00", status: "Pågående" },
  { id: 3, tittel: "Befaring - Ole Brumm", kunde: "Ole Brumm", adresse: "Karl Johans gate 15, Oslo", tid: "12:00 – 13:00", status: "Planlagt" }
];

async function migrate(db, adminPassword) {
  const version = db.prepare("PRAGMA user_version").get().user_version;
  if (version === 2) return;
  if (version > 2) throw new Error("Databasen krever en nyere server.");
  const has = name => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
  const legacy = has("brukere");
  const legacyReports = legacy && has("avvik");
  if (!version) {
    if (legacyReports) db.exec("ALTER TABLE avvik RENAME TO gamle_avvik");
    // Run the team's standalone v1 migration inside our outer transaction.
    const sql = readFileSync(new URL("../dagen_i_felt.sql", import.meta.url), "utf8");
    db.exec(sql.replace(/^BEGIN TRANSACTION;|^COMMIT;/gm, ""));
  }
  db.exec(readFileSync(new URL("./v2.sql", import.meta.url), "utf8"));

  if (legacy) {
    const insert = db.prepare("INSERT INTO bruker(id,brukernavn,passordhash,navn,rolle) VALUES(?,?,?,?,?)");
    for (const user of db.prepare("SELECT * FROM brukere").all()) {
      insert.run(user.id, user.brukernavn, await hashPassword(user.passord), user.navn,
        user.brukernavn === "admin" ? "admin" : "ansatt");
    }
  }
  let owner = db.prepare("SELECT id FROM bruker WHERE rolle='admin'").get()?.id;
  if (!owner) {
    const hash = adminPassword ? await newPassword(adminPassword) : await hashPassword("admin");
    owner = db.prepare("INSERT INTO bruker(brukernavn,passordhash,navn,rolle) VALUES('admin',?,'Admin','admin')")
      .run(hash).lastInsertRowid;
  }
  const demo = !version && !adminPassword;
  if (legacyReports || demo) {
    const site = createSite(db, "Bygg A", "Storgata 12");
    if (legacyReports) {
      const hasAuthor = db.prepare("PRAGMA table_info(gamle_avvik)").all().some(c => c.name === "bruker_id");
      db.prepare(`INSERT INTO avvik(id,arbeidssted_id,meldt_av,type,prioritet,notat,opprettet)
        SELECT id,?,${hasAuthor ? "bruker_id" : "NULL"},type,prioritet,notat,opprettet FROM gamle_avvik`).run(site);
      db.exec("DROP TABLE gamle_avvik");
    }
  }
  if (legacy && has("oppdrag")) {
    importJobs(db, db.prepare("SELECT * FROM oppdrag").all(), owner);
    db.exec("DROP TABLE oppdrag");
  } else if (demo) {
    importJobs(db, demoJobs, owner);
  }
  if (legacy && has("meldinger")) {
    db.prepare(`INSERT INTO melding(id,mottaker_id,kilde,tittel,tekst,ulest,ferdig)
      SELECT id,?,fra,tittel,tekst,ulest,gjort FROM meldinger`).run(owner);
    db.exec("DROP TABLE meldinger");
  } else if (demo) {
    db.prepare(`INSERT INTO melding(mottaker_id,kilde,tittel,tekst)
      VALUES(?,'Sjefen','Sjekk bygg A','Sjekk badet i bygg A før klokka 14.')`).run(owner);
  }
  if (legacy) db.exec("DROP TABLE IF EXISTS sesjoner; DROP TABLE brukere");
}

export async function openDatabase(filename, adminPassword) {
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
  try {
    await migrate(db, adminPassword);
    db.exec("COMMIT");
    return db;
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }
}

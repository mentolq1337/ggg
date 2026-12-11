import express from "express";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = 3000;
const db = new DatabaseSync(path.join(__dirname, "data.db"));

app.use(express.json());
app.use(express.static(path.join(__dirname, "../Mobil")));

db.exec(`
  CREATE TABLE IF NOT EXISTS brukere (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brukernavn TEXT NOT NULL,
    passord TEXT NOT NULL,
    navn TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS avvik (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    prioritet TEXT NOT NULL,
    notat TEXT NOT NULL DEFAULT '',
    opprettet TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sesjoner (
    id TEXT PRIMARY KEY,
    bruker_id INTEGER NOT NULL,
    opprettet TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS oppdrag (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tittel TEXT NOT NULL,
    adresse TEXT NOT NULL,
    tid TEXT NOT NULL,
    status TEXT NOT NULL,
    kunde TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meldinger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fra TEXT NOT NULL,
    tittel TEXT NOT NULL,
    tekst TEXT NOT NULL,
    ulest INTEGER NOT NULL DEFAULT 1,
    gjort INTEGER NOT NULL DEFAULT 0
  );
`);

const kolonner = db.prepare("PRAGMA table_info(avvik)").all();
if (!kolonner.some((kolonne) => kolonne.name === "bruker_id")) {
  db.exec("ALTER TABLE avvik ADD COLUMN bruker_id INTEGER");
}

const finnes = db.prepare("SELECT COUNT(*) AS antall FROM brukere").get();
if (finnes.antall === 0) {
  db.prepare(
    "INSERT INTO brukere (brukernavn, passord, navn) VALUES (?, ?, ?)"
  ).run("admin", "admin", "Admin");
}

const tommeOppdrag = db.prepare("SELECT COUNT(*) AS antall FROM oppdrag").get();
if (tommeOppdrag.antall === 0) {
  const leggOppdrag = db.prepare(
    "INSERT INTO oppdrag (tittel, adresse, tid, status, kunde) VALUES (?, ?, ?, ?, ?)"
  );
  leggOppdrag.run("Maling - Kari Nilsen", "Storgata 1, Oslo", "07:00 – 08:00", "Ferdig", "Kari Nilsen");
  leggOppdrag.run("Maleoppdrag - Ole Pedersen", "Kirkegata 25, Oslo", "08:00 – 11:00", "Pågående", "Ole Pedersen");
  leggOppdrag.run("Befaring - Ole Brumm", "Karl Johansgate 15, Oslo", "12:00 – 13:00", "Planlagt", "Ole Brumm");
}

const tommeMeldinger = db.prepare("SELECT COUNT(*) AS antall FROM meldinger").get();
if (tommeMeldinger.antall === 0) {
  const leggMelding = db.prepare(
    "INSERT INTO meldinger (fra, tittel, tekst, ulest, gjort) VALUES (?, ?, ?, ?, ?)"
  );
  leggMelding.run("Sjefen", "Sjekk bygg A", "Sjekk badet i bygg A før klokka 14. Si ifra når det er gjort.", 1, 0);
  leggMelding.run("Oppgave", "Ikke strammet", "Listene i gangen er ikke strammet. Fest dem i dag.", 1, 0);
  leggMelding.run("Oppgave", "Mangler deler", "Det mangler deler på kjøkkenet i bygg A. Bestill dem før du drar.", 1, 0);
}

function lesCookie(req, navn) {
  const header = req.headers.cookie || "";
  for (const del of header.split(";")) {
    const [nokkel, ...resten] = del.trim().split("=");
    if (nokkel === navn) return decodeURIComponent(resten.join("="));
  }
  return "";
}

function settSesjon(res, token) {
  res.setHeader(
    "Set-Cookie",
    "sesjon=" + token + "; HttpOnly; SameSite=Lax; Path=/"
  );
}

function slettSesjon(res) {
  res.setHeader(
    "Set-Cookie",
    "sesjon=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"
  );
}

function krevInnlogging(req, res, next) {
  const token = lesCookie(req, "sesjon");
  const bruker = token
    ? db
        .prepare(
          `SELECT brukere.id, brukere.brukernavn, brukere.navn
           FROM sesjoner
           JOIN brukere ON brukere.id = sesjoner.bruker_id
           WHERE sesjoner.id = ?`
        )
        .get(token)
    : undefined;

  if (!bruker) {
    res.status(401).json({ ok: false });
    return;
  }

  req.bruker = bruker;
  next();
}

app.get("/api/brukere", krevInnlogging, (req, res) => {
  const rader = db.prepare("SELECT id, brukernavn, navn FROM brukere").all();
  res.json(rader);
});

app.post("/api/logg-inn", (req, res) => {
  const brukernavn = req.body?.brukernavn;
  const passord = req.body?.passord;
  const bruker = db
    .prepare(
      "SELECT id, brukernavn, navn FROM brukere WHERE brukernavn = ? AND passord = ?"
    )
    .get(brukernavn, passord);

  if (!bruker) {
    res.status(401).json({ ok: false });
    return;
  }

  const token = randomBytes(24).toString("hex");
  db.prepare(
    "INSERT INTO sesjoner (id, bruker_id, opprettet) VALUES (?, ?, ?)"
  ).run(token, bruker.id, new Date().toISOString());
  settSesjon(res, token);
  res.json({ ok: true, bruker });
});

app.post("/api/logg-ut", (req, res) => {
  const token = lesCookie(req, "sesjon");
  if (token) db.prepare("DELETE FROM sesjoner WHERE id = ?").run(token);
  slettSesjon(res);
  res.json({ ok: true });
});

app.get("/api/meg", krevInnlogging, (req, res) => {
  res.json({ ok: true, bruker: req.bruker });
});

const lovligeTyper = ["Skade", "Mangler", "Ikke strammet", "Feil montert", "Ikke ferdig"];
const lovligePrioriteter = ["Lav", "Normal", "Haster"];

app.get("/api/avvik", krevInnlogging, (req, res) => {
  const rader = db
    .prepare(
      `SELECT avvik.id, avvik.type, avvik.prioritet, avvik.notat, avvik.opprettet,
              avvik.bruker_id, brukere.navn
       FROM avvik
       LEFT JOIN brukere ON brukere.id = avvik.bruker_id
       ORDER BY avvik.id DESC`
    )
    .all();
  res.json(rader);
});

app.post("/api/avvik", krevInnlogging, (req, res) => {
  const type = String(req.body?.type || "").trim();
  const prioritet = String(req.body?.prioritet || "").trim();
  const notat = String(req.body?.notat || "").trim();

  if (!lovligeTyper.includes(type) || !lovligePrioriteter.includes(prioritet)) {
    res.status(400).json({ ok: false });
    return;
  }

  const opprettet = new Date().toISOString();
  const resultat = db
    .prepare(
      "INSERT INTO avvik (type, prioritet, notat, opprettet, bruker_id) VALUES (?, ?, ?, ?, ?)"
    )
    .run(type, prioritet, notat, opprettet, req.bruker.id);

  res.status(201).json({
    ok: true,
    avvik: {
      id: Number(resultat.lastInsertRowid),
      type,
      prioritet,
      notat,
      opprettet,
      bruker_id: req.bruker.id,
      navn: req.bruker.navn
    }
  });
});

app.get("/api/oppdrag", krevInnlogging, (req, res) => {
  const rader = db
    .prepare("SELECT id, tittel, adresse, tid, status, kunde FROM oppdrag ORDER BY id")
    .all();
  res.json(rader);
});

app.post("/api/oppdrag/:id/ferdig", krevInnlogging, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ ok: false });
    return;
  }
  const resultat = db
    .prepare("UPDATE oppdrag SET status = 'Ferdig' WHERE id = ? AND status != 'Ferdig'")
    .run(id);
  if (resultat.changes === 0) {
    res.status(404).json({ ok: false });
    return;
  }
  res.json({ ok: true });
});

app.get("/api/meldinger", krevInnlogging, (req, res) => {
  const rader = db
    .prepare("SELECT id, fra, tittel, tekst, ulest, gjort FROM meldinger ORDER BY id")
    .all()
    .map((rad) => ({
      id: rad.id,
      fra: rad.fra,
      tittel: rad.tittel,
      tekst: rad.tekst,
      ulest: rad.ulest === 1,
      gjort: rad.gjort === 1
    }));
  res.json(rader);
});

app.post("/api/meldinger/:id/lest", krevInnlogging, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ ok: false });
    return;
  }
  db.prepare("UPDATE meldinger SET ulest = 0 WHERE id = ?").run(id);
  res.json({ ok: true });
});

app.post("/api/meldinger/:id/ferdig", krevInnlogging, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ ok: false });
    return;
  }
  const resultat = db.prepare("UPDATE meldinger SET gjort = 1, ulest = 0 WHERE id = ?").run(id);
  if (resultat.changes === 0) {
    res.status(404).json({ ok: false });
    return;
  }
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log("http://localhost:" + port);
});

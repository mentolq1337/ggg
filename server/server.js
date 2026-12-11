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

app.listen(port, () => {
  console.log("http://localhost:" + port);
});

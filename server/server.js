import express from "express";
import path from "node:path";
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
`);

const finnes = db.prepare("SELECT COUNT(*) AS antall FROM brukere").get();
if (finnes.antall === 0) {
  db.prepare(
    "INSERT INTO brukere (brukernavn, passord, navn) VALUES (?, ?, ?)"
  ).run("admin", "admin", "Admin");
}

app.get("/api/brukere", (req, res) => {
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

  res.json({ ok: true, bruker });
});

const lovligeTyper = ["Skade", "Mangler", "Ikke strammet", "Feil montert", "Ikke ferdig"];
const lovligePrioriteter = ["Lav", "Normal", "Haster"];

app.get("/api/avvik", (req, res) => {
  const rader = db
    .prepare("SELECT id, type, prioritet, notat, opprettet FROM avvik ORDER BY id DESC")
    .all();
  res.json(rader);
});

app.post("/api/avvik", (req, res) => {
  const type = String(req.body?.type || "").trim();
  const prioritet = String(req.body?.prioritet || "").trim();
  const notat = String(req.body?.notat || "").trim();

  if (!lovligeTyper.includes(type) || !lovligePrioriteter.includes(prioritet)) {
    res.status(400).json({ ok: false });
    return;
  }

  const opprettet = new Date().toISOString();
  const resultat = db
    .prepare("INSERT INTO avvik (type, prioritet, notat, opprettet) VALUES (?, ?, ?, ?)")
    .run(type, prioritet, notat, opprettet);

  res.status(201).json({
    ok: true,
    avvik: {
      id: Number(resultat.lastInsertRowid),
      type,
      prioritet,
      notat,
      opprettet
    }
  });
});

app.listen(port, () => {
  console.log("http://localhost:" + port);
});

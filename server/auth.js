import { createHash, randomBytes } from "node:crypto";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { check, choice, text } from "./validation.js";
import { matches, newPassword } from "./password.js";
import { passkeys } from "./passkeys.js";

const sessionLifetime = 12 * 60 * 60 * 1000;
const digest = token => createHash("sha256").update(token).digest("hex");

export function admin(req, res, next) {
  check(req.bruker.rolle === "admin", "Kun for administrator.", 403);
  next();
}

export function accounts(api, db, origin) {
  const cookie = { httpOnly: true, sameSite: "lax", secure: origin.protocol === "https:", path: "/" };
  const limit = rateLimit({
    windowMs: 60000, limit: 30,
    message: { ok: false, feil: "For mange forsøk. Prøv igjen om litt." }
  });
  const profile = db.prepare(`SELECT id,brukernavn,navn,rolle,epost,telefon,sprak,utseende,varsler
    FROM bruker WHERE id=?`);
  function user(id) {
    const row = profile.get(id);
    return { ...row, varsler: !!row.varsler };
  }

  api.use(cookieParser());
  api.use((req, res, next) => {
    req.sessionId = digest(req.cookies.sesjon || "");
    next();
  });

  function login(req, res, id) {
    const token = randomBytes(32).toString("hex");
    db.prepare("DELETE FROM sesjon WHERE utlop<=? OR id=?").run(Date.now(), req.sessionId);
    db.prepare("INSERT INTO sesjon VALUES (?,?,?)").run(digest(token), id, Date.now() + sessionLifetime);
    res.cookie("sesjon", token, { ...cookie, maxAge: sessionLifetime });
    res.json({ ok: true, bruker: user(id) });
  }

  api.post("/logg-inn", limit, async (req, res) => {
    const name = text(req.body?.brukernavn, 64);
    const row = db.prepare("SELECT id,passordhash FROM bruker WHERE brukernavn=?").get(name);
    check(await matches(req.body.passord, row?.passordhash), "Feil brukernavn eller passord.", 401);
    login(req, res, row.id);
  });
  api.post("/logg-ut", (req, res) => {
    db.prepare("DELETE FROM sesjon WHERE id=?").run(req.sessionId);
    res.clearCookie("sesjon", cookie).json({ ok: true });
  });
  function requireUser(req, res, next) {
    const session = db.prepare("SELECT bruker_id FROM sesjon WHERE id=? AND utlop>?")
      .get(req.sessionId, Date.now());
    check(session, "Logg inn på nytt.", 401);
    req.bruker = user(session.bruker_id);
    next();
  }
  api.use("/passnokkel", limit, passkeys(db, origin, cookie, login, requireUser));
  api.use(requireUser);
  api.get("/meg", (req, res) => res.json({ ok: true, bruker: req.bruker }));

  api.patch("/meg", (req, res) => {
    const b = req.body;
    check(b && Object.keys(b).length && Object.keys(b).every(key =>
      ["navn", "telefon", "epost", "sprak", "utseende", "varsler"].includes(key)));
    const next = { ...req.bruker, ...b };
    const email = text(next.epost, 254, true);
    check(!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Ugyldig e-postadresse.");
    check(typeof next.varsler === "boolean");
    db.prepare(`UPDATE bruker SET navn=?,epost=?,telefon=?,sprak=?,utseende=?,varsler=? WHERE id=?`)
      .run(text(next.navn), email, text(next.telefon, 32, true),
        choice(next.sprak, ["no", "en", "pl", "es"]), choice(next.utseende, ["system", "lys", "mork"]),
        Number(next.varsler), req.bruker.id);
    res.json({ ok: true, bruker: user(req.bruker.id) });
  });
  api.post("/passord", limit, async (req, res) => {
    const { id } = req.bruker;
    const { passordhash } = db.prepare("SELECT passordhash FROM bruker WHERE id=?").get(id);
    check(await matches(req.body?.passord, passordhash), "Feil nåværende passord.");
    const hash = await newPassword(req.body.nytt);
    const result = db.prepare("UPDATE bruker SET passordhash=? WHERE id=? AND passordhash=?")
      .run(hash, id, passordhash);
    check(result.changes, "Prøv igjen.", 409);
    db.prepare("DELETE FROM sesjon WHERE bruker_id=? AND id<>?").run(id, req.sessionId);
    res.json({ ok: true });
  });
  api.get("/brukere", admin, (req, res) => {
    res.json(db.prepare("SELECT id,brukernavn,navn,rolle FROM bruker ORDER BY navn").all());
  });
  api.post("/brukere", admin, async (req, res) => {
    const name = text(req.body?.brukernavn, 64);
    const display = text(req.body.navn);
    const hash = await newPassword(req.body.passord);
    const row = db.prepare(`INSERT INTO bruker(brukernavn,navn,passordhash) VALUES(?,?,?)
      ON CONFLICT(brukernavn) DO NOTHING RETURNING id,brukernavn,navn,rolle`).get(name, display, hash);
    check(row, "Brukernavnet er i bruk.", 409);
    res.status(201).json(row);
  });
}

import { Temporal } from "@js-temporal/polyfill";
import { admin } from "./auth.js";
import { createSite, seconds, today, transaction, zone } from "./database.js";
import { ApiError, check, choice, found, id, text } from "./validation.js";

const sites = `SELECT a.id,a.navn,coalesce(a.adresse,'') AS adresse,k.telefon
  FROM arbeidssted a JOIN kunde k ON k.id=a.kunde_id`;
const jobs = `SELECT j.id,j.tildelt_bruker_id AS bruker_id,a.id AS kunde_id,a.navn AS kunde,
  coalesce(a.adresse,'') AS adresse,k.telefon,j.type,j.starttid,j.varighet,j.status,
  coalesce(j.tittel,j.type || ' - ' || a.navn) AS tittel,coalesce(j.notat,'') AS notat
  FROM jobb j JOIN arbeidssted a ON a.id=j.arbeidssted_id JOIN kunde k ON k.id=a.kunde_id`;
const durations = { "30 min": 30, "1 time": 60, "2 timer": 120, "3 timer": 180, "Hel dag": null };

function date(value) {
  check(typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value), "Ugyldig dato.");
  try {
    return Temporal.PlainDate.from(value);
  } catch {
    throw new ApiError(400, "Ugyldig dato.");
  }
}

function startTime(day, time) {
  check(typeof time === "string" && /^\d\d:\d\d$/.test(time), "Ugyldig klokkeslett.");
  try {
    return seconds(day.toPlainDateTime(time).toZonedDateTime(zone, { disambiguation: "reject" }));
  } catch {
    throw new ApiError(400, "Velg et gyldig klokkeslett i norsk tid.");
  }
}

function formatJob(row) {
  const start = Temporal.Instant.fromEpochMilliseconds(row.starttid * 1000).toZonedDateTimeISO(zone);
  const minutes = durations[row.varighet];
  const clock = t => t.toPlainTime().toString({ smallestUnit: "minute" });
  const tid = minutes ? `${clock(start)} – ${clock(start.add({ minutes }))}` : "Hel dag";
  return { ...row, dato: start.toPlainDate().toString(), tid };
}

export function notify(db, recipient, title, body, sender = null) {
  return db.prepare(`INSERT INTO melding(mottaker_id,avsender_id,tittel,tekst) VALUES(?,?,?,?)
    RETURNING id`).get(recipient, sender, title, body);
}

export function work(api, db) {
  api.get("/kunder", (req, res) => {
    res.json(db.prepare(`${sites} ORDER BY a.navn`).all());
  });
  api.post("/kunder", (req, res) => {
    const name = text(req.body?.navn);
    const address = text(req.body.adresse, 250, true);
    const phone = text(req.body.telefon, 32, true);
    check(!phone || /^\+?[\d ()-]{3,31}$/.test(phone), "Ugyldig telefonnummer.");
    const site = transaction(db, () => createSite(db, name, address, phone));
    res.status(201).json(db.prepare(`${sites} WHERE a.id=?`).get(site));
  });

  api.get("/oppdrag", (req, res) => {
    const day = req.query.dato === undefined ? today() : date(req.query.dato);
    const worker = req.query.bruker_id === undefined ? req.bruker.id : id(req.query.bruker_id);
    check(worker === req.bruker.id || req.bruker.rolle === "admin", "Kun dine egne oppdrag.", 403);
    const from = seconds(day.toZonedDateTime(zone));
    const to = seconds(day.add({ days: 1 }).toZonedDateTime(zone));
    const rows = db.prepare(`${jobs} WHERE j.tildelt_bruker_id=? AND j.starttid>=? AND j.starttid<?
      ORDER BY j.starttid,j.id`).all(worker, from, to);
    res.json(rows.map(formatJob));
  });
  api.post("/oppdrag", (req, res) => {
    const b = req.body ?? {};
    const site = id(b.kunde_id);
    const worker = b.bruker_id == null ? req.bruker.id : id(b.bruker_id);
    check(worker === req.bruker.id || req.bruker.rolle === "admin", "Kan ikke tildele andre jobb.", 403);
    found(db.prepare("SELECT id FROM bruker WHERE id=?").get(worker));
    found(db.prepare("SELECT id FROM arbeidssted WHERE id=?").get(site));
    const type = choice(b.type, ["Oppfølging", "Befaring", "Reparasjon", "Annet"]);
    const duration = choice(b.varighet, Object.keys(durations));
    const day = date(b.dato);
    check(Temporal.PlainDate.compare(day, today()) >= 0, "Datoen har passert.");
    const start = startTime(day, duration === "Hel dag" ? "00:00" : b.tid);
    const note = text(b.notat, 2000, true);
    const job = transaction(db, () => {
      const result = db.prepare(`INSERT INTO jobb(arbeidssted_id,tildelt_bruker_id,type,starttid,varighet,notat)
        VALUES (?,?,?,?,?,?)`).run(site, worker, type, start, duration, note);
      const row = formatJob(db.prepare(`${jobs} WHERE j.id=?`).get(result.lastInsertRowid));
      if (worker !== req.bruker.id) {
        notify(db, worker, "Nytt oppdrag", `${row.tittel} · ${row.dato} · ${row.tid}`, req.bruker.id);
      }
      return row;
    });
    res.status(201).json(job);
  });
  api.post("/oppdrag/:id/ferdig", (req, res) => {
    found(db.prepare("UPDATE jobb SET status='Ferdig' WHERE id=? AND tildelt_bruker_id=? RETURNING id")
      .get(id(req.params.id), req.bruker.id));
    res.json({ ok: true });
  });

  api.get("/meldinger", (req, res) => {
    const rows = db.prepare(`SELECT m.id,coalesce(b.navn,m.kilde,'Byggflyt') AS fra,
      m.tittel,m.tekst,m.ulest,m.ferdig AS gjort,m.opprettet
      FROM melding m LEFT JOIN bruker b ON b.id=m.avsender_id WHERE mottaker_id=? ORDER BY m.id DESC`)
      .all(req.bruker.id);
    res.json(rows.map(row => ({ ...row, ulest: !!row.ulest, gjort: !!row.gjort })));
  });
  api.post("/meldinger", admin, (req, res) => {
    const recipient = id(req.body?.mottaker_id);
    found(db.prepare("SELECT id FROM bruker WHERE id=?").get(recipient));
    res.status(201).json(notify(db, recipient, text(req.body.tittel, 150), text(req.body.tekst, 4000), req.bruker.id));
  });
  for (const action of ["lest", "ferdig"]) {
    api.post(`/meldinger/:id/${action}`, (req, res) => {
      found(db.prepare(`UPDATE melding SET ulest=0,ferdig=max(ferdig,?)
        WHERE id=? AND mottaker_id=? RETURNING id`)
        .get(Number(action === "ferdig"), id(req.params.id), req.bruker.id));
      res.json({ ok: true });
    });
  }
}

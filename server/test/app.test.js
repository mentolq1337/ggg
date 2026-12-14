import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";
import { createApp } from "../server.js";
import { openDatabase, today } from "../database.js";

const demo = { brukernavn: "admin", passord: "admin" };
const employee = { brukernavn: "ola", navn: "Ola", passord: "test-ansatt" };

function databasePath(t) {
  const dir = mkdtempSync(join(tmpdir(), "byggflyt-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "test.db");
}

async function setup(t, filename = ":memory:") {
  const db = await openDatabase(filename);
  const server = createApp(db, new URL("http://localhost:3000")).listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  function client() {
    let cookie = "";
    return async (path, body, status = 200, method = body === undefined ? "GET" : "POST") => {
      const headers = { cookie };
      if (body !== undefined && !(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(body);
      }
      const res = await fetch(`${base}/api${path}`, { method, body, headers });
      assert.equal(res.status, status, `${method} ${path} returned ${res.status}, expected ${status}`);
      const session = res.headers.getSetCookie().find(v => v.startsWith("sesjon="));
      if (session) cookie = session.split(";")[0];
      if (res.headers.get("content-type").startsWith("image/")) return Buffer.from(await res.arrayBuffer());
      return res.json();
    };
  }
  const admin = client();
  await admin("/logg-inn", demo);
  return { db, client, admin, base };
}

test("loopback login accepts 127.0.0.1 Origin when APP_ORIGIN is localhost", async t => {
  const { base } = await setup(t);
  const origin = base; // http://127.0.0.1:<port>
  const res = await fetch(`${base}/api/logg-inn`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(demo)
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
});

test("original mobile inbox links and fixed-site incident form work unchanged", async t => {
  const { base, admin } = await setup(t);
  for (const ext of ["html", "css"]) {
    const res = await fetch(`${base}/innboks.${ext}`);
    assert.equal(res.status, 200);
    assert.equal(res.url, `${base}/inboks.${ext}`);
    await res.text();
  }
  const form = { type: "Skade", prioritet: "Normal", notat: "Test" };
  const { avvik } = await admin("/avvik", form, 201);
  assert.equal(avvik.kunde, "Bygg A");
  assert.equal(avvik.adresse, "Boligområdet Wola – trinn II");
  assert.equal((await admin("/avvik", form, 201)).avvik.kunde_id, avvik.kunde_id);
  await admin("/avvik", { ...form, kunde_id: null }, 400);
});

test("migrate the original server including historical reports, jobs and inbox exactly once", async t => {
  const filename = databasePath(t);
  const old = new DatabaseSync(filename);
  old.exec(`
    CREATE TABLE brukere(id INTEGER PRIMARY KEY,brukernavn TEXT,passord TEXT,navn TEXT);
    INSERT INTO brukere VALUES(7,'admin','admin','Boss');
    CREATE TABLE sesjoner(id TEXT PRIMARY KEY,bruker_id INTEGER,opprettet TEXT);
    CREATE TABLE avvik(id INTEGER PRIMARY KEY,type TEXT,prioritet TEXT,notat TEXT,opprettet TEXT,bruker_id INTEGER);
    INSERT INTO avvik VALUES(42,'Ikke strammet','Lav','old','2026-02-01',7);
    CREATE TABLE oppdrag(id INTEGER PRIMARY KEY,kunde TEXT,adresse TEXT,tid TEXT,status TEXT,tittel TEXT);
    INSERT INTO oppdrag VALUES(2,'Ole','Oslo','08:00 – 11:00','Ferdig','Maleoppdrag');
    CREATE TABLE meldinger(id INTEGER PRIMARY KEY,fra TEXT,tittel TEXT,tekst TEXT,ulest INTEGER,gjort INTEGER);
    INSERT INTO meldinger VALUES(4,'Sjefen','Test','text',0,1);
  `);
  old.close();
  const first = await openDatabase(filename);
  assert.match(first.prepare("SELECT passordhash FROM bruker").get().passordhash, /^scrypt:/);
  assert.deepEqual(first.prepare("PRAGMA foreign_key_check").all(), []);
  first.close();
  const { admin } = await setup(t, filename);
  assert.equal((await admin("/meg")).bruker.id, 7);
  const [report] = await admin("/avvik");
  assert.equal(report.id, 42);
  assert.equal(report.navn, "Boss");
  assert.equal(report.notat, "old");
  const jobs = await admin("/oppdrag");
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].tid, "08:00 – 11:00");
  assert.equal(jobs[0].status, "Ferdig");
  assert.equal((await admin("/meldinger"))[0].gjort, true);
});

test("an unsupported legacy record rolls back the whole upgrade", async t => {
  const filename = databasePath(t);
  const old = new DatabaseSync(filename);
  old.exec(`
    CREATE TABLE brukere(id INTEGER PRIMARY KEY,brukernavn TEXT,passord TEXT,navn TEXT);
    INSERT INTO brukere VALUES(1,'admin','admin','Admin');
    CREATE TABLE avvik(id INTEGER PRIMARY KEY,type TEXT,prioritet TEXT,notat TEXT,opprettet TEXT);
    INSERT INTO avvik VALUES(1,'Custom','Lav','keep me','2026-02-01');
  `);
  old.close();
  await assert.rejects(openDatabase(filename), /CHECK constraint/);
  const restored = new DatabaseSync(filename);
  assert.equal(restored.prepare("PRAGMA user_version").get().user_version, 0);
  assert.equal(restored.prepare("SELECT notat FROM avvik").get().notat, "keep me");
  assert.equal(restored.prepare("SELECT navn FROM brukere").get().navn, "Admin");
  restored.close();
});

test("an explicit initial password creates a clean database and is not reapplied on restart", async t => {
  const filename = databasePath(t);
  const db = await openDatabase(filename, "local-fixture");
  const first = db.prepare("SELECT passordhash FROM bruker").get().passordhash;
  assert.equal(db.prepare("SELECT count(*) n FROM jobb").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM melding").get().n, 0);
  db.close();
  const reopened = await openDatabase(filename, "different-fixture");
  assert.equal(reopened.prepare("SELECT passordhash FROM bruker").get().passordhash, first);
  reopened.close();
});

test("v1 team schema retains old categories, attachments and links", async t => {
  const filename = databasePath(t);
  const old = new DatabaseSync(filename);
  old.exec(readFileSync(new URL("../../dagen_i_felt.sql", import.meta.url), "utf8"));
  old.exec(`
    INSERT INTO kunde VALUES(1,'Bygg');
    INSERT INTO arbeidssted VALUES(3,1,'Bygg B','Oslo',NULL);
    INSERT INTO avvik(arbeidssted_id,type) VALUES(3,'Ikke stemmer');
    INSERT INTO avviksbilde VALUES(1,1,'image/png',x'010203');
  `);
  old.close();
  const { admin } = await setup(t, filename);
  assert.equal((await admin("/avvik"))[0].kunde, "Bygg B");
  assert.deepEqual(await admin("/avvik/1/bilde"), Buffer.from([1, 2, 3]));
});

test("accounts, profile, password change, session expiry and logout", async t => {
  const { client, admin, db } = await setup(t);
  const second = client();
  await second("/meg", undefined, 401);
  await second("/logg-inn", { ...demo, passord: "wrong" }, 401);
  await second("/logg-inn", demo);
  await admin("/meg", { navn: "Ada", sprak: "pl", varsler: false, utseende: "mork" }, 200, "PATCH");
  const { bruker } = await second("/meg");
  assert.equal(bruker.navn, "Ada");
  assert.equal(bruker.varsler, false);
  assert.equal(bruker.sprak, "pl");
  assert.equal(bruker.passordhash, undefined);
  await admin("/meg", { rolle: "admin" }, 400, "PATCH");
  await admin("/passord", { passord: "admin", nytt: "changed-demo-password" });
  await second("/meg", undefined, 401);
  await admin("/logg-ut", {});
  await admin("/meg", undefined, 401);
  await admin("/logg-inn", { ...demo, passord: "changed-demo-password" });
  db.exec("UPDATE sesjon SET utlop=0");
  await admin("/meg", undefined, 401);
  await admin("/passnokkel/registrer/start", {}, 401);
  const options = await admin("/passnokkel/logg-inn/start", {});
  assert.equal(options.rpId, "localhost");
  assert.equal(options.userVerification, "required");
});

test("booking, day selection, assignment, notification and completion stay in sync", async t => {
  const { admin, client } = await setup(t);
  const worker = client();
  await worker("/oppdrag", undefined, 401);
  const ola = await admin("/brukere", { ...employee, rolle: "admin" }, 201);
  assert.equal(ola.rolle, "ansatt");
  await admin("/brukere", employee, 409);
  await worker("/logg-inn", employee);
  await worker("/brukere", undefined, 403);
  const site = await admin("/kunder", { navn: "ABC", adresse: "Testveien 2", telefon: "+4712345678" }, 201);
  assert.ok((await worker("/kunder")).some(row => row.id === site.id));
  const dato = today().add({ days: 1 }).toString();
  const booking = { kunde_id: site.id, bruker_id: ola.id, type: "Befaring", dato, tid: "23:45", varighet: "30 min" };
  await admin("/oppdrag", { ...booking, dato: "2027-02-30" }, 400);
  await admin("/oppdrag", { ...booking, tid: "25:00" }, 400);
  await worker("/oppdrag", { ...booking, bruker_id: 1 }, 403);
  const job = await admin("/oppdrag", booking, 201);
  assert.equal(job.tid, "23:45 – 00:15");
  assert.equal(job.adresse, site.adresse);
  const day = `/oppdrag?dato=${dato}`;
  assert.deepEqual(await worker("/oppdrag"), []);
  assert.deepEqual(await admin(day), []);
  assert.deepEqual(await worker(day), [job]);
  assert.deepEqual(await admin(`${day}&bruker_id=${ola.id}`), [job]);
  await worker(`${day}&bruker_id=1`, undefined, 403);
  await admin(`/oppdrag/${job.id}/ferdig`, {}, 404);
  await worker(`/oppdrag/${job.id}/ferdig`, {});
  assert.equal((await worker(day))[0].status, "Ferdig");
  assert.equal((await worker("/meldinger"))[0].tittel, "Nytt oppdrag");
  const msg = { mottaker_id: ola.id, tittel: "Husk", tekst: "Ring i morgen" };
  await worker("/meldinger", msg, 403);
  const { id } = await admin("/meldinger", msg, 201);
  await admin(`/meldinger/${id}/lest`, {}, 404);
  await worker(`/meldinger/${id}/lest`, {});
  assert.equal((await worker("/meldinger"))[0].ulest, false);
  await worker(`/meldinger/${id}/ferdig`, {});
  assert.equal((await worker("/meldinger"))[0].gjort, true);
});

test("job times respect Oslo DST and all-day bookings", async t => {
  const { admin } = await setup(t);
  const [{ id }] = await admin("/kunder");
  const base = { kunde_id: id, type: "Oppfølging", tid: "02:30", varighet: "1 time" };
  for (const dato of ["2030-03-31", "2030-10-27"]) {
    await admin("/oppdrag", { ...base, dato }, 400);
    const job = await admin("/oppdrag", { ...base, dato, varighet: "Hel dag" }, 201);
    assert.equal(job.tid, "Hel dag");
    assert.deepEqual(await admin(`/oppdrag?dato=${dato}`), [job]);
  }
});

test("photos are decoded, stripped of metadata and restricted to reporter and admin", async t => {
  const { admin, client } = await setup(t);
  const worker = client(), other = client();
  const ola = await admin("/brukere", employee, 201);
  const colleague = { ...employee, brukernavn: "eva", navn: "Eva" };
  await admin("/brukere", colleague, 201);
  await worker("/logg-inn", employee);
  await other("/logg-inn", colleague);
  const [{ id }] = await worker("/kunder");
  const form = new FormData();
  form.set("type", "Feil montert");
  form.set("prioritet", "Haster");
  form.set("kunde_id", id);
  form.set("bruker_id", "1");
  form.set("bilde", new Blob(["no image"], { type: "image/png" }), "photo.png");
  await worker("/avvik", form, 400);
  assert.deepEqual(await worker("/avvik"), []);
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: "red" } })
    .withMetadata().png().toBuffer();
  form.set("bilde", new Blob([png], { type: "image/png" }), "photo.png");
  const { avvik } = await worker("/avvik", form, 201);
  assert.equal(avvik.bruker_id, ola.id);
  assert.deepEqual(await other("/avvik"), []);
  const path = `/avvik/${avvik.id}`;
  await other(`${path}/bilde`, undefined, 404);
  const metadata = await sharp(await admin(`${path}/bilde`)).metadata();
  assert.equal(metadata.format, "jpeg");
  assert.equal(metadata.exif, undefined);
  assert.equal((await admin("/avvik"))[0].har_bilde, true);
  await worker(`${path}/ferdig`, {}, 403);
  await admin(`${path}/ferdig`, {});
  assert.equal((await worker("/avvik"))[0].ferdig, true);
  assert.equal((await worker("/meldinger"))[0].tittel, "Avvik lukket");
});

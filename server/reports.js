import multer from "multer";
import sharp from "sharp";
import { admin } from "./auth.js";
import { createSite, transaction } from "./database.js";
import { ApiError, check, choice, found, id, text } from "./validation.js";
import { notify } from "./work.js";

const maxBytes = 10 * 1024 * 1024;
const upload = multer({ limits: { fileSize: maxBytes + 1, files: 1, fields: 5, fieldSize: 10000 } });
const types = ["Skade", "Mangler", "Ikke strammet", "Feil montert", "Ikke ferdig"];
const reports = `SELECT a.id,a.arbeidssted_id AS kunde_id,s.navn AS kunde,s.adresse,
  a.type,a.prioritet,a.notat,a.meldt_av AS bruker_id,b.navn,a.opprettet,a.ferdig,
  EXISTS(SELECT 1 FROM avviksbilde WHERE avvik_id=a.id) AS har_bilde
  FROM avvik a JOIN arbeidssted s ON a.arbeidssted_id=s.id LEFT JOIN bruker b ON b.id=a.meldt_av`;

function format(row) {
  return { ...row, har_bilde: !!row.har_bilde, ferdig: !!row.ferdig };
}

// The original avvik.html shows one fixed site and posts no kunde_id.
function originalSite(db) {
  const name = "Bygg A";
  const address = "Boligområdet Wola – trinn II";
  const site = db.prepare("SELECT id FROM arbeidssted WHERE navn=? AND adresse=?").get(name, address);
  return site?.id ?? createSite(db, name, address);
}

async function photo(file) {
  check(file.size <= maxBytes, "Bildet er for stort (maks 10 MB).", 413);
  try {
    const image = sharp(file.buffer, { limitInputPixels: 50_000_000 });
    const { format, pages } = await image.metadata();
    if (!["jpeg", "png"].includes(format) || file.mimetype !== `image/${format}` || pages > 1) {
      throw new Error();
    }
    // Apply orientation before stripping EXIF and GPS metadata.
    return await image.rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "white" }).jpeg({ quality: 85 }).toBuffer();
  } catch {
    throw new ApiError(400, "Velg et gyldig JPEG- eller PNG-bilde.");
  }
}

export function incidents(api, db) {
  api.get("/avvik", (req, res) => {
    const rows = db.prepare(`${reports} WHERE ?='admin' OR a.meldt_av=? ORDER BY a.id DESC`)
      .all(req.bruker.rolle, req.bruker.id);
    res.json(rows.map(format));
  });
  api.get("/avvik/:id/bilde", (req, res) => {
    const photo = found(db.prepare(`SELECT b.medietype,b.innhold FROM avviksbilde b
      JOIN avvik a ON b.avvik_id=a.id WHERE a.id=? AND (?='admin' OR a.meldt_av=?)`)
      .get(id(req.params.id), req.bruker.rolle, req.bruker.id));
    res.type(photo.medietype).send(Buffer.from(photo.innhold));
  });
  api.post("/avvik", upload.single("bilde"), async (req, res) => {
    const b = req.body ?? {};
    const type = choice(b.type, types);
    const priority = choice(b.prioritet, ["Lav", "Normal", "Haster"]);
    const note = text(b.notat, 2000, true);
    const originalForm = req.is("application/json") && !Object.hasOwn(b, "kunde_id");
    const site = originalForm ? null : id(b.kunde_id);
    if (site !== null) found(db.prepare("SELECT id FROM arbeidssted WHERE id=?").get(site));
    check(!("bilde" in b), "Bildet må sendes som fil.");
    const image = req.file && await photo(req.file);
    const avvik = transaction(db, () => {
      const result = db.prepare(`INSERT INTO avvik(arbeidssted_id,meldt_av,type,prioritet,notat,opprettet)
        VALUES(?,?,?,?,?,?)`).run(site ?? originalSite(db), req.bruker.id, type, priority, note, new Date().toISOString());
      const reportId = result.lastInsertRowid;
      if (image) {
        db.prepare("INSERT INTO avviksbilde(avvik_id,medietype,innhold) VALUES(?,'image/jpeg',?)")
          .run(reportId, image);
      }
      const row = db.prepare(`${reports} WHERE a.id=?`).get(reportId);
      for (const boss of db.prepare("SELECT id FROM bruker WHERE rolle='admin' AND id<>?").all(req.bruker.id)) {
        notify(db, boss.id, `Nytt avvik: ${type}`, `${row.kunde} · ${priority} · #${reportId}`, req.bruker.id);
      }
      return format(row);
    });
    res.status(201).json({ ok: true, avvik });
  });
  api.post("/avvik/:id/ferdig", admin, (req, res) => {
    transaction(db, () => {
      const row = found(db.prepare("SELECT id,ferdig,meldt_av,type FROM avvik WHERE id=?").get(id(req.params.id)));
      if (row.ferdig) return;
      db.prepare("UPDATE avvik SET ferdig=1 WHERE id=?").run(row.id);
      if (row.meldt_av && row.meldt_av !== req.bruker.id) {
        notify(db, row.meldt_av, "Avvik lukket", `#${row.id} · ${row.type}`, req.bruker.id);
      }
    });
    res.json({ ok: true });
  });
}

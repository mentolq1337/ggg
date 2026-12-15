import path from "node:path";
import express from "express";
import multer from "multer";
import { accounts } from "./auth.js";
import { openDatabase } from "./database.js";
import { matches } from "./password.js";
import { incidents } from "./reports.js";
import { ApiError } from "./validation.js";
import { work } from "./work.js";

const loopback = new Set(["localhost", "127.0.0.1", "::1"]);

// Browsers treat localhost and 127.0.0.1 as different origins.
function sameLocalOrigin(allowed, incoming) {
  if (incoming === allowed.origin) return true;
  try {
    const other = new URL(incoming);
    // Local demos mix localhost/127.0.0.1 and ephemeral test ports.
    return allowed.protocol === other.protocol
      && loopback.has(allowed.hostname)
      && loopback.has(other.hostname);
  } catch {
    return false;
  }
}

export function createApp(db, origin) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "same-origin"
    });
    next();
  });
  app.get("/webauthn.js", (req, res) => {
    res.sendFile(path.join(import.meta.dirname, "node_modules/@simplewebauthn/browser/dist/bundle/index.umd.min.js"));
  });
  app.use(express.static(path.join(import.meta.dirname, "../Mobil")));
  // Original inbox markup uses both spellings.
  app.get("/innboks.html", (req, res) => res.redirect("/inboks.html"));
  app.get("/innboks.css", (req, res) => res.redirect("/inboks.css"));
  const api = express.Router();
  app.use("/api", api);
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.headers.origin && !sameLocalOrigin(origin, req.headers.origin)) {
      throw new ApiError(403, "Åpne appen fra riktig adresse.");
    }
    next();
  });
  api.use(express.json({ limit: "64kb" }));
  accounts(api, db, origin);
  work(api, db);
  incidents(api, db);
  api.use((req, res) => res.status(404).json({ ok: false, feil: "Ukjent API-adresse." }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof multer.MulterError) {
      const large = error.code === "LIMIT_FILE_SIZE";
      error = new ApiError(large ? 413 : 400, large ? "Maks 10 MB." : "Ugyldig vedlegg.");
    }
    if (error instanceof ApiError) {
      return res.status(error.status).json({ ok: false, feil: error.message });
    }
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ ok: false, feil: "Ugyldig forespørsel." });
    }
    console.error(req.method, req.route?.path, error.code || error.name);
    res.status(500).json({ ok: false, feil: "Serverfeil. Prøv igjen." });
  });
  return app;
}

if (import.meta.main) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "127.0.0.1";
  const origin = new URL(process.env.APP_ORIGIN || `http://localhost:${port}`);
  const local = ["localhost", "127.0.0.1", "::1"].includes(host) && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (!local && origin.protocol !== "https:") throw new Error("Oppgi APP_ORIGIN med HTTPS.");
  const filename = process.env.DB_PATH || path.join(import.meta.dirname, "data.db");
  const db = await openDatabase(filename, process.env.ADMIN_PASSWORD);
  const admin = db.prepare("SELECT passordhash FROM bruker WHERE brukernavn='admin'").get();
  if (!local && await matches("admin", admin?.passordhash)) {
    throw new Error("Bytt demopassord lokalt før deling.");
  }
  createApp(db, origin).listen(port, host, () => console.log(origin.origin));
}

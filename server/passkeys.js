import { Router } from "express";
import { randomBytes } from "node:crypto";
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse
} from "@simplewebauthn/server";
import { check, text } from "./validation.js";

const failure = "Kunne ikke bekrefte passnøkkelen. Prøv igjen.";

export function passkeys(db, origin, cookie, login, requireUser) {
  const router = Router();
  const rpID = origin.hostname;
  const pending = new Map();
  const lifetime = 120000;

  function issue(req, res, options) {
    for (const [id, entry] of pending) {
      if (entry.expires <= Date.now()) pending.delete(id);
    }
    const id = randomBytes(24).toString("hex");
    pending.set(id, {
      challenge: options.challenge, session: req.bruker ? req.sessionId : null,
      expires: Date.now() + lifetime
    });
    res.cookie("utfordring", id, { ...cookie, maxAge: lifetime }).json(options);
  }

  function consume(req, res) {
    const id = req.cookies.utfordring;
    const entry = pending.get(id);
    pending.delete(id);
    res.clearCookie("utfordring", cookie);
    check(entry && entry.expires > Date.now() && entry.session === (req.bruker ? req.sessionId : null), failure);
    return {
      response: req.body, expectedChallenge: entry.challenge,
      expectedOrigin: origin.origin, expectedRPID: rpID, requireUserVerification: true
    };
  }

  router.post("/logg-inn/start", async (req, res) => {
    issue(req, res, await generateAuthenticationOptions({ rpID, userVerification: "required" }));
  });
  router.post("/logg-inn", async (req, res) => {
    const options = consume(req, res);
    const id = text(req.body?.id, 2048);
    const key = db.prepare("SELECT * FROM passnokkel WHERE credential_id=?").get(Buffer.from(id, "base64url"));
    check(key, failure, 401);
    const result = await verifyAuthenticationResponse({
      ...options, credential: { id, publicKey: key.offentlig_nokkel, counter: key.signaturteller }
    }).catch(() => null);
    check(result?.verified, failure, 401);
    const updated = db.prepare(`UPDATE passnokkel SET signaturteller=?
      WHERE credential_id=? AND signaturteller=?`)
      .run(result.authenticationInfo.newCounter, key.credential_id, key.signaturteller);
    check(updated.changes, failure, 401);
    login(req, res, key.bruker_id);
  });

  router.use(requireUser);
  router.post("/registrer/start", async (req, res) => {
    const { id, brukernavn, navn } = req.bruker;
    const keys = db.prepare("SELECT credential_id FROM passnokkel WHERE bruker_id=?").all(id);
    issue(req, res, await generateRegistrationOptions({
      rpID, rpName: "Byggflyt", userName: brukernavn, userDisplayName: navn,
      userID: Buffer.from(String(id)),
      excludeCredentials: keys.map(k => ({ id: Buffer.from(k.credential_id).toString("base64url") })),
      authenticatorSelection: { residentKey: "required", userVerification: "required" }
    }));
  });
  router.post("/registrer", async (req, res) => {
    const result = await verifyRegistrationResponse(consume(req, res)).catch(() => null);
    check(result?.verified, failure);
    const { id, publicKey, counter } = result.registrationInfo.credential;
    const added = db.prepare("INSERT INTO passnokkel VALUES(?,?,?,?) ON CONFLICT DO NOTHING")
      .run(Buffer.from(id, "base64url"), req.bruker.id, publicKey, counter);
    check(added.changes, "Passnøkkelen er allerede registrert.", 409);
    res.status(201).json({ ok: true });
  });
  return router;
}

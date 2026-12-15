# Byggflyt – Dagen i felt

Mobilnettside og API på samme adresse, med Express og SQLite. Bruk Node.js
22.20 eller nyere (Node 22 LTS eller 24 LTS). Ingen separat databaseserver
eller Live Server er nødvendig.

## Lokal start

```sh
cd server
npm ci
npm test
npm start
```

Åpne **http://localhost:3000**. Hvis en annen server allerede bruker porten,
kjør `PORT=3001 npm start` og åpne `http://localhost:3001` i stedet.
`ExperimentalWarning` for `node:sqlite` på Node 22 er forventet.

En ny lokal demodatabase får `admin` / `admin`, noen oppdrag på første
oppstartsdag og en melding. **Ikke del demokontoen offentlig.** Det er
også mulig å sette `ADMIN_PASSWORD` (10–128 tegn) via miljøet før første
oppstart for å opprette en tom database uten demodata. Variabelen endrer
ikke et eksisterende passord.

## Mobilklienten

`Mobil` er uendret fra `4970c13`. Innlogging, utlogging, dagens oppdrag,
meldingsstatus og innsending av avvik bruker API-et. Avviksskjemaet sender
bare type, prioritet og notat for «Bygg A – Boligområdet Wola – trinn II».
Å velge et bilde i dette skjemaet laster ikke opp filen.

Kart og booking er demonstrasjoner, og profilinnstillinger lagres i
nettleseren. API-et har i tillegg støtte for passnøkler, profilendringer,
brukeradministrasjon, booking, tildeling, sending av meldinger, bilder og
avvikshistorikk. Disse funksjonene har ikke kontroller i den opprinnelige
mobilklienten. Bruk `npm test` for å teste API-et.

## Data og oppgradering

`server/data.db` opprettes automatisk. Ikke kjør SQL-filene manuelt.
For å prøve med en kopi av en tidligere database, kjør fra den **nye**
`server`-mappen før første start på Mac (forutsetter at `data.db` ikke
allerede finnes der):

```sh
test ! -e data.db && sqlite3 -readonly "$HOME/Desktop/smidig-prosjekt/server/data.db" ".backup 'data.db'"
```

Ta alltid en separat sikkerhetskopi før en oppgradering. Den gamle serveren
skal ikke bruke den oppgraderte filen. `database.js` bruker prosjektets
`dagen_i_felt.sql` og `server/v2.sql` i én transaksjon. Den støtter både
den tidligere Express-databasen og teamets SQLite-skjema med `user_version=1`.
Ukjente verdier som ikke kan konverteres gir feil og tilbakerulling.

- Gamle oppdrag manglet dato og mottaker. De knyttes til admin og
  oppgraderingsdagen i Norge. Tidligere felles meldinger går til admin.
  Gamle avvik uten arbeidssted knyttes til Bygg A; ukjent melder forblir
  ukjent. Eksempeldata legges ikke inn på nytt ved hver omstart.
- Tidligere klartekstpassord blir saltet og hashet med scrypt. Gamle økter
  avsluttes. En eventuell ekstern v1-database med andre hashformater trenger
  egen konvertering av disse passordene. Innstillinger fra gamle nettlesere
  importeres ikke automatisk til en delt konto.
- `npm test` bruker midlertidige databaser. Ikke legg databasefiler,
  sikkerhetskopier eller hemmeligheter i Git eller i `Mobil`.

## Felles drift

Dette er en nettapp, ikke en frakoblet mobilapp. Flere telefoner må bruke
samme server og adresse. Lokal oppstart lytter bare på `127.0.0.1`.
For deling, bruk **én** Node-prosess med vedvarende lagring bak en
HTTPS-proxy. Sett `APP_ORIGIN` til den eksakte HTTPS-adressen uten sti,
`DB_PATH` til en privat, varig databasefil utenfor webroten, og eventuelt
`HOST` og `PORT` for intern lytting. Kun proxyen bør være offentlig.
Bruk et stabilt domenenavn for passnøkler. Før drift med virkelige data
må dere også bestemme hvem som har tilgang til kunderegisteret, rutiner
for sikkerhetskopi og hvor lenge meldinger, bilder og øvrige data skal lagres.

## API

JSON under `/api`, bortsett fra bilder. Innlogging setter en HttpOnly-cookie
med 12 timers varighet. Bruk samme origin som nettsiden. Feil returneres
som `{ "ok": false, "feil": "..." }`.

- `POST /logg-inn`, `POST /logg-ut`, `GET/PATCH /meg`, `POST /passord`.
- `POST /passnokkel/{registrer,logg-inn}/start` og deretter `POST` til
  samme sti uten `/start` med WebAuthn-svaret. Registrering krever innlogging.
- `GET/POST /brukere` (admin), `GET/POST /kunder`. Feltet `kunde_id`
  fra mobilvelgeren identifiserer arbeidsstedet, også ved flere adresser.
- `GET /oppdrag?dato=YYYY-MM-DD` (valgfritt `bruker_id` for admin),
  `POST /oppdrag`, `POST /oppdrag/:id/ferdig`. Tidssone `Europe/Oslo`.
- `GET/POST /meldinger`, `POST /meldinger/:id/lest` og `/ferdig`.
- `GET/POST /avvik` (JSON eller multipart med feltet `bilde`),
  `GET /avvik/:id/bilde`, `POST /avvik/:id/ferdig` (admin).

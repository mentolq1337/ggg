"use strict";

const datoFelt = document.getElementById("dato");
const plan = document.getElementById("arbeidsplan");
const forrige = document.getElementById("forrige");
const neste = document.getElementById("neste");
const iDag = document.getElementById("idag");
const melding = document.getElementById("melding");
const provIgjen = document.getElementById("prov-igjen");
const liste = document.getElementById("oppdrag-liste");
const fullforte = document.getElementById("fullforte");
const kartLenker = document.querySelectorAll('a[href="kart.html"]');
const oslo = { timeZone: "Europe/Oslo" };
let valgtDato;
let foresporsel = 0;

function dagensDato() {
    return new Date().toLocaleDateString("sv-SE", oslo);
}

function visHilsen(bruker) {
    const time = Number(new Date().toLocaleTimeString("nb-NO", { ...oslo, hour: "numeric" }));
    let hilsen = "God natt";
    if (time >= 5 && time < 12) hilsen = "God morgen";
    else if (time >= 12 && time < 18) hilsen = "God dag";
    else if (time >= 18 && time < 23) hilsen = "God kveld";
    document.getElementById("hilsen").textContent = `${hilsen}, ${bruker.navn}!`;
}

async function visVarsler() {
    if (document.hidden) return;
    const bjelle = document.getElementById("varsler");
    const prikk = bjelle.querySelector(".varsel-prikk");
    try {
        const ulest = (await api("/api/meldinger")).some(m => m.ulest);
        prikk.hidden = !ulest;
        bjelle.setAttribute("aria-label", ulest ? "Innboks med uleste meldinger" : "Innboks");
    } catch {
        prikk.hidden = true;
        bjelle.setAttribute("aria-label", "Innboks – kunne ikke hente varsler");
    }
}

function lagKort(rad) {
    const kort = document.getElementById("oppdragskort").content.firstElementChild.cloneNode(true);
    kort.classList.add(rad.status === "Pågående" ? "pagaende" : "planlagt");
    kort.querySelector(".tidspunkt").textContent = rad.tid;
    kort.querySelector(".status").textContent = rad.status;
    kort.querySelector("h3").textContent = rad.kunde && !rad.tittel.includes(rad.kunde)
        ? `${rad.tittel} – ${rad.kunde}` : rad.tittel;
    kort.querySelector(".adresse").textContent = rad.adresse || "Adresse mangler";
    kort.querySelector(".notat").textContent = rad.notat;

    const kart = kort.querySelector(".kart-knapp");
    if (rad.adresse) {
        kart.href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(rad.adresse);
    } else kart.remove();
    const ring = kort.querySelector(".ring-knapp");
    const nummer = (rad.telefon || "").replace(/[\s().-]/g, "");
    if (/^\+?\d+$/.test(nummer)) ring.href = `tel:${nummer}`;
    else ring.remove();
    const avvik = kort.querySelector(".avvik-knapp");
    if (rad.kunde_id) avvik.href = `avvik.html?kunde_id=${rad.kunde_id}`;
    else avvik.remove();

    const knapp = kort.querySelector(".ferdig-knapp");
    if (plan.value || rad.status === "Ferdig") {
        knapp.remove();
    } else {
        knapp.onclick = async () => {
            const feil = kort.querySelector(".feil");
            feil.textContent = "";
            knapp.disabled = true;
            try {
                await api(`/api/oppdrag/${rad.id}/ferdig`, { method: "POST" });
                if (valgtDato === rad.dato) hentOppdrag();
            } catch (e) {
                feil.textContent = e.message;
                knapp.disabled = false;
            }
        };
    }
    return kort;
}

function visAntall(alle, ferdig, igjen) {
    document.getElementById("antall-oppgaver").textContent = alle;
    document.getElementById("antall-fullfort").textContent = ferdig;
    document.getElementById("antall-gjenstar").textContent = igjen;
}

async function hentOppdrag() {
    // Raske datoskift kan gi svar i en annen rekkefølge.
    const nr = ++foresporsel;
    liste.replaceChildren();
    fullforte.querySelector("div").replaceChildren();
    fullforte.hidden = true;
    provIgjen.hidden = true;
    visAntall("–", "–", "–");
    melding.textContent = "Henter oppdrag …";
    try {
        await innlogget;
        const filter = plan.value ? `&bruker_id=${plan.value}` : "";
        const rader = await api(`/api/oppdrag?dato=${valgtDato}${filter}`);
        if (nr !== foresporsel) return;
        const ferdigListe = fullforte.querySelector("div");
        for (const rad of rader) {
            const oppdragsliste = rad.status === "Ferdig" ? ferdigListe : liste;
            oppdragsliste.append(lagKort(rad));
        }
        const igjen = liste.childElementCount;
        visAntall(rader.length, rader.length - igjen, igjen);
        fullforte.hidden = igjen === rader.length;
        melding.textContent = "";
        if (!igjen) {
            melding.textContent = rader.length ? "Alle oppdrag er fullført." : "Ingen oppdrag denne dagen.";
        }
    } catch (e) {
        if (nr !== foresporsel) return;
        melding.textContent = e.message;
        provIgjen.hidden = false;
    }
}

function velgDato(dato) {
    const iDagDato = dagensDato();
    datoFelt.value = dato || iDagDato;
    if (!datoFelt.validity.valid) datoFelt.value = iDagDato;
    valgtDato = datoFelt.value;
    forrige.disabled = valgtDato === datoFelt.min;
    neste.disabled = valgtDato === datoFelt.max;
    iDag.disabled = valgtDato === iDagDato;
    const tekst = datoFelt.valueAsDate.toLocaleDateString("nb-NO", {
        timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    document.getElementById("dagens-dato").textContent = tekst[0].toUpperCase() + tekst.slice(1);
    const sok = `?dato=${valgtDato}` + (plan.value ? `&bruker_id=${plan.value}` : "");
    history.replaceState(null, "", location.pathname + sok);
    kartLenker.forEach(a => a.href = "kart.html" + sok);
    const book = document.getElementById("book");
    book.hidden = valgtDato < iDagDato;
    book.href = "book-jobb.html" + sok;
    fullforte.open = false;
    hentOppdrag();
}

forrige.onclick = () => { datoFelt.stepDown(); velgDato(datoFelt.value); };
neste.onclick = () => { datoFelt.stepUp(); velgDato(datoFelt.value); };
iDag.onclick = () => velgDato(dagensDato());
datoFelt.onchange = () => velgDato(datoFelt.value || valgtDato);
provIgjen.onclick = hentOppdrag;
plan.onchange = () => velgDato(valgtDato);
innlogget.then(async bruker => {
    visHilsen(bruker);
    const param = new URLSearchParams(location.search);
    if (bruker.rolle === "admin") {
        try {
            const ansatte = await api("/api/brukere");
            for (const person of ansatte) {
                if (person.id === bruker.id) continue;
                plan.add(new Option(`${person.navn} (${person.brukernavn})`, person.id,
                    false, String(person.id) === param.get("bruker_id")));
            }
            plan.hidden = plan.options.length <= 1;
        } catch (e) {
            plan.options[0].textContent = `Mine oppdrag – ${e.message}`;
            plan.hidden = false;
        }
    }
    velgDato(param.get("dato"));
    if (bruker.varsler) {
        visVarsler();
        document.addEventListener("visibilitychange", visVarsler);
        setInterval(visVarsler, 60000);
    }
}).catch(error => {
    melding.textContent = error.message;
    provIgjen.hidden = false;
    provIgjen.onclick = () => location.reload();
});
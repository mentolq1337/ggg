
// =========================
// DAGENS DATO
// =========================

// Henter dagens dato fra enheten
const dato = new Date();

// Formaterer datoen på norsk
const datoTekst = dato.toLocaleDateString("nb-NO", {
    weekday: "long",
    day: "numeric",
    month: "long"
});

// Gjør første bokstav i datoen stor
const formatertDato = datoTekst.charAt(0).toUpperCase()
    + datoTekst.slice(1);

// Viser dagens dato i HTML
document.getElementById("dagens-dato").textContent = formatertDato;

// =========================
// AUTOMATISK HILSEN
// =========================

// Henter timen fra dagens dato
const time = dato.getHours();

// Variabel som skal inneholde hilsenen
let hilsen;

// Velger hilsen basert på klokkeslettet
if (time >= 5 && time < 12) {
    hilsen = "God morgen";
} else if (time >= 12 && time < 18) {
    hilsen = "God dag";
} else if (time >= 18 && time < 23) {
    hilsen = "God kveld";
} else {
    hilsen = "God natt";
}

fetch("/api/meg").then(function (svar) {
    if (!svar.ok) return null;
    return svar.json();
}).then(function (data) {
    const navn = data && data.bruker ? data.bruker.navn : "Ola";
    document.getElementById("hilsen").textContent = hilsen + ", " + navn + "!";
});

const antallOppgaver = document.getElementById("antall-oppgaver");
const antallFullfort = document.getElementById("antall-fullfort");
const antallGjenstar = document.getElementById("antall-gjenstar");
const oppdragListe = document.getElementById("oppdrag-liste");
const ringPopup = document.getElementById("ring-popup");
const bekreftRing = document.getElementById("bekreft-ring");
const avbrytRing = document.getElementById("avbryt-ring");
let valgtKunde = "";

function tegnOppdrag(rader) {
    const ferdige = rader.filter(function (rad) { return rad.status === "Ferdig"; });
    antallOppgaver.textContent = String(rader.length);
    antallFullfort.textContent = String(ferdige.length);
    antallGjenstar.textContent = String(rader.length - ferdige.length);
    oppdragListe.innerHTML = "";

    rader.filter(function (rad) { return rad.status !== "Ferdig"; }).forEach(function (rad) {
        const kort = document.createElement("article");
        kort.className = "oppdrag-kort " + (rad.status === "Pågående" ? "pagaende" : "planlagt");
        kort.innerHTML =
            '<div class="kort-topp"><span class="tidspunkt"></span><span class="status"></span></div>' +
            "<h3></h3>" +
            '<p class="adresse"></p>' +
            '<div class="oppdrag-knapper">' +
            '<button type="button" class="handling-knapp kart-knapp">Veibeskrivelse</button>' +
            '<button type="button" class="handling-knapp ring-knapp">Ring kunden</button>' +
            "</div>" +
            '<button type="button" class="ferdig-knapp">Markér oppdrag som ferdig</button>';
        kort.querySelector(".tidspunkt").textContent = rad.tid;
        kort.querySelector(".status").textContent = rad.status;
        kort.querySelector("h3").textContent = rad.tittel;
        kort.querySelector(".adresse").textContent = rad.adresse;
        kort.dataset.id = String(rad.id);
        kort.dataset.adresse = rad.adresse;
        kort.dataset.kunde = rad.kunde;
        oppdragListe.appendChild(kort);
    });
}

function hentOppdrag() {
    return fetch("/api/oppdrag").then(function (svar) {
        if (svar.status === 401) {
            location.href = "index.html";
            return [];
        }
        return svar.json();
    }).then(function (rader) {
        tegnOppdrag(rader);
    });
}

oppdragListe.addEventListener("click", function (event) {
    const kort = event.target.closest(".oppdrag-kort");
    if (!kort) return;

    if (event.target.closest(".kart-knapp")) {
        window.open(
            "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(kort.dataset.adresse),
            "_blank"
        );
        return;
    }

    if (event.target.closest(".ring-knapp")) {
        valgtKunde = kort.dataset.kunde;
        document.getElementById("ring-tittel").textContent = "Ring kunden";
        document.getElementById("ring-tekst").textContent = "Vil du ringe " + valgtKunde + "?";
        bekreftRing.hidden = false;
        avbrytRing.textContent = "Avbryt";
        ringPopup.showModal();
        return;
    }

    if (event.target.closest(".ferdig-knapp")) {
        fetch("/api/oppdrag/" + kort.dataset.id + "/ferdig", { method: "POST" }).then(function () {
            hentOppdrag();
        });
    }
});

bekreftRing.addEventListener("click", function () {
    document.getElementById("ring-tittel").textContent = "Ringer " + valgtKunde + "...";
    document.getElementById("ring-tekst").textContent = "Simulert oppringing";
    bekreftRing.hidden = true;
    avbrytRing.textContent = "Avslutt";
});

avbrytRing.addEventListener("click", function () {
    ringPopup.close();
});

hentOppdrag();



// =========================
// VARSLER
// =========================

// Henter knappene, popupen og den røde prikken
const varsler = document.getElementById("varsler");
const varselPopup = document.getElementById("varsel-popup");
const lukkVarsler = document.getElementById("lukk-varsler");
const varselPrikk = document.querySelector(".varsel-prikk");

// Åpner popupen når brukeren trykker på bjella
varsler.addEventListener("click", function () {
    varselPopup.showModal();
});

// Lukker popupen når brukeren trykker på Lukk
lukkVarsler.addEventListener("click", function () {
    varselPopup.close();
});

// Fjerner den røde prikken når popupen lukkes
varselPopup.addEventListener("close", function () {
    varselPrikk.hidden = true;
});


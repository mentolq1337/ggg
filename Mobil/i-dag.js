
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

// Viser riktig hilsen på siden
document.getElementById("hilsen").textContent = hilsen + ", Ola!";

// =========================
// FULLFØR OPPDRAG
// =========================

// Henter knappen for å fullføre oppdraget
const ferdigKnapp = document.getElementById("fullfor-oppdrag");

// Henter tallene fra statistikkortene
const antallFullfort = document.getElementById("antall-fullfort");
const antallGjenstar = document.getElementById("antall-gjenstar");

// Kjører når brukeren trykker på knappen
ferdigKnapp.addEventListener("click", function () {

    // Finner oppdragskortet som knappen tilhører
    const oppdrag = ferdigKnapp.closest(".oppdrag-kort");

    // Skjuler det fullførte oppdraget
    oppdrag.hidden = true;

    // Øker antall fullførte oppgaver med 1
    antallFullfort.textContent = Number(antallFullfort.textContent) + 1;

    // Reduserer antall gjenstående oppgaver med 1
    antallGjenstar.textContent = Number(antallGjenstar.textContent) - 1;

});

// =========================
// VEIBESKRIVELSE
// =========================

// Henter knappen for veibeskrivelse
const veibeskrivelse = document.getElementById("veibeskrivelse");

// Åpner Google Maps når brukeren trykker på knappen
veibeskrivelse.addEventListener("click", function () {

    // Adressen til oppdraget
    const adresse = "Kirkegata 25, Oslo";

    // Åpner veibeskrivelse i en ny fane
    window.open(
        "https://www.google.com/maps/dir/?api=1&destination="
        + encodeURIComponent(adresse),
        "_blank"
    );

});



// =========================
// RING KUNDEN
// =========================

// Henter knappene og popup-vinduet
const ringKunden = document.getElementById("ring-kunden");
const ringPopup = document.getElementById("ring-popup");
const bekreftRing = document.getElementById("bekreft-ring");
const avbrytRing = document.getElementById("avbryt-ring");

// Åpner popup-vinduet
ringKunden.addEventListener("click", function () {

    // Tilbakestiller teksten hver gang vinduet åpnes
    document.getElementById("ring-tittel").textContent = "Ring kunden";
    document.getElementById("ring-tekst").textContent = "Vil du ringe Ole Pedersen?";

    bekreftRing.hidden = false;
    avbrytRing.textContent = "Avbryt";

    ringPopup.showModal();
});

// Simulerer en oppringing
bekreftRing.addEventListener("click", function () {

    document.getElementById("ring-tittel").textContent = "Ringer Ole Pedersen...";
    document.getElementById("ring-tekst").textContent = "Simulert oppringing";

    bekreftRing.hidden = true;
    avbrytRing.textContent = "Avslutt";
});

// Lukker popup-vinduet
avbrytRing.addEventListener("click", function () {
    ringPopup.close();
});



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


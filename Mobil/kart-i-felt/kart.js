"use strict";

function arbeidssted(jobb) {
  const rad = document.getElementById("arbeidssted").content.firstElementChild.cloneNode(true);
  rad.querySelector("strong").textContent = jobb.tid;
  rad.querySelector("span").textContent = jobb.status;
  rad.querySelector("h3").textContent = jobb.kunde && !jobb.tittel.includes(jobb.kunde)
    ? `${jobb.tittel} – ${jobb.kunde}` : jobb.tittel;
  rad.querySelector("p").textContent = jobb.adresse || "Adresse mangler";
  if (jobb.adresse) {
    const adresse = encodeURIComponent(jobb.adresse);
    rad.querySelector(".kart").href = `https://www.google.com/maps/search/?api=1&query=${adresse}`;
    rad.querySelector(".rute").href = `https://www.google.com/maps/dir/?api=1&destination=${adresse}`;
  } else {
    rad.querySelector(".lenker").remove();
  }
  return rad;
}

async function hentAdresser() {
  const status = document.getElementById("kart-status");
  const liste = document.getElementById("adresser");
  const provIgjen = document.getElementById("prov-igjen");
  const datoLenke = document.getElementById("valgt-dato");
  const dato = new URLSearchParams(location.search).get("dato");
  const valgt = /^\d{4}-\d{2}-\d{2}$/.test(dato) ? dato :
    new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
  provIgjen.hidden = true;
  status.textContent = "Henter adresser …";
  try {
    const bruker = await innlogget;
    const valgtAnsatt = new URLSearchParams(location.search).get("bruker_id");
    const plan = new URLSearchParams({ dato: valgt });
    if (bruker.rolle === "admin" && valgtAnsatt) {
      const ansatte = await api("/api/brukere");
      const ansatt = ansatte.find(person => String(person.id) === valgtAnsatt);
      if (!ansatt) throw new Error("Fant ikke ansatt.");
      plan.set("bruker_id", valgtAnsatt);
      document.getElementById("kart-tittel").textContent = `Arbeidssteder · ${ansatt.navn}`;
    }
    const oppdrag = await api(`/api/oppdrag?${plan}`);
    const datoTekst = new Date(valgt).toLocaleDateString("nb-NO", {
      timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    datoLenke.textContent = datoTekst.charAt(0).toUpperCase() + datoTekst.slice(1) + " ›";
    datoLenke.href = `i-dag.html?${plan}`;
    liste.replaceChildren(...oppdrag.map(arbeidssted));
    status.textContent = oppdrag.length ? "Kart og veibeskrivelse åpnes i Google Maps." :
      "Ingen oppdrag denne dagen.";
  } catch (e) {
    status.textContent = e.message;
    provIgjen.hidden = false;
    provIgjen.onclick = () => location.reload();
  }
}

if (document.getElementById("arbeidssted")) {
  hentAdresser();
} else {
  // Den gamle demonstrasjonssiden i /kart-i-felt/ mangler innlogging og appmeny.
  location.replace("../kart.html" + location.search);
}

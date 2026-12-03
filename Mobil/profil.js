//Varslingene
let varselKnapp = document.getElementById("varsler");
let varselVerdi = document.getElementById("varsler-verdi");

varselKnapp.addEventListener("Click", function() {
    if (varselVerdi.textContent === "På") {
        varselVerdi.textContent = "Av";
    } else {
        varselVerdi.textContent = "På";
    }
});

// Logge ut
let loggUtKnapp = document.getElementById("logg-ut");
let melding = document.getElementById("melding");

loggUtKnapp.addEventListener("Click", function () {
    melding.textContent = "Du er nå logget ut.";
});
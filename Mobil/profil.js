// Oversettelser
const oversettelser = {
  no: {
    profil: "Profil",
    undertekst: "Alt om kontoen din, samlet på ett sted.",
    dinProfil: "Din profil",
    kontakt: "Person- og kontaktopplysninger",
    innstillinger: "Innstillinger",
    konto: "Kontoinnstillinger",
    sprak: "Appspråk",
    varsler: "Varsler",
    utseende: "Utseende",
    hjelpSikkerhet: "Hjelp og sikkerhet",
    personvern: "Personvern og sikkerhet",
    hjelp: "Hjelpesenter",
    om: "Om appen",
    loggUt: "Logg ut",
    idag: "I dag",
    kart: "Kart",
    avvik: "Avvik",
    innboks: "Innboks",
    pa: "På",
    av: "Av",
    lys: "Lys modus",
    mork: "Mørk modus",
    system: "Systemstandard",
    lagre: "Lagre",
    velgSprak: "Velg ønsket språk.",
    velgTema: "Velg hvordan appen skal se ut.",
    navn: "Fullt navn",
    epost: "E-post",
    telefon: "Telefonnummer",
    lagreEndringer: "Lagre endringer",
    lukk: "Lukk",
    du: "DU",
    registrer: "Registrer passnøkkel", endre: "Bytt passord", nyAnsatt: "Ny ansatt",
    bruker: "Brukernavn", gammel: "Nåværende passord", nytt: "Nytt passord (min. 10 tegn)", lagret: "Lagret",
  },

  en: {
    profil: "Profile",
    undertekst: "Everything about your account in one place.",
    dinProfil: "Your profile",
    kontakt: "Personal and contact information",
    innstillinger: "Settings",
    konto: "Account settings",
    sprak: "App language",
    varsler: "Notifications",
    utseende: "Appearance",
    hjelpSikkerhet: "Help and security",
    personvern: "Privacy and security",
    hjelp: "Help center",
    om: "About the app",
    loggUt: "Log out",
    idag: "Today",
    kart: "Map",
    avvik: "Incidents",
    innboks: "Inbox",
    pa: "On",
    av: "Off",
    lys: "Light mode",
    mork: "Dark mode",
    system: "System default",
    lagre: "Save",
    velgSprak: "Choose your preferred language.",
    velgTema: "Choose how the app should look.",
    navn: "Full name",
    epost: "Email",
    telefon: "Phone number",
    lagreEndringer: "Save changes",
    lukk: "Close",
    du: "YOU",
    registrer: "Register passkey", endre: "Change password", nyAnsatt: "New employee",
    bruker: "Username", gammel: "Current password", nytt: "New password (min. 10 characters)", lagret: "Saved",
  },

  pl: {
    profil: "Profil",
    undertekst: "Wszystko o Twoim koncie w jednym miejscu.",
    dinProfil: "Twój profil",
    kontakt: "Dane osobowe i kontaktowe",
    innstillinger: "Ustawienia",
    konto: "Ustawienia konta",
    sprak: "Język aplikacji",
    varsler: "Powiadomienia",
    utseende: "Wygląd",
    hjelpSikkerhet: "Pomoc i bezpieczeństwo",
    personvern: "Prywatność i bezpieczeństwo",
    hjelp: "Centrum pomocy",
    om: "O aplikacji",
    loggUt: "Wyloguj się",
    idag: "Dzisiaj",
    kart: "Mapa",
    avvik: "Zgłoszenia",
    innboks: "Skrzynka",
    pa: "Włączone",
    av: "Wyłączone",
    lys: "Tryb jasny",
    mork: "Tryb ciemny",
    system: "Ustawienia systemowe",
    lagre: "Zapisz",
    velgSprak: "Wybierz preferowany język.",
    velgTema: "Wybierz wygląd aplikacji.",
    navn: "Imię i nazwisko",
    epost: "Adres e-mail",
    telefon: "Numer telefonu",
    lagreEndringer: "Zapisz zmiany",
    lukk: "Zamknij",
    du: "TY",
    registrer: "Dodaj klucz dostępu", endre: "Zmień hasło", nyAnsatt: "Nowy pracownik",
    bruker: "Login", gammel: "Obecne hasło", nytt: "Nowe hasło (min. 10 znaków)", lagret: "Zapisano",
  },

  es: {
    profil: "Perfil",
    undertekst: "Todo sobre tu cuenta en un solo lugar.",
    dinProfil: "Tu perfil",
    kontakt: "Información personal y de contacto",
    innstillinger: "Configuración",
    konto: "Configuración de la cuenta",
    sprak: "Idioma de la aplicación",
    varsler: "Notificaciones",
    utseende: "Apariencia",
    hjelpSikkerhet: "Ayuda y seguridad",
    personvern: "Privacidad y seguridad",
    hjelp: "Centro de ayuda",
    om: "Acerca de la aplicación",
    loggUt: "Cerrar sesión",
    idag: "Hoy",
    kart: "Mapa",
    avvik: "Incidencias",
    innboks: "Bandeja",
    pa: "Activadas",
    av: "Desactivadas",
    lys: "Modo claro",
    mork: "Modo oscuro",
    system: "Predeterminado del sistema",
    lagre: "Guardar",
    velgSprak: "Selecciona tu idioma preferido.",
    velgTema: "Elige la apariencia de la aplicación.",
    navn: "Nombre completo",
    epost: "Correo electrónico",
    telefon: "Número de teléfono",
    lagreEndringer: "Guardar cambios",
    lukk: "Cerrar",
    du: "TÚ",
    registrer: "Registrar clave de acceso", endre: "Cambiar contraseña", nyAnsatt: "Nuevo empleado",
    bruker: "Usuario", gammel: "Contraseña actual", nytt: "Nueva contraseña (mín. 10 caracteres)", lagret: "Guardado",
  },
};

// Tilgjengelige språk
const sprakNavn = {
  no: "Norsk",
  en: "English",
  pl: "Polski",
  es: "Español",
};

let profil;
let aktivtSprak = "no";

// Henter elementer fra HTML
const dialog = document.getElementById("profil-dialog");
const tittel = document.getElementById("dialog-tittel");
const innhold = document.getElementById("dialog-innhold");

const varselKnapp = document.getElementById("varsler");
const varselVerdi = document.getElementById("varsler-verdi");

const loggUtKnapp = document.getElementById("logg-ut");
const melding = document.getElementById("melding");

const systemTema = window.matchMedia("(prefers-color-scheme: dark)");

// Henter riktig oversettelse
function tekst(nokkel) {
  return oversettelser[aktivtSprak][nokkel];
}

// Åpner popup-vindu
function visDialog(navn, innholdHTML) {
  document.getElementById("dialog-feil").textContent = "";
  tittel.textContent = navn;
  innhold.innerHTML = innholdHTML;

  if (!dialog.open) {
    dialog.showModal();
  }
}

// Kobler knapper til funksjoner
function kobleKnapp(id, funksjon) {
  document.getElementById(id).addEventListener("click", (event) => {
    event.preventDefault();
    funksjon();
  });
}

// Lukker popup-vindu
document.getElementById("lukk-dialog").addEventListener("click", () => {
  dialog.close();
});

// Henter valgt tema
function hentTema() {
  return { lys: "light", mork: "dark", system: "system" }[profil?.utseende] || "system";
}

// Oppdaterer lys- og mørkemodus
function oppdaterTema() {
  const tema = hentTema();

  const mork = tema === "dark" || (tema === "system" && systemTema.matches);

  document.documentElement.classList.toggle("dark", mork);

  const temaNavn = {
    light: tekst("lys"),
    dark: tekst("mork"),
    system: tekst("system"),
  };

  document.getElementById("tema-verdi").textContent = temaNavn[tema];
}

// Oppdaterer profilnavn og initialer
function oppdaterProfil() {
  const navn = profil.navn;

  if (navn && navn.trim()) {
    document.getElementById("profil-visningsnavn").textContent = navn;

    document.querySelector(".avatar").textContent = navn
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((ord) => ord[0])
      .join("")
      .toUpperCase();
  } else {
    document.getElementById("profil-visningsnavn").textContent =
      tekst("dinProfil");

    document.querySelector(".avatar").textContent = tekst("du");
  }
}

// Oppdaterer varselinnstillingen
function oppdaterVarsler() {
  const varslerPa = profil.varsler;

  varselVerdi.textContent = varslerPa ? tekst("pa") : tekst("av");

  varselKnapp.setAttribute("aria-pressed", String(varslerPa));
}

// Varsler av og på
async function lagre(action) {
  const target = dialog.open ? document.getElementById("dialog-feil") : melding;
  const panel = dialog.open ? dialog : document.querySelector("main");
  panel.inert = true;
  target.textContent = "";
  try {
    await action();
    dialog.close();
    melding.textContent = tekst("lagret");
  } catch (error) {
    target.textContent = error.message;
  } finally {
    panel.inert = false;
  }
}

function lagreProfil(body) {
  return lagre(async () => {
    profil = (await api("/api/meg", { method: "PATCH", body })).bruker;
    aktivtSprak = profil.sprak;
    oppdaterSprak();
  });
}

varselKnapp.addEventListener("click", () => lagreProfil({ varsler: !profil.varsler }));

// Oppdaterer språket på profilsiden
function oppdaterSprak() {
  document.documentElement.lang = aktivtSprak;
  document.title = tekst("profil");

  document.querySelectorAll("[data-tekst]").forEach((element) => {
    element.textContent = tekst(element.dataset.tekst);
  });

  document.getElementById("sprak-verdi").textContent = sprakNavn[aktivtSprak];

  document
    .getElementById("lukk-dialog")
    .setAttribute("aria-label", tekst("lukk"));

  melding.textContent = "";

  oppdaterVarsler();
  oppdaterTema();
  oppdaterProfil();
}

// Popup for språkvalg
kobleKnapp("sprak", () => {
  visDialog(
    tekst("sprak"),
    `
    <p>${tekst("velgSprak")}</p>

    <label class="dialog-valg">
      <input type="radio" name="sprak" value="no"
        ${aktivtSprak === "no" ? "checked" : ""}>
      Norsk
    </label>

    <label class="dialog-valg">
      <input type="radio" name="sprak" value="en"
        ${aktivtSprak === "en" ? "checked" : ""}>
      English
    </label>

    <label class="dialog-valg">
      <input type="radio" name="sprak" value="pl"
        ${aktivtSprak === "pl" ? "checked" : ""}>
      Polski
    </label>

    <label class="dialog-valg">
      <input type="radio" name="sprak" value="es"
        ${aktivtSprak === "es" ? "checked" : ""}>
      Español
    </label>

    <button class="dialog-lagre" id="lagre-sprak">
      ${tekst("lagre")}
    </button>
  `,
  );

  document.getElementById("lagre-sprak").onclick = () => {
    lagreProfil({ sprak: innhold.querySelector('input[name="sprak"]:checked').value });
  };
});

// Popup for utseende
kobleKnapp("utseende", () => {
  const valgt = hentTema();

  visDialog(
    tekst("utseende"),
    `
    <p>${tekst("velgTema")}</p>

    <label class="dialog-valg">
      <input type="radio" name="tema" value="light"
        ${valgt === "light" ? "checked" : ""}>
      ${tekst("lys")}
    </label>

    <label class="dialog-valg">
      <input type="radio" name="tema" value="dark"
        ${valgt === "dark" ? "checked" : ""}>
      ${tekst("mork")}
    </label>

    <label class="dialog-valg">
      <input type="radio" name="tema" value="system"
        ${valgt === "system" ? "checked" : ""}>
      ${tekst("system")}
    </label>

    <button class="dialog-lagre" id="lagre-tema">
      ${tekst("lagre")}
    </button>
  `,
  );

  document.getElementById("lagre-tema").onclick = () => {
    const tema = innhold.querySelector('input[name="tema"]:checked').value;

    lagreProfil({ utseende: { light: "lys", dark: "mork", system: "system" }[tema] });
  };
});

// Popup for profil og kontoinnstillinger
function visProfil() {
  visDialog(
    tekst("konto"),
    `
    <form id="profil-skjema">

      <label class="dialog-felt">
        ${tekst("navn")}
        <input type="text" id="profil-navn" required>
      </label>

      <label class="dialog-felt">
        ${tekst("epost")}
        <input type="email" id="profil-epost">
      </label>

      <label class="dialog-felt">
        ${tekst("telefon")}
        <input type="tel" id="profil-telefon">
      </label>

      <button type="submit" class="dialog-lagre">
        ${tekst("lagreEndringer")}
      </button>

    </form>
  `,
  );

  document.getElementById("profil-navn").value = profil.navn;
  document.getElementById("profil-epost").value = profil.epost;
  document.getElementById("profil-telefon").value = profil.telefon;

  document.getElementById("profil-skjema").onsubmit = (event) => {
    event.preventDefault();

    lagreProfil({
      navn: document.getElementById("profil-navn").value,
      epost: document.getElementById("profil-epost").value,
      telefon: document.getElementById("profil-telefon").value
    });
  };
}

kobleKnapp("din-profil", visProfil);
kobleKnapp("konto", visProfil);

kobleKnapp("registrer", () => lagre(() => passnokkel("registrer")));
kobleKnapp("ny-ansatt", () => kontoSkjema(true));
kobleKnapp("endre-passord", () => kontoSkjema(false));

function kontoSkjema(ny) {
  visDialog(tekst(ny ? "nyAnsatt" : "endre"), `
    <form>
      ${ny ? `
        <label class="dialog-felt">${tekst("navn")}<input name="navn" required maxlength="100"></label>
        <label class="dialog-felt">${tekst("bruker")}<input name="brukernavn" required maxlength="64" autocapitalize="none"></label>
      ` : `
        <label class="dialog-felt">${tekst("gammel")}<input type="password" name="passord" autocomplete="current-password" required></label>
      `}
      <label class="dialog-felt">${tekst("nytt")}
        <input type="password" name="${ny ? "passord" : "nytt"}" autocomplete="new-password" minlength="10" maxlength="128" required>
      </label>
      <button class="dialog-lagre">${tekst("lagre")}</button>
    </form>`);
  innhold.querySelector("form").onsubmit = event => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));
    lagre(() => api(ny ? "/api/brukere" : "/api/passord", { method: "POST", body }));
  };
}

// Personvern og sikkerhet på alle fire språk
const personvernTekst = {
  no: `
    <h3>Personopplysninger</h3>
    <p>Profilopplysninger og innstillinger lagres på serveren.</p>

    <h3>Sikkerhet</h3>
    <p>Ikke del passord eller sensitive opplysninger.
    Lås enheten når den ikke er i bruk.</p>

    <h3>Dine rettigheter</h3>
    <p>Kontakt virksomheten for spørsmål om innsyn,
    retting og sletting av personopplysninger.</p>

    <h3>Sikkerhetshendelser</h3>
    <p>Kontakt nærmeste leder eller administrator
    ved mistanke om misbruk.</p>
  `,

  en: `
    <h3>Personal information</h3>
    <p>Profile information and settings are stored on the server.</p>

    <h3>Security</h3>
    <p>Do not share passwords or sensitive information.
    Lock your device when it is not in use.</p>

    <h3>Your rights</h3>
    <p>Contact the company regarding access, correction
    or deletion of personal information.</p>

    <h3>Security incidents</h3>
    <p>Contact your manager or administrator if you
    suspect unauthorized access.</p>
  `,

  pl: `
    <h3>Dane osobowe</h3>
    <p>Dane profilu i ustawienia są przechowywane na serwerze.</p>

    <h3>Bezpieczeństwo</h3>
    <p>Nie udostępniaj haseł ani poufnych informacji.
    Blokuj urządzenie, gdy go nie używasz.</p>

    <h3>Twoje prawa</h3>
    <p>Skontaktuj się z firmą w sprawie dostępu,
    poprawiania lub usuwania danych osobowych.</p>

    <h3>Incydenty bezpieczeństwa</h3>
    <p>Skontaktuj się z przełożonym lub administratorem
    w przypadku podejrzenia nieautoryzowanego dostępu.</p>
  `,

  es: `
    <h3>Datos personales</h3>
    <p>Los datos del perfil y la configuración se almacenan en el servidor.</p>

    <h3>Seguridad</h3>
    <p>No compartas contraseñas ni información confidencial.
    Bloquea tu dispositivo cuando no lo utilices.</p>

    <h3>Tus derechos</h3>
    <p>Contacta con la empresa para solicitar acceso,
    rectificación o eliminación de tus datos personales.</p>

    <h3>Incidentes de seguridad</h3>
    <p>Contacta con tu supervisor o administrador
    si sospechas de un acceso no autorizado.</p>
  `,
};

kobleKnapp("personvern", () => {
  visDialog(tekst("personvern"), personvernTekst[aktivtSprak]);
});

// Hjelpesenter på alle fire språk
const hjelpTekst = {
  no: `
    <h3>Hvor finner jeg dagens arbeidsoppgaver?</h3>
    <p>Trykk på I dag i menyen nederst.</p>

    <h3>Hvordan rapporterer jeg et avvik?</h3>
    <p>Gå til Avvik og følg instruksjonene på siden.</p>

    <h3>Hvordan finner jeg arbeidsstedet?</h3>
    <p>Bruk kartfunksjonen i menyen nederst.</p>

    <h3>Hvordan endrer jeg innstillinger?</h3>
    <p>Gå til Profil og velg ønsket innstilling.</p>

    <h3>Trenger du mer hjelp?</h3>
    <p>Kontakt nærmeste leder eller administrator.</p>
  `,

  en: `
    <h3>Where can I find today's tasks?</h3>
    <p>Select Today in the bottom menu.</p>

    <h3>How do I report an incident?</h3>
    <p>Go to Incidents and follow the instructions.</p>

    <h3>How do I find my work location?</h3>
    <p>Use the map in the bottom menu.</p>

    <h3>How do I change my settings?</h3>
    <p>Go to Profile and select a setting.</p>

    <h3>Need more help?</h3>
    <p>Contact your manager or administrator.</p>
  `,

  pl: `
    <h3>Gdzie znajdę dzisiejsze zadania?</h3>
    <p>Wybierz Dzisiaj w dolnym menu.</p>

    <h3>Jak zgłosić nieprawidłowość?</h3>
    <p>Przejdź do sekcji Zgłoszenia i postępuj zgodnie
    z instrukcjami.</p>

    <h3>Jak znaleźć miejsce pracy?</h3>
    <p>Użyj mapy w dolnym menu.</p>

    <h3>Jak zmienić ustawienia?</h3>
    <p>Przejdź do Profilu i wybierz odpowiednie ustawienie.</p>

    <h3>Potrzebujesz dodatkowej pomocy?</h3>
    <p>Skontaktuj się z przełożonym lub administratorem.</p>
  `,

  es: `
    <h3>¿Dónde encuentro las tareas de hoy?</h3>
    <p>Selecciona Hoy en el menú inferior.</p>

    <h3>¿Cómo informo de una incidencia?</h3>
    <p>Ve a Incidencias y sigue las instrucciones.</p>

    <h3>¿Cómo encuentro mi lugar de trabajo?</h3>
    <p>Utiliza el mapa del menú inferior.</p>

    <h3>¿Cómo cambio la configuración?</h3>
    <p>Ve a Perfil y selecciona la opción deseada.</p>

    <h3>¿Necesitas más ayuda?</h3>
    <p>Contacta con tu supervisor o administrador.</p>
  `,
};

kobleKnapp("hjelp", () => {
  visDialog(tekst("hjelp"), hjelpTekst[aktivtSprak]);
});

// Om appen på alle fire språk
const omTekst = {
  no: `
    <h3>Byggflyt</h3>
    <p>Versjon 1.0</p>

    <p>Byggflyt er utviklet for å gjøre arbeidshverdagen
    enklere for ansatte i felt.</p>

    <p>Appen samler arbeidsoppgaver, kart,
    avviksrapportering og profilinnstillinger på ett sted.</p>

    <h3>Utvikling</h3>
    <p>Utviklet som en del av et smidig prosjekt
    ved Høyskolen Kristiania.</p>
  `,

  en: `
    <h3>Byggflyt</h3>
    <p>Version 1.0</p>

    <p>Byggflyt is designed to simplify everyday
    work for field employees.</p>

    <p>The app combines work tasks, maps, incident
    reporting and profile settings in one place.</p>

    <h3>Development</h3>
    <p>Developed as part of an agile project
    at Kristiania University College.</p>
  `,

  pl: `
    <h3>Byggflyt</h3>
    <p>Wersja 1.0</p>

    <p>Byggflyt został stworzony, aby ułatwić codzienną
    pracę pracowników terenowych.</p>

    <p>Aplikacja łączy zadania, mapy, zgłoszenia
    i ustawienia profilu w jednym miejscu.</p>

    <h3>Rozwój</h3>
    <p>Aplikacja została opracowana w ramach projektu
    realizowanego metodami zwinnymi w Høyskolen Kristiania.</p>
  `,

  es: `
    <h3>Byggflyt</h3>
    <p>Versión 1.0</p>

    <p>Byggflyt está diseñado para facilitar el trabajo
    diario de los empleados de campo.</p>

    <p>La aplicación reúne tareas, mapas, informes
    de incidencias y ajustes del perfil en un solo lugar.</p>

    <h3>Desarrollo</h3>
    <p>Desarrollado como parte de un proyecto ágil
    en Høyskolen Kristiania.</p>
  `,
};

kobleKnapp("om-app", () => {
  visDialog(tekst("om"), omTekst[aktivtSprak]);
});

// Utlogging
loggUtKnapp.addEventListener("click", async () => {
  try {
    await api("/api/logg-ut", { method: "POST" });
    location.replace("index.html");
  } catch (error) {
    melding.textContent = error.message;
  }
});

// Følger systemets tema
systemTema.addEventListener("change", oppdaterTema);

// Laster inn lagrede innstillinger ved oppstart
const hovedside = document.querySelector("main");
hovedside.inert = true;
innlogget.then(bruker => {
  profil = bruker;
  aktivtSprak = bruker.sprak;
  document.getElementById("ny-ansatt").hidden = bruker.rolle !== "admin";
  oppdaterSprak();
  hovedside.inert = false;
}).catch(error => melding.textContent = error.message);

const loginPage = document.currentScript.hasAttribute("data-login");

async function api(path, options = {}) {
  const request = { ...options };
  if (request.body && typeof request.body === "object" && !(request.body instanceof FormData)) {
    request.headers = { ...request.headers, "Content-Type": "application/json" };
    request.body = JSON.stringify(request.body);
  }
  const response = await fetch(path, request).catch(() => {
    throw new Error("Ingen kontakt med serveren. Prøv igjen.");
  });
  if (!loginPage && response.status === 401) location.replace("index.html");
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new Error(result?.feil || "Kunne ikke hente eller lagre data.");
  }
  return result;
}

const innlogget = loginPage ? null : api("/api/meg").then(data => data.bruker);
innlogget?.catch(error => {
  const show = () => {
    const message = document.createElement("p");
    message.role = "alert";
    message.className = "feilmelding";
    message.textContent = error.message;
    document.body.prepend(message);
  };
  if (document.body) show();
  else document.addEventListener("DOMContentLoaded", show);
});

// A page restored by the back button may belong to a previous session.
window.addEventListener("pageshow", event => {
  if (event.persisted && !loginPage) location.reload();
});

async function passnokkel(action) {
  if (!window.SimpleWebAuthnBrowser?.browserSupportsWebAuthn()) {
    throw new Error("Passnøkler krever en støttet nettleser og HTTPS eller localhost.");
  }
  const path = `/api/passnokkel/${action}`;
  const optionsJSON = await api(`${path}/start`, { method: "POST" });
  const start = action === "registrer"
    ? SimpleWebAuthnBrowser.startRegistration
    : SimpleWebAuthnBrowser.startAuthentication;
  const body = await start({ optionsJSON }).catch(error => {
    if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
      throw new Error("Passnøkkelen er allerede registrert på denne enheten.");
    }
    throw new Error("Avbrutt eller ingen passnøkkel tilgjengelig.");
  });
  return api(path, { method: "POST", body });
}

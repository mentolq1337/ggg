(() => {
  const felt = id => document.getElementById(id);
  const kunde = felt('kunde');
  const bilder = felt('bilder');
  const notat = felt('notat');
  const status = felt('status');
  let steg = 'type';
  let type = '';
  let prioritet = 'Normal';
  let admin = false;

  function visStatus(element, tekst = '', feil = false) {
    element.textContent = tekst;
    element.classList.toggle('feil', feil);
    element.hidden = !tekst;
  }

  function visSteg(navn) {
    steg = navn;
    for (const del of ['type', 'prioritet', 'send']) {
      felt('steg-' + del).hidden = !kunde.value || del !== steg;
    }
    felt('valgt').textContent = steg === 'type' ? '' : steg === 'prioritet' ? type : `${type} · ${prioritet}`;
    felt('handlinger').hidden = felt('registrering').hidden || steg === 'type';
    felt('send').hidden = steg !== 'send';
    document.body.classList.toggle('med-tilbake', !felt('handlinger').hidden);
  }

  function velgKunde() {
    felt('adresse').textContent = kunde.selectedOptions[0]?.dataset.adresse || '';
    visStatus(status);
    visSteg(kunde.value ? steg : 'type');
  }

  async function hentKunder() {
    felt('hent-kunder').hidden = true;
    visStatus(status);
    kunde.replaceChildren(new Option('Henter kunder …', ''));
    try {
      const kunder = await api('/api/kunder');
      kunde.replaceChildren(new Option('Velg arbeidssted', ''));
      for (const rad of kunder) {
        const valg = new Option([rad.navn, rad.adresse].filter(Boolean).join(' – '), rad.id);
        valg.dataset.adresse = rad.adresse || '';
        kunde.add(valg);
      }
      if (!kunder.length) {
        visStatus(status, 'Ingen kunder registrert ennå.');
        felt('hent-kunder').hidden = false;
        return;
      }
      kunde.disabled = false;
      const id = new URLSearchParams(location.search).get('kunde_id');
      if (id && kunder.some(rad => String(rad.id) === id)) kunde.value = id;
      velgKunde();
      if (id && !kunde.value) visStatus(status, 'Fant ikke kunden. Velg et arbeidssted.', true);
    } catch (feil) {
      kunde.replaceChildren(new Option('Kunder ikke tilgjengelige', ''));
      visStatus(status, feil.message, true);
      felt('hent-kunder').hidden = false;
    }
  }

  felt('hent-kunder').onclick = hentKunder;
  kunde.onchange = velgKunde;
  document.querySelectorAll('#type-valg button').forEach(knapp => {
    knapp.onclick = () => {
      visStatus(status);
      type = knapp.textContent;
      visSteg('prioritet');
    };
  });

  function velgPrioritet(navn) {
    prioritet = navn;
    document.querySelectorAll('#prioritet-valg button').forEach(knapp => {
      knapp.classList.toggle('aktiv', knapp.textContent === navn);
    });
  }

  document.querySelectorAll('#prioritet-valg button').forEach(knapp => {
    knapp.onclick = () => {
      velgPrioritet(knapp.textContent);
      visSteg('send');
    };
  });
  felt('tilbake').onclick = () => {
    visStatus(status);
    visSteg(steg === 'send' ? 'prioritet' : 'type');
  };

  function fjernBilde() {
    bilder.value = '';
    felt('bilde-knapp').textContent = 'Legg til bilde';
    felt('fjern-bilde').hidden = true;
  }

  felt('bilde-knapp').onclick = () => bilder.click();
  felt('fjern-bilde').onclick = fjernBilde;
  bilder.onchange = () => {
    const fil = bilder.files[0];
    visStatus(status);
    if (!fil) return fjernBilde();
    if (!['image/jpeg', 'image/png'].includes(fil.type) || fil.size > 10 * 1024 * 1024 || !fil.size) {
      fjernBilde();
      visStatus(status, 'Velg et JPEG- eller PNG-bilde på maks 10 MB.', true);
      return;
    }
    felt('bilde-knapp').textContent = fil.name;
    felt('fjern-bilde').hidden = false;
  };

  function laasHandlinger(laast) {
    felt('send').disabled = laast;
    felt('tilbake').disabled = laast;
    felt('historikk').disabled = laast;
    kunde.disabled = laast;
  }

  felt('send').onclick = async () => {
    const body = new FormData();
    body.append('kunde_id', kunde.value);
    body.append('type', type);
    body.append('prioritet', prioritet);
    body.append('notat', notat.value.trim());
    if (bilder.files[0]) body.append('bilde', bilder.files[0]);
    laasHandlinger(true);
    felt('registrering').disabled = true;
    visStatus(status, 'Sender …');
    try {
      const { avvik } = await api('/api/avvik', { method: 'POST', body });
      visStatus(status, `Avvik nr. ${avvik.id} er sendt. Se historikk for detaljer.`);
      notat.value = '';
      fjernBilde();
      velgPrioritet('Normal');
      visSteg('type');
    } catch (feil) {
      visStatus(status, feil.message, true);
    } finally {
      laasHandlinger(false);
      felt('registrering').disabled = false;
    }
  };

  function aktiverMikrofon() {
    const Tale = window.SpeechRecognition || window.webkitSpeechRecognition;
    const knapp = felt('mikrofon');
    const hint = felt('mikrofon-tekst');
    if (!Tale) {
      knapp.disabled = true;
      hint.textContent = 'Tale støttes ikke i denne nettleseren.';
      return;
    }
    const tale = new Tale();
    tale.lang = 'nb-NO';
    tale.onresult = e => {
      notat.value = [notat.value, e.results[0][0].transcript].filter(Boolean).join(' ');
    };
    tale.onend = () => {
      laasHandlinger(false);
      knapp.classList.remove('lytter');
      knapp.setAttribute('aria-pressed', 'false');
      if (hint.textContent.startsWith('Lytter')) hint.textContent = '';
    };
    tale.onerror = () => {
      hint.textContent = 'Kunne ikke oppfatte talen. Sjekk mikrofontilgangen og prøv igjen.';
    };
    knapp.onclick = () => {
      if (knapp.classList.contains('lytter')) return tale.stop();
      try {
        tale.start();
        laasHandlinger(true);
        knapp.classList.add('lytter');
        knapp.setAttribute('aria-pressed', 'true');
        hint.textContent = 'Lytter … trykk igjen for å stoppe.';
      } catch {
        hint.textContent = 'Kunne ikke starte mikrofonen.';
      }
    };
  }

  function lagKort(rad) {
    const kort = document.createElement('article');
    const url = `/api/avvik/${rad.id}`;
    function leggTil(tag, klasse, tekst) {
      const element = document.createElement(tag);
      element.className = klasse;
      element.textContent = tekst;
      kort.append(element);
      return element;
    }
    const merke = leggTil('span', 'merke', rad.ferdig ? 'Ferdig' : 'Åpent');
    leggTil('h2', '', `${rad.type} · ${rad.prioritet}`);
    leggTil('p', '', [rad.kunde, rad.adresse].filter(Boolean).join(' – '));
    const dato = new Date(rad.opprettet).toLocaleString('nb-NO', { dateStyle: 'short', timeStyle: 'short' });
    leggTil('p', 'kunde-adresse', [`Nr. ${rad.id}`, rad.navn, dato].filter(Boolean).join(' · '));
    if (rad.notat) leggTil('p', 'historikk-notat', rad.notat);
    if (rad.har_bilde) {
      const lenke = leggTil('a', '', '');
      lenke.href = url + '/bilde';
      lenke.target = '_blank';
      lenke.rel = 'noopener';
      const bilde = new Image();
      bilde.alt = `Vis bilde av avvik nr. ${rad.id}`;
      bilde.loading = 'lazy';
      bilde.onerror = () => { lenke.textContent = 'Kunne ikke vise bildet. Åpne i ny fane.'; };
      bilde.src = lenke.href;
      lenke.append(bilde);
    }
    if (admin && !rad.ferdig) {
      const knapp = leggTil('button', 'knapp-avbryt', 'Marker som ferdig');
      const melding = leggTil('p', 'oppsummering', '');
      melding.hidden = true;
      melding.setAttribute('role', 'status');
      knapp.onclick = async () => {
        knapp.disabled = true;
        visStatus(melding, 'Lagrer …');
        try {
          await api(url + '/ferdig', { method: 'POST' });
          merke.textContent = 'Ferdig';
          knapp.remove();
          melding.remove();
        } catch (feil) {
          visStatus(melding, feil.message, true);
          knapp.disabled = false;
        }
      };
    }
    return kort;
  }

  async function hentAvvik() {
    const melding = felt('historikk-status');
    const liste = felt('avvik-liste');
    liste.replaceChildren();
    felt('hent-avvik').hidden = true;
    visStatus(melding, 'Henter avvik …');
    try {
      const avvik = await api('/api/avvik');
      liste.replaceChildren(...avvik.map(lagKort));
      visStatus(melding, avvik.length ? '' : 'Ingen avvik registrert ennå.');
    } catch (feil) {
      visStatus(melding, feil.message, true);
      felt('hent-avvik').hidden = false;
    }
  }

  felt('hent-avvik').onclick = hentAvvik;
  for (const knapp of [felt('nytt'), felt('historikk')]) {
    knapp.onclick = () => {
      if (knapp.classList.contains('aktiv')) return;
      for (const valg of felt('visning').children) {
        valg.classList.toggle('aktiv', valg === knapp);
        valg.setAttribute('aria-pressed', String(valg === knapp));
      }
      const historikk = knapp === felt('historikk');
      felt('registrering').hidden = historikk;
      felt('historikk-visning').hidden = !historikk;
      visSteg(steg);
      if (historikk) hentAvvik();
    };
  }

  innlogget.then(bruker => {
    admin = bruker.rolle === 'admin';
    felt('historikk').disabled = false;
    hentKunder();
    aktiverMikrofon();
  }).catch(feil => {
    kunde.replaceChildren(new Option('Kunne ikke hente bruker', ''));
    visStatus(status, feil.message, true);
    felt('hent-kunder').onclick = () => location.reload();
    felt('hent-kunder').hidden = false;
  });
})();

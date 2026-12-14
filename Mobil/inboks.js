(() => {
  const felt = id => document.getElementById(id);
  const status = felt('status');
  const skriv = felt('skriv');
  const mottaker = felt('mottaker');
  let meldinger = [];
  let valgt;

  function visStatus(tekst = '', feil = false) {
    status.textContent = tekst;
    status.hidden = !tekst;
    status.classList.toggle('feil', feil);
  }

  function visSide(side) {
    visStatus();
    felt('liste').hidden = side !== 'liste';
    felt('detalj').hidden = side !== 'detalj';
    skriv.hidden = side !== 'skriv';
    window.scrollTo(0, 0);
  }

  function visListe() {
    visSide('liste');
    const liste = felt('meldinger');
    const aktive = meldinger.filter(m => !m.gjort);
    const ferdige = felt('ferdige');
    ferdige.replaceChildren();
    felt('arkiv').hidden = aktive.length === meldinger.length;
    const uleste = aktive.filter(m => m.ulest).length;
    felt('antall').textContent = aktive.length ? `${uleste} ulest${uleste === 1 ? '' : 'e'} av ${aktive.length}` : '';
    felt('tom').hidden = aktive.length > 0;
    liste.replaceChildren();
    for (const melding of meldinger) {
      const knapp = document.createElement('button');
      knapp.type = 'button';
      knapp.className = melding.ulest ? 'melding ulest' : 'melding';
      const fra = document.createElement('span');
      fra.className = 'fra';
      fra.textContent = melding.ulest ? `${melding.fra} · Ulest` : melding.fra;
      const emne = document.createElement('span');
      emne.className = 'emne';
      emne.textContent = melding.tittel;
      knapp.append(fra, emne);
      knapp.onclick = () => apne(melding);
      (melding.gjort ? ferdige : liste).append(knapp);
    }
  }

  async function hentMeldinger() {
    felt('hent').hidden = true;
    visStatus('Henter meldinger …');
    try {
      const bruker = await innlogget;
      meldinger = await api('/api/meldinger');
      visListe();
      if (bruker.rolle === 'admin') {
        felt('ny').hidden = false;
        felt('ny').onclick = hentMottakere;
        felt('hent-brukere').onclick = hentMottakere;
        skriv.onsubmit = sendMelding;
      }
    } catch (feil) {
      visStatus(feil.message, true);
      felt('hent').hidden = false;
    }
  }

  async function lagreStatus(handling) {
    felt('ferdig').disabled = true;
    felt('tilbake').disabled = true;
    visStatus('Lagrer …');
    try {
      await api(`/api/meldinger/${valgt.id}/${handling}`, { method: 'POST' });
      valgt.ulest = false;
      visStatus();
      if (handling === 'ferdig') {
        valgt.gjort = true;
        visListe();
        visStatus('Meldingen er markert som ferdig.');
      }
    } catch (feil) {
      visStatus(feil.message, true);
    } finally {
      felt('ferdig').disabled = false;
      felt('tilbake').disabled = false;
    }
  }

  function apne(melding) {
    valgt = melding;
    visSide('detalj');
    felt('ferdig').hidden = melding.gjort;
    felt('detalj-fra').textContent = melding.fra;
    felt('detalj-tittel').textContent = melding.tittel;
    felt('detalj-tekst').textContent = melding.tekst;
    if (melding.ulest) lagreStatus('lest');
  }

  async function hentMottakere() {
    visSide('skriv');
    visStatus('Henter ansatte …');
    felt('skjema').disabled = true;
    felt('avbryt').disabled = true;
    felt('hent-brukere').hidden = true;
    mottaker.replaceChildren(new Option('Velg ansatt', ''));
    try {
      const brukere = await api('/api/brukere');
      for (const person of brukere) {
        if (person.rolle === 'ansatt') {
          mottaker.add(new Option(`${person.navn} (${person.brukernavn})`, person.id));
        }
      }
      if (mottaker.options.length === 1) {
        visStatus('Ingen ansatte å sende melding til.');
        return;
      }
      visStatus();
      felt('skjema').disabled = false;
    } catch (feil) {
      visStatus(feil.message, true);
      felt('hent-brukere').hidden = false;
    } finally {
      felt('avbryt').disabled = false;
    }
  }

  async function sendMelding(event) {
    event.preventDefault();
    const tittel = felt('tittel').value.trim();
    const tekst = felt('tekst').value.trim();
    if (!tittel || !tekst) {
      visStatus('Skriv både emne og melding.', true);
      felt(tittel ? 'tekst' : 'tittel').focus();
      return;
    }
    felt('skjema').disabled = true;
    felt('avbryt').disabled = true;
    visStatus('Sender …');
    try {
      await api('/api/meldinger', {
        method: 'POST',
        body: { mottaker_id: Number(mottaker.value), tittel, tekst }
      });
      skriv.reset();
      visListe();
      visStatus('Meldingen er sendt.');
    } catch (feil) {
      visStatus(feil.message, true);
    } finally {
      felt('skjema').disabled = false;
      felt('avbryt').disabled = false;
    }
  }

  felt('hent').onclick = () => location.reload();
  felt('tilbake').onclick = visListe;
  felt('ferdig').onclick = () => lagreStatus('ferdig');
  felt('avbryt').onclick = () => {
    skriv.reset();
    visListe();
  };
  hentMeldinger();
})();

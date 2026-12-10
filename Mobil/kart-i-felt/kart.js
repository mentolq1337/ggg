// x og y er plassering i prosent på det lokale illustrasjonskartet.
const arbeidssteder = [
  { navn: 'Ila skole', adresse: 'Skolegata 4', x: 17, y: 44 },
  { navn: 'Elgeseter', adresse: 'Elgeseter gate 12', x: 49, y: 69 },
  { navn: 'Lade næringspark', adresse: 'Ladeveien 8', x: 77, y: 29 }
];

function startKart(rot, steder, startindeks = 0) {
  const lag = rot.querySelector('.kartlag');
  const panel = rot.querySelector('.adressepanel');
  const liste = panel.querySelector('#adresser');
  const visListe = panel.querySelector('.adresseliste-knapp');
  const kort = panel.querySelector('.adressekort');
  const knapper = [];

  function apneListe(apne) {
    liste.hidden = !apne;
    kort.hidden = apne;
    visListe.setAttribute('aria-expanded', String(apne));
  }

  function fremhev(indeks) {
    const sted = steder[indeks];
    kort.querySelector('h2').textContent = sted.navn;
    kort.querySelector('p').textContent = sted.adresse + ', Trondheim';
    for (const [i, par] of knapper.entries()) {
      for (const knapp of par) knapp.setAttribute('aria-pressed', String(i === indeks));
    }
    // Flytt kart og nåler samlet, med kort utslag så nabostedene forblir synlige.
    lag.style.left = (50 - sted.x) * 0.24 + '%';
    lag.style.top = (50 - sted.y) * 0.24 + '%';
  }

  steder.forEach((sted, indeks) => {
    const par = [];
    for (const erRad of [false, true]) {
      const knapp = document.createElement('button');
      knapp.type = 'button';
      knapp.className = erRad ? 'adresserad' : 'kartnal';
      const ikon = document.createElement('i');
      ikon.className = 'nal';
      ikon.setAttribute('aria-hidden', 'true');
      const tekst = document.createElement('span');
      tekst.textContent = sted.navn;
      if (erRad) {
        const adresse = document.createElement('small');
        adresse.textContent = sted.adresse;
        tekst.append(adresse);
      } else {
        knapp.style.left = sted.x + '%';
        knapp.style.top = sted.y + '%';
        knapp.setAttribute('aria-label', 'Vis ' + sted.navn + ' på kartet');
      }
      knapp.append(ikon, tekst);
      knapp.onclick = () => {
        fremhev(indeks);
        apneListe(false);
        if (erRad) visListe.focus();
      };
      (erRad ? liste : lag).append(knapp);
      par.push(knapp);
    }
    knapper.push(par);
  });

  if (!steder.length) {
    kort.textContent = 'Ingen arbeidssteder i dag.';
    visListe.hidden = true;
    return;
  }
  visListe.onclick = () => apneListe(liste.hidden);
  panel.onkeydown = event => {
    if (event.key === 'Escape' && !liste.hidden) {
      apneListe(false);
      visListe.focus();
    }
  };
  fremhev(steder[startindeks] ? startindeks : 0);
}

startKart(document.querySelector('.feltkart'), arbeidssteder, 1);

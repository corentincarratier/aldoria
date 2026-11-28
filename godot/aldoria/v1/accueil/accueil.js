'use strict';
function monterAccueil(root, {destinations, moderator = false} = {}) {
  const studio = Boolean(destinations);
  root.classList.add('accueil');
  root.innerHTML = `
    <div class="astres" aria-hidden="true">${[['12%',7,-2],['34%',9,2.5],['58%',8,-3],['76%',10,1.2],['90%',7.5,-1]].map(([x,d,w]) =>
      `<i style="--x:${x};--d:${d}s;--w:${w}s"></i>`).join('')}</div>
    <div class="composition">
      <header><p class="surtitre"><span aria-hidden="true">✦</span> ${studio ? 'Espace concepteur' : 'Les Étoiles tombées'}</p>
      <h1>Aldoria${studio ? '' : ' <small>V1</small>'}</h1></header>
      <nav class="choix" aria-label="Menu principal"></nav>
      <section class="preferences" aria-labelledby="titre-reglages" hidden>
        <div class="entete"><h2 id="titre-reglages">Réglages</h2><button type="button" class="retour">← Retour</button></div>
        <div class="categories" aria-label="Catégories de réglages"></div>
        <div data-page="Graphismes"><div class="graphics"></div>
          ${moderator ? '<label class="case"><input type="checkbox" id="accueil-fps"> Afficher les FPS</label>' : ''}</div>
        <div data-page="Audio" hidden><label class="case"><input type="checkbox" id="accueil-son"> Activer le son</label></div>
        <div data-page="Commandes" hidden><dl class="touches"></dl></div>
      </section>
    </div>`;
  const menu = root.querySelector('.choix');
  if (studio) {
    for (const [index, entry] of destinations.entries()) {
      const link = document.createElement('a');
      link.href = entry.href;
      link.textContent = entry.label;
      if (!index) link.className = 'prioritaire';
      menu.append(link);
    }
  } else {
    menu.innerHTML = `<button id="hContinue" class="prioritaire">Continuer la partie</button>
      <p id="hSave" aria-live="polite"></p><button id="hNew">Nouvelle partie</button>`;
  }
  const open = document.createElement('button');
  open.textContent = 'Réglages';
  menu.append(open);
  const panel = root.querySelector('.preferences');
  const categories = panel.querySelector('.categories');
  function select(name) {
    for (const b of categories.children) b.setAttribute('aria-pressed', String(b.textContent === name));
    for (const section of panel.querySelectorAll('[data-page]')) section.hidden = section.dataset.page !== name;
  }
  for (const name of ['Graphismes', 'Audio', 'Commandes']) {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => select(name);
    categories.append(b);
  }
  const bindings = [
    ['ZQSD / WASD · flèches', 'Se déplacer'], ['Souris · clic gauche', 'Viser et attaquer (maintenir pour charger)'],
    ['Espace', 'Esquiver'], ['R', 'Parer'], ['Maj', 'Avancer discrètement'],
    ['1 · 2 · 3 · 4', 'Utiliser une capacité (maintenir pour viser)'], ['Clic droit', 'Annuler la visée de capacité'],
    ['E', 'Ouvrir le profil et l’inventaire'], ['F', 'Interagir ou parler'], ['M', 'Ouvrir la carte'],
    ['T', 'Ouvrir l’arbre de compétences'], ['Échap', 'Pause ou retour']
  ];
  for (const [keys, action] of bindings) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = keys; dd.textContent = action;
    panel.querySelector('.touches').append(dt, dd);
  }
  function close() {
    panel.hidden = true;
    menu.hidden = false;
    open.focus();
  }
  open.onclick = () => {
    select('Graphismes');
    menu.hidden = true;
    panel.hidden = false;
    root.dispatchEvent(new Event('reglages'));
    categories.firstElementChild.focus();
  };
  panel.querySelector('.retour').onclick = close;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); close(); }
  });
}

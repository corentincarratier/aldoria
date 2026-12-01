import {creerVue, pose, vecteur} from './vue.js?v=mobilier-brune';

const $ = id => document.getElementById(id);
const etiquette = (tag, contenu) => Object.assign(document.createElement(tag), {textContent: contenu});
const cle = 'aldoria.environment.studio.v1';
const initial = asset => ({asset, position: [0,0,0], rotation: [0,0,0], echelle: [1,1,1], matiere: null});
const idLocal = () => crypto.randomUUID();
const normaliser = valeur => valeur.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu, '');
const arrondi = valeur => Number(valeur.toFixed(5));
const niveaux = ['','Composant','Assemblage','Structure complète'];
const maisonsRetirees = new Set(['maison', 'maison-sans-debords']);
const identifiantActuel = id => maisonsRetirees.has(id) ? 'maison-brune' : id;
const projet = lireProjet();
const favoris = new Set(projet.favoris);
const assets = new Map(), materiaux = new Map();
const annulations = [], retablissements = [];
let items = projet.items;
let cases = new Set();
let selection = 'maison-brune', cible = null, variante = '', mode = 'apercu', categorie = '';
let vue;

function lireProjet() {
  try {
    const data = JSON.parse(localStorage.getItem(cle));
    if (data?.version === 1 && Array.isArray(data.items) && Array.isArray(data.assemblages) && Array.isArray(data.favoris)) {
      for (const item of data.items) item.asset = identifiantActuel(item.asset);
      for (const assemblage of data.assemblages) {
        for (const element of assemblage.elements) element.asset = identifiantActuel(element.asset);
        assemblage.dependances = [...new Set(assemblage.elements.map(element => element.asset))];
      }
      data.favoris = data.favoris.map(identifiantActuel);
      return data;
    }
  } catch (error) {
    console.warn('Le projet local est illisible.', error);
  }
  return {version: 1, items: [], favoris: [], assemblages: []};
}

function persister() {
  try {
    localStorage.setItem(cle, JSON.stringify({...projet, items, favoris: [...favoris]}));
  } catch (error) {
    $('etat').textContent = 'Le stockage local est indisponible. Exportez la scène pour la conserver.';
    console.warn(error);
  }
}

function labels(catalogue) {
  for (const nom of ['', ...catalogue.categories]) {
    const b = etiquette('button', nom || 'Tout');
    b.type = 'button';
    b.dataset.categorie = nom;
    b.addEventListener('click', () => {
      categorie = nom;
      sousCategories();
      cartes();
    });
    $('categories').append(b);
  }
}

function ajouterOption(select, valeur, libelle = valeur) {
  select.add(new Option(libelle, valeur));
}

function sousCategories() {
  const champ = $('sous-categories');
  champ.replaceChildren(new Option('Toutes les sous-catégories', ''));
  const valeurs = [...new Set([...assets.values(), ...materiaux.values()].filter(a => !categorie || a.categorie === categorie).map(a => a.sousCategorie))];
  for (const nom of valeurs.sort((a,b) => a.localeCompare(b, 'fr'))) ajouterOption(champ, nom);
  champ.disabled = !valeurs.length;
}

function cartes() {
  for (const b of $('categories').children) b.setAttribute('aria-pressed', b.dataset.categorie === categorie);
  const recherche = normaliser($('recherche').value.trim());
  const sous = $('sous-categories').value, statut = $('statuts').value;
  const liste = [...assets.values(), ...materiaux.values()].filter(a =>
    (!categorie || a.categorie === categorie) && (!sous || sous === a.sousCategorie) &&
    (!statut || statut === a.statut) && (!$('favoris').checked || favoris.has(a.id)) &&
    normaliser([a.nom,a.id,a.categorie,a.sousCategorie].join(' ')).includes(recherche)
  );
  $('compte').textContent = liste.length + (liste.length === 1 ? ' ressource' : ' ressources');
  $('cartes').replaceChildren(...liste.map(a => {
    const conteneur = etiquette('div', '');
    conteneur.className = 'carte';
    const bouton = etiquette('button', '');
    bouton.type = 'button';
    bouton.setAttribute('aria-pressed', selection === a.id);
    bouton.addEventListener('click', () => choisir(a.id));
    if (a.miniature) {
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = a.miniature;
      bouton.append(img);
    } else {
      const fond = etiquette('span', '');
      fond.className = 'pastille';
      if (a.couleur) fond.style.background = a.couleur;
      bouton.append(fond);
    }
    const titre = etiquette('span', a.nom);
    titre.className = 'libelle';
    bouton.append(titre);
    const etoile = etiquette('button', favoris.has(a.id) ? '★' : '☆');
    etoile.type = 'button';
    etoile.className = 'etoile';
    etoile.setAttribute('aria-label', 'Favori · ' + a.nom);
    etoile.setAttribute('aria-pressed', favoris.has(a.id));
    etoile.addEventListener('click', () => {
      if (favoris.has(a.id)) favoris.delete(a.id); else favoris.add(a.id);
      persister();
      cartes();
      [...$('cartes').querySelectorAll('button.etoile')].find(b => b.getAttribute('aria-label') === etoile.getAttribute('aria-label'))?.focus();
    });
    conteneur.append(bouton, etoile);
    return conteneur;
  }));
}

function choisir(id) {
  selection = id;
  variante = '';
  if (mode === 'compare') mode = 'apercu';
  cartes();
  actualiser(true);
}

function details(asset, actif) {
  const a = actif ? assets.get(actif.asset) : asset;
  const corps = $('details');
  corps.replaceChildren();
  if (!a) return;
  corps.append(etiquette('h3', a.nom));
  const infos = etiquette('p', [a.categorie, a.sousCategorie, a.niveau && niveaux[a.niveau]].filter(Boolean).join(' · '));
  infos.className = 'secondaire';
  corps.append(infos);
  const liste = document.createElement('dl');
  const propriete = (titre, valeur) => {
    if (!valeur && valeur !== 0) return;
    const groupe = document.createElement('div');
    groupe.append(etiquette('dt', titre), etiquette('dd', valeur));
    liste.append(groupe);
  };
  propriete('Statut', a.statut);
  propriete('Dimensions', a.dimensions && a.dimensions.map(n => n.toLocaleString('fr', {maximumFractionDigits: 2})).join(' × ') + ' m');
  propriete('Triangles', a.triangles?.toLocaleString('fr'));
  propriete('Collisions', a.collision);
  if (a.connexions) propriete('Connexions', a.connexions.map(p => p.type + ' · ' + p.id).join(', ') || 'Aucune');
  if (a.materiaux) {
    const materiaux = a.materiaux.filter(n => !/^Material(_|$)/.test(n));
    propriete('Matériaux', (materiaux.length ? materiaux : ['Finitions incorporées']).slice(0,12).join(', '));
  }
  propriete('Dépendances', a.dependances?.join(', '));
  propriete('Identifiant', a.id);
  propriete('Source Blender', a.blender?.split('/').at(-1));
  propriete('Scène Godot', a.godot);
  if (a.couleur) {
    propriete('Couleur', a.couleur);
    propriete('Rugosité', a.rugosite);
  }
  corps.append(liste);
}

function affichage(recentrer) {
  const asset = assets.get(selection);
  const materiau = mode === 'apercu' ? materiaux.get(selection) : null;
  const echantillon = $('echantillon');
  echantillon.hidden = !materiau;
  echantillon.replaceChildren();
  if (materiau?.miniature) {
    const image = new Image();
    image.src = materiau.miniature;
    image.alt = 'Texture · ' + materiau.nom;
    echantillon.append(image);
  } else if (materiau) {
    const fond = etiquette('div', '');
    fond.className = 'pastille';
    fond.style.background = materiau.couleur;
    echantillon.append(fond);
  }
  for (const id of ['camera','grille','carmine','cadrer']) $(id).disabled = !!materiau;
  const afficher = mode === 'assemblage' ? items : asset ? [initial(asset.id)] : [];
  const compare = mode === 'compare' && variante ? initial(variante) : null;
  $('nom-vue').textContent = mode === 'assemblage' ? 'Scène de construction' : (asset || materiau)?.nom || '';
  $('nom-comparaison').textContent = compare ? assets.get(variante).nom : '';
  vue?.afficher(afficher, compare, assets, recentrer, mode !== "assemblage" && asset?.id === "forge" ? Math.PI + .59 : undefined);
}

function actualiser(recentrer = false) {
  const asset = assets.get(selection);
  const actif = mode === 'assemblage' ? items.find(i => i.id === cible) : null;
  const origineVariantes = actif ? assets.get(actif.asset) : asset;
  const autres = [...assets.values()].filter(a => a.famille && a.famille === origineVariantes?.famille && a.id !== origineVariantes.id);
  for (const tab of ['apercu','assemblage','compare']) $(tab).setAttribute('aria-pressed', mode === tab);
  $('compare').disabled = !asset?.famille;
  $('variante').hidden = !autres.length;
  $('remplacer').hidden = !actif;
  $('choix-variante').replaceChildren(...autres.map(a => new Option(a.nom, a.id)));
  if (!autres.some(a => a.id === variante)) variante = autres[0]?.id || '';
  if (variante) $('choix-variante').value = variante;
  $('construction').hidden = mode !== 'assemblage';
  $('transformations').hidden = !actif;
  const materiau = materiaux.get(selection);
  $('ajouter').disabled = !asset && !(materiau && actif);
  $('ajouter').textContent = materiau ? 'Appliquer à la sélection' : 'Ajouter à la scène';
  details(asset || materiau, actif);
  $('objets').replaceChildren(...items.map(item => {
    const label = document.createElement('label');
    const coche = Object.assign(document.createElement('input'), {type: 'checkbox', checked: cases.has(item.id)});
    coche.addEventListener('change', () => {
      if (coche.checked) { cases.add(item.id); cible = item.id; }
      else { cases.delete(item.id); if (cible === item.id) cible = [...cases].at(-1); }
      actualiser();
    });
    label.append(coche, ' ' + assets.get(item.asset).nom);
    return label;
  }));
  $('annuler').disabled = !annulations.length;
  $('retablir').disabled = !retablissements.length;
  $('dupliquer').disabled = $('supprimer').disabled = !cases.size;
  $('sauver').disabled = $('export').disabled = !items.length;
  if (actif) remplirTransformations(actif);
  affichage(recentrer);
}

function appliquer(mutateur, recentrer = false) {
  annulations.push(structuredClone(items));
  if (annulations.length > 100) annulations.shift();
  retablissements.length = 0;
  mutateur();
  persister();
  actualiser(recentrer);
}

function historique(source, arrivee) {
  if (!source.length) return;
  arrivee.push(structuredClone(items));
  items = source.pop();
  cases = new Set([...cases].filter(id => items.some(i => i.id === id)));
  cible = [...cases].at(-1);
  persister();
  actualiser();
}

function voisins(item) {
  const source = assets.get(item.asset);
  if (!source.connexions?.length) return [];
  const matrice = pose(item).matrix;
  const propositions = [];
  for (const autre of items) {
    if (autre.id === item.id || cases.has(autre.id)) continue;
    const autreMatrice = pose(autre).matrix;
    for (const point of source.connexions) {
      const pos = vecteur(point.position).applyMatrix4(matrice);
      const dir = vecteur(point.direction).transformDirection(matrice);
      for (const voisin of assets.get(autre.asset).connexions || []) {
        if (point.type !== voisin.type) continue;
        const direction = vecteur(voisin.direction).transformDirection(autreMatrice);
        if (dir.dot(direction) > -.75) continue;
        const ecart = vecteur(voisin.position).applyMatrix4(autreMatrice).sub(pos);
        propositions.push(ecart);
      }
    }
  }
  return propositions.sort((a,b) => a.lengthSq() - b.lengthSq());
}

function raccorder(item, limite) {
  const ecart = voisins(item)[0];
  if (!ecart || ecart.length() > limite) return;
  for (const autre of items.filter(i => cases.has(i.id))) autre.position = vecteur(autre.position).add(ecart).toArray().map(arrondi);
}

function remplirTransformations(item) {
  for (const champ of $('axes').querySelectorAll('input')) champ.value = arrondi(item[champ.dataset.prop][Number(champ.dataset.axe)]);
  $('finition').value = item.matiere?.id || '';
  $('teinte').value = item.matiere?.couleur || '#ffffff';
  $('rugosite').value = item.matiere?.rugosite ?? .9;
  $('aligner').disabled = !voisins(item).length;
}

function appliquerFinition(matiere) {
  appliquer(() => {
    for (const item of items.filter(i => cases.has(i.id))) item.matiere = matiere;
  });
}

function construireChamps() {
  for (const [prop, nom, pas] of [['position','Position · m',.05],['rotation','Rotation · °',1],['echelle','Échelle',.05]]) {
    $('axes').append(etiquette('span', nom));
    const ligne = document.createElement('div');
    ligne.className = 'axes';
    for (const [index, axe] of [...'XYZ'].entries()) {
      const label = etiquette('label', axe);
      const champ = Object.assign(document.createElement('input'), {type: 'number', step: pas});
      champ.setAttribute('aria-label', nom + ' ' + axe);
      champ.dataset.prop = prop; champ.dataset.axe = index;
      champ.addEventListener('change', () => {
        const actif = items.find(i => i.id === cible);
        let valeur = champ.valueAsNumber;
        if (!actif || !Number.isFinite(valeur) || (prop === 'echelle' && Math.abs(valeur) < .001)) {
          if (actif) remplirTransformations(actif);
          return;
        }
        const grille = prop === 'position' && $('pas-position').checked ? .25 : prop === 'rotation' && $('pas-angle').checked ? 15 : 0;
        if (grille) valeur = Math.round(valeur / grille) * grille;
        const delta = valeur - actif[prop][index];
        const facteur = valeur / actif[prop][index];
        appliquer(() => {
          for (const i of items.filter(i => cases.has(i.id))) i[prop][index] = arrondi(prop === 'echelle' ? i[prop][index] * facteur : i[prop][index] + delta);
          if ($('aimant').checked && prop !== 'echelle') raccorder(actif, .55);
        });
      });
      label.append(champ);
      ligne.append(label);
    }
    $('axes').append(ligne);
  }
}

function sauver() {
  const nom = $('nom-assemblage').value.trim();
  if (!nom) { $('nom-assemblage').focus(); return; }
  const niveau = Number($('niveau-assemblage').value);
  const composants = structuredClone(cases.size ? items.filter(i => cases.has(i.id)) : items);
  const ancrage = composants[0].position;
  for (const item of composants) item.position = item.position.map((v,i) => arrondi(v-ancrage[i]));
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const item of composants) {
    const bornes = assets.get(item.asset).bornes;
    const matrice = pose(item).matrix;
    for (let coin = 0; coin < 8; coin++) {
      const valeurs = vecteur(low.map((_, axe) => bornes[Number(!!(coin & (1 << axe)))][axe])).applyMatrix4(matrice).toArray();
      valeurs.forEach((v, axe) => { low[axe] = Math.min(low[axe], v); high[axe] = Math.max(high[axe], v); });
    }
  }
  const asset = {
    id: 'assemblage-' + idLocal(), nom, categorie: 'Bâtiments', sousCategorie: 'Assemblages enregistrés', niveau,
    statut: 'Proposition', elements: composants,
    bornes: [low,high], dimensions: high.map((v, axe) => arrondi(v-low[axe])),
    collision: 'Selon les composants',
    triangles: composants.reduce((total,i) => total + assets.get(i.asset).triangles, 0),
    dependances: [...new Set(composants.map(i => i.asset))],
  };
  projet.assemblages.push(asset);
  assets.set(asset.id, asset);
  persister();
  $('recherche').value = '';
  $('statuts').value = '';
  $('favoris').checked = false;
  categorie = 'Bâtiments';
  sousCategories();
  $('sous-categories').value = asset.sousCategorie;
  choisir(asset.id);
}

function exporter() {
  const ressources = new Map();
  const lignes = [];
  const script = 'res://bibliotheque/finition.gd';
  function res(chemin, type) {
    if (!ressources.has(chemin)) ressources.set(chemin, '[ext_resource type="' + type +
      '" path="' + chemin + '" id="' + (ressources.size + 1) + '"]');
    return 'ExtResource("' + ([...ressources.keys()].indexOf(chemin) + 1) + '")';
  }
  function ajouter(item, parent, index) {
    const asset = assets.get(item.asset);
    const nom = 'Objet' + (index + 1);
    const useWrapper = asset.elements || item.matiere;
    const noeud = '[node name="' + nom + '" parent="' + parent + '"';
    lignes.push(noeud + (useWrapper ? ' type="Node3D"]' : ' instance=' + res(asset.godot, 'PackedScene') + ']'));
    const matrice = pose(item).matrix.elements;
    lignes.push('transform = Transform3D(' + [0,1,2,4,5,6,8,9,10,12,13,14].map(i => arrondi(matrice[i])).join(', ') + ')');
    if (item.matiere) {
      const {couleur, rugosite, metal} = item.matiere;
      lignes.push('script = ' + res(script, 'Script'));
      lignes.push('teinte = Color(' + [1,3,5].map(i => parseInt(couleur.slice(i,i+2),16)/255).join(', ') + ', 1)');
      lignes.push('rugosite = ' + rugosite, 'metal = ' + (metal ?? -1));
    }
    lignes.push('');
    if (useWrapper) {
      const chemin = parent === '.' ? nom : parent + '/' + nom;
      if (asset.elements) asset.elements.forEach((element,i) => ajouter(element, chemin, i));
      else lignes.push('[node name="Modele" parent="' + chemin + '" instance=' + res(asset.godot, 'PackedScene') + ']', '');
    }
  }
  items.forEach((item,index) => ajouter(item, '.', index));
  const texte = ['[gd_scene format=3]', '', ...ressources.values(), '', '[node name="Assemblage" type="Node3D"]', '', ...lignes].join('\n');
  const url = URL.createObjectURL(new Blob([texte], {type:'text/plain;charset=utf-8'}));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = normaliser($('nom-assemblage').value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'assemblage';
  lien.download += '.tscn';
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function lancer() {
  const response = await fetch('catalogue.json?v=mobilier-brune');
  if (!response.ok) throw new Error('Catalogue HTTP ' + response.status);
  const catalogue = await response.json();
  for (const a of [...catalogue.assets, ...projet.assemblages]) assets.set(a.id, a);
  for (const m of catalogue.materiaux) {
    materiaux.set(m.id, {...m, categorie:'Matériaux', sousCategorie:'Finitions', statut:'Proposition',
      godot:'res://bibliotheque/materiaux/' + m.id + '.tres'});
    ajouterOption($('finition'), m.id, m.nom);
  }
  items = items.filter(i => assets.has(i.asset));
  labels(catalogue);
  sousCategories();
  construireChamps();
  const demande = identifiantActuel(new URLSearchParams(location.search).get('asset'));
  if (assets.has(demande) || materiaux.has(demande)) selection = demande;
  cartes();
  try {
    vue = await creerVue($('vue'), $('plateau'), $('etat'));
  } catch (error) {
    $('etat').textContent = 'Aperçu 3D indisponible. Le catalogue et l’export Godot restent accessibles.';
    console.error(error);
  }
  actualiser(true);
  for (const id of ['recherche','sous-categories','statuts','favoris']) $(id).addEventListener('input', cartes);
  for (const tab of ['apercu','assemblage','compare']) $(tab).onclick = () => { mode = tab; actualiser(true); };
  $('choix-variante').onchange = () => {
    variante = $('choix-variante').value;
    if (mode !== 'assemblage') { mode = 'compare'; actualiser(true); }
  };
  $('remplacer').onclick = () => appliquer(() => {
    const actif = items.find(i => i.id === cible);
    actif.asset = $('choix-variante').value;
  });
  $('camera').onchange = () => vue?.camera($('camera').value);
  $('grille').onchange = () => vue?.grille($('grille').checked);
  $('carmine').onchange = () => vue?.carmine($('carmine').checked);
  $('cadrer').onclick = () => vue?.cadrer();
  $('ajouter').onclick = () => {
    if (materiaux.has(selection)) { appliquerFinition(materiaux.get(selection)); return; }
    appliquer(() => {
      const article = {...initial(selection), id: idLocal()};
      article.position[0] = items.length ? Math.max(...items.map(i => i.position[0] + (assets.get(i.asset).dimensions?.[0] || 2)/2)) + (assets.get(selection).dimensions?.[0] || 2)/2 + .25 : 0;
      items.push(article);
      cible = article.id; cases = new Set([cible]); mode = 'assemblage';
    }, true);
  };
  $('annuler').onclick = () => historique(annulations, retablissements);
  $('retablir').onclick = () => historique(retablissements, annulations);
  $('dupliquer').onclick = () => appliquer(() => {
    const copies = structuredClone(items.filter(i => cases.has(i.id)));
    for (const i of copies) { i.id = idLocal(); i.position[2] += 1; }
    items.push(...copies);
    cases = new Set(copies.map(i => i.id)); cible = [...cases].at(-1);
  }, true);
  $('supprimer').onclick = () => appliquer(() => {
    items = items.filter(i => !cases.has(i.id)); cases.clear(); cible = null;
  }, true);
  $('miroir').onclick = () => appliquer(() => {
    for (const i of items.filter(i => cases.has(i.id))) i.echelle[0] *= -1;
  });
  $('aligner').onclick = () => appliquer(() => raccorder(items.find(i => i.id === cible), Infinity));
  $('finition').onchange = () => appliquerFinition(materiaux.get($('finition').value) || null);
  const modifierFinition = () => appliquerFinition({id:'', couleur:$('teinte').value,
    rugosite: Math.min(1, Math.max(0, $('rugosite').valueAsNumber || 0)), metal: null});
  $('teinte').onchange = $('rugosite').onchange = modifierFinition;
  $('sauver').onclick = sauver;
  $('export').onclick = exporter;
  document.addEventListener('keydown', event => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z' || event.target.matches('input, textarea, select')) return;
    if (mode !== 'assemblage') return;
    event.preventDefault();
    event.shiftKey ? $('retablir').click() : $('annuler').click();
  });
}

lancer().catch(error => {
  $('etat').textContent = 'Le catalogue n’a pas pu être chargé.';
  console.error(error);
});

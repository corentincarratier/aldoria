import * as T from '../../assets/carmine-3d/web/moteur.js';

const $ = id => document.getElementById(id);
const canvas = $('vue');
const cadre = $('cadre-3d');
const nomsPieces = { chemise: 'Chemise', pantalon: 'Pantalon', veste: 'Veste', chaussures: 'Chaussures' };
const controles = Object.fromEntries(Object.keys(nomsPieces).map(id => [id, $(id)]));
const caches = new Map();
const tenues = new Map();
const loader = new T.GLTFLoader();
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 24);
const scene = new T.Scene();
let renderer, actif, personnage, glissement, vueEnJeu;
let selection = 0;
let instant;
let dimensions;

function preparerScene() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#334448');
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const soleil = new T.DirectionalLight('#ffe9cf', 2.4);
  soleil.position.set(-3, 5, 4);
  const fond = new T.DirectionalLight('#d2e1fc', 1.1);
  fond.position.set(2, 2, -3);
  const sol = new T.Mesh(new T.PlaneGeometry(40, 40),
    new T.MeshStandardMaterial({ color: '#505854', roughness: 1 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = -.018;

  const ombre = document.createElement('canvas');
  ombre.width = ombre.height = 64;
  const pinceau = ombre.getContext('2d');
  const degrade = pinceau.createRadialGradient(32, 32, 0, 32, 32, 32);
  degrade.addColorStop(0, '#101615a6');
  degrade.addColorStop(1, '#10161500');
  pinceau.fillStyle = degrade;
  pinceau.fillRect(0, 0, 64, 64);
  const contact = new T.Mesh(new T.PlaneGeometry(1.2, 1),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(ombre), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -.014;
  scene.add(soleil, fond, new T.HemisphereLight('#e4edeb', '#897568', 1.85), sol, contact);
}

function dessiner() {
  const { clientWidth: largeur, clientHeight: hauteur } = cadre;
  if (!renderer || !largeur || !hauteur) return;
  const taille = largeur + ":" + hauteur;
  if (taille !== dimensions) {
    renderer.setSize(largeur, hauteur, false);
    dimensions = taille;
  }

  const angle = Number($('angle').value) * Math.PI / 180;
  const span = vueEnJeu ? 9.2 / .73 : Math.max(2.15, 1.75 * hauteur / largeur);
  const visee = new T.Vector3(0, vueEnJeu ? 0 : .87, 0);
  camera.position.set(vueEnJeu ? 0 : Math.sin(angle) * 6,
    vueEnJeu ? 8 : .94, vueEnJeu ? 0 : Math.cos(angle) * 6).add(visee);
  camera.up.set(vueEnJeu ? Math.sin(angle) : 0, vueEnJeu ? 0 : 1, vueEnJeu ? Math.cos(angle) : 0);
  camera.lookAt(visee);
  camera.top = span / 2;
  camera.bottom = -camera.top;
  camera.right = camera.top * largeur / hauteur;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

function animer(temps) {
  if (actif && $('prise').value && instant !== undefined) {
    actif.mixer.update(Math.min(.05, (temps - instant) / 1000));
    dessiner();
  }
  instant = temps;
  requestAnimationFrame(animer);
}

async function charger(nom) {
  const url = new URL('../../assets/character-studio/rpg/' + nom + '.glb', import.meta.url);
  url.search = new URL(import.meta.url).search;
  const { scene: modele, animations } = await loader.loadAsync(url.href);
  const pieces = Object.fromEntries(Object.entries(nomsPieces).map(([id, label]) => [id, modele.getObjectByName(label)]));
  const peau = new Map();
  modele.traverse(noeud => {
    if (!noeud.isMesh) return;
    if (noeud.isSkinnedMesh) noeud.frustumCulled = false;
    const categorie = noeud.material.name;
    if (categorie.startsWith('Peau_')) peau.set(categorie, noeud);
  });
  const clips = new Map(animations.map(clip => [clip.name, clip]));
  if (Object.values(pieces).some(piece => !piece) ||
      !['Peau_Chemise', 'Peau_Pantalon', 'Peau_Commune', 'Peau_Chaussures'].every(id => peau.has(id)) ||
      !['Marche', 'Course', 'Salut'].every(id => clips.has(id))) {
    throw new Error('Le mannequin ou ses prises sont incomplets.');
  }
  return { modele, pieces, peau, clips, mixer: new T.AnimationMixer(modele) };
}

function appliquerTenue() {
  if (!actif) return;
  const tenue = Object.fromEntries(Object.entries(controles).map(([id, input]) => [id, input.checked]));
  tenues.set(personnage, tenue);
  for (const [id, piece] of Object.entries(actif.pieces)) piece.visible = tenue[id];
  actif.peau.get('Peau_Chemise').visible = !tenue.chemise;
  actif.peau.get('Peau_Pantalon').visible = !tenue.pantalon;
  actif.peau.get('Peau_Commune').visible = !tenue.chemise && !tenue.pantalon;
  actif.peau.get('Peau_Chaussures').visible = !tenue.chaussures;
  dessiner();
}

function appliquerPrise() {
  if (!actif) return;
  const prise = $('prise').value;
  actif.mixer.stopAllAction();
  const action = actif.mixer.clipAction(actif.clips.get(prise || 'Salut')).reset().play();
  action.paused = !prise;
  actif.mixer.update(0);
  dessiner();
}

async function afficher(nom) {
  const demande = ++selection;
  $('habits').disabled = $('prise').disabled = true;
  $('etat').textContent = 'Chargement du mannequin…';
  if (!caches.has(nom)) {
    caches.set(nom, charger(nom).catch(error => {
      caches.delete(nom);
      throw error;
    }));
  }
  try {
    const suivant = await caches.get(nom);
    if (demande !== selection) return;
    if (actif) scene.remove(actif.modele);
    actif = suivant;
    personnage = nom;
    scene.add(actif.modele);
    for (const [id, input] of Object.entries(controles)) input.checked = tenues.get(nom)?.[id] ?? true;
    appliquerTenue();
    appliquerPrise();
    $('habits').disabled = $('prise').disabled = false;
    $('etat').textContent = '';
  } catch (error) {
    if (demande === selection) $('etat').textContent = 'Le mannequin ne se charge pas. Sélectionne un autre personnage ou recharge la page.';
    console.error(error);
  }
}

$('personnages').addEventListener('change', event => afficher(event.target.value));
$('habits').addEventListener('change', appliquerTenue);
$('prise').addEventListener('change', appliquerPrise);
$('angle').addEventListener('input', dessiner);
$('echelle').addEventListener('click', event => {
  vueEnJeu = !vueEnJeu;
  event.currentTarget.setAttribute('aria-pressed', String(vueEnJeu));
  event.currentTarget.textContent = vueEnJeu ? 'Retour au portrait' : 'Vue en jeu';
  dessiner();
});
canvas.addEventListener('pointerdown', event => {
  glissement = event.clientX;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (glissement === undefined) return;
  $('angle').value = ((Number($('angle').value) + event.clientX - glissement) % 360 + 360) % 360;
  glissement = event.clientX;
  dessiner();
});
canvas.addEventListener('lostpointercapture', () => { glissement = undefined; });

try {
  preparerScene();
  new ResizeObserver(dessiner).observe(cadre);
  requestAnimationFrame(animer);
  await afficher('carmine');
} catch (error) {
  $('etat').textContent = 'L’aperçu 3D est indisponible sur ce navigateur.';
  console.error(error);
}

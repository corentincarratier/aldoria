import * as T from '../../assets/carmine-3d/web/moteur.js';

import {chemiseDeBrom} from './chemise.js';
import {habiller} from './references.js';
const $ = id => document.getElementById(id);
const noms = ['Brom', 'Carmine'];
const params = new URLSearchParams(location.search);
let initial;
try { initial = JSON.parse(params.get('profil')); } catch {}
const reference = initial?.personnage || params.get('reference');
const nomReference = noms.includes(reference) ? reference : '';
const assets = new URL('../../assets/character-studio/', import.meta.url);
const canvas = $('vue');
const cadre = $('cadre-3d');
const status = $('etat');
const storageKey = 'aldoria.studio.profils.v1';
const labels = {
  morphologie: 'Morphologie', visage: 'Visage', coiffure: 'Coiffure', barbe: 'Barbe',
  carnation: 'Carnation', vetement: 'Vêtement', accessoire: 'Accessoire', animation: 'Animation',
};
const keys = Object.keys(labels);
let catalogue, model, mixer, action, previousClip, current, renderer, scene, camera;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let gameScale = false;
let drag;
let saved = {};
const materials = new Map();
const modules = new Set();

function normaliser(value) {
  if (value?.personnage && noms.includes(value.personnage) && value.version === catalogue.version) {
    if (!Array.isArray(value.retires) || !value.retires.every(v => typeof v === 'string') ||
        typeof value.animation !== 'string') throw new Error('Tenue invalide.');
    return {version: catalogue.version, personnage: value.personnage,
      chemise: value.chemise === 'forge' ? 'forge' : 'origine',
      morphologie: Object.hasOwn(catalogue.morphologie,value.morphologie) ? value.morphologie : 'standard',
      nom: String(value.nom || value.personnage).slice(0,60), retires: [...new Set(value.retires)], animation: value.animation};
  }
  if (value?.version !== catalogue.version || keys.some(k => typeof value[k] !== "string" || !Object.hasOwn(catalogue[k], value[k]))) {
    throw new Error('Ce fichier ne correspond pas au catalogue du studio.');
  }
  const name = typeof value.nom === 'string' ? value.nom.trim().slice(0, 60) : '';
  return {version: catalogue.version, nom: name || 'Sans nom',
    ...Object.fromEntries(keys.map(k => [k, value[k]]))};
}

function options(select, entries) {
  select.replaceChildren(...entries.map(([value, nom]) => new Option(nom, value)));
}

function listeProfils(selected = '') {
  options($('profil'), [['', 'Composition libre'],
    ...Object.entries(catalogue.profils).map(([key, p]) => ['metier:' + key, p.nom]),
    ...noms.map(nom => ['personnage:' + nom, nom]),
    ...Object.values(saved).map(p => ['local:' + p.nom, p.nom])]);
  $('profil').value = selected;
}

function afficherProfil(profile) {
  current = normaliser(profile);
  if ((current.personnage || '') !== nomReference) {
    const url = new URL(location.href);
    url.searchParams.delete('reference');
    url.searchParams.set('profil', JSON.stringify(current));
    location.assign(url);
    return;
  }
  $('nom').value = current.nom;
  if (nomReference) {
    const animation = current.animation;
    $('chemise').value = current.chemise;
    $('chemise').dispatchEvent(new Event('change'));
    const retires = new Set(current.retires);
    $('morphologie').value = current.morphologie;
    reglerStature();
    for (const input of $('habits').querySelectorAll('input')) {
      const visible = !retires.has(input.value);
      if (visible !== input.checked) input.click();
    }
    if ([...$('prise').options].some(o => o.value === animation)) $('prise').value = animation;
    current.animation = $('prise').value;
    $('prise').onchange();
    return;
  }
  for (const key of keys) $(key).value = current[key];
  appliquer();
}

function reglerStature() {
  const [x,y,z] = catalogue.morphologie[current.morphologie].echelle;
  if (nomReference === 'Brom') model.scale.set(.44*x, .420535*y, .44*z);
  else model.scale.set(.429974*x, .429974*y, .429974*z);
}

function appliquer() {
  const active = new Set();
  const couleurs = new Map();
  for (const key of keys) {
    const item = catalogue[key][current[key]];
    for (const name of item.objets ?? []) active.add(name);
    for (const [name, color] of Object.entries(item.teintes ?? {})) couleurs.set(name, color);
  }
  model.scale.set(...catalogue.morphologie[current.morphologie].echelle);
  for (const name of modules) model.getObjectByName(name).visible = active.has(name);
  model.traverse(node => {
    if (node.userData.carmine_accessory === 'bow' || node.userData.carmine_accessory === 'arrow') node.visible = false;
    const shapes = node.morphTargetDictionary;
    for (const shape of ['Epaules', 'Ventre']) {
      if (shapes?.[shape] !== undefined) {
        node.morphTargetInfluences[shapes[shape]] = Number(catalogue.morphologie[current.morphologie].forme === shape);
      }
    }
    if (shapes?.MachoireCarree !== undefined) {
      const form = catalogue.visage[current.visage].forme;
      node.morphTargetInfluences[node.morphTargetDictionary.MachoireCarree] = Math.max(0, form);
      node.morphTargetInfluences[node.morphTargetDictionary.MachoireFine] = Math.max(0, -form / .7);
    }
  });
  for (const [material, base] of materials) {
    material.color.copy(base);
    if (couleurs.has(material.name)) material.color.set(couleurs.get(material.name));
  }
  if (previousClip !== current.animation) {
    action?.stop();
    previousClip = current.animation;
    action = mixer.clipAction(model.animations.find(clip => clip.name === current.animation));
    if (!catalogue.animation[current.animation].boucle) action.setLoop(T.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.reset().play();
    mixer.update(0);
  }
  const url = new URL('cour/', location.href);
  url.searchParams.set('profil', JSON.stringify(current));
  $('cour').href = url.href;
}

function creerCommandes() {
  for (const key of keys) {
    const select = Object.assign(document.createElement('select'), {id: key});
    options(select, Object.entries(catalogue[key]).map(([id, entry]) => [id, entry.nom]));
    const label = document.createElement('label');
    label.append(labels[key], select);
    $('choix').append(label);
  }
  $('composition').addEventListener('submit', event => event.preventDefault());
  $('composition').addEventListener('change', event => {
    const id = event.target.id;
    if (id === 'profil' && event.target.value) {
      const [type, ...parts] = event.target.value.split(':');
      const key = parts.join(':');
      if (type === 'personnage') {
        afficherProfil({version: catalogue.version, personnage: key, nom: key, retires: [], animation: key === 'Brom' ? 'Repos' : 'repos'});
        listeProfils('personnage:' + key);
        return;
      }
      afficherProfil(type === 'metier' ? {version: catalogue.version, ...catalogue.profils[key]} : saved[key]);
    } else if (id === 'profil' && nomReference) {
      afficherProfil({version: catalogue.version, ...catalogue.profils.villageois});
    } else if (nomReference) {
      current.retires = [...$('habits').querySelectorAll('input:not(:checked)')].map(input => input.value);
      current.chemise = $('chemise').value;
      current.animation = $('prise').value;
      current.morphologie = $('morphologie').value;
      reglerStature();
      current.nom = $('nom').value;
    } else if (keys.includes(id) || id === 'nom') {
      $('profil').value = '';
      current = normaliser({...current, [id]: event.target.value});
      appliquer();
    }
  });
  $('garder').addEventListener('click', () => {
    try {
      const profile = normaliser({...current, nom: $('nom').value});
      const updated = {...saved, [profile.nom]: profile};
      localStorage.setItem(storageKey, JSON.stringify(updated));
      saved = updated;
      afficherProfil(profile);
      listeProfils('local:' + profile.nom);
      status.textContent = 'Profil enregistré dans ce navigateur.';
    } catch (error) {
      status.textContent = 'Enregistrement indisponible. Le profil peut être exporté en JSON.';
    }
  });
  $('exporter').addEventListener('click', () => {
    const profile = normaliser({...current, nom: $('nom').value});
    const file = new Blob([JSON.stringify(profile, null, 2) + '\n'], {type: 'application/json'});
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement('a'), {href: url, download: 'aldoria-personnage.json'}).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('importer').addEventListener('change', async ({target}) => {
    const file = target.files[0];
    if (!file) return;
    try {
      if (file.size > 8192) throw new Error('Ce fichier dépasse la taille d’un profil.');
      afficherProfil(JSON.parse(await file.text()));
      $('profil').value = '';
      status.textContent = 'Profil importé.';
    } catch (error) {
      status.textContent = 'Import impossible. ' + error.message;
    } finally {
      target.value = '';
    }
  });
  $('lecture').textContent = playing ? 'Pause' : 'Lecture';
  $('lecture').addEventListener('click', () => {
    if (action.paused) action.reset().play();
    playing = !playing;
    $('lecture').textContent = playing ? 'Pause' : 'Lecture';
  });
  $('echelle').addEventListener('click', () => {
    gameScale = !gameScale;
    $('echelle').setAttribute('aria-pressed', gameScale);
    $('echelle').textContent = gameScale ? 'Retour au portrait' : 'Vue en jeu · 90°';
  });
  canvas.addEventListener('pointerdown', event => {
    drag = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag === undefined) return;
    $('angle').value = (Number($('angle').value) + (event.clientX - drag) + 3600) % 360;
    drag = event.clientX;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
}

function decor() {
  renderer = new T.WebGLRenderer({canvas, antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#334448');
  renderer.toneMapping = T.ACESFilmicToneMapping;
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 24);
  const sun = new T.DirectionalLight('#ffe9cf', 2.4);
  sun.position.set(-3, 5, 4);
  const fill = new T.DirectionalLight('#d2e1fc', 1.1);
  fill.position.set(2, 2, -3);
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({color: '#505854', roughness: 1}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.015;
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 64;
  const ctx = shadow.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#101615af');
  gradient.addColorStop(1, '#10161500');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const contact = new T.Mesh(new T.PlaneGeometry(1.35, 1.15),
    new T.MeshBasicMaterial({map: new T.CanvasTexture(shadow), transparent: true, depthWrite: false}));
  contact.rotation.x = -Math.PI / 2;
  scene.add(sun, fill, new T.HemisphereLight('#e4edeb', '#897568', 1.85), floor, contact);
}

let then;
let dimensions = '';
function image(now) {
  const dt = then === undefined ? 0 : Math.min(.05, (now - then) / 1000);
  then = now;
  if (playing) mixer.update(dt);
  const {clientWidth: w, clientHeight: h} = cadre;
  if (w && h) {
    const size = w + ':' + h;
    if (size !== dimensions) {
      renderer.setSize(w, h, false);
      dimensions = size;
    }
    const span = gameScale ? 9.2 / .73 : Math.max(2.55, 1.75 * h / w);
    const yaw = Number($('angle').value) * Math.PI / 180;
    const focus = new T.Vector3(0, gameScale ? 0 : .94, 0);
    camera.position.set(Math.sin(yaw) * 6, gameScale ? 8 : 1.85, Math.cos(yaw) * 6);
    if (gameScale) {
      camera.position.set(0, 8, 0);
      camera.up.set(Math.sin(yaw), 0, Math.cos(yaw));
    } else camera.up.set(0, 1, 0);
    camera.position.add(focus);
    camera.lookAt(focus);
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * w / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(image);
}

try {
  catalogue = await fetch(new URL('catalogue.json', assets)).then(response => {
    if (!response.ok) throw new Error('Catalogue indisponible.');
    return response.json();
  });
  decor();
  const urlModele = nomReference
    ? new URL('../../godot/maquette-brune/' + nomReference + '.glb', import.meta.url)
    : new URL('Humanoide.glb', assets);
  const gltf = await new T.GLTFLoader().loadAsync(urlModele.href);
  model = gltf.scene;
  model.animations = gltf.animations;
  model.traverse(node => {
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
      for (const mat of [node.material].flat()) materials.set(mat, mat.color.clone());
    }
  });
  for (const clip of model.animations) {
    const root = clip.tracks.find(track => track.name === 'Root.position');
    if (!root) continue;
    for (let i = 0; i < root.values.length; i += 3) {
      root.values[i] = 0;
      root.values[i + 2] = 0;
    }
  }
  for (const key of keys) {
    for (const option of Object.values(catalogue[key])) {
      for (const name of option.objets ?? []) modules.add(name);
    }
  }
  mixer = new T.AnimationMixer(model);
  scene.add(model);
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    saved = Object.fromEntries(Object.values(stored).map(normaliser).map(profile => [profile.nom, profile]));
  } catch (error) {
    saved = {};
  }
  creerCommandes();
  if (nomReference) {
    for (const key of keys.filter(key => key !== 'morphologie')) $(key).parentElement.style.display = 'none';
    $('cour').href = '../proportions-brune/';
    $('cour').textContent = 'Ouvrir la maquette de Brune';
    $('tenue').hidden = false;

    const ajustee = nomReference === 'Carmine';
    const source = ajustee ? await new T.GLTFLoader().loadAsync(new URL('../../godot/maquette-brune/Brom.glb', import.meta.url).href) : gltf;
    $('coupe').hidden = !ajustee;
    habiller(gltf, nomReference, $('habits'), chemiseDeBrom(source, gltf, ajustee), $('chemise'));
    const clips = model.animations.filter(clip => clip.name !== 'RESET');
    options($('prise'), clips.map(clip => [clip.name, clip.name]));
    $('prise').value = clips.find(clip => clip.name.toLowerCase() === 'repos')?.name || clips[0].name;
    $('prise').onchange = () => {
      action?.stop();
      action = mixer.clipAction(clips.find(clip => clip.name === $('prise').value));
      action.reset().play();
      mixer.update(0);
    };
    afficherProfil(initial || {version: catalogue.version, personnage: nomReference, nom: nomReference, retires: [], animation: $('prise').value});
    listeProfils(Object.hasOwn(saved,current.nom) ? 'local:' + current.nom : 'personnage:' + nomReference);
    status.textContent = '';
  } else {
  const urlProfile = new URLSearchParams(location.search).get('profil');
  try {
    afficherProfil(urlProfile ? JSON.parse(urlProfile) : {version: catalogue.version, ...catalogue.profils.villageois});
    const preset = Object.keys(catalogue.profils).find(key => catalogue.profils[key].nom === current.nom);
    listeProfils(Object.hasOwn(saved, current.nom) ? 'local:' + current.nom : preset ? 'metier:' + preset : '');
    status.textContent = '';
  } catch (error) {
    afficherProfil({version: catalogue.version, ...catalogue.profils.villageois});
    listeProfils('metier:villageois');
    status.textContent = 'Profil du lien invalide. Le villageois est affiché.';
  }
  }
  image(performance.now());
} catch (error) {
  status.textContent = 'Aperçu indisponible. ' + error.message;
}

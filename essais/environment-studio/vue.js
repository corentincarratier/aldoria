import * as T from '../../assets/carmine-3d/web/moteur.js';

export const vecteur = valeurs => new T.Vector3(...valeurs);
export const pose = ({position, rotation, echelle}) => {
  const groupe = new T.Group();
  groupe.position.fromArray(position);
  groupe.rotation.set(...rotation.map(angle => angle * Math.PI / 180), 'YXZ');
  groupe.scale.fromArray(echelle);
  groupe.updateMatrix();
  return groupe;
};

export async function creerVue(canvas, plateau, etat) {
  const chargeur = new T.GLTFLoader();
  const atlas = new Map();
  chargeur.register(parseur => ({
    name: 'AldoriaBruneAtlas',
    loadTexture(index) {
      const def = parseur.json.textures[index];
      const uri = parseur.json.images?.[def.source]?.uri;
      if (uri !== 'finition-brune-detail.png' && uri !== '../../../assets/materiaux/brune/mobilier-brune.png') return null;
      const url = new URL(uri, parseur.options.path).href;
      if (!atlas.has(url)) {
        atlas.set(url, parseur.loadTexture(index).then(texture => {
          if (!texture) atlas.delete(url);
          return texture;
        }));
      }
      return atlas.get(url);
    },
  }));
  const camera = (await chargeur.parseAsync(JSON.stringify({
    asset: {version: '2.0'}, scene: 0, scenes: [{nodes: [0]}],
    nodes: [{camera: 0}], cameras: [{
      type: 'perspective', perspective: {yfov: Math.PI * 55 / 180, znear: .03, zfar: 500},
    }],
  }), '')).cameras[0];
  camera.removeFromParent();
  const renderer = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const familles = new Map();
  const references = new Map();
  let revision = 0, animation = 0;
  let dimensions = "";
  let cible = new T.Vector3(0, .8, 0), distance = 6, azimut = .58, hauteur = .38;
  let azimutInitial = .59;
  let libre = true, grilleVisible = true, personnageVisible = false;
  let boite = new T.Box3();
  let glisser, reference = null;
  let scene = construireScene(), autre = null;

  function charger(url) {
    if (!familles.has(url)) {
      familles.set(url, chargeur.loadAsync(new URL(url, location.href).href).then(({scene}) => scene).catch(error => {
        familles.delete(url);
        throw error;
      }));
    }
    return familles.get(url);
  }

  function construireScene() {
    const scene = new T.Scene();
    scene.background = new T.Color('#293b33');
    scene.add(new T.HemisphereLight('#fff0d4', '#738d7f', 2.25));
    const cle = new T.DirectionalLight('#fff1d8', 2.45);
    cle.position.set(-5, 10, 7);
    scene.add(cle);
    const plan = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({color: '#526155', roughness: 1}));
    plan.rotation.x = -Math.PI / 2;
    plan.position.y = -.018;
    scene.add(plan);
    const positions = [];
    for (let i = -20; i <= 20; i++) {
      const w = i === 0 ? .022 : .007;
      positions.push(i-w, 0, -20, i-w, 0, 20, i+w, 0, 20, i-w, 0, -20, i+w, 0, 20, i+w, 0, -20);
      positions.push(-20, 0, i-w, -20, 0, i+w, 20, 0, i+w, -20, 0, i-w, 20, 0, i+w, 20, 0, i-w);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(positions), 3));
    const grille = new T.Mesh(geo, new T.MeshBasicMaterial({color: '#809282', side: T.DoubleSide}));
    grille.name = 'grille';
    grille.visible = grilleVisible;
    scene.add(grille);
    return scene;
  }

  function liberer(scene) {
    if (!scene) return;
    scene.traverse(obj => {
      if (obj.name === 'grille' || obj.geometry?.type === 'PlaneGeometry') {
        obj.geometry.dispose();
        obj.material.dispose();
      }
      obj.userData.finition?.forEach(mat => mat.dispose());
      if (obj.isSkinnedMesh) obj.skeleton.dispose();
    });
  }

  async function objet(item, catalogue) {
    const asset = catalogue.get(item.asset);
    const groupe = pose(item);
    if (asset.elements) {
      const enfants = await Promise.all(asset.elements.map(enfant => objet(enfant, catalogue)));
      groupe.add(...enfants);
    } else {
      groupe.add((await charger(asset.url)).clone(true));
    }
    if (item.matiere) {
      groupe.traverse(obj => {
        if (!obj.isMesh) return;
        const appliquer = original => {
          const mat = original.clone();
          mat.color.multiply(new T.Color(item.matiere.couleur));
          mat.roughness = item.matiere.rugosite;
          if (item.matiere.metal !== null) mat.metalness = item.matiere.metal;
          return mat;
        };
        const copies = (Array.isArray(obj.material) ? obj.material : [obj.material]).map(appliquer);
        obj.userData.finition = copies;
        obj.material = Array.isArray(obj.material) ? copies : copies[0];
      });
    }
    return groupe;
  }

  function clonerPersonnage(source) {
    const copie = source.clone(true);
    const correspondance = new Map();
    function indexer(original, clone) {
      correspondance.set(original, clone);
      original.children.forEach((enfant, i) => indexer(enfant, clone.children[i]));
    }
    indexer(source, copie);
    for (const [original, clone] of correspondance) {
      if (!original.isSkinnedMesh) continue;
      const squelette = original.skeleton.clone();
      squelette.bones = original.skeleton.bones.map(os => correspondance.get(os));
      clone.bind(squelette, original.bindMatrix);
    }
    return copie;
  }

  function montrerPersonnage() {
    for (const monde of [scene, autre].filter(Boolean)) {
      let carmine = monde.getObjectByName('carmine-reference');
      if (!carmine && reference) {
        carmine = clonerPersonnage(reference);
        carmine.name = 'carmine-reference';
        monde.add(carmine);
      }
      if (carmine) {
        const bord = boite.isEmpty() ? .5 : boite.max.x;
        if (libre) {
          carmine.position.set(bord + .65, 0, cible.z);
          carmine.rotation.y = 0;
        } else {
          const recul = Math.max(.65, distance - 2.45);
          carmine.position.set(cible.x + Math.sin(azimut) * recul, 0, cible.z + Math.cos(azimut) * recul);
          carmine.rotation.y = azimut + Math.PI;
        }
        carmine.visible = personnageVisible;
      }
    }
  }

  async function chargerPersonnage() {
    const url = '../../godot/brune-environment/Carmine.glb';
    if (!references.has(url)) {
      references.set(url, chargeur.loadAsync(new URL(url, location.href).href).then(({scene: personnage}) => {
        personnage.traverse(obj => { if (obj.isSkinnedMesh) obj.frustumCulled = false; });
        const bounds = new T.Box3().setFromObject(personnage);
        const scale = 1.7 / (bounds.max.y - bounds.min.y);
        const guide = new T.Group();
        personnage.scale.multiplyScalar(scale);
        personnage.position.y -= bounds.min.y * scale;
        guide.add(personnage);
        return guide;
      }).catch(error => {
        references.delete(url);
        throw error;
      }));
    }
    reference = await references.get(url);
  }

  function cadrer() {
    const taille = boite.isEmpty() ? 3 : boite.getSize(new T.Vector3()).length();
    const largeur = plateau.clientWidth / (autre ? 2 : 1);
    const ratio = largeur / Math.max(1, plateau.clientHeight);
    boite.isEmpty() ? cible.set(0, .8, 0) : boite.getCenter(cible);
    distance = Math.max(2.4, taille * Math.max(1.02, .72 / ratio));
    if (!libre) cible.y = Math.min(1.3, cible.y);
    azimut = azimutInitial;
    hauteur = libre ? .36 : .14;
    demanderDessin();
  }

  function dessiner() {
    animation = 0;
    const largeur = plateau.clientWidth;
    const haut = plateau.clientHeight;
    if (!largeur || !haut) return;
    const w = autre ? Math.floor(largeur / 2) : largeur;
    const taille = largeur + ':' + haut;
    if (taille !== dimensions) {
      renderer.setSize(largeur, haut, false);
      dimensions = taille;
    }
    camera.aspect = w / haut;
    camera.updateProjectionMatrix();
    const rayon = distance * Math.cos(hauteur);
    const dec = new T.Vector3(Math.sin(azimut) * rayon, Math.sin(hauteur) * distance, Math.cos(azimut) * rayon);
    if (libre) {
      camera.position.copy(cible).add(dec);
    } else {
      const droite = new T.Vector3(Math.cos(azimut), 0, -Math.sin(azimut));
      camera.position.copy(cible).add(dec).addScaledVector(droite, .64);
      camera.position.y = Math.max(.24, (boite.isEmpty() ? 0 : boite.min.y) + 1.12 + Math.sin(hauteur) * Math.min(distance, 5));
    }
    camera.lookAt(cible);
    montrerPersonnage();
    renderer.setScissorTest(!!autre);
    renderer.setViewport(0, 0, w, haut);
    renderer.setScissor(0, 0, w, haut);
    renderer.render(scene, camera);
    if (autre) {
      renderer.setViewport(w, 0, largeur-w, haut);
      renderer.setScissor(w, 0, largeur-w, haut);
      renderer.render(autre, camera);
    }
    renderer.setScissorTest(false);
    canvas.dataset.rendu = String(revision);
    canvas.dataset.carmine = String(personnageVisible && !!reference);
  }

  function demanderDessin() {
    if (!animation) animation = requestAnimationFrame(dessiner);
  }
  new ResizeObserver(demanderDessin).observe(plateau);

  function tourner(dx, dy) {
    azimut -= dx * .009;
    hauteur = Math.max(-1.35, Math.min(1.45, hauteur + dy * .008));
    demanderDessin();
  }
  function zoomer(facteur) {
    distance = Math.max(.3, Math.min(155, distance * facteur));
    demanderDessin();
  }
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId);
    glisser = {x: event.clientX, y: event.clientY, pan: event.shiftKey || event.button === 2};
  });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('lostpointercapture', () => { glisser = null; });
  canvas.addEventListener('pointermove', ({clientX, clientY}) => {
    if (!glisser) return;
    const dx = clientX - glisser.x, dy = clientY - glisser.y;
    if (glisser.pan) {
      cible.x -= Math.cos(azimut) * dx * distance / 850;
      cible.z += Math.sin(azimut) * dx * distance / 850;
      cible.y += dy * distance / 850;
      demanderDessin();
    } else {
      tourner(dx, dy);
    }
    Object.assign(glisser, {x: clientX, y: clientY});
  });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    zoomer(Math.exp(event.deltaY * .001));
  }, {passive: false});
  canvas.addEventListener('keydown', event => {
    const touches = {ArrowLeft: [-20,0], ArrowRight: [20,0], ArrowUp:[0,-20], ArrowDown:[0,20]};
    if (event.key in touches) tourner(...touches[event.key]);
    else if (['+', '='].includes(event.key)) zoomer(.88);
    else if (event.key === '-') zoomer(1.14);
    else return;
    event.preventDefault();
  });

  return {
    cadrer,
    async afficher(items, comparaison, catalogue, recentrer, azimutFiche) {
      const jeton = ++revision;
      etat.textContent = 'Chargement 3D…';
      try {
        const [modeles, compare] = await Promise.all([
          Promise.all(items.map(item => objet(item, catalogue))),
          comparaison ? objet(comparaison, catalogue) : null,
        ]);
        if (jeton !== revision) {
          for (const modele of [...modeles, ...(compare ? [compare] : [])]) liberer(modele);
          return;
        }
        liberer(scene); liberer(autre);
        scene = construireScene();
        if (modeles.length) scene.add(...modeles);
        autre = compare ? construireScene() : null;
        if (autre) autre.add(compare);
        boite = new T.Box3();
        for (const modele of [...modeles, ...(compare ? [compare] : [])]) boite.expandByObject(modele);
        montrerPersonnage();
        azimutInitial = azimutFiche ?? .59;
        if (recentrer) cadrer();
        etat.textContent = '';
        if (animation) cancelAnimationFrame(animation);
        dessiner();
      } catch (error) {
        if (jeton === revision) etat.textContent = 'Modèle indisponible. Réessayez en sélectionnant sa fiche.';
        console.error(error);
      }
    },
    camera(type) { libre = type === 'libre'; cadrer(); },
    grille(visible) {
      grilleVisible = visible;
      for (const monde of [scene, autre].filter(Boolean)) monde.getObjectByName('grille').visible = visible;
      demanderDessin();
    },
    async carmine(visible) {
      personnageVisible = visible;
      try {
        if (visible && !reference) await chargerPersonnage();
        montrerPersonnage();
        demanderDessin();
      } catch (error) {
        etat.textContent = 'Le modèle de Carmine est indisponible.';
        console.error(error);
      }
    },
  };
}

import * as T from '../../assets/carmine-3d/web/moteur.js';

function volume() {
  const points = [], indices = [];
  for (let rang = 0; rang <= 8; rang++) {
    const latitude = Math.PI * rang / 8;
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      points.push(Math.cos(angle)*Math.pow(Math.sin(latitude), .68), Math.cos(latitude), Math.sin(angle)*Math.pow(Math.sin(latitude), .68));
    }
  }
  for (let rang = 0; rang < 8; rang++) {
    for (let i = 0; i < 12; i++) {
      const a = rang*12+i, b = rang*12+(i+1)%12;
      indices.push(a,b,a+12,b,b+12,a+12);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(points),3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Volumes articulés sous les costumes des deux modèles de jeu.
function dessous(gltf, nom) {
  const brom = nom === 'Brom';
  const os = new Map();
  gltf.scene.traverse(objet => {
    if (!objet.isBone) return;
    const id = gltf.parser.associations.get(objet)?.nodes;
    os.set(gltf.parser.json.nodes[id]?.name || objet.name, objet);
  });
  const peau = new T.MeshStandardMaterial({color: brom ? '#cf977b' : '#deb294', side:T.DoubleSide});
  const lin = new T.MeshStandardMaterial({color:'#e4d2b4',side:T.DoubleSide});
  const sousVetement = new T.MeshStandardMaterial({color:'#66534d',side:T.DoubleSide});
  const geometrie = volume();
  const pieces = [];
  function segment(debut, fin, largeur, profondeur, habits, mat = peau) {
    const parent = os.get(debut);
    if (!parent) return;
    const axe = typeof fin === 'string' ? os.get(fin)?.position : fin;
    if (!axe) return;
    const piece = new T.Mesh(geometrie, mat);
    piece.scale.set(largeur, axe.length()*.67, profondeur);
    piece.position.copy(axe).multiplyScalar(.48);
    piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axe.clone().normalize());
    parent.add(piece);
    pieces.push({piece, habits});
  }
  segment('Bassin',brom?'Dos':'Buste',brom ? 0.73 : 0.45,brom ? 0.60 : 0.32,['Pantalon','Chemise','Veste'],sousVetement);
  segment(brom?'Dos':'Buste',brom?'Thorax':'Cou',brom ? 0.87 : 0.52,brom ? 0.66 : 0.34,['Tablier','Chemise','Veste']);
  if (brom) segment('Thorax','Cou',.95,.63,['Tablier','Chemise']);
  for (const cote of ['G','D']) {
    const suffixe = brom ? '.'+cote : cote;
    const genou = (brom?'Jambe':'Genou')+suffixe;
    const coude = (brom?'Avant-bras':'Coude')+suffixe;
    segment('Cuisse'+suffixe,genou,brom ? 0.31 : 0.205,brom ? 0.29 : 0.20,['Pantalon']);
    segment(genou,'Pied'+suffixe,brom ? 0.25 : 0.16,brom ? 0.23 : 0.16,['Pantalon','Bottes']);
    segment('Pied'+suffixe,new T.Vector3(0,.34,.06),brom ? 0.23 : 0.16,.14,['Bottes']);
    segment('Bras'+suffixe,coude,brom ? 0.33 : 0.20,brom ? 0.31 : 0.19,['Chemise']);
    if (!brom) {
      segment(coude,'Main'+suffixe,.14,.14,['Chemise','Gants']);
      segment('Main'+suffixe,new T.Vector3(0,.24,0),.13,.09,['Gants']);
    }
  }
  return (actifs, chemiseComplete) => {
    for (const {piece,habits} of pieces) {
      piece.visible = habits.some(h => actifs.has(h) && !actifs.get(h));
      if (chemiseComplete && actifs.get('Chemise') && habits.includes('Chemise')) piece.visible = false;
      if (habits.includes('Tablier') || habits.includes('Veste')) {
        piece.material = actifs.get('Chemise') ? lin : (habits.includes('Pantalon') ? sousVetement : peau);
      }
    }
  };
}

// Chaque primitive conserve son squelette et ses poids pendant l’habillage.
const habitsCarmine = [
  ['Cape', /^(Cape|Pèlerine|Rose des vents|Broche|Col drapé)/],
  ['Veste', /^(Tunique|Basque|Ourlet de cuir)/],
  ['Chemise', /^(Plastron de chemise|Manche|Poignet retroussé)/],
  ['Pantalon', /^Pantalon/],
  ['Bottes', /^(Botte|Bout de botte|Bride de cheville|Revers de botte|Semelle)/],
  ['Gants', /^(Gantelet|Bride du gantelet|Paume|Doigt replié|Pouce opposé)/],
  ['Ceinture', /^(Ceinturon|Passant de ceinture|Ardillon|Boucle)/],
  ['Sacoches', /^(Bourse|Rabat|Fermoir de sacoche|Sangle diagonale|Rivet)/],
];

function habitBrom(nom, mat) {
  if (nom.startsWith('Brom •')) {
    if (mat.startsWith('Lin')) return 'Chemise';
    if (mat.startsWith('Tablier')) return 'Tablier';
  }
  if (/^Jambe et botte/.test(nom)) return mat.startsWith('Laine') ? 'Pantalon' : 'Bottes';
  if (/^(Manche roulée|Pointe du col)/.test(nom)) return 'Chemise';
  if (/^(Tablier|Bretelle)/.test(nom)) return 'Tablier';
  if (nom.startsWith('Revers de botte')) return 'Bottes';
  return ['Ceinture','Marteau','Pantalon','Pince','Pipe'].find(label => nom.startsWith(label));
}

export function habiller(gltf, nom, panneau, chemiseForge, select) {
  const groupes = new Map();
  const doc = gltf.parser.json;
  const proprietaires = new Map(doc.nodes.filter(n => n.mesh !== undefined).map(n => [n.mesh, n.name]));
  gltf.scene.traverse(objet => {
    if (!objet.isMesh) return;
    const index = gltf.parser.associations.get(objet)?.meshes;
    const piece = proprietaires.get(index) || '';
    const mat = objet.material.name;
    const habit = nom === 'Brom' ? habitBrom(piece, mat) : habitsCarmine.find(([, re]) => re.test(piece))?.[0];
    if (!habit) return;
    if (!groupes.has(habit)) groupes.set(habit, []);
    groupes.get(habit).push(objet);
  });
  const actifs = new Map([...groupes.keys()].map(habit => [habit, true]));
  const actualiser = dessous(gltf, nom);
  const afficherChemise = () => {
    const forge = nom === 'Brom' || select.value === 'forge';
    actualiser(actifs, forge);
    for (const piece of chemiseForge) piece.visible = forge && actifs.get('Chemise');
    for (const piece of groupes.get('Chemise')) piece.visible = actifs.get('Chemise') && (nom === 'Brom' || !forge);
  };
  select.addEventListener('change', afficherChemise);
  afficherChemise();
  for (const [habit, objets] of groupes) {
    const label = document.createElement('label');
    const caseHabit = document.createElement('input');
    caseHabit.type = 'checkbox';
    caseHabit.value = habit;
    caseHabit.checked = true;
    caseHabit.addEventListener('change', () => {
      actifs.set(habit, caseHabit.checked);
      for (const objet of objets) objet.visible = caseHabit.checked;
      afficherChemise();
    });
    label.append(caseHabit, habit);
    panneau.append(label);
  }
}

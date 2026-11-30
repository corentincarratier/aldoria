import * as T from '../../assets/carmine-3d/web/moteur.js';

// Repères sur les deux rigs au repos : bas de chemise, taille, poitrine, épaule, cou.
const coupe = [[2.08,1.64],[2.40,1.88],[3.12,2.27],[3.54,2.53],[3.87,2.71]];
function ajuster(position) {
  let rang = 1;
  while (rang < coupe.length-1 && position.y > coupe[rang][0]) rang++;
  const [a,b] = coupe[rang-1], [c,d] = coupe[rang];
  position.y = b + (position.y-a)*(d-b)/(c-a);
  position.x *= .60;
  position.z *= .48;
}

function osCarmine(nom) {
  return nom.replaceAll('.', '').replace('Avant-bras','Coude').replace('Thorax','Buste')
    .replace('Dos','Buste').replace('Racine','Bassin');
}

export function chemiseDeBrom(source, cible, ajustee) {
  let porteur;
  cible.scene.traverse(node => { if (node.isSkinnedMesh && !porteur) porteur = node; });
  const pieces = [];
  const lin = new T.MeshStandardMaterial({name:'Lin écru',color:'#e4d1ad',roughness:1,side:T.DoubleSide});
  source.scene.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const mesh = source.parser.associations.get(node)?.meshes;
    const piece = source.parser.json.nodes.find(n => n.mesh === mesh)?.name || '';
    const devant = piece.startsWith('Brom •') && node.material.name.startsWith('Tablier');
    const corps = piece.startsWith('Brom •') && node.material.name.startsWith('Lin');
    if (!(devant || corps || /^(Manche roulée|Pointe du col)/.test(piece))) return;
    if (!ajustee && !devant) return;
    const geo = node.geometry.clone();
    const pos = geo.attributes.position;
    const joints = geo.attributes.skinIndex;
    const poids = geo.attributes.skinWeight;
    const indices = node.skeleton.bones.map(bone => porteur.skeleton.bones.findIndex(
      target => target.name === (ajustee ? osCarmine(bone.name) : bone.name)));
    for (let i=0; i<pos.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(pos,i);
      // Le plastron de lin suit la bavette, légèrement en retrait du cuir.
      if (devant) { v.x *= .975; v.z *= .975; }
      if (ajustee) ajuster(v);
      pos.setXYZ(i,v.x,v.y,v.z);
      for (let j=0; j<4; j++) {
        const index = indices[joints.getComponent(i,j)];
        if (index < 0 && poids.getComponent(i,j) > 0) throw new Error('Os de chemise incompatible');
        joints.setComponent(i,j,Math.max(0,index ?? 0));
      }
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const habit = new T.SkinnedMesh(geo,devant ? lin : node.material);
    habit.name = 'Chemise de Brom · '+piece;
    habit.frustumCulled = false;
    habit.bind(porteur.skeleton,porteur.bindMatrix);
    pieces.push(habit);
  });
  for (const piece of pieces) porteur.parent.add(piece);
  return pieces;
}

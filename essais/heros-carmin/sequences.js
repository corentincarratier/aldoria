import {readV1, clamp, ease, mix} from '../../assets/heros-carmin/pose.js';

// Enregistrements synthétiques de présentation. Durées en secondes, aucune simulation de combat.
export const clips = {
  idle:   {name:'Repos', duration:2.65},
  walk:   {name:'Marche', duration:.86},
  run:    {name:'Course', duration:.56},
  turn:   {name:'Demi-tour et arrêt', duration:2.8},
  sword:  {name:'Épée · taille rapide', duration:.36, weapon:'sword'},
  heavy:  {name:'Épée · frappe lourde', duration:.78, weapon:'sword'},
  dagger: {name:'Dagues · frappe', duration:.25, weapon:'dagger'},
  spear:  {name:'Lance · estoc', duration:.74, weapon:'spear'},
  bow:    {name:'Arc · tir tendu', duration:.98, weapon:'bow'},
  strafe: {name:'Arc · tir en déplacement', duration:1.72, weapon:'bow'},
  staff:  {name:'Bâton · tir chargé', duration:1.58, weapon:'staff'},
  cast:   {name:'Lancement de sort', duration:.85},
  parry:  {name:'Parade', duration:.78, weapon:'sword', off:'shield'},
  roll:   {name:'Roulade', duration:.52},
  hurt:   {name:'Impact reçu', duration:.56},
};
export const backgrounds = [
  ['Blanc','#FFFFFF'],['Gris clair','#D9D9D9'],['Gris neutre','#A0A0A0'],
  ['Anthracite','#25292D'],['Noir','#000000'],['Vert naturel','#72836A'],
  ['Brun terre','#A38B70'],['Beige','#D8C8A8'],['Bleu ardoise','#637C94']
];
export function turnOffset(t) {
  const u = ((t % 2.8)+2.8)%2.8;
  return 2.8 * (ease(.34,.71,u)-ease(1.42,1.88,u));
}
export function motionSample(id,t,face,move,gear,age=t) {
  const clip = clips[id], u = clamp(t/clip.duration);
  const stepTime = id === 'run' ? .56 : .86;
  let speed = 0, phase = u, action = id;
  const s = {face,bow:gear.main==='bow',swing:0,roll:0};
  const extra = {brune:id==='sword'||id==='heavy', time:age, heading:move, stride:age/stepTime};
  if (id === 'walk' || id === 'run' || id === 'strafe') speed = id === 'run' ? 1 : .76;
  if (id === 'turn') {
    speed = .88*(1-ease(1.94,2.35,t))+.88*ease(2.53,2.8,t);
    extra.heading = move + turnOffset(t-.09);
    s.face += turnOffset(t);
    extra.bodyFace = face + turnOffset(t-.055);
    extra.hemSide = 8 * Math.sin(turnOffset(t)-turnOffset(t-.17));
    extra.hemBack = -2.8*Math.sin(Math.PI*ease(1.94,2.38,t));
  }
  if (id === 'bow' || id === 'staff' || id === 'strafe') {
    action = id === 'staff' ? 'staff' : 'bow';
    const charge = action === 'staff' ? 1.1 : .6;
    const start = clip.duration - charge - .20;
    const since = t - start;
    phase = .12*ease(0,start,t);
    if (since >= 0 && since < charge) { s.aiming = true; s.pull = clamp(since/charge); }
    if (since >= charge) extra.released = (since-charge)/.20;
  }
  if (id === 'roll') {
    const elapsed = t-.09;
    phase = elapsed < 0 ? 0 : 1;
    if (elapsed >= 0 && elapsed < .22) s.roll = 1-elapsed/.22;
  }
  // Les dagues et la lance de la V1 touchent à l'engagement. Leur garde s'arme en fin de cycle.
  if (id === 'dagger' || id === 'spear') {
    const contactTime = clip.duration - .18;
    if (t < contactTime) phase = mix(0,.53,ease(0,contactTime,t));
    else { s.swing = (t-contactTime)/.18; extra.meleeContact = true; }
  }
  return readV1(s,gear,{...extra, speed,phase,action});
}
export function phaseLabel(id,t) {
  const clip=clips[id], u=t/clip.duration;
  if (id==='walk'||id==='run') return u<.5?'Appui gauche':'Appui droit';
  if (id==='idle') return u<.5?'Inspiration':'Expiration';
  if (id==='turn') return t<.34?'Approche':t<.71?'Pivot':t<1.42?'Reprise d’appui':t<1.88?'Contre-pivot':t<2.53?'Arrêt':'Départ';
  if (id==='roll') return t<.09?'Impulsion':t<.31?'Passage sur l’épaule':'Réception';
  if (id==='parry') return u<.24?'Levée':u<.69?'Garde':'Retour';
  if (id==='hurt') return u<.17?'Impact':'Redressement';
  if (id==='bow'||id==='staff'||id==='strafe') {
    const left=clip.duration-t;
    return left<.16?'Récupération':left<=.20?'Lâcher':left<=(id==='staff'?1.3:.8)?'Armement':'Mise en place';
  }
  if (id==='sword'||id==='heavy') {
    const start=id==='heavy'?.46:.33, end=id==='heavy'?.78:.75;
    return u<start?'Préparation':u<end?'Balayage actif':'Récupération';
  }
  const contact = id==='cast'?clip.duration*.54:clip.duration-.18;
  return t<contact*.65?'Préparation':t<contact?'Geste':t<contact+.045?'Contact':'Récupération';
}

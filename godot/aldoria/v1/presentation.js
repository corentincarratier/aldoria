// Ressources de présentation. Les clés sont les identifiants déjà employés par la V1.
const AldoriaVisual = (() => {
  const creatures = {}, allies = {Y1:'loup',YO1:'ours',YO2:'sanglier',YO4:'brute',YB1:'faucon',YB2:'griffon',YB3:'wyverne',YD:'dragon',YH:'aigle'};
  function register(sheet,rows){
    rows.forEach((names,i) => names.split(' ').filter(Boolean).forEach(name => {creatures[name]=[sheet,i]}));
  }
  register('faune',['loup','loup_neige','chien','ours','sanglier','crapaud','scorpion','chauve','libellule','anguille','ver','griffon','brute','yeti','golem','titan']);
  register('costumes',['pillard pillard_arc','garde garde_lance garde_arc','archere','eteint lancier','orc_lame orc_arc orc_garde','orc_chaman','pirate pirate_arc','capitaine','sorcier','ombre esprit','momie','noye','forgeron','ancien','artisan','enfant']);
  register('legendes',['brak','vesna','morwen clone','varek','ignar','orvain','maitre','roi','sorciere','katniss','abime','guerrier','aigle','wyverne','dragon','faucon']);
  register('objets',['','','','','','','','','','','','','pecheur','boulangere','herboriste','apprenti']);
  const villageois = {Oswin:'ancien',Nell:'boulangere',Bastien:'artisan','Maëlle':'herboriste',Tobias:'apprenti',Rosa:'herboriste',Katniss:'katniss',Gale:'artisan',Pita:'boulangere',Rufus:'apprenti','Mère Ilda':'herboriste',Joran:'artisan',Pia:'enfant',Gaspard:'pecheur',Lise:'herboriste','Boulangère':'boulangere',Marchande:'herboriste',Enfant:'enfant','Vieille femme':'herboriste',Mendiant:'apprenti',Tailleur:'artisan'};
  const houses = {cottage:0,cottage2:1,long:2,tower:3,thatch:4,big:5,forge:6,hut:7};
  const trees = {oak:0,pine:1,birch:2,snow:3,dead:4};
  const rocks = {cactus:['paysage',5],deadtree:['paysage',4],hedge:['paysage',7],rock:['paysage',8],cliff:['paysage',8],lava:['paysage',9],ice:['paysage',10],spike:['paysage',11],crystal:['paysage',11],pillar:['paysage',12],wall:['paysage',13],tent:['architecture',9],barrel:['architecture',10],crate:['architecture',11],thouse:['architecture',2]};
  const props = {tuft:['objets',0,18],bones:['objets',1,24],dune:['objets',2,84],shell:['objets',3,12],driftwood:['objets',4,47],stump:['objets',5,25],mushroom:['objets',6,15],snowtuft:['objets',7,26],crack:['objets',8,42],fire:['objets',9,37],throne:['objets',10,124],hole:['objets',11,72],reeds:['paysage',6,31],banner:['paysage',15,43],stairs:['architecture',14,69],cave:['architecture',15,109]};

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  const classique = {creatures, allies, villageois, houses, trees, rocks, props,
    grounds: {}, heroTint: '#ffffff', iceScale: 1.8, arrowTip: '#e6e9ee', rainStrokes: 6};
  const profiles = freeze({classique, temoin: {...classique, heroTint: '#a3cffa',
    iceScale: 0.9, arrowTip: '#92d2ef', rainStrokes: 3,
    creatures: {...creatures, loup: creatures.loup_neige},
    houses: {...houses, cottage: houses.cottage2}}});
  const search = location.href === 'about:srcdoc' ? window.parent.location.search : location.search;
  const id = new URLSearchParams(search).get('habillage');
  const profile = Object.hasOwn(profiles, id) ? profiles[id] : classique;
  // Flux privé des particules, indépendant des tirages de combat et de la cadence du dessin.
  let seed = 0x4a9e0243;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  return Object.freeze({profile, random});
})();

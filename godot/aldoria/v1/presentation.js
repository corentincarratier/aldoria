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
    signals: {
      rally:'#eac77c', alert:'#ff8a3a', illusionFade:'#9ee9e3', feint:'#cfc6b4',
      bossSlash:'#ffb0a0', enemySlash:'#e8ded0', fireShot:'#ff7a3a', enemyArrow:'#d9c7a0',
      mine:'#c59bff', volcanicShock:'#ff9a3a', shock:'#ffe2b0', rock:'#9a9086',
      smoke:'#2a2433', lava:'#ff7a2a', iceSpike:'#e8f8ff', frost:'#9fe8ff',
      gust:'#e8f2ff', blade:'#e5534b', star:'#fff3c0', flood:'#3f9fe0',
      mist:'#9fe8e0', stun:'#ffe066', healthLost:'#ff8a80', villager:'#c9b98a',
      raid:'#c8862a', spark:'#ffd27a', flame:'#ffb347', coal:'#ff4a1a',
      soot:'#3a3430', guard:'#f2c14e', shieldChip:'#d4dfdd', impact:'#ff7266',
      critical:'#ffd36a', damage:'#efe7d8', suspicion:'#ffe9a0', wound:'#ff665d',
      armor:'#8ddfff', magicArmor:'#c9a7ff', physicalArmor:'#b9c6d6', experience:'#9fd0ff',
      parry:'#9fd9ff', dust:'#b9b0a0', fountain:'#9fe3a6', spray:'#d8eef8',
      rollDust:'#9a9284', thorn:'#c8f08a', cinder:'#ff5a1a', rage:'#ff3a3a',
      trail:'#ffffff'
    },
    enemyColors: {
      eteint:'#5a5666', lancier:'#5f5a52', archere:'#4a5a5a', loup:'#5a5560',
      sorcier:'#7a2a1a', brute:'#6f7a66', ombre:'#2a1f3a', chauve:'#3a2a4a',
      golem:'#6fb8c8', griffon:'#d8b26a', pillard:'#6a4a2a', pillard_arc:'#5a4a30',
      brak:'#7a3a1a', vesna:'#7fd0ff', morwen:'#3a4a48', clone:'#3a4a48',
      varek:'#8a1a22', ignar:'#4a3020', orvain:'#3a2a30', orc_arc:'#627e48',
      orc_lame:'#597947', orc_garde:'#46653c', orc_chaman:'#4c794f', chien:'#8a5a36',
      crapaud:'#5a7a3a', ver:'#8a6a58', noye:'#4a6a62', libellule:'#3a8a8a',
      anguille:'#4a6a8a', sanglier:'#6a4a3a', scorpion:'#7a4a22', momie:'#c8b88a',
      guerrier:'#a8793a', esprit:'#c9a86a', pirate:'#3a5a7a', pirate_arc:'#3a4a6a',
      capitaine:'#2a3a5a', loup_neige:'#dfe8ee', ours:'#6b4a30', yeti:'#e8eef2',
      garde:'#7a2a3a', garde_lance:'#7a2a3a', garde_arc:'#6a2a3a', sorciere:'#3a5a3a',
      titan:'#7a7a86', maitre:'#6a1a28', roi:'#6a2a3a', katniss:'#6a5a4a',
      abime:'#2a1030'
    },
    allyColors: {
      Y1:'#9aa0aa', YO1:'#8a5a3a', YO2:'#6b4a35', YO4:'#5f7a5a',
      YB1:'#ffe066', YB2:'#d8b26a', YB3:'#7bd66b', YD:'#e5534b',
      YH:'#cfe8ff', fenrir:'#c8ccd6'
    },
    weaponSkins: {},
    skillColors: {FE2:'#ff7a3a', GL4:'#9fe8ff', AI9:'#d6f5ff', R2:'#ec8f3a', F2:'#ec8f3a', S4:'#a371f7'},
    elements: {feu:'#ff7a3a',eau:'#4f8ff7',glace:'#9fe8ff',air:'#d6f5ff',plante:'#80bd68',sang:'#ec567c',arcane:'#bd9af5',foudre:'#ffe066',terre:'#b08a5a',rng:'#ec8f3a',mel:'#efe7d8'},
    effectColors: {
      forestRoot:'#aa7b50', bloodDrain:'#f15d83', waterBeam:'#78d4ff', windBlade:'#b9f5e7',
      stormBolt:'#ffe275', bloodPact:'#df3c63', pactRing:'#c54161', rootSweep:'#996947',
      rootImpact:'#ba8859', throwImpact:'#a98459', reflectedShot:'#c9a8ff', portalRing:'#b382ff',
      illusionRing:'#a8e9e3', buffRing:'#f2c14e', emberLight:'#ffd27a', ember:'#ff9a2a',
      emberDark:'#ff5a1a', shadow:'#a371f7',
      flash:'#fff', healing:'#57b36a', tonic:'#7bd66b',
      purification:'#fff2b0'
    },
    rainColors: {EA10:'#8fd0ff'},
    grounds: {}, heroTint: '#ffffff', iceScale: 1.8, arrowTip: '#e6e9ee', rainStrokes: 6};
  const profiles = freeze({classique, 'premier-atelier': {...classique, firstWorkshopSpells:true}, temoin: {...classique, heroTint: '#a3cffa',
    weaponSkins: {sword:'club'},
    skillColors: {...classique.skillColors, S4:'#76e1c2'},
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

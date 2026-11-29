const alchemyIngredients = [
  {
    "description": "Une mousse argentée qui pousse sur les pierres humides.",
    "rare": false,
    "name": "Mousse argentée"
  },
  {
    "description": "Ses pétales pâles accrochent la lumière des sous-bois.",
    "rare": false,
    "name": "Fleur de lune"
  },
  {
    "description": "Un minerai jaunâtre chargé d'une étrange énergie magique. Il ne fait pas bon ménage avec le feu... Ni avec certaines autres substances, d'ailleurs.",
    "rare": false,
    "name": "Soufre"
  },
  {
    "description": "Ses feuilles violettes et allongées poussent aux lisières lumineuses.",
    "rare": false,
    "name": "Tradescantia pallida"
  },
  {
    "description": "Un champignon particulièrement nocif, capable d'altérer profondément le fonctionnement d'un organisme vivant. Son apparence presque appétissante a déjà coûté la vie à de nombreux voyageurs.",
    "rare": false,
    "name": "Champignon maudit"
  },
  {
    "description": "Plus résistante que l'acier et pourtant étonnamment légère. Même détachée de son propriétaire, cette écaille semble renfermer une infime partie de la puissance colossale des dragons.",
    "rare": true,
    "name": "Écaille draconique"
  },
  {
    "description": "Un cristal qui ne fond jamais, même exposé aux flammes. À son contact, certains affirment avoir eu l'étrange sensation que le monde s'était arrêté autour d'eux.",
    "rare": true,
    "name": "Cristal de glace éternelle"
  },
  {
    "description": "Le poison le plus puissant connu à ce jour. Une quantité infime suffirait à terrasser les créatures les plus résistantes d'Aldoria.",
    "rare": true,
    "name": "Venin d'hydre"
  },
  {
    "description": "Une pierre extrêmement rare aux propriétés inexplicables. Son poids semble varier sans raison apparente et les manifestations magiques se comportent étrangement à proximité. Aucun érudit n'est encore parvenu à percer tous ses secrets.",
    "rare": true,
    "name": "Aldorix"
  },
  {name:"Cuir",description:"Une peau épaisse prête à être travaillée.",rare:false},
  {name:"Métal de golem",description:"Un fragment métallique arraché à un golem.",rare:false}
];
const alchemyRecipes = [
  {
    "mastery": false,
    "ingredients": [
      1,
      2
    ],
    "plan": true,
    "id": 1,
    "name": "Potion de soin"
  },
  {
    "mastery": false,
    "ingredients": [
      1,
      4
    ],
    "plan": true,
    "id": 2,
    "name": "Potion purifiante"
  },
  {
    "mastery": false,
    "ingredients": [
      3,
      4
    ],
    "plan": true,
    "id": 3,
    "name": "Fiole explosive"
  },
  {
    "mastery": false,
    "ingredients": [
      5,
      4
    ],
    "plan": true,
    "id": 4,
    "name": "Potion de mort"
  },
  {
    "mastery": false,
    "ingredients": [
      4,
      2
    ],
    "plan": true,
    "id": 5,
    "name": "Élixir d'ombre"
  },
  {
    "mastery": false,
    "ingredients": [
      2,
      3,
      1
    ],
    "plan": true,
    "id": 6,
    "name": "Tonique des étoiles"
  },
  {
    "mastery": false,
    "ingredients": [
      9,
      2
    ],
    "plan": true,
    "id": 7,
    "name": "Potion de métamorphose"
  },
  {
    "mastery": false,
    "ingredients": [
      3,
      7,
      4
    ],
    "plan": false,
    "id": 8,
    "name": "Potion du Chaos"
  },
  {
    "mastery": true,
    "ingredients": [
      1,
      7
    ],
    "plan": true,
    "id": 9,
    "name": "Potion de Stase"
  },
  {
    "mastery": true,
    "ingredients": [
      9,
      4,
      2
    ],
    "plan": true,
    "id": 10,
    "name": "Potion de gravité"
  },
  {
    "mastery": true,
    "ingredients": [
      9,
      2,
      3
    ],
    "plan": true,
    "id": 11,
    "name": "Potion de l'Anomalie"
  },
  {
    "mastery": true,
    "ingredients": [
      6,
      8,
      3
    ],
    "plan": true,
    "id": 12,
    "name": "Potion d'extermination"
  }
];

const alchemySkills = {
  initiation:0.25, distillation:0.25, superior:0.50,
  concentration:0.50, diffusion:0.30, throwRange:0.30
};

function alchemyInventory(save){
  const inventory=save.alchemy ??= {
    bag:Array(12).fill(null), belt:Array(4).fill(null), reserve:[],
    plans:[], recipes:[], ingredients:[], collected:[], nextId:1, bagLayout:2
  };
  if(!inventory.bagLayout){
    const previous=inventory.bag;
    inventory.bag=Array(12).fill(null);
    previous.forEach((item,index)=>{inventory.bag[(index%4)*3+Math.floor(index/4)]=item});
    inventory.bagLayout=2;
  }
  inventory.artifacts??=[null,null];
  if(save.items?.phoenix&&!inventory.artifacts.some(item=>item?.type==='phoenix')&&!inventory.bag.some(item=>item?.kind==='artifact'&&item.type==='phoenix')){
    inventory.artifacts[0]={kind:'artifact',type:'phoenix',id:inventory.nextId++};
  }
  return inventory;
}

function artifactSwap(inventory,index,item){
  if(index!==0&&index!==1)return false;
  const previous=inventory.artifacts[index];
  if(!previous&&!item)return false;
  const slot=item?inventory.bag.indexOf(item):inventory.bag.findIndex((_,cell)=>!alchemyItemAt(inventory,'bag',cell));
  if(slot<0)return false;
  inventory.bag[slot]=previous??null;
  inventory.artifacts[index]=item??null;
  return true;
}

function consumePhoenix(inventory){
  const slot=inventory.artifacts.findIndex(item=>item?.type==='phoenix');
  if(slot<0)return false;
  inventory.artifacts[slot]=null;
  return true;
}

function alchemyItemAt(inventory, area, slot){
  const cells=inventory[area];
  if(!cells||!Number.isInteger(slot)||slot<0||slot>=cells.length)return null;
  if(area!=='bag')return cells[slot];
  return cells.find((item,anchor)=>item&&alchemyFootprint(item,anchor).includes(slot))??null;
}

function alchemyFootprint(item, anchor){
  if(item.kind!=='weapon')return [anchor];
  if(anchor!==0&&anchor!==3)return [];
  return [0,1,2,3,4,5,6,7,8].map(offset=>anchor+offset);
}

function alchemyCanPlace(inventory, area, slot, item){
  const cells=inventory[area];
  if(!Number.isInteger(slot)||slot<0||!cells)return false;
  if(area==='reserve')return slot===cells.length&&item.kind==='ingredient';
  if(slot>=cells.length)return false;
  if(area==='belt')return item.kind==='potion'&&!cells[slot];
  const footprint=alchemyFootprint(item,slot);
  return footprint.length>0&&footprint.every(cell=>!alchemyItemAt(inventory,area,cell));
}

function alchemyTransfer(inventory, from, to){
  if(!['bag','belt','reserve'].includes(from.area)||!['bag','belt','reserve'].includes(to.area))return false;
  const item=alchemyItemAt(inventory,from.area,from.slot);
  if(!item||inventory.preparation?.ids.includes(item.id)||from.area==='reserve'&&to.area==='reserve')return false;
  const source=inventory[from.area];
  const anchor=source.indexOf(item);
  source[anchor]=null;
  if(!alchemyCanPlace(inventory,to.area,to.slot,item)){
    source[anchor]=item;
    return false;
  }
  inventory[to.area][to.slot]=item;
  if(from.area==='reserve')source.splice(anchor,1);
  return true;
}

function alchemyCollect(inventory, ingredient, site){
  const definition=alchemyIngredients[ingredient-1];
  if(!definition||(definition.rare&&(!site||inventory.collected.includes(site))))return null;
  const prototype={kind:'ingredient',type:ingredient};
  const slot=inventory.bag.findIndex((_,index)=>alchemyCanPlace(inventory,'bag',index,prototype));
  if(slot<0)return null;
  const discovered=!inventory.ingredients.includes(ingredient);
  inventory.bag[slot]={...prototype,id:inventory.nextId++};
  if(discovered)inventory.ingredients.push(ingredient);
  if(definition.rare)inventory.collected.push(site);
  return {slot,discovered};
}

function alchemyQuality(skills){
  return {
    power:1+['initiation','distillation','superior'].reduce((bonus,key)=>bonus+(skills[key]?alchemySkills[key]:0),0),
    duration:1+(skills.concentration?alchemySkills.concentration:0),
    radius:1+(skills.diffusion?alchemySkills.diffusion:0),
    reaction:!!skills.reaction
  };
}

function alchemyCraft(inventory, ids, skills, options={}){
  if(![2,3].includes(ids.length)||new Set(ids).size!==ids.length)return 'combinaison';
  const sources=['bag','reserve'].flatMap(area=>inventory[area].flatMap((item,slot)=>
    item?.kind==='ingredient'&&ids.includes(item.id)?[{area,slot,item}]:[]));
  if(sources.length!==ids.length)return 'combinaison';
  const types=sources.map(source=>source.item.type);
  const recipe=alchemyRecipes.find(entry=>entry.ingredients.length===types.length&&
    entry.ingredients.every(type=>types.includes(type)));
  if(!recipe)return 'combinaison';
  if(recipe.mastery&&!skills.stone)return 'maîtrise';
  const rare=recipe.ingredients.some(type=>alchemyIngredients[type-1].rare);
  const count=skills.stone&&(rare?options.doubleRare:options.doubleCommon)?2:1;
  const spent=new Set(sources.filter(source=>source.area==='bag').map(source=>source.slot));
  const free=inventory.bag.flatMap((_,slot)=>spent.has(slot)||!alchemyItemAt(inventory,'bag',slot)?[slot]:[]);
  if(free.length<count)return 'sac plein';
  for(const slot of spent)inventory.bag[slot]=null;
  inventory.reserve=inventory.reserve.filter(item=>!ids.includes(item.id));
  for(const slot of free.slice(0,count)){
    inventory.bag[slot]={kind:'potion',type:recipe.id,id:inventory.nextId++,quality:alchemyQuality(skills)};
  }
  if(!inventory.recipes.includes(recipe.id))inventory.recipes.push(recipe.id);
  return recipe.id;
}

const preparationDuration=4500;
const forgeRecipes=[
  {id:'rodeur',name:'Armure de rôdeur',ingredients:[10,10,1]},
  {id:'magicien',name:'Cape de magicien',ingredients:[10,10,2]},
  {id:'assassin',name:'Tenue d’assassin',ingredients:[10,10,4]},
  {id:'druide',name:'Tenue de druide',ingredients:[10,10,5]},
  {id:'metal',name:'Armure de métal de golem',ingredients:[11,11,1]},
  {id:'draconique',name:'Armure draconique',ingredients:[11,3,6],secret:true}
];
const forgeById=Object.fromEntries(forgeRecipes.map(recipe=>[recipe.id,recipe]));
function itemName(item){
  if(item.kind==='ingredient')return alchemyIngredients[item.type-1].name;
  if(item.kind==='potion')return alchemyRecipes[item.type-1].name;
  if(item.kind==='armor')return forgeById[item.type].name;
  if(item.kind==='artifact')return 'Collier du phénix';
  if(item.kind==='plan')return 'Plan · '+alchemyRecipes[item.type-1].name;
  return WNAME[item.type];
}
function addInventoryItem(inventory,item){
  const slot=inventory.bag.findIndex((_,index)=>alchemyCanPlace(inventory,'bag',index,item));
  if(slot<0)return false;
  inventory.bag[slot]={...item,id:inventory.nextId++};
  return true;
}
function armorSwap(inventory,item){
  const previous=inventory.armor;
  const slot=item?inventory.bag.indexOf(item):inventory.bag.findIndex((_,index)=>!alchemyItemAt(inventory,'bag',index));
  if(slot<0)return false;
  inventory.bag[slot]=previous??null;
  inventory.armor=item??null;
  return true;
}
function alchemyChest(ch){
  const inventory=alchemyInventory(S);
  const id=G.zid;
  const rare={'0,0':8,'g11':7,'g34':6,'4,6':9}[id];
  const plan=id==='3,5'&&!inventory.plans.includes(1)?1:null;
  if(rare&&!alchemyCollect(inventory,rare,'coffre-'+ch.id))return false;
  if(plan&&!addInventoryItem(inventory,{kind:'plan',type:plan}))return false;
  if(plan)inventory.plans.push(plan);
  const stars=ch.gift?.star??(rare||plan?0:1);
  S.pts+=stars;
  S.opened[ch.id]=1;
  saveNow();
  say(rare?alchemyIngredients[rare-1].name:plan?itemName({kind:'plan',type:plan}):'Étoiles trouvées : '+stars,3);
  return true;
}
function draftPlanIngredients(recipe){
  return recipe.ingredients.length===2?[...recipe.ingredients,recipe.ingredients[0]]:recipe.ingredients;
}

function recipeMatches(expected,actual){
  const ordered=[...actual].sort();
  return expected.length===actual.length&&
    [...expected].sort().every((type,index)=>type===ordered[index]);
}

function preparationSources(inventory,ids){
  return ['bag','reserve'].flatMap(area=>inventory[area].flatMap((item,slot)=>
    item?.kind==='ingredient'&&ids.includes(item.id)?[{area,slot,item}]:[]));
}

function startPreparation(inventory,ids,skills,now=Date.now(),station='table'){
  if(inventory.preparation||inventory.result)return 'occupé';
  if(ids.length!==3||new Set(ids).size!==3||ids.some(id=>!id))return 'combinaison';
  const sources=preparationSources(inventory,ids);
  const types=sources.map(source=>source.item.type);
  const forge=station==='forge';
  const recipe=(forge?forgeRecipes:alchemyRecipes).find(entry=>
    recipeMatches(forge?entry.ingredients:draftPlanIngredients(entry),types));
  if(!forge&&recipe?.mastery&&recipe.plan&&!inventory.plans.includes(recipe.id)&&!inventory.bag.some(item=>item?.kind==='plan'&&item.type===recipe.id))return 'plan';
  if(!recipe)return 'combinaison';
  if(recipe.mastery&&!skills.stone)return 'maîtrise';
  inventory.preparation={ids:[...ids],type:recipe.id,kind:forge?'armor':'potion',quality:alchemyQuality(skills),started:now};
  return 'préparation';
}

function finishPreparation(inventory,now=Date.now()){
  const job=inventory.preparation;
  if(!job||inventory.result||now-job.started<preparationDuration)return false;
  const sources=preparationSources(inventory,job.ids);
  delete inventory.preparation;
  if(sources.length!==job.ids.length)return true;
  for(const {area,slot} of sources)inventory[area][slot]=null;
  inventory.reserve=inventory.reserve.filter(Boolean);
  inventory.result={kind:job.kind??'potion',type:job.type,id:inventory.nextId++,quality:job.quality};
  if(inventory.result.kind==='potion'&&!inventory.recipes.includes(job.type))inventory.recipes.push(job.type);
  return true;
}

function retrievePreparation(inventory,area,slot){
  const item=inventory.result;
  if(!item||!['bag','belt'].includes(area)||!alchemyCanPlace(inventory,area,slot,item))return false;
  inventory[area][slot]=item;
  delete inventory.result;
  return true;
}

const adventureTabs=[['bag','Inventaire'],['bestiary','Bestiaire'],['map','Carte'],['achievements','Succès']];
function adventureNavigation(current){
  return adventureTabs.map(([tab,label])=>`<button data-alchemy="${tab}" aria-current="${tab===current?'page':'false'}">${label}</button>`).join('');
}
function renderMapNavigation(open){
  $('#adventure-map-nav')?.remove();
  if(!open)return;
  const nav=document.createElement('nav');
  nav.id='adventure-map-nav';
  nav.className='parchment row';
  nav.setAttribute('aria-label','Carnet d’aventurier');
  nav.innerHTML=adventureNavigation('map');
  nav.onclick=event=>{
    const tab=event.target.closest('[data-alchemy]')?.dataset.alchemy;
    if(!tab||tab==='map')return;
    setWorldMap(false);
    openAlchemyMenu(tab);
  };
  $('#scr-game').append(nav);
}
function openAlchemyMenu(tab='bag'){
  if(!G||G.dlg||G.over)return;
  if(G.mapOpen)setWorldMap(false);
  G.skillAim=null;
  G.paused=true;
  G.invOpen=true;
  G.mdown=false;
  G.chg=null;
  keys.clear();
  const inventory=alchemyInventory(S);
  if(finishPreparation(inventory))saveNow();
  G.alchemyMenu={tab,selected:null,ingredients:inventory.preparation?.ids.slice()??[null,null,null]};
  renderAlchemyMenu();
}

function renderAlchemyMenu(){
  const menu=G.alchemyMenu;
  const inventory=alchemyInventory(S);
  const slot=(area,index)=>{
    const item=alchemyItemAt(inventory,area,index);
    const selected=item&&(menu.selected?.item===item||menu.ingredients.includes(item.id));
    const reserved=area==='bag'&&item&&inventory.bag[index]!==item;
    return `<button type="button" data-area="${area}" data-slot="${index}" draggable="${!!item&&!reserved}" class="${reserved?'reserved':''}" aria-pressed="${!!selected}">${reserved?'⚔':item?alchemyIcon(item)+itemName(item):'Libre'}</button>`;
  };
  const rows=area=>inventory[area].map((_,index)=>slot(area,index)).join('');
  const forge=menu.tab==='forge';
  const table=forge||menu.tab==='table';
  const house=table||menu.tab==='reserve';
  const item=menu.selected?.item;
  const description=item?.kind==='ingredient'?alchemyIngredients[item.type-1].description:
    item?.kind==='potion'?`Puissance de la fiole · ${Math.round(item.quality.power*100)} %`:
    item?.kind==='plan'?draftPlanIngredients(alchemyRecipes[item.type-1]).map(type=>alchemyIngredients[type-1].name).join(' + '):
    item?.kind==='weapon'?'Arme · 9 cases au sac':item?.kind==='armor'?'Tenue complète · 1 case':item?.kind==='artifact'?'Relève Carmine une fois à sa mort lorsqu’il est équipé.':'';
  const selection=menu.ingredients.map(id=>[...inventory.bag,...inventory.reserve].find(entry=>entry?.id===id));
  const busy=!!inventory.preparation;
  const resultHere=inventory.result?.kind===(forge?'armor':'potion');
  const nav=house
    ? (forge?'<button data-m="forge-weapons">Armes du forgeron</button>':'<button data-alchemy="table">Préparation</button><button data-alchemy="reserve">Réserve</button>')
    : adventureNavigation(menu.tab);
  const page=menu.tab==='bestiary'
    ? bestiaryContents()+Object.keys(ET).filter(type=>!S.seen[type]).map(()=>'<span class="unknown-creature" aria-label="Créature inconnue">?</span>').join('')
    : menu.tab==='achievements'
    ? '<h2>Succès</h2><ul>'+[
        ['Première victoire',Object.values(S.fieldGuide??{}).some(note=>note.kills)],
        ['Première potion préparée',inventory.recipes.length>0],
        ['Première tenue forgée',inventory.forged===true]
      ].map(([name,done])=>`<li>${done?'✦':'◇'} ${name} · ${done?'Débloqué':'À découvrir'}</li>`).join('')+'</ul>'
    : `<div class="adventure-layout">
      ${house?'':`<section><h3>Carmine</h3><canvas id="heroPortrait" width="280" height="280" aria-label="Portrait de Carmine"></canvas>
        <div class="equipment-slots"><div aria-label="Arme équipée">⚔ <span>Arme · ${WNAME[weaponClass()]}</span></div>
        <div aria-label="Tenue équipée">♜ <span>Tenue · ${inventory.armor?itemName(inventory.armor):'Tenue de voyage'}</span> ${inventory.armor?'<button data-alchemy="unequip">Retirer</button>':''}</div>
        ${inventory.artifacts.map((artifact,index)=>`<button data-alchemy="artifact-${index}" aria-label="Emplacement d’artefact ${index+1}">◇ ${artifact?itemName(artifact):'Libre'}</button>`).join('')}</div>${profileContents()}</section>`}
      <section><h3>Sac à dos</h3><div class="alchemy-grid backpack">${rows('bag')}</div>
        ${menu.tab==='reserve'?`<h3>Réserve</h3><div class="alchemy-grid">${rows('reserve')}${slot('reserve',inventory.reserve.length)}</div>`:
          `<h3>Ceinture</h3><div class="alchemy-grid belt">${rows('belt')}</div>`}</section>
      <section><h3>Objet sélectionné</h3>${item?`<p>${alchemyIcon(item)} ${itemName(item)}</p><p>${description}</p>${item.kind==='armor'?'<button data-alchemy="equip">Équiper</button>':''}`:'<p>Sélectionne une case du sac ou de la ceinture.</p>'}</section></div>`;
  modal(`<div class="parchment ${table?'station':''}"><nav class="row" aria-label="Carnet d’aventurier">${nav}</nav>
    <h2>${forge?'Forge':house?'Maison de l’alchimiste':menu.tab==='achievements'?'':menu.tab==='bestiary'?'Bestiaire':'Inventaire'}</h2><div class="${table?'station-layout':''}">${page}
    ${table?`<section class="crafting"><h3>${forge?'Assembler une tenue':'Préparer une potion'}</h3><div class="alchemy-table">${[0,1,2].map(i=>`<button type="button" data-alchemy="ingredient-${i}" ${busy?'disabled':''}>${selection[i]?itemName(selection[i]):'❧'}</button>`).join('')}</div>
      <progress class="alchemy-progress" aria-label="Progression de la préparation" max="4500" value="0"></progress>
      <div><button class="alchemy-result" data-alchemy="retrieve" ${resultHere?'':'disabled'}>${resultHere?itemName(inventory.result):forge?'Tenue':'Fiole'}</button></div>
      <button class="primary" data-alchemy="brew" ${busy||inventory.result?'disabled':''}>Préparer</button>
      ${busy?'<button data-alchemy="cancel">Annuler la préparation</button>':''}</section>`:''}</div>
    <p role="status" id="alchemy-status">${menu.message||''}</p><button data-m="inv-close">Fermer</button></div>`);
  if($('#heroPortrait'))drawJournalHero($('#heroPortrait'));
  const box=$('#mbox');
  function useSlot(area,index){
    const entry=alchemyItemAt(inventory,area,index);
    const source=menu.selected;
    if(source&&!entry&&alchemyTransfer(inventory,source,{area,slot:index})){
      menu.selected=null;saveNow();
    }else menu.selected=entry?{area,slot:index,item:entry}:null;
    menu.message='';
    buildHud();
    renderAlchemyMenu();
  }
  box.onclick=event=>{
    if(G.alchemyMenu!==menu||!G.invOpen)return;
    const cell=event.target.closest('[data-area]');
    if(cell){useSlot(cell.dataset.area,Number(cell.dataset.slot));return}
    const action=event.target.closest('[data-alchemy]')?.dataset.alchemy;
    const study=event.target.closest('[data-study]')?.dataset.study;
    if(study&&S.seen[study]){
      const canvas=document.createElement('canvas');
      canvas.width=240;canvas.height=160;
      event.target.after(canvas);
      drawStudy(canvas,study);
      event.target.remove();
      return;
    }
    if(!action)return;
    if(action==='map'){closeInv();setWorldMap(true);return}
    menu.message='';
    if(action.startsWith('ingredient-')){
      const index=Number(action.at(-1));
      if(busy)return;
      if(menu.selected?.item.kind==='ingredient'&&!menu.ingredients.includes(menu.selected.item.id)){
        menu.ingredients[index]=menu.selected.item.id;
        menu.selected=null;
      }else menu.ingredients[index]=null;
    }else if(action==='brew'){
      const result=startPreparation(inventory,menu.ingredients,activeAlchemySkills(),Date.now(),forge?'forge':'table');
      const messages={plan:'Cette préparation exige le plan correspondant.',combinaison:'Cette combinaison ne réagit pas.',maîtrise:'Cette préparation exige une maîtrise supérieure.',occupé:'Récupère le résultat avant de préparer une autre potion.',préparation:'La préparation est en cours.'};
      menu.message=messages[result];
      if(result==='préparation')saveNow();
    }else if(action==='cancel'){
      if(!finishPreparation(inventory))delete inventory.preparation;
      saveNow();
    }else if(action.startsWith('artifact-')){
      const equipped=menu.selected?.item.kind==='artifact'?menu.selected.item:null;
      if(artifactSwap(inventory,Number(action.at(-1)),equipped)){menu.selected=null;saveNow()}
    }else if(action==='equip'||action==='unequip'){
      if(armorSwap(inventory,action==='equip'?menu.selected?.item:null)){menu.selected=null;saveNow()}
      else menu.message='Il faut une case libre dans le sac.';
    }else if(action==='retrieve'){
      if(!resultHere)return;
      for(const area of ['bag','belt']){
        const slot=inventory[area].findIndex((_,index)=>alchemyCanPlace(inventory,area,index,inventory.result));
        if(slot<0)continue;
        const craftedArmor=inventory.result.kind==='armor';
        retrievePreparation(inventory,area,slot);
        if(craftedArmor)inventory.forged=true;
        saveNow();
        buildHud();
        break;
      }
      if(inventory.result)menu.message='Le sac et la ceinture sont pleins.';
    }else{menu.tab=action;menu.selected=null}
    renderAlchemyMenu();
  };
  clearInterval(menu.progressTimer);
  if(table&&busy){
    const updateProgress=()=>{
      if(finishPreparation(inventory)){
        menu.ingredients=[null,null,null];
        saveNow();
        renderAlchemyMenu();
      }else box.querySelector('.alchemy-progress').value=Math.max(0,Date.now()-inventory.preparation.started);
    };
    menu.progressTimer=setInterval(updateProgress,80);
  }
  box.ondragstart=event=>{
    const cell=event.target.closest('[data-area]');
    if(cell)event.dataTransfer.setData('text/plain',JSON.stringify([cell.dataset.area,Number(cell.dataset.slot)]));
  };
  box.ondragover=event=>{if(event.target.closest('[data-area], [data-alchemy^="ingredient-"]'))event.preventDefault()};
  box.ondrop=event=>{
    const cell=event.target.closest('[data-area]');
    const target=event.target.closest('[data-alchemy^="ingredient-"]');
    if(!cell&&!target)return;
    event.preventDefault();
    let origin;
    try{origin=JSON.parse(event.dataTransfer.getData('text/plain'))}catch{return}
    if(!Array.isArray(origin)||!['bag','belt','reserve'].includes(origin[0]))return;
    const [area,index]=origin;
    const entry=alchemyItemAt(inventory,area,index);
    if(!entry)return;
    menu.selected={area,slot:index,item:entry};
    if(target)target.click();
    else useSlot(cell.dataset.area,Number(cell.dataset.slot));
  };
}

function closeAlchemyMenu(){
  if(!G.alchemyMenu)return;
  clearInterval(G.alchemyMenu.progressTimer);
  G.alchemyMenu=null;
  const box=$('#mbox');
  box.onclick=box.onchange=box.ondragstart=box.ondragover=box.ondrop=null;
}

const alchemyHouse={region:'2,6', x:1010,y:478};
const alchemyPlanRegions=['2,6','1,6','3,6','2,5','3,5','4,5','2,1','3,4','1,4','2,3','3,3'];
const alchemySites=[
  ['1,5',260,675,1],['3,6',520,670,2],['3,5',875,243,4],['g34',950,620,3],['0,5',760,845,5],
  ['2,4',280,845,1],['3,5',370,625,2],['3,6',1410,710,4],['g11',1130,690,3],['0,6',680,520,5]
];
const harvestDelay={1:900,2:1200,3:1500,4:900,5:1200};

function harvestLocation(inventory,type,time){
  const sites=alchemySites.filter(site=>site[3]===type);
  const record=inventory.harvest?.[type];
  if(!record)return sites[0];
  if(time<record.ready)return null;
  return sites[(record.index+1)%sites.length];
}

function collectHarvest(inventory,site,time){
  const type=site[3];
  if(harvestLocation(inventory,type,time)!==site)return false;
  if(!alchemyCollect(inventory,type))return false;
  const siblings=alchemySites.filter(candidate=>candidate[3]===type);
  (inventory.harvest??={})[type]={index:siblings.indexOf(site),ready:time+harvestDelay[type]};
  return true;
}

function creatureLoot(type,random=Math.random){
  if(type==='ours')return [10,10];
  if(type==='sanglier')return random()<0.5?[10,10]:[10];
  if(type==='golem')return [11];
  return [];
}

function recordCreatureLoot(inventory,region,enemy){
  if(enemy.summoned||enemy.dummy||enemy.idx===undefined)return false;
  const key=region+':'+enemy.idx;
  if(inventory.loot&&Object.hasOwn(inventory.loot,key))return false;
  const types=creatureLoot(enemy.t);
  if(!types.length)return false;
  (inventory.loot??={})[key]={region,x:enemy.x,y:enemy.y,types};
  return true;
}

function alchemyInteractables(){
  const inventory=alchemyInventory(S), sites=[];
  for(const site of alchemySites){
    const [region,x,y,type]=site;
    if(region!==G.zid||harvestLocation(inventory,type,S.t)!==site)continue;
    const definition=alchemyIngredients[type-1];
    sites.push({x,y,r:55,ingredient:type,label:'Récolter · '+definition.name,go:()=>{
      if(!collectHarvest(inventory,site,S.t)){say('Le sac est plein.',2);return}
      saveNow();
      say(definition.name,2);
    }});
  }
  for(const drop of Object.values(inventory.loot??{})){
    if(drop.region!==G.zid||!drop.types.length)continue;
    const type=drop.types[0];
    sites.push({x:drop.x,y:drop.y,r:55,loot:true,label:'Ramasser · '+alchemyIngredients[type-1].name,go:()=>{
      if(!drop.types.length||!alchemyCollect(inventory,drop.types[0])){say('Le sac est plein.',2);return}
      drop.types.shift();
      saveNow();
    }});
  }
  const planIndex=alchemyPlanRegions.indexOf(G.zid);
  const plan=alchemyRecipes.filter(entry=>entry.plan)[planIndex];
  if(plan&&!inventory.plans.includes(plan.id)){
    const anchor=G.l.fountain??G.l.chest??{x:800,y:500};
    sites.push({x:anchor.x+82,y:anchor.y+32,r:45,label:'Ramasser un plan',go:()=>{
      if(inventory.plans.includes(plan.id))return;
      if(!addInventoryItem(inventory,{kind:'plan',type:plan.id})){say('Le sac est plein.',2);return}
      inventory.plans.push(plan.id);
      saveNow();
      say('Plan découvert · '+plan.name,3);
    }});
  }
  if(G.zid===alchemyHouse.region)sites.push({...alchemyHouse,r:60,label:'Maison de l’alchimiste',go:()=>openAlchemyMenu('table')});
  return sites;
}

const alchemyCombat=[
  {radius:75,power:.35,color:'#b84753'},
  {radius:85,color:'#f7ecd0'},
  {radius:72,power:36,color:'#e89b48'},
  {radius:88,power:9,time:6,color:'#7ca853'},
  {radius:95,time:4,color:'#776389'},
  {radius:82,power:.25,color:'#78bddb'},
  {radius:65,time:5,color:'#bd83b7'},
  {radius:95,power:26,time:3,color:'#d798e0'},
  {radius:90,time:5,color:'#b5e4f3'},
  {radius:122,time:3,color:'#b8a5fb'},
  {radius:118,time:7,color:'#9a7ac3'},
  {radius:230,power:180,color:'#f4ba71'}
];

function alchemyIcon(item){
  if(item.kind==='weapon')return '⚔ ';
  if(item.kind==='armor')return '♜ ';
  if(item.kind==='artifact')return '◇ ';
  if(item.kind==='plan')return '▤ ';
  const colors=['#71b4cb','#78ac58','#d4b44d','#cb843c','#ad625e','#a78064','#a6dbe8','#708f58','#9686ad','#9b6547','#70858a'];
  const color=item.kind==='potion'?alchemyCombat[item.type-1].color:colors[item.type-1];
  const shape=item.kind==='potion'?'flask':['drop','leaf','ore','resin','mushroom','scale','crystal','drop','ore','scale','ore'][item.type-1];
  return `<i class="alchemy-icon ${shape}" style="--item-color:${color}" aria-hidden="true"></i>`;
}

function alchemyAimPoint(){
  const point=aimPoint(),p=G.p;
  const distance=dist(p,point);
  const range=360*(activeAlchemySkills().throwRange?1+alchemySkills.throwRange:1);
  const fraction=distance>range?range/distance:1;
  return {x:p.x+(point.x-p.x)*fraction,y:p.y+(point.y-p.y)*fraction};
}

function alchemyBeginThrow(slot,owner){
  const item=alchemyInventory(S).belt[slot];
  if(item&&!G.skillAim&&!G.alchemyAim)G.alchemyAim={slot,owner,item};
}

function alchemyReleaseThrow(owner){
  const aim=G?.alchemyAim;
  if(!aim||aim.owner!==owner)return;
  G.alchemyAim=null;
  const belt=alchemyInventory(S).belt;
  if(G.paused||G.over||G.conversation||G.dlg||G.mapOpen||G.p.stun>0||belt[aim.slot]!==aim.item)return;
  const target=alchemyAimPoint();
  (G.alchemyThrows??=[]).push({item:aim.item,origin:{x:G.p.x,y:G.p.y},target,time:0});
  belt[aim.slot]=null;
  saveNow();
  buildHud();
}

function alchemyImpact(item,point){
  const {type,quality}=item;
  const config=alchemyCombat[type-1];
  const radius=config.radius*quality.radius;
  const duration=(config.time??0)*quality.duration;
  const power=(config.power??0)*quality.power;
  const p=G.p;
  const enemies=G.E.filter(enemy=>enemy.hp>0&&dist(enemy,point)<=radius+enemy.r);
  fx('ring',point.x,point.y,radius,config.color,type===12?1.15:.5);
  playCue(type===12?'hit':'menu');
  if(type===12){
    G.shake=Math.max(G.shake,13);
    G.alchemyBlast={x:point.x,y:point.y,until:G.t+1.5};
    for(let i=0;i<28;i++){
      const angle=i*Math.PI*2/28;
      G.F.push({type:'smk',x:point.x,y:point.y,vx:Math.cos(angle)*85,vy:Math.sin(angle)*85-65,
        col:i%2?'#d4aa82':'#716077',s:18,t:0,dur:1.5});
    }
  }
  for(let i=0;i<10;i++){
    const angle=i*Math.PI/5;
    G.F.push({type:'fl',x:point.x,y:point.y,vx:Math.cos(angle)*85,vy:Math.sin(angle)*85,
      col:i%2?config.color:'#e5e5ec',s:3,t:0,dur:.45});
  }
  if(dist(p,point)<=radius){
    switch(type){
      case 1:heal(G.st.hpMax*power);break;
      case 2:p.dot=[];p.stun=0;p.root=0;p.slow={v:0,t:0};break;
      case 5:p.buffs.shadow=Math.max(p.buffs.shadow??0,duration);break;
      case 6:heal(G.st.hpMax*power);G.cds.fill(0);break;
    }
  }
  if([10,11].includes(type)){
    (G.alchemyZones??=[]).push({type,point,radius,duration,color:config.color});
  }
  for(const enemy of enemies){
    switch(type){
      case 3:case 12:hitE(enemy,power,'feu');break;
      case 4:enemy.dot.push({el:'poison',dps:power,t:duration});break;
      case 7:if(!enemy.d.boss)enemy.alchemyMorph=G.t+duration;break;
      case 8:
        hitE(enemy,power*(quality.reaction?1.25:1),'feu');
        hitE(enemy,power*.55,'foudre');
        enemy.freeze=Math.max(enemy.freeze,duration);
        break;
      case 9:enemy.freeze=Math.max(enemy.freeze,duration);break;
    }
  }
}

function updateAlchemyCombat(dt){
  if(!G.alchemyThrows&&!G.alchemyZones)return;
  G.alchemyThrows=(G.alchemyThrows??[]).filter(projectile=>{
    projectile.time+=dt;
    if(projectile.time<.55)return true;
    alchemyImpact(projectile.item,projectile.target);
    return false;
  });
  G.alchemyZones=(G.alchemyZones??[]).filter(zone=>{
    zone.duration-=dt;
    if(zone.duration<=0)return false;
    for(const enemy of G.E){
      if(enemy.hp<=0||dist(enemy,zone.point)>zone.radius)continue;
      if(zone.type===10){
        const angle=Math.atan2(zone.point.y-enemy.y,zone.point.x-enemy.x);
        steer(G.l,enemy,Math.cos(angle),Math.sin(angle),Math.min(dist(enemy,zone.point),150*dt));
      }else if(enemy.d.mag||enemy.d.el){
        enemy.act=null;
        enemy.stun=Math.max(enemy.stun,.2);
      }
    }
    return true;
  });
}

function drawAlchemyOverlay(){
  const c=cx;
  c.save();
  c.translate(G.ox,G.oy);
  c.scale(G.sc,G.sc);
  function ellipse(x,y,width,height,color,fill=true){
    c.beginPath();
    c.ellipse(x,y,width,height,0,0,Math.PI*2);
    if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=2;c.stroke()}
  }
  for(const site of alchemyInteractables()){
    if(site.loot){ellipse(site.x,site.y,9,6,'#bf9c64');continue}
    if(!site.ingredient)continue;
    const {x,y,ingredient}=site;
    if(ingredient===1){
      for(const [dx,dy] of [[0,0],[-6,-2],[5,2],[-3,4],[6,-3]])ellipse(x+dx,y+dy,5,2.5,'#a4aa9b');
    }else if(ingredient===2){
      for(let i=0;i<16;i++){
        const angle=i*2.4,distance=6*Math.sqrt(i);
        const left=x+Math.cos(angle)*distance, top=y+Math.sin(angle)*distance*.7;
        for(const [dx,dy] of [[0,-2],[-2,1],[2,1]])ellipse(left+dx,top+dy,2.5,2,i%3?'#d6daf4':'#99a5d0');
      }
    }else if(ingredient===3){
      for(const [dx,dy,r] of [[-14,2,9],[0,-6,13],[13,5,10]]){
        ellipse(x+dx,y+dy,r,r*.6,'#625947');
        ellipse(x+dx-2,y+dy-2,r*.65,r*.35,'#caab50');
      }
    }else if(ingredient===4){
      for(const dx of [-13,10]){
        ellipse(x+dx,y-9,18,15,'#334830');
        ellipse(x+dx-3,y-14,13,10,'#54683b');
        ellipse(x+dx,y+2,4,6,'#9d642f');
        ellipse(x+dx+1,y+4,2,4,'#d7a14b');
      }
    }else if(ingredient===5){
      ellipse(x,y,22,13,'#58604b');
      for(const [dx,dy] of [[-10,2],[0,-4],[11,3]]){
        ellipse(x+dx,y+dy+3,2,5,'#d1b58d');
        ellipse(x+dx,y+dy,6,4,'#9f5551');
        ellipse(x+dx-2,y+dy-1,1,1,'#ead6a6');
      }
    }else{
      ellipse(x,y,17,11,'#514133');
      ellipse(x,y-3,9,6,alchemyCombat[ingredient-1].color);
    }
  }
  if(G.zid===alchemyHouse.region){
    const {x,y}=alchemyHouse;
    c.fillStyle='#483124';
    c.fillRect(x-23,y-29,46,18);
    c.strokeStyle='#b19458';
    c.strokeRect(x-23,y-29,46,18);
    for(const [offset,color] of [[-13,'#79aab0'],[0,'#93a669'],[13,'#b26554']]){
      c.fillStyle='#c6a779';
      c.fillRect(x+offset-2,y-27,4,5);
      ellipse(x+offset,y-19,4,5,color);
    }
  }
  for(const zone of G.alchemyZones??[]){
    ellipse(zone.point.x,zone.point.y,zone.radius,zone.radius,zone.color,false);
  }
  const aim=G.alchemyAim;
  if(aim){
    const point=alchemyAimPoint(),p=G.p;
    const config=alchemyCombat[aim.item.type-1],radius=config.radius*aim.item.quality.radius;
    ellipse(point.x,point.y,radius,radius,config.color,false);
    for(let i=1;i<12;i++){
      const t=i/12;
      ellipse(p.x+(point.x-p.x)*t,p.y+(point.y-p.y)*t-210*t*(1-t),2,2,'#fff3ce');
    }
  }
  for(const {time,origin,target,item} of G.alchemyThrows??[]){
    const t=time/.55,x=origin.x+(target.x-origin.x)*t,y=origin.y+(target.y-origin.y)*t;
    ellipse(x,y,7,4,'#17171685');
    ellipse(x,y-210*t*(1-t),5,7,alchemyCombat[item.type-1].color);
  }
  const blast=G.alchemyBlast;
  if(blast?.until>G.t){
    const t=1-(blast.until-G.t)/1.5;
    const rise=105*t;
    c.globalAlpha=(1-t)*.74;
    for(let i=0;i<6;i++)ellipse(blast.x,blast.y-i*rise/5,12+i*2,12,'#c7a18d');
    for(let i=0;i<7;i++){
      const dx=(i-3)*(12+14*t);
      ellipse(blast.x+dx,blast.y-rise+Math.abs(dx)*.12,25+35*t,13+19*t,i%2?'#c78965':'#e7aa76');
    }
    c.globalAlpha=Math.max(0,1-7*t)*.4;
    ellipse(blast.x,blast.y,120,92,'#ffedcd');
  }
  c.restore();
}
const alchemySkillIds=['initiation','distillation','concentration','diffusion','throwRange','reaction','superior','stone'];
function activeAlchemySkills(){
  return Object.fromEntries(alchemySkillIds.map((name,index)=>[name,has('ALA'+(index+1))]));
}

function alchemyGivePotion(type){
  const inventory=alchemyInventory(S);
  const item={kind:'potion',type,quality:alchemyQuality({})};
  const slot=inventory.bag.findIndex((_,index)=>alchemyCanPlace(inventory,'bag',index,item));
  if(slot<0)return false;
  inventory.bag[slot]={...item,id:inventory.nextId++};
  persist();
  return true;
}

function alchemySwapWeapon(type){
  const inventory=alchemyInventory(S);
  const equipped=weaponClass();
  const slot=inventory.bag.findIndex(item=>item?.kind==='weapon'&&item.type===type&&!item.variant);
  const next=slot>=0?inventory.bag[slot]:null;
  const previous={kind:'weapon',type:equipped};
  if(slot>=0)inventory.bag[slot]=null;
  if(equipped!=='N'){
    const target=inventory.bag.findIndex((_,index)=>alchemyCanPlace(inventory,'bag',index,previous));
    if(target<0){
      if(slot>=0)inventory.bag[slot]=next;
      return false;
    }
    inventory.bag[target]={...previous,id:inventory.nextId++};
  }
  return true;
}

function alchemyModerator(){
  if(!S.test)return;
  const action=(key,label)=>`<button data-m="alchemy-${key}">${label}</button>`;
  modal(`<h2>Tester l’alchimie</h2>
    <h3>Récolte</h3><div class="row">${alchemyIngredients.map((item,i)=>action('ingredient-'+(i+1),item.name)).join('')}</div>
    <h3>Lieux</h3><div class="row">${alchemySites.slice(0,5).map((site,i)=>action('site-'+(i+1),alchemyIngredients[site[3]-1].name)).join('')}${action('house','Maison de l’alchimiste')}</div>
    <h3>Plans et potions</h3><div class="row">${action('plans','Obtenir les onze plans')}${alchemyRecipes.map(recipe=>action('potion-'+recipe.id,recipe.name)).join('')}</div>
    <h3>Forge et butin</h3><div class="row">${action('forge','Ouvrir la forge de Brom')}${['ours','sanglier','golem'].map(type=>action('loot-'+type,'Faire apparaître · '+ET[type].n)).join('')}</div>
    <h3>Maîtrise et inventaire</h3><div class="row">${action('master','Maître Alchimiste')}${action('reset','Réinitialiser la branche')}${action('fill','Remplir le sac')}${action('weapon','Déposer une arme de test')}</div>
    <div class="row"><button data-m="dialogue-tools">Tester les dialogues</button><button data-m="resume">Reprendre</button></div>`);
}

function alchemyModeratorAction(action){
  if(!settings.alchemy||!S.test)return;
  const inventory=alchemyInventory(S);
  const [kind,value]=action.split('-');
  const id=Number(value);
  if(action==='tools'){alchemyModerator();return}
  if(action==='forge'){
    resumeDialogueTest();enterZone('2,6',{x:800,y:760});
    const smith=G.V.find(v=>v.id==='brom');
    if(smith)openArmory(smith);
    return;
  }
  if(kind==='loot'&&['ours','sanglier','golem'].includes(value)){
    resumeDialogueTest();
    let index=10000;
    while(G.E.some(e=>e.idx===index)||Object.hasOwn(inventory.loot??{},G.zid+':'+index))index++;
    const enemy=spawnE(value,G.p.x,G.p.y-100,{idx:index,idle:'post'});
    enemy.state='hunt';
    return;
  }
  if(kind==='site'||kind==='house'){
    const place=kind==='house'?alchemyHouse:{region:alchemySites[id-1][0],x:alchemySites[id-1][1],y:alchemySites[id-1][2]};
    resumeDialogueTest();
    enterZone(place.region,{x:place.x,y:place.y+30});
    return;
  }
  if(kind==='ingredient'){
    if(!alchemyCollect(inventory,id,'moderateur-'+inventory.nextId))return;
  }else if(kind==='potion'){
    if(!alchemyGivePotion(id))return;
  }else if(kind==='plans'){
    for(const recipe of alchemyRecipes.filter(recipe=>recipe.plan&&!inventory.plans.includes(recipe.id))){
      if(!addInventoryItem(inventory,{kind:'plan',type:recipe.id}))break;
      inventory.plans.push(recipe.id);
    }
  }else if(kind==='fill'){
    while(alchemyCollect(inventory,1)){}
  }else if(kind==='master'||kind==='reset'){
    alchemySkillIds.forEach((_,index)=>S.owned[kind==='master'?'add':'delete']('ALA'+(index+1)));
  }else if(kind==='weapon'){
    const item={kind:'weapon',type:'R'};
    const slot=inventory.bag.findIndex((_,index)=>alchemyCanPlace(inventory,'bag',index,item));
    if(slot<0)return;
    inventory.bag[slot]={...item,id:inventory.nextId++};
  }
  saveNow();
  alchemyModerator();
}

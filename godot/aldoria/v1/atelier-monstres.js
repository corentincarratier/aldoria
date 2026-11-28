// L'atelier édite uniquement des fiches de rencontre. Les acteurs reçoivent une copie au lancement.
const MonsterEditor = (() => {
  const {profiles,modules,moves,actions}=MonsterAI;
  const bases={...profiles,lancier:{name:'Lancier éteint',modules:['defensive','opportunist','spacing','counter']}};
  const presets={...bases,bastion:{name:'Bastion',base:'brute'}};
  const stats={
    hp:['PV',1,100000,1],damage:['Dégâts',0,10000,0.1],xp:['XP',0,10000,1],
    speed:['Vitesse',1,500,1],armor:['Armure (%)',0,95,1],
    size:['Taille (%)',50,180,1],reach:['Allonge de mêlée',30,210,1],
    detection:['Détection',30,1000,1],reaction:['Réaction (ms)',100,2500,10],
    phaseAt:['Phase II sous ce % de PV (0 désactive)',0,95,1]
  };
  const key='aldoria/atelier-monstres/v1';
  const newId=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():'monstre-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function create(preset,types){
    const base=presets[preset].base||preset,d=types[base];
    const profile={id:newId(),base,skin:base,routine:'post',size:100,reach:d.reach||88,rules:{},name:bases[base].name,hp:d.hp,damage:d.dmg,xp:d.xp,speed:d.spd,
      armor:Math.round(100*(d.armor||0)),detection:d.det||280,reaction:320,phaseAt:0,phaseMoves:['heavy'],stages:[],
      element:d.el||'',fly:!!d.fly,swim:!!d.swim,modules:[...bases[base].modules],moves:Object.keys(d.mv)};
    if(preset==='bastion')Object.assign(profile,{preset,skin:preset,name:presets.bastion.name,size:125,modules:['shieldCounter'],moves:['heavy']});
    if(preset==='lancier')Object.assign(profile,{
      armor:5,reaction:220,moves:['thrust','shove','doubleThrust'],
      rules:{thrust:{weight:2,windup:1,cooldown:1,when:'always'},
        shove:{weight:1,windup:1,cooldown:1.5,power:.7,when:'always'}}
    });
    return profile;
  }
  function validate(p){
    if(!p || !Object.hasOwn(bases,p.base)||!Object.hasOwn(presets,p.skin)||
      typeof p.name!=='string'||!p.name.trim()||p.name.length>40)throw Error('Nom ou profil invalide.');
    for(const [field,[label,min,max]] of Object.entries(stats)){
      if(!Number.isFinite(p[field])||p[field]<min||p[field]>max)throw Error(label+' hors limites.');
    }
    for(const [field,library] of [['moves',moves],['phaseMoves',moves],['modules',modules]]){
      if(!Array.isArray(p[field])||p[field].length>Object.keys(library).length||
        new Set(p[field]).size!==p[field].length||p[field].some(id=>typeof id!=='string'||!Object.hasOwn(library,id)))throw Error('Sélection inconnue ou dupliquée.');
    }
    if(p.preset!==undefined&&presets[p.preset]?.base!==p.base)throw Error('Profil de départ incompatible.');
    if(p.modules.includes('shieldCounter')&&!p.moves.includes('heavy'))throw Error('Le bouclier de riposte exige le coup lourd.');
    if(p.modules.includes('solitary')&&p.modules.some(id=>['pack','support','follow','protector','rally'].includes(id)))throw Error('Un solitaire ne peut pas coopérer avec un groupe.');
    if(!p.moves.length||p.phaseAt&&!p.phaseMoves.length)throw Error('Choisis au moins une attaque pour chaque phase active.');
    if(!Array.isArray(p.stages)||p.stages.length>4)throw Error('Quatre transitions supplémentaires au maximum.');
    for(const stage of p.stages){
      if(!stage||!['health','time','allies','fire'].includes(stage.trigger)||!Number.isInteger(stage.value)||
        stage.value<1||stage.value>(stage.trigger==='health'?99:stage.trigger==='allies'?5:600)||
        !Array.isArray(stage.moves)||stage.moves.length<1||stage.moves.length>Object.keys(moves).length||
        stage.moves.some(m=>!Object.hasOwn(moves,m)))throw Error('Condition ou répertoire de phase invalide.');
    }
    if(typeof p.id!=='string'||!/^[-_a-zA-Z0-9]{1,64}$/.test(p.id))throw Error('Identifiant invalide.');
    if(!p.rules||Array.isArray(p.rules)||typeof p.rules!=='object')throw Error('Paramètres d’attaque invalides.');
    for(const [m,rule] of Object.entries(p.rules)){
      if(!Object.hasOwn(moves,m)||!rule||!Number.isFinite(rule.weight)||rule.weight<0.1||rule.weight>10||
        !Number.isFinite(rule.cooldown)||rule.cooldown<0.25||rule.cooldown>4||
        !Number.isFinite(rule.windup)||rule.windup<0.5||rule.windup>3||
        ['power','reach','recovery'].some(k=>rule[k]!==undefined&&(!MonsterAI.attacks[m]||!Number.isFinite(rule[k])||rule[k]<.5||rule[k]>2))||
        !['always','wounded','opening','ranged','melee'].includes(rule.when))throw Error('Réglage d’attaque invalide.');
    }
    if(p.routine!==undefined&&!['post','patrol','wander'].includes(p.routine))throw Error('Routine hors combat inconnue.');
    if(typeof p.fly!=='boolean'||!['','terre','feu','eau','air','foudre','glace','plante'].includes(p.element))throw Error('Capacité ou affinité inconnue.');
    if(typeof p.swim!=='boolean')throw Error('Capacité de nage invalide.');
    if(p.modules.includes('versatile')&&(!p.moves.some(m=>MonsterAI.attacks[m]?.shape==='arrow'||['shot','fan','snare','curve'].includes(m))||
      !p.moves.some(m=>['slash','combo','bite','heavy','rake','thrust','doubleThrust'].includes(m))))throw Error('L’alternance exige un tir et une attaque de mêlée.');
    return p;
  }
  function decode(raw){
    const data=JSON.parse(raw);
    if(data?.version!==1||!Array.isArray(data.monsters)||data.monsters.length<1||data.monsters.length>6)throw Error('Format attendu : rencontre v1 de 1 à 6 monstres.');
    const result=data.monsters.map(validate);
    if(new Set(result.map(p=>p.id)).size!==result.length)throw Error('Deux fiches ont le même identifiant.');
    return result;
  }
  function inspect(actors){
    return actors.map(e=>{
      const last=e.lastSeen, next=e.detour?.path?.[0];
      const pos=p=>p?Math.round(p.x)+', '+Math.round(p.y):'—';
      return `<p><b>${escape(e.profile.name)}</b> · ${e.hp<=0?'vaincu':escape(e.state)} · phase ${e.phase||1}<br>
        ${escape(e.tacticalReason||'Observe')} · ${escape(e.attackReason||'Aucune attaque')} · ${escape(e.act?.ph||'libre')}<br>
        ${e.lastTactic?escape(e.lastTactic)+'<br>':''}
        Rôle · ${escape(e.role||'Libre')} · arme · ${escape(e.weaponMode||'de base')} · habitude · ${escape(e.habit||'aucune')}<br>
        Capacités · ${Object.keys(e.d.mv).map(m=>escape(moves[m]||m)+(e.cd[m]>0?' (recharge)':'')).join(', ')}<br>
        ${e.considered?.length?'Dernière évaluation · '+e.considered.map(v=>escape(moves[v.move]||v.move)+' ('+escape(v.reason||'possible')+')').join(', ')+'<br>':''}
        Dernière position perçue ${pos(last)} · prochain détour ${pos(next)}<br>
        Choix envisagés · ${(e.choices||[]).map(o=>escape(actions[o.action]||o.action)+' ('+escape(o.reason)+')').join(', ')||'—'}</p>`;
    }).join('');
  }
  function mount(root,roster,types,actors){
    let selected=0,move=roster[0].moves[0];
    function draw(){
      const p=roster[selected];
      if(!p.moves.includes(move))move=p.moves[0]||'bite';
      const options=selectedId=>Object.entries(presets).map(([id,v])=>`<option value="${id}" ${id===selectedId?'selected':''}>${v.name}</option>`).join('');
      const boxes=(field,library)=>Object.entries(library).map(([id,title])=>`<label><input type="checkbox" data-set="${field}" value="${id}" ${p[field].includes(id)?'checked':''}>${title}</label>`).join(' ');
      root.innerHTML=`<fieldset><legend>Rencontre</legend>
        <label>Monstre à modifier <select data-actor>${roster.map((v,i)=>`<option value="${i}" ${i===selected?'selected':''}>${i+1} · ${escape(v.name)}</option>`).join('')}</select></label>
        <button type="button" data-edit="add" aria-label="Ajouter un loup" ${roster.length>=6?'disabled':''}>+</button>
        <button type="button" data-edit="duplicate" ${roster.length>=6?'disabled':''}>Dupliquer</button>
        <button type="button" data-edit="delete" ${roster.length===1?'disabled':''}>Supprimer</button>
        <p><label>Profil de départ <select data-base>${options(p.preset||p.base)}</select></label>
        <button type="button" data-edit="reset">Réinitialiser cette fiche</button></p>
        <label>Nom <input data-field="name" value="${escape(p.name)}" maxlength="40" required></label>
        <label>Identifiant <input data-field="id" value="${escape(p.id)}" maxlength="64" required></label>
        <label>Apparence <select data-field="skin">${options(p.skin)}</select></label>
        <label>Hors combat <select data-field="routine">${Object.entries({post:'Monter la garde',patrol:'Patrouiller',wander:'Explorer les alentours'}).map(([id,n])=>`<option value="${id}" ${id===(p.routine||'post')?'selected':''}>${n}</option>`).join('')}</select></label>
        <details><summary>Statistiques et capacités</summary><div class="monster-fields">
        ${Object.entries(stats).map(([field,[label,min,max,step]])=>`<label>${label}<input type="number" data-field="${field}" value="${p[field]}" min="${min}" max="${max}" step="${step}" required></label>`).join('')}
        <label>Affinité élémentaire <select data-field="element">${['','terre','feu','eau','air','foudre','glace','plante'].map(id=>`<option value="${id}" ${id===p.element?'selected':''}>${id||'Neutre'}</option>`).join('')}</select></label>
        <label><input type="checkbox" data-field="fly" ${p.fly?'checked':''}>Vol</label>
        <label><input type="checkbox" data-field="swim" ${p.swim?'checked':''}>Nage</label></div></details>
        <details><summary>Comportements</summary>${[
          ['Tempérament',['assault','passive','territory','patient','caution','opportunist','defensive','timid','daring','impulsive','tenacious','vengeful','instinct','tactical','unpredictable']],
          ['Combat',['spacing','flank','counter','versatile','feint','shieldCounter']],
          ['Coopération',['pack','protector','solitary','support','follow','rally']],['Terrain',['ambush','cover','avoidMud']]
        ].map(([label,ids])=>`<fieldset><legend>${label}</legend>${boxes('modules',Object.fromEntries(ids.map(id=>[id,modules[id]])))}</fieldset>`).join('')}
        <p>Pour tester l’appel, ajoute un allié à la rencontre. Il part en retrait si le terrain le permet.</p></details>
        <details><summary>Bibliothèque d’attaques</summary>${boxes('moves',moves)}</details>
        <details><summary>Régler une attaque</summary><label>Attaque <select data-rule-move>${Object.entries(moves).map(([id,n])=>`<option value="${id}" ${id===move?'selected':''}>${n}</option>`).join('')}</select></label>
        <div data-rule-controls></div></details>
        <details><summary>Attaques supplémentaires en phase II</summary>${boxes('phaseMoves',moves)}</details>
        <details><summary>Transitions de phase supplémentaires</summary>
        ${p.stages.map((s,i)=>`<fieldset><legend>Transition ${i+1}</legend>
        <label>Déclenchement <select data-stage="${i}" data-prop="trigger">${Object.entries({health:'PV sous (%)',time:'Temps écoulé (s)',allies:'Alliés vaincus',fire:'À proximité du feu'}).map(([k,n])=>`<option value="${k}" ${s.trigger===k?'selected':''}>${n}</option>`).join('')}</select></label>
        <label>Seuil <input type="number" min="1" max="600" data-stage="${i}" data-prop="value" value="${s.value}"></label>
        ${Object.entries(moves).map(([m,n])=>`<label><input type="checkbox" data-stage="${i}" data-prop="moves" value="${m}" ${s.moves.includes(m)?'checked':''}>${n}</label>`).join('')}
        <button type="button" data-edit="removeStage" data-index="${i}">Supprimer la transition</button></fieldset>`).join('')}
        <button type="button" data-edit="addStage" ${p.stages.length>=4?'disabled':''}>Ajouter une transition</button></details>
        <p><button type="button" data-edit="save">Sauvegarder la rencontre</button>
        <button type="button" data-edit="load">Recharger</button></p>
        <details><summary>Transférer la configuration JSON</summary><textarea aria-label="Configuration JSON"></textarea>
        <button type="button" data-edit="export">Exporter</button><button type="button" data-edit="import">Importer</button></details>
        <output aria-live="polite"></output></fieldset>
        ${actors.length?`<details><summary>Observer les décisions en pause</summary>${inspect(actors)}</details>`:''}`;
      drawRule();
    }
    function drawRule(){
      const rule=roster[selected].rules[move]||{weight:1,windup:1,cooldown:1,when:'always'};
      root.querySelector('[data-rule-controls]').innerHTML=[
        ...(MonsterAI.attacks[move]?[['power','Puissance ×',.5,2,.05],['reach','Portée ×',.5,2,.05],['recovery','Récupération ×',.5,2,.05]]:[]),
        ['weight','Fréquence relative',0.1,10,.1],['windup','Préparation ×',.5,3,.05],['cooldown','Recharge ×',.25,4,.05]
      ].map(([field,title,min,max,step])=>`<label>${title}<input type="number" required data-rule="${field}" min="${min}" max="${max}" step="${step}" value="${rule[field]??1}"></label>`).join('')+
        `<label>Condition <select data-rule="when">${Object.entries({always:'Toujours',wounded:'Blessé',opening:'Cible étourdie ou ouverture exploitée',ranged:'Arme à distance',melee:'Arme de mêlée'}).map(([id,n])=>`<option value="${id}" ${id===rule.when?'selected':''}>${n}</option>`).join('')}</select></label>`;
    }
    root.oninput=event=>{
      const el=event.target,p=roster[selected],field=el.dataset.field;
      if(el.dataset.stage!==undefined){
        const stage=p.stages[Number(el.dataset.stage)],key=el.dataset.prop;
        if(key==='moves')stage.moves=el.checked?[...stage.moves,el.value]:stage.moves.filter(m=>m!==el.value);
        else stage[key]=key==='value'?el.valueAsNumber:el.value;
      }
      if(el.dataset.rule){
        p.rules[move]??={weight:1,windup:1,cooldown:1,when:'always'};
        p.rules[move][el.dataset.rule]=el.type==='number'?el.valueAsNumber:el.value;
      }
      if(field)p[field]=el.type==='number'?el.valueAsNumber:el.type==='checkbox'?el.checked:el.value;
      if(field==='name')root.querySelector('[data-actor]').selectedOptions[0].textContent=(selected+1)+' · '+p.name;
      const set=el.dataset.set;
      if(set)p[set]=el.checked?[...p[set],el.value]:p[set].filter(id=>id!==el.value);
    };
    root.onchange=event=>{
      const el=event.target;
      if(el.hasAttribute('data-rule-move')){move=el.value;drawRule()}
      if(el.hasAttribute('data-actor')){selected=Number(el.value);draw()}
      if(el.hasAttribute('data-base')){roster[selected]=create(el.value,types);draw()}
    };
    root.onclick=event=>{
      const cmd=event.target.closest('[data-edit]')?.dataset.edit;
      if(!cmd)return;
      const p=roster[selected],out=root.querySelector('output'),area=root.querySelector('textarea');
      try{
        if(cmd==='save'||cmd==='export'){
          roster.forEach(validate);
          const json=JSON.stringify({version:1,monsters:roster},null,2);
          if(cmd==='save')localStorage.setItem(key,json);else area.value=json;
          out.textContent=cmd==='save'?'Rencontre sauvegardée.':'Configuration prête à copier.';return;
        }
        if(cmd==='import'||cmd==='load'){
          const raw=cmd==='load'?localStorage.getItem(key):area.value;
          if(!raw)throw Error('Aucune configuration à charger.');
          const next=decode(raw);roster.splice(0,roster.length,...next);selected=0;
        }
        if(cmd==='duplicate'||cmd==='add'){
          if(roster.length>=6)return;
          roster.push(cmd==='add'?create('loup',types):{...structuredClone(p),id:newId()});selected=roster.length-1;
        }
        if(cmd==='delete'&&roster.length>1){roster.splice(selected,1);selected=Math.min(selected,roster.length-1)}
        if(cmd==='addStage'&&p.stages.length<4)p.stages.push({trigger:'health',value:25,moves:['slam']});
        if(cmd==='removeStage')p.stages.splice(Number(event.target.dataset.index),1);
        if(cmd==='reset')roster[selected]=create(p.preset||p.base,types);
        draw();
      }catch(err){out.textContent=err.message}
    };
    draw();
  }
  return {create,mount,validate,decode};
})();

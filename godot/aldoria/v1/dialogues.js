// Conversations actives dans le monde, indépendantes des scènes historiques.
function dialogueMemory(){
  return S.dialogues ??= {seen:{}, jokes:[], lastJoke:null, rockHint:false};
}

function endConversation(){
  if(!G?.conversation)return;
  const {onEnd}=G.conversation;
  G.conversation=null;
  onEnd?.();
  $('#conversation').hidden=true;
  $('#conversation-choices').replaceChildren();
}

function conversationLine(speaker,text,choices=[],advance=endConversation){
  const c=G.conversation;
  Object.assign(c,{speaker,choices,advance});
  $('#conversation-text').textContent=text;
  $('#conversation-cue').hidden=choices.length>0;
  const list=$('#conversation-choices');
  list.replaceChildren(...choices.map(([label],i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=(i+1)+' · '+label;
    button.onclick=()=>selectConversationChoice(i);
    return button;
  }));
  $('#conversation').hidden=false;
  $('#hint').hidden=true;
  placeConversation();
}

function selectConversationChoice(index){
  const c=G?.conversation,choice=c?.choices[index];
  if(!choice)return;
  const [label,reaction,after=endConversation]=choice;
  conversationLine(G.p,label,[],()=>reaction
    ?conversationLine(c.npc,reaction,[],after)
    :after());
}

function conversationInput(e){
  const c=G.conversation;
  if(!c)return false;
  e.preventDefault();
  if(e.repeat)return true;
  const digit=/^(?:Digit|Numpad)([1-4])$/.exec(e.code);
  if(digit)selectConversationChoice(Number(digit[1])-1);
  if(e.code==='Escape'&&!c.required)endConversation();
  if(e.code==='KeyF'&&!c.choices.length)c.advance();
  return true;
}

function placeConversation(){
  const c=G.conversation;
  if(!c)return;
  const box=$('#conversation-line'), panel=$('#conversation');
  const x=c.speaker.x*G.sc+G.ox,y=(c.speaker.y-32)*G.sc+G.oy;
  const maxY=Math.min(panel.clientHeight,$('#conversation-choices').firstChild?$('#conversation-choices').offsetTop:Infinity)-box.offsetHeight-12;
  box.style.left=Math.max(8,Math.min(x-box.offsetWidth/2,panel.clientWidth-box.offsetWidth-8))+'px';
  box.style.top=Math.max(8,Math.min(y-box.offsetHeight,maxY))+'px';
}

function nextOldManJoke(){
  const c=G.conversation,memory=dialogueMemory();
  const ids=Object.keys(dialoguesBrune.absurdites);
  if(memory.jokes.length===ids.length)memory.jokes=[];
  let pool=ids.filter(id=>!memory.jokes.includes(id));
  if(pool.length>1)pool=pool.filter(id=>id!==memory.lastJoke);
  const id=pool[Math.floor(Math.random()*pool.length)];
  const [opening,leave,ask,reaction]=dialoguesBrune.absurdites[id];
  memory.jokes.push(id);
  memory.lastJoke=id;
  persist();
  conversationLine(c.npc,opening,[[leave,null],[ask,reaction,()=>{
    if(++c.curious===c.hintAt&&!memory.rockHint){
      conversationLine(c.npc,"Tiens ! En parlant de cailloux… Ceux de l'extrême est cachent quelque chose. Ou quelqu'un. HA HA HA !",[
        ["Encore une de tes inventions. Au revoir.",null],
        ["Attends… De quels rochers parles-tu ?","Va là où les pirates ont installé leur camp. Quand tu arriveras au sable, cherche du côté des montagnes. Les pierres cachent parfois des chemins… et de très mauvaises fréquentations !",()=>{
          memory.rockHint=true;persist();nextOldManJoke();
        }]
      ]);
    }else nextOldManJoke();
  }]]);
}

function beginConversation(v){
  keys.clear();
  joy=null;
  G.mdown=false;
  G.chg=null;
  G.skillAim=null;
  G.conversation={npc:v,origin:{x:G.p.x,y:G.p.y},curious:0,hintAt:8+Math.floor(Math.random()*5)};
}

function testConversation(v){
  if(!dialoguesBrune.intro[v.id]&&!otherNpcDialogues[v.id])return false;
  if(G.p.roll||G.p.recoil||G.E.some(e=>e.hp>0&&e.state==='hunt'&&dist(e,G.p)<125))return true;
  beginConversation(v);
  const memory=dialogueMemory(),id=v.id+'.depart';
  if(otherNpcDialogues[v.id]&&memory.seen[id]){endConversation();return false}
  if(v.id==='vieux-fou'&&S.cleared?.['4,5']&&!memory.seen['vieux-fou.victoire']){
    const [salut,answer,reaction,conseil,conclusion]=oldManVictory.lines;
    const choices=oldManVictory.choices.map(([text,reply])=>[text,reply,()=>{
      memory.seen['vieux-fou.victoire']=true;persist();endConversation();
    }]);
    conversationLine(v,salut,[],()=>
      conversationLine(G.p,answer,[],()=>
        conversationLine(v,reaction,[],()=>
          conversationLine(v,conseil,[],()=>conversationLine(v,conclusion,choices)))));
    return true;
  }
  if(v.id==='vieux-fou'&&memory.seen[id]){nextOldManJoke();return true}
  if(v.id==='brom'&&memory.seen[id]){
    conversationLine(v,"Je suis à la forge, Aaron. Alors, de quoi as-tu besoin ?",[
      ["Je veux m'entraîner.",null,()=>bromMenu(v)],
      ["Montre-moi tes armes.",null,()=>{endConversation();openArmory(v)}],
      ["On reprend plus tard.",null,()=>{clearBromExercise();endConversation()}]
    ]);
    return true;
  }
  if(memory.seen[id]&&bruneFollowup(v,memory))return true;
  const [opening,...answers]=(dialoguesBrune.intro[v.id]??otherNpcDialogues[v.id]);
  const choices=[];
  for(let i=0;i<answers.length;i+=2){
    const armory=v.id==='brom'&&i===6||v.id==='hilde'&&i===2;
    choices.push([answers[i],armory?null:answers[i+1],()=>{
      memory.seen[id]=true;
      persist();
      if(v.id==='brom'&&i===0){bromMenu(v);return}
      endConversation();
      if(armory)openArmory(v);
    }]);
  }
  conversationLine(v,opening,choices);
  return true;
}

function updateConversation(){
  const c=G.conversation;
  if(!c)return;
  const p=G.p,v=c.npc;
  if(v.hp<=0||dist(p,c.origin)>12||dist(p,v)>(c.range??88)||p.stun>0||
    G.E.some(e=>e.hp>0&&e.state==='hunt'&&dist(e,p)<100)){
    endConversation();
    return;
  }
  p.face=Math.atan2(v.y-p.y,v.x-p.x);
  v.face=Math.atan2(p.y-v.y,p.x-v.x);
}

const katnissRoute={A:[0,1,2,3],B:[3],C:[3],D:[0],E:[2],F:[1],G:[0]};
const katnissNext={A:'B',B:'C',C:'D',D:'E',E:'F',F:'G'};

function katnissHostile(v){
  const memory=dialogueMemory();
  memory.katniss='hostile';
  endConversation();
  v.hp=0;
  if(!S.zs[G.zid]?.dead.includes(900)&&!G.E.some(e=>e.idx===900)){
    const enemy=spawnE('katniss',v.x,v.y,{idx:900,idle:'post'});
    const remaining=S.zs[G.zid]?.hp[900];
    if(remaining)enemy.hp=remaining*enemy.hpMax;
    enemy.state='hunt';
  }
  persist();
}

function katnissStep(v,step){
  const node=step==='hostile'?dialogueKatniss.hostile:dialogueKatniss.steps[step];
  conversationLine(v,node.opening,node.choices.map(([answer,reaction],index)=>[answer,reaction,()=>{
    if(step==='hostile'){katnissHostile(v);return}
    const success=katnissRoute[step].includes(index);
    if(success&&katnissNext[step]){katnissStep(v,katnissNext[step]);return}
    if(success){
      dialogueMemory().katniss='allied';
      persist();
      conversationLine(G.p,"Nous avons donc un accord.",[],()=>
        conversationLine(v,"Un accord. Ne me fais pas regretter de l'avoir accepté."));
    }else{
      dialogueMemory().katniss='declined';
      persist();
      endConversation();
    }
  }]));
}

function meetKatniss(dt){
  if(G.zid!=='2,1'||G.conversation||G.dlg||G.p.roll||G.p.recoil)return;
  const memory=dialogueMemory();
  const v=G.V.find(npc=>npc.id==='katniss');
  if(!v||v.hp<=0)return;
  if(memory.katniss==='hostile'){katnissHostile(v);return}
  if(memory.katniss&&!S.npcDead.length)return;
  if(G.E.some(e=>e.hp>0&&e.state==='hunt'&&dist(e,G.p)<125))return;
  const angle=Math.atan2(G.p.y-v.y,G.p.x-v.x);
  if(dist(G.p,v)>70){
    v.face=angle;
    steer(G.l,v,Math.cos(angle),Math.sin(angle),140*dt);
    v.walk=(v.walk||0)+140*dt;
    return;
  }
  beginConversation(v);
  G.conversation.required=true;
  katnissStep(v,S.npcDead.length?'hostile':'A');
}

const witchInterest = [[3,4],[1,4],[1,3,4],[2,4],[3,4],[3,4]];
const witchSecret = [[4],[1],[3],[4],[3],[4]];

function dismissWitch(v){
  endConversation();
  G.V=G.V.filter(npc=>npc!==v);
}

function westernWitchOutcome(v,route){
  const memory=dialogueMemory();
  const interest=route.filter((answer,i)=>witchInterest[i].includes(answer)).length;
  const secret=route.every((answer,i)=>witchSecret[i].includes(answer));
  const finish=()=>dismissWitch(v);
  if(interest>=4){
    S.items.phoenix=1;
    S.witch='friend';
    if(secret)memory.witchAlly=true;
    persist();
    conversationLine(v,"Tu sais quoi ? J'aimerais assez voir jusqu'où tu peux aller.",[],()=>
      conversationLine(v,"Prends ceci. Si tu meurs, il te ramènera à la vie. Une seule fois, alors évite de mourir stupidement.",[],finish));
  }else if(interest>=2&&!memory.witchPotion){
    memory.witchPotion=true;
    heal(G.st.hpMax*0.4);
    saveNow();
    conversationLine(v,"Tiens, bois ça.",[],()=>
      conversationLine(G.p,"Qu'est-ce que c'est ?",[],()=>
        conversationLine(v,"Une potion, évidemment. Si je voulais te tuer, je ne prendrais pas la peine de salir une bouteille.",[],finish)));
  }else conversationLine(v,"Bon, tu m'as divertie quelques instants. Mais j'ai une potion sur le feu. Évite de mourir devant ma maison, je déteste nettoyer.",[],finish);
}

function westernWitchStep(v,route){
  const step=route.length;
  const [opening,...answers]=dialogueSorciere.nodes['sorciere.'+(step+1)];
  const choices=[];
  for(let i=0;i<answers.length;i+=2){
    choices.push([answers[i],answers[i+1],()=>{
      if(step===3&&i===0){dismissWitch(v);witchHostile();return}
      const next=[...route,i/2+1];
      if(next.length===witchInterest.length)westernWitchOutcome(v,next);
      else westernWitchStep(v,next);
    }]);
  }
  conversationLine(v,opening,choices);
}

function callWesternWitch(){
  const {x,y}=G.l.witch;
  const v={id:'sorciere-ouest',n:'La Sorcière de l’Ouest',x,y,r:16,hp:70,hpMax:70,face:0,
    col:'#5e4e6e',hair:'#b8a6bb',dialogueOnly:true};
  G.V.push(v);
  beginConversation(v);
  G.conversation.range=235;
  G.conversation.onEnd=()=>{G.V=G.V.filter(npc=>npc!==v)};
  const [a,ar,b,br,c,cr]=dialogueSorciere.intro;
  conversationLine(G.p,"Il y a quelqu'un ?",[],()=>{
    if(S.witch==='friend'){conversationLine(v,"Repasse quand tu auras une histoire à me raconter.");return}
    conversationLine(v,"Qui est là ?",[
      [a,ar,()=>{dismissWitch(v);witchHostile()}],
      [b,br,()=>dismissWitch(v)],
      [c,cr,()=>westernWitchStep(v,[])]
    ]);
  });
}

function gorvanAllies(boss){
  const memory=dialogueMemory();
  const arrivals=[];
  const roster=[
    ['katniss',memory.katniss==='allied',"Katniss",15,18,250,'#716242','#4a342b',[
      [0,"Je t'avais dit que tu pourrais compter sur moi."],[2,"Vous pensez réellement pouvoir me vaincre ?"],
      [0,"Tu peux encore déposer les armes, Gorvan."],[2,"Jamais."],[0,"Alors tu as fait ton choix."]
    ]],
    ['sorciere-ouest',memory.witchAlly,"La Sorcière de l’Ouest",16,20,290,'#5e4e6e','#b8a6bb',[
      [0,"HA HA HA ! Alors, Aaron de Nara ! On organise une petite fête sans m'inviter ?"],
      [1,"Vous ?! Mais qu'est-ce que vous faites ici ?"],
      [0,"Je m'ennuyais dans mon marais. Et puis, j'avais envie de voir la tête de ce vieux roi !"],
      [2,"Sorcière ! Tu n'as rien à faire ici !"],[0,"Oh, toi, tu as l'air particulièrement ennuyeux. Aaron, débarrassons-nous de lui !"]
    ]]
  ];
  for(const [id,enabled,n,r,dmg,rng,col,hair,lines] of roster){
    if(!enabled||G.A.some(ally=>ally.id===id))continue;
    const ally={id,n,r,col,hair,narrative:true,x:G.p.x+(id==='katniss'?-45:45),y:G.p.y+55,
      c:{n,r,dmg,rng,spd:140},hp:120,hpMax:120,atkT:0,dead:0};
    G.A.push(ally);
    arrivals.push(...lines.map(([speaker,text])=>[[ally,G.p,boss][speaker],text]));
  }
  if(!arrivals.length||memory.gorvanIntro)return;
  memory.gorvanIntro=true;
  persist();
  // Les alliés rejoignent le combat. Les annonces utilisent leurs bulles de terrain.
  for(const [i,[speaker,text]] of arrivals.entries()){
    const zone=G;
    setTimeout(()=>{
      if(G===zone&&G.E.includes(boss)&&boss.hp>0&&speaker.hp>0&&!G.over)bubble(speaker,text);
    },i*3000);
  }
}

const bromExercises=[
  ['deplacement','Déplacements',"ZQSD, Aaron. Fais quelques pas avant de regarder tes pieds.", p=>p.still===0],
  ['visee','Visée à la souris',"Tourne-toi vers ce que tu vises en déplaçant la souris.", (p,e)=>Math.abs(angD(p.face,e.face))>.32],
  ['attaque','Attaque simple',"Clic gauche. Frappe le mannequin.", (p,e)=>e.target.hp<e.target.hpMax,true],
  ['attaque-mobile','Attaque en mouvement',"Ne reste pas planté là ! Frappe tout en te déplaçant.", (p,e)=>p.still===0&&e.target.hp<e.target.hpMax,true],
  ['charge','Charge de l’arc ou de la magie',"Équipe un arc ou une arme magique. Maintiens le clic gauche pour charger, puis relâche pour tirer.", (p,e)=>p.swing!==e.swing&&e.charged,true],
  ['esquive','Esquive',"Quand un coup arrive, utilise Espace pour rouler. Tes côtes me remercieront.", p=>!!p.roll],
  ['discretion','Discrétion',"Maintiens Maj et avance sans te faire remarquer.", p=>p.sneak&&p.still===0],
  ['competence','Compétences et visée',"Équipe une technique. Maintiens 1, 2, 3 ou 4 pour viser, puis relâche pour la déclencher.", (p,e)=>G.cds.some((cd,i)=>cd>e.cooldowns[i]+.1)],
  ['annulation','Annulation de la visée',"Maintiens une touche de technique, puis annule au clic droit.", (p,e)=>e.aimed&&!G.skillAim&&!G.cds.some((cd,i)=>cd>e.cooldowns[i]+.1)],
  ['inventaire','Inventaire',"Ouvre ton inventaire avec E. Regarde ce que tu emportes avant de partir."],
  ['carte','Carte',"Ouvre la carte avec M. Repère où passent les routes."],
  ['etoiles','Étoiles et progression',"Les victoires et certains coffres te donnent des étoiles. Approche de la source et appuie sur T pour en dépenser."],
  ['armurerie','Changer d’arme',"Les armuriers changent ton arme. Ouvre mon armurerie et regarde les armes de tes voies."],
  ['mannequin','Combat d’entraînement',"Bon, viens ici. Avant d'aller défier le roi, frappe trois fois ce mannequin.", (p,e)=>e.hits>=3,true]
];

function bromMenu(v,index=0){
  const page=bromExercises.slice(index,index+3);
  const choices=page.map(([id,title,instruction])=>[title,instruction,()=>{
    endConversation();
    startBromExercise(v,id);
  }]);
  if(index+3<bromExercises.length)choices.push(['Voir les exercices suivants.',null,()=>bromMenu(v,index+3)]);
  else choices.push(['Revenir au début des exercices.',null,()=>bromMenu(v)]);
  conversationLine(v,"Qu'est-ce que tu veux travailler, Aaron ?",choices);
}

function startBromExercise(v,id){
  clearBromExercise();
  const [,title,,done,usesDummy]=bromExercises.find(exercise=>exercise[0]===id);
  const p=G.p;
  let target;
  if(usesDummy){
    const angle=Math.atan2(p.y-v.y,p.x-v.x);
    target=spawnE('eteint',p.x+Math.cos(angle)*64,p.y+Math.sin(angle)*64);
    target.dummy=true;
    target.summoned=true;
    target.d={...target.d,n:'Mannequin de Brom',armor:0,parry:0};
    target.hp=target.hpMax=99999;
    pushOut(G.l,target);
  }
  G.bromExercise={id,title,done,v,target,hp:target?.hp,hits:0,face:p.face,swing:p.swing,cooldowns:G.cds.slice(),clock:G.t};
  say(title+' · F près de Brom pour changer d’exercice.',4);
}

function clearBromExercise(){
  if(!G.bromExercise)return;
  const {target}=G.bromExercise;
  if(target)G.E=G.E.filter(enemy=>enemy!==target);
  G.bromExercise=null;
}

function completeBromExercise(id){
  if(G.bromExercise?.id!==id)return;
  const exercise=G.bromExercise;
  const memory=dialogueMemory();
  memory.brom ??= [];
  if(!memory.brom.includes(id))memory.brom.push(id);
  const complete=memory.brom.length===bromExercises.length;
  clearBromExercise();
  persist();
  bubble(exercise.v,complete?"Bon… Tu ne te bats plus tout à fait comme un bûcheron. C'est déjà un progrès.":"C'est mieux. Reviens me voir pour le prochain exercice.");
}

function updateBromExercise(){
  const e=G.bromExercise;
  if(!e)return;
  if(e.target?.hp<e.hp){e.hits++;e.hp=e.target.hp}
  if(G.chg)e.charged=true;
  if(G.skillAim)e.aimed=true;
  if(e.done?.(G.p,e)){completeBromExercise(e.id);return}
  if(G.t-e.clock>18){
    e.attempts=(e.attempts||0)+1;
    e.clock=G.t;
    bubble(e.v,e.attempts>2?"Par tous les dieux… Heureusement que ce mannequin ne riposte pas.":"Recommence. Tu peux faire mieux.");
  }
}

function dialogueModerator(){
  if(!settings.dialogues||!S.test||!G)return;
  const places=Object.entries(ZD).filter(([,z])=>z.fountain&&z.npcs?.length||z.witch||
    (z.foes||[]).some(([enemy])=>enemy==='maitre'));
  const locations=places.map(([id,z])=>'<button data-m="dialogue-zone-'+id+'">'+z.n+'</button>').join('');
  const options=G.V.filter(v=>v.hp>0).map(v=>'<option value="'+v.id+'">'+v.n+'</option>').join('');
  modal('<h2>Dialogues · Mode modérateur</h2><div class="row">'+locations+'</div>'+
    '<label>PNJ <select id="dialogue-npc">'+options+'</select></label>'+
    '<div class="row"><button data-m="dialogue-talk">Rejoindre</button><button data-m="dialogue-reset-npc">Réinitialiser ses échanges</button></div>'+
    '<div class="row"><button data-m="dialogue-kill">Simuler un villageois tué par Aaron</button>'+
    '<button data-m="dialogue-boss">Simuler la victoire au Mont Solitaire</button>'+
    '<button data-m="dialogue-katniss">Katniss · rencontre</button>'+
    '<button data-m="dialogue-reset">Réinitialiser les états narratifs</button></div>'+
    '<p>État narratif courant</p><pre id="dialogue-test-state"></pre><button data-m="resume">Reprendre</button>');
  $('#dialogue-test-state').textContent=JSON.stringify({dialogues:S.dialogues??{},victories:S.cleared,villagers:S.npcDead},null,2);
}

function dialogueModeratorAction(action){
  if(!settings.dialogues||!S.test||!G)return;
  const memory=dialogueMemory();
  const npc=G.V.find(v=>v.id===$('#dialogue-npc')?.value);
  if(action==='reset-npc'&&npc){
    for(const id of Object.keys(memory.seen))if(id.startsWith(npc.id+'.'))delete memory.seen[id];
    if(npc.id==='vieux-fou'){memory.jokes=[];memory.lastJoke=null;memory.rockHint=false}
    if(npc.id==='katniss')delete memory.katniss;
  }else if(action==='kill'&&!S.npcDead.includes('moderateur'))S.npcDead.push('moderateur');
  else if(action==='boss')S.cleared['4,5']=true;
  else if(action==='reset'){
    S.dialogues=undefined;
    S.witch=null;
    delete S.items.phoenix;
    S.npcDead=[];
    if(S.zs['2,1']){
      const state=S.zs['2,1'];
      state.dead=state.dead.filter(id=>id!==900);
      delete state.hp[900];
    }
    for(const z of Object.values(ZD))if(z.witch)delete z._foes;
  }else if(action==='talk'&&npc){
    resumeDialogueTest();
    G.p.x=npc.x;G.p.y=npc.y+42;pushOut(G.l,G.p);
    return;
  }else if(action.startsWith('zone-')||action==='katniss'){
    const id=action==='katniss'?'2,1':action.slice(5),z=ZD[id];
    if(!z)return;
    if(action==='katniss')delete memory.katniss;
    const point=z.witch||z.fountain||z.npcs?.[0]||{x:800,y:760};
    resumeDialogueTest();
    enterZone(id,{x:point.x,y:point.y+55});
    pushOut(z,G.p);
    return;
  }
  persist();
  dialogueModerator();
}

function resumeDialogueTest(){
  closeModal();
  G.paused=false;
  G.pauseMenu=false;
  last=performance.now();
  window.aldoriaHost.clockActive=true;
}

function bruneFollowup(v,memory){
  const variants=bruneConversations[v.id];
  if(!variants)return false;
  const [returned,victory,irritated]=bruneReturnLines[v.id];
  const victories=Object.keys(S.cleared).filter(id=>S.cleared[id]&&ZD[id]?.boss).length;
  let id,lines;
  if(victories>=2&&!memory.seen[v.id+'.victoires']){
    id=v.id+'.victoires';
    lines=[victory,"J'ai appris à choisir mes combats.","Alors garde le temps de choisir ce que tu feras après.","Il me reste encore du chemin.","Prends-le en sachant qu'ici, des gens t'attendent."];
  }else if(memory.returned&&!memory.seen[v.id+'.retour']){
    id=v.id+'.retour';
    lines=[returned,"J'avais besoin de rentrer un moment.","Tu connais le chemin de la source. Je serai là quand tu voudras parler.","Je repars bientôt.","Alors laisse au moins la poussière retomber avant de reprendre la route."];
  }else{
    const idx=variants.findIndex((_,i)=>!memory.seen[v.id+'.histoire.'+(i+1)]);
    if(idx>=0){id=v.id+'.histoire.'+(idx+1);lines=variants[idx]}
  }
  if(!lines){
    const retry=memory.seen[v.id+'.patience'];
    if(typeof retry==='number'&&S.t>=retry){
      for(let i=0;i<variants.length;i++)delete memory.seen[v.id+'.histoire.'+(i+1)];
      delete memory.seen[v.id+'.patience'];
      return bruneFollowup(v,memory);
    }
    if(retry===undefined){memory.seen[v.id+'.patience']=S.t+90;persist()}
    conversationLine(v,irritated);
    return true;
  }
  const [opening,a,ar,b,br]=lines;
  const finish=()=>{memory.seen[id]=true;persist();endConversation()};
  conversationLine(v,opening,[[a,ar,finish],[b,br,finish]]);
  return true;
}

let carminePlayer=null,carmineRegion=null;
function drawDialogueCarmine(c,p,weapon){
  const carmine=window.parent.herosCarmin;
  if(!carmine||!['C','R'].includes(weapon))return false;
  if(carminePlayer!==p||carmineRegion!==G.zid){
    carmine.reset();
    carminePlayer=p;
    carmineRegion=G.zid;
  }
  c.save();
  c.globalAlpha*=(p.buffs.shadow||p.buffs.invis) ? .4 : p.sneak ? .7 : 1;
  carmine.draw(c,{x:p.x,y:p.y,time:G.t,face:p.face,weapon:weapon==='R'?'bow':'sword',sneak:p.sneak,
    aiming:!!G.chg,pull:chargeInfo()?.fo??0,shot:p.carmineShot??0,strike:p.swing??0,
    swing:swingPhase(p),heavy:!!p.buffs.heavy,roll:p.roll?Math.min(1,p.roll.t/.22):0,paused:G.paused});
  c.restore();
  return true;
}

function reactToDialogueAggression(v){
  if(v.aggressionUntil>G.t)return;
  const replies=npcAggression[v.id];
  if(!replies)return;
  v.aggressionUntil=G.t+3;
  bubble(v,replies[v.aggressionCount?1:0]);
  v.aggressionCount=(v.aggressionCount||0)+1;
}

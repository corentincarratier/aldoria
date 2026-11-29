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
  const free=settings.freeConversation;
  const duration=Math.max(1.6,Math.min(8,0.6+text.length/24));
  Object.assign(c,{speaker,choices,advance,advanceAt:free&&!choices.length?G.t+duration:null});
  $('#conversation-text').textContent=text;
  $('#conversation-cue').hidden=choices.length>0||!!free;
  const list=$('#conversation-choices');
  list.replaceChildren(...choices.map(([label],i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=(i+1)+' · '+label;
    button.onclick=()=>selectConversationChoice(i);
    return button;
  }));
  if(free){
    const exit=document.createElement('button');
    exit.type='button';
    exit.className='conversation-exit';
    exit.textContent='Quitter le dialogue';
    exit.onclick=endConversation;
    list.append(exit);
    $('#conversation').classList.add('free-conversation');
  }
  $('#conversation').hidden=false;
  $('#hint').hidden=true;
  placeConversation();
}

function selectConversationChoice(index){
  const c=G?.conversation,choice=c?.choices[index];
  if(!choice)return;
  const [label,reaction,after=endConversation,required]=choice;
  if(required)c.required=true;
  conversationLine(G.p,label,[],()=>reaction
    ?conversationLine(c.npc,reaction,[],after)
    :after());
}

function conversationInput(e){
  const c=G.conversation;
  if(!c)return false;
  if(settings.freeConversation&&travelKeys.has(e.code)){
    keys.add(e.code);
    return true;
  }
  if(settings.freeConversation&&e.code==='Space'){
    endConversation();
    return false;
  }
  e.preventDefault();
  if(e.repeat)return true;
  const digit=/^(?:Digit|Numpad)([1-4])$/.exec(e.code);
  if(digit)selectConversationChoice(Number(digit[1])-1);
  if(e.code==='Escape'&&(!c.required||settings.freeConversation))endConversation();
  if(e.code==='KeyF'&&!c.choices.length&&!settings.freeConversation)c.advance();
  return true;
}

function placeConversation(){
  const c=G.conversation;
  if(!c)return;
  const box=$('#conversation-line'), panel=$('#conversation');
  const x=c.speaker.x*G.sc+G.ox,y=(c.speaker.y-32)*G.sc+G.oy;
  const maxY=Math.min(panel.clientHeight,$('#conversation-choices').firstChild?$('#conversation-choices').offsetTop:Infinity)-box.offsetHeight-12;
  box.style.left=Math.max(8,Math.min(x-box.offsetWidth/2,panel.clientWidth-box.offsetWidth-8))+'px';
  const above=y-box.offsetHeight-(settings.freeConversation?10:0);
  const below=settings.freeConversation&&above<8&&y+48<=maxY;
  box.style.top=Math.max(8,Math.min(below?y+48:above,maxY))+'px';
  if(settings.freeConversation){
    box.classList.toggle('below-speaker',below);
    const left=parseFloat(box.style.left);
    box.style.setProperty('--speaker-x',Math.max(12,Math.min(box.offsetWidth-12,x-left))+'px');
  }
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
  if(!settings.freeConversation){keys.clear();joy=null}
  G.mdown=false;
  G.chg=null;
  G.skillAim=null;
  if(settings.freeConversation)G.bub=G.bub.filter(b=>!b.ambient);
  G.conversation={npc:v,origin:{x:G.p.x,y:G.p.y},curious:0,hintAt:8+Math.floor(Math.random()*5)};
}

function hasConversation(v){
  return v.id==='katniss'||dialoguesBrune.intro[v.id]||otherNpcDialogues[v.id]||dialogueCatalogs[v.id];
}

function testConversation(v){
  if(!hasConversation(v))return false;
  if(G.p.roll||G.p.recoil||G.E.some(e=>e.hp>0&&e.state==='hunt'&&dist(e,G.p)<125))return true;
  beginConversation(v);
  const memory=dialogueMemory(),id=v.id+'.depart';
  if(v.id==='katniss'){
    if(!memory.katniss||memory.katniss==='hostile'||S.npcDead.length){G.conversation.required=true;katnissStep(v,S.npcDead.length?'hostile':'A');return true}
    conversationLine(v,memory.katniss==='allied'?"Je tiens toujours parole, Aaron.":"Le village a besoin d'un peu de calme.",[
      ["Alors je poursuis ma route.","Je veillerai sur ceux qui restent."],
      ["Écarte-toi, ou j'en finirai avec toi aussi.","Tu viens de faire ton choix.",()=>katnissHostile(v),true]
    ]);
    return true;
  }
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
  if(v.id==='vieux-fou'&&memory.seen[id]){
    const victories=Object.keys(S.cleared??{}).filter(zone=>S.cleared[zone]&&ZD[zone]?.boss).length;
    const event=victories>=2&&!memory.seen[v.id+'.victoires']?'victoires':memory.returned&&!memory.seen[v.id+'.retour']?'retour':null;
    if(event){
      const [opening,a,ar,b,br]=bruneEventDialogues[event==='retour'?'vieux':'fou'];
      memory.seen[v.id+'.'+event]=true;persist();
      conversationLine(v,opening,[[a,ar,nextOldManJoke],[b,br,nextOldManJoke]]);
    }else if(memory.jokes.length===Object.keys(dialoguesBrune.absurdites).length){
      conversationLine(v,"Ça fait une heure que je raconte n'importe quoi et tu continues de m'écouter ! Mais c'est TOI, le fou !",[
        ['Je te laisse souffler.',null],['Je sais. Encore une !',null,nextOldManJoke]
      ]);
    }else nextOldManJoke();
    return true;
  }
  if(v.id==='brom'&&memory.seen[id]){
    conversationLine(v,"Je suis à la forge, Aaron. Alors, de quoi as-tu besoin ?",[
      ["Je veux m'entraîner.",null,()=>bromMenu(v)],
      ["Montre-moi tes armes.",null,()=>{endConversation();openArmory(v)}],
      ["Tu as un moment pour parler ?",null,()=>bruneFollowup(v,memory)],
      ["On reprend plus tard.",null,()=>{clearBromExercise();endConversation()}]
    ]);
    return true;
  }
  const intro=dialoguesBrune.intro[v.id]??otherNpcDialogues[v.id];
  if(!intro||memory.seen[id])return bruneFollowup(v,memory);
  const [opening,...answers]=intro;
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

const ambientLines={
  brom:["Il reste un fer à reprendre pour la charrette.","Le foyer tire bien ce matin."],
  'vieux-fou':["J'avais posé ma tasse sur cette pierre. À moins que ce ne soit l'autre.","Les pierres du vieux chemin gardent mieux les secrets que moi."]
};

function updateAmbientSpeech(){
  if(G.conversation||G.dlg)return;
  G.nextAmbientSpeech??=G.t+12;
  if(G.t<G.nextAmbientSpeech)return;
  G.nextAmbientSpeech=G.t+18+Math.random()*18;
  if(G.bub.length||G.E.some(e=>e.hp>0&&e.state==='hunt'&&dist(e,G.p)<180))return;
  const nearby=G.V.filter(v=>ambientLines[v.id]&&v.hp>0&&!v.fear&&dist(v,G.p)<220);
  if(!nearby.length)return;
  const speaker=nearby[Math.floor(Math.random()*nearby.length)];
  const lines=ambientLines[speaker.id];
  const i=speaker.lastAmbientLine===undefined?Math.floor(Math.random()*lines.length):(speaker.lastAmbientLine+1)%lines.length;
  speaker.lastAmbientLine=i;
  bubble(speaker,lines[i]);
  G.bub.at(-1).ambient=true;
}

function updateConversation(){
  const c=G.conversation;
  if(!c)return;
  const p=G.p,v=c.npc;
  if(v.hp<=0||(!settings.freeConversation&&dist(p,c.origin)>12)||dist(p,v)>(c.range??(settings.freeConversation?120:88))||p.stun>0||
    G.E.some(e=>e.hp>0&&e.state==='hunt'&&dist(e,p)<100)){
    endConversation();
    return;
  }
  if(!settings.freeConversation)p.face=Math.atan2(v.y-p.y,v.x-p.x);
  if(c.advanceAt!=null&&G.t>=c.advanceAt){
    c.advanceAt=null;
    c.advance();
    if(G.conversation!==c)return;
  }
  v.face=Math.atan2(p.y-v.y,p.x-v.x);
}

const katnissRoute={A:[0,1,2,3],B:[3],C:[3],D:[0],E:[2],F:[1],G:[0]};
const katnissAlternatives = {
  "B": [
    [
      "Ta mère aurait-elle voulu voir tout le village payer ?",
      "Je répondis pour mes actes, pas pour les siens.",
      "Ne l'oublie pas quand la colère te fera parler des autres."
    ],
    [
      "Si le roi tombe, qui tiendra ceux qui font la loi ?",
      "Ça dépendra de ceux qui restent debout.",
      "Alors écoute-les avant de parler en leur nom."
    ],
    [
      "À qui laisserais-tu la place si tu ne l'avais plus demain ?",
      "À quelqu'un choisi par les gens d'ici.",
      "Commence donc à leur demander ce qu'ils veulent."
    ]
  ],
  "C": [
    [
      "Un visiteur a indiqué notre porte aux soldats le mois dernier.",
      "Tu sais qui c'était ?",
      "Je sais surtout pourquoi je demande aux gens d'où ils viennent."
    ],
    [
      "Tu passes à travers des gens qui ne peuvent pas fuir aussi vite que toi.",
      "Je garderai ma lame au fourreau ici.",
      "Ce sera déjà une réponse que tout le monde pourra comprendre."
    ],
    [
      "Je peux aussi te montrer où reprendre la route.",
      "Je trouverai le chemin.",
      "Alors passe loin de la petite grille. Il y a souvent quelqu'un derrière."
    ]
  ],
  "D": [
    null,
    [
      "Tu veux changer les règles ou changer celui qui les donne ?",
      "Je dois réfléchir à ce qui vient après.",
      "Fais-le avant que les autres soient obligés de répondre pour toi."
    ],
    [
      "Est-ce que ta règle te convient toujours le jour où tu n'es plus le plus fort ?",
      "Je préfère ne pas le découvrir.",
      "Les gens d'ici ont déjà eu à le découvrir."
    ],
    [
      "On peut être d'accord aujourd'hui et se séparer au premier ordre.",
      "Sur quoi ne céderais-tu pas ?",
      "Sur le droit des gens d'ici à faire leur propre choix."
    ]
  ],
  "E": [
    [
      "Je me souviens encore de mon premier deuil. Je cherchais quelqu'un à qui crier dessus.",
      "Tu as trouvé quelqu'un ?",
      "Quelqu'un qui a attendu que je n'aie plus envie de crier."
    ],
    [
      "On m'a déjà promis de remettre la ville d'aplomb à lui tout seul.",
      "Tu l'as cru ?",
      "J'ai attendu de voir s'il demanderait son avis à quelqu'un."
    ],
    null,
    [
      "S'il souffre, qu'est-ce qui sera différent demain pour les habitants ?",
      "Je ne le sais pas.",
      "Garde cette question. Quelqu'un d'autre te la posera."
    ]
  ],
  "F": [
    [
      "Il suffit d'un homme qui répète ça pour que les autres n'osent plus parler.",
      "Je peux faire face à ceux qui me contredisent.",
      "Apprends aussi à les écouter quand tu n'as plus besoin d'eux."
    ],
    null,
    [
      "Cet arc me donne de la puissance tant que j'ai des flèches.",
      "Tu te bats aussi sans lui ?",
      "Je compte d'abord sur ceux qui voudront encore me parler quand il sera vide."
    ],
    [
      "Très bien. Garde tes affaires séparées de celles du village.",
      "Tu ne veux rien me demander d'autre ?",
      "Je veux que tu respectes les gens qui ne peuvent pas s'en aller."
    ]
  ],
  "G": [
    null,
    [
      "J'ai empêché trois fois des hommes de prendre les réserves du village.",
      "Je ne le savais pas.",
      "Parce que les réserves sont encore ici. C'était tout ce que je voulais."
    ],
    [
      "Alors je garderai nos chemins ouverts pendant ton absence.",
      "Tu crois que je vais revenir ?",
      "Je te laisse décider ce que tu comptes faire de la route."
    ],
    [
      "C'est moi qui décide de ma place, Aaron.",
      "Je voulais protéger le village.",
      "Nous pouvons le protéger sans que tu choisisses pour tous."
    ]
  ]
};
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
      const [line,answer,reply]=katnissAlternatives[step][index];
      conversationLine(v,line,[[answer,reply,()=>{
        dialogueMemory().katniss='declined';persist();endConversation();
      }],["J'ai entendu ce que tu m'as dit.",null,()=>{
        dialogueMemory().katniss='declined';persist();endConversation();
      }]]);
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

const witchOffences=[
  [0,0,1,-1], [0,1,1,1], [0,1,0,-1],
  [3,0,1,-1], [1,1,-1,1], [0,0,-1,-1]
];

function witchPatienceCost(route){
  return route.reduce((cost,answer,step)=>Math.max(0,cost+witchOffences[step][answer-1]),0);
}

function westernWitchStep(v,route){
  const step=route.length;
  const [opening,...answers]=dialogueSorciere.nodes['sorciere.'+(step+1)];
  const choices=[];
  for(let i=0;i<answers.length;i+=2){
    const next=[...route,i/2+1];
    const provoked=step===3&&i===0;
    const lostPatience=settings.freeConversation&&!provoked&&witchPatienceCost(next)>=3;
    const reply=lostPatience?"Je t’ai laissé parler assez longtemps. Maintenant, sors de mon marais.":answers[i+1];
    choices.push([answers[i],reply,()=>{
      if(provoked||lostPatience){dismissWitch(v);witchHostile();return}
      if(next.length===witchInterest.length)westernWitchOutcome(v,next);
      else westernWitchStep(v,next);
    },step===3&&i===0]);
  }
  const warning=settings.freeConversation&&witchPatienceCost(route)===2?" Ne m’oblige pas à me répéter.":"";
  conversationLine(v,opening+warning,choices);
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
      [a,ar,()=>{dismissWitch(v);witchHostile()},true],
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
  ['attaque-mobile','Attaque en mouvement',"Ne reste pas planté là ! Frappe tout en te déplaçant.", (p,e)=>p.still===0&&e.hitNow,true],
  ['charge','Charge de l’arc ou de la magie',"Équipe un arc ou une arme magique. Maintiens le clic gauche pour charger, puis relâche pour tirer.", (p,e)=>e.fired],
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
  e.hitNow=e.target?.hp<e.hp;
  if(e.hitNow){e.hits++;e.hp=e.target.hp}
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
  const places=Object.entries(ZD).filter(([id,z])=>id==='3,4'||z.fountain&&z.npcs?.length||z.witch||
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
    '<div class="row"><button data-m="dialogue-return">Retour à Brune</button><button data-m="dialogue-brom">Exercices de Brom</button><button data-m="dialogue-katniss-hostile">Katniss hostile</button></div>'+
    '<details><summary>Issues de la Sorcière</summary>'+Object.keys(witchRoutesForProfile()).map(name=>'<button data-m="dialogue-witch-'+name+'">'+name+'</button>').join('')+'</details>'+
    '<details><summary>Configurations contre Gorvan</summary>'+Array.from({length:8},(_,mask)=>'<button data-m="dialogue-final-'+mask+'">'+([mask&1?'Katniss':'',mask&2?'Sorcière':'',mask&4?'Dragon':''].filter(Boolean).join(' + ')||'Aaron seul')+'</button>').join('')+'</details>'+
    '<p>État narratif courant</p><pre id="dialogue-test-state"></pre><button data-m="resume">Reprendre</button>');
  $('#dialogue-test-state').textContent=JSON.stringify({dialogues:S.dialogues??{},victories:S.cleared,villagers:S.npcDead},null,2);
}

function dialogueModeratorAction(action){
  if(!settings.dialogues||!S.test||!G)return;
  const memory=dialogueMemory();
  const npc=G.V.find(v=>v.id===$('#dialogue-npc')?.value);
  if(action.startsWith('witch-')){stageWitchTest(action.slice(6));return}
  if(action.startsWith('final-')){stageFinalTest(Number(action.slice(6)));return}
  if(action==='brom'||action==='return'){
    resumeDialogueTest();
    const brom=ZD['2,6'].smith;
    enterZone('2,6',{x:brom.x-45,y:brom.y+28});
    memory.returned=true;persist();
    if(action==='brom'){
      const actor=G.V.find(v=>v.id==='brom');
      beginConversation(actor);bromMenu(actor);
    }
    return;
  }
  if(action==='katniss-hostile'){
    if(!S.npcDead.includes('moderateur'))S.npcDead.push('moderateur');
    action='katniss';
  }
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

const fatiguePNJ = {
  "brom": [
    "Tu veux que je te forge un bâillon ?",
    "La forge ne va pas se ranger toute seule, Aaron."
  ],
  "ilda": [
    "Allez, file. Laisse-moi me reposer.",
    "Viens me voir après le prochain matin."
  ],
  "joran": [
    "Je démissionne officiellement de notre amitié.",
    "Nom d'un saule, laisse-moi inventer ma prochaine excuse."
  ],
  "pia": [
    "Même moi, je n'en peux plus !",
    "Je vais reprendre mon souffle et je te raconterai le reste plus tard."
  ],
  "gaspard": [
    "Les routes ne vont pas venir jusqu'à toi.",
    "Je t'ai dit où surveiller la route. Laisse-moi maintenant surveiller la mienne."
  ],
  "lise": [
    "Je préfère encore parler aux arbres.",
    "J'ai besoin d'un instant où personne ne marche derrière moi."
  ],
  "oswin": [
    "Laisse-moi me souvenir du prochain mot sans le dire.",
    "J'ai assez usé cette histoire pour aujourd'hui."
  ],
  "nell": [
    "J'ai laissé une marmite sur le feu pendant qu'on parlait.",
    "Laisse-moi un moment pour que je n'oublie pas mes autres affaires."
  ],
  "bastien": [
    "Mes outils attendent depuis le début de notre conversation.",
    "Je vais finir ce que j'ai commencé avant d'ouvrir la bouche."
  ],
  "maelle": [
    "Je serai ravie de finir cette planche si tu me laisses la retourner.",
    "Cette fois, j'ai vraiment besoin de mes deux mains."
  ],
  "tobias": [
    "Il ne manquerait plus qu'on me fasse payer le silence.",
    "Je viens de compter. J'ai épuisé ma réserve d'optimisme."
  ],
  "rosa": [
    "Il me reste un bol à porter avant que la soupe refroidisse.",
    "Je te raconterai autre chose quand tout le monde aura eu sa part."
  ],
  "hilde": [
    "Laisse-moi entendre ce que fait le métal. Les armes sont toujours là.",
    "Je peux te servir à l'établi. Les mots attendront que je repose mes pinces."
  ],
  "paindepices": [
    "Ma pâte a pris deux fois le temps de lever pendant qu'on parlait.",
    "J'ai besoin d'un moment pour goûter à ce que j'ai cuisiné."
  ],
  "saucisson": [
    "Tu peux garder le prochain mot pour la prochaine fois.",
    "Le banc est solide. Assieds-toi si c'est une façon de faire une pause."
  ],
  "pita": [
    "Je vais laisser le four remplir le silence quelque temps.",
    "On reprendra quand chacun aura eu le temps de penser au dernier mot."
  ],
  "gale": [
    "Je vais remuer une pile de sacs avant de dire une chose de trop.",
    "Repose la question quand j'aurai eu le temps de faire le tour du village."
  ],
  "rufus": [
    "J'ai perdu le compte de mes pas en t'écoutant.",
    "Il faut que je retrouve la fin de mon chemin maintenant."
  ],
  "aldric": [
    "Je remets mes outils dans l'ordre. Mes armes restent sur l'établi.",
    "Je t'écouterai à nouveau quand le marteau aura refroidi."
  ],
  "v1": [
    "Il me reste tout un étal à compter.",
    "Viens quand le marché aura remis mes pommes dans le bon sens."
  ],
  "v2": [
    "Il faut que je rattrape l'heure que j'ai passée ici.",
    "Si tu veux me parler, reviens après ma dernière livraison."
  ],
  "v3": [
    "Je dois finir de compter depuis le haut de la rue.",
    "Retourne-toi une seconde. Je suis déjà parti me cacher."
  ],
  "v4": [
    "Je resterai encore assise ici, juste pour écouter les pas.",
    "Garde ces paroles un instant pour toi."
  ],
  "v5": [
    "On attend cette pièce depuis trop de temps.",
    "Je travaille mieux quand j'entends seulement les outils."
  ],
  "v6": [
    "La fournée est prête. Laisse-moi aller chercher la pelle.",
    "Tout ce pain a besoin de deux bras et du chemin jusqu'à la fenêtre."
  ],
  "v7": [
    "Je garde un peu de silence pour la personne qui s'assiéra ensuite.",
    "Les gens commencent à rentrer. Laisse-moi regarder qui revient."
  ],
  "v8": [
    "Ma prochaine couture est plus droite quand je peux la regarder.",
    "Reviens quand j'en serai au dernier bouton."
  ]
};

const bruneEventDialogues = {
  "brom": [
    [
      "Alors, mes conseils t'ont servi ?",
      "J'ai appris à garder mes distances.",
      "Alors regarde d'où viendra le prochain coup.",
      "Je suis surtout revenu reprendre mon souffle.",
      "C'est une chose que j'aurais dû t'apprendre plus tôt."
    ],
    [
      "Je n'ai probablement plus grand-chose à t'apprendre.",
      "Je reviendrai quand même m'exercer.",
      "Très bien. Apporte-moi un problème que je n'ai encore jamais vu.",
      "J'ai déjà changé ma façon de me battre.",
      "Garde ce qui t'aide à protéger quelqu'un d'autre."
    ]
  ],
  "ilda": [
    [
      "Quel soulagement de te revoir.",
      "Je peux rester un moment.",
      "Je ferai chauffer le bol près de la fenêtre.",
      "Je ne veux pas encore raconter.",
      "Je n'avais pas préparé de questions, seulement une chaise."
    ],
    [
      "Tu portes de plus en plus de poids sur tes épaules.",
      "Je peux le supporter.",
      "Je le sais. Tu as aussi le droit d'en poser un peu devant la porte.",
      "Les victoires ne remplacent rien.",
      "Cette pensée, garde-la près de toi le jour où les autres parleront à ta place."
    ]
  ],
  "joran": [
    [
      "Tu m'as rapporté quelque chose, j'espère ?",
      "De la boue de l'autre rive.",
      "Enfin de l'exotisme. Pose-la dehors, je ne veux pas qu'elle s'installe.",
      "Une histoire où tu n'apparais pas.",
      "Je vais commencer par m'inventer un rôle de témoin."
    ],
    [
      "Je vais bientôt pouvoir me vanter d'être ton ami.",
      "Tu pouvais déjà.",
      "Je pouvais, oui. Maintenant quelqu'un risque de me croire.",
      "Raconte-le à Pia.",
      "C'est elle qui m'annonce tes victoires, et moi qui prétends les avoir devinées."
    ]
  ],
  "pia": [
    [
      "Enfin ! Raconte-moi tout !",
      "On commence par la route ou le retour ?",
      "Par le moment où tu as vu le hameau revenir à l'horizon.",
      "Je suis trop fatigué ce soir.",
      "Alors couche-toi. Je garderai mes questions jusqu'à demain."
    ],
    [
      "Tes histoires sont encore plus incroyables que mes rumeurs !",
      "Je t'ai raconté ce que j'ai vu.",
      "C'est pour ça que j'essaie d'oublier ce que j'avais déjà entendu.",
      "J'espère que la prochaine sera plus calme.",
      "Tu as le droit de me raconter une journée sans courir. Je l'écouterai aussi."
    ]
  ],
  "gaspard": [
    [
      "Alors, dans quel état sont les routes ?",
      "Les fossés tiennent encore.",
      "Je transmettrai. Les gens ont besoin de faits avant de préparer les roues.",
      "J'ai surtout longé les bois.",
      "Les pavés avaient donc changé depuis ton départ. J'irai voir où."
    ],
    [
      "Tu connais désormais des endroits où je ne suis jamais allé.",
      "Je te décrirai les passages.",
      "Commence par ceux où deux personnes de front pourraient sortir.",
      "Je n'ai pas tout vu en combattant.",
      "Alors distingue ce que tu as vu de ce que tu as supposé. Les deux sont utiles."
    ]
  ],
  "lise": [
    [
      "Quelles créatures as-tu rencontrées ?",
      "Des bêtes qui avaient autant peur que moi.",
      "Observe la prochaine que tu croises avant qu'elle ait peur aussi.",
      "Je n'ai pas eu le temps de regarder.",
      "Alors commence ici. Il y a peu de choses qui te demanderont de courir."
    ],
    [
      "Le monde change autour de toi. J'espère que tu le changes en bien.",
      "Je veux que les gens puissent vivre tranquilles.",
      "Pense aussi à laisser des endroits où il n'est pas nécessaire de t'attendre.",
      "Je ne décide pas de tout.",
      "Tu décides déjà de ce que tu laisses derrière toi en quittant un endroit."
    ]
  ],
  "vieux": [
    "Tu es revenu ! J'avais pourtant préparé ton enterrement !",
    "Il était où ?",
    "Au sommet du clocher. Il aurait enfin servi à quelque chose.",
    "Je vais repartir.",
    "Je garde le cercueil. Il est excellent pour ranger des betteraves."
  ],
  "fou": [
    "Arrête de tuer les monstres, tu vas finir par leur voler leur travail !",
    "Je leur chercherai une autre occupation.",
    "Je te propose sonner le réveil. Beaucoup d'entre eux ont déjà l'air en colère le matin.",
    "Ils auraient pu rester chez eux.",
    "Alors demande-leur où ils habitent la prochaine fois. PIA AURA UNE HISTOIRE !"
  ]
};

function bruneFollowup(v,memory){
  const previous=bruneConversations[v.id]??[];
  const variants=Object.entries(dialogueCatalogs[v.id]??{}).map(([key,lines])=>['catalogue.'+key,lines]);
  if(!variants.length&&!previous.length){endConversation();return false}
  for(const [i,lines] of previous.entries())variants.unshift(['histoire.'+(i+1),lines]);
  const [returned,victory]=bruneEventDialogues[v.id]??[];
  const victories=Object.keys(S.cleared).filter(id=>S.cleared[id]&&ZD[id]?.boss).length;
  let id,lines;
  if(victory&&victories>=2&&!memory.seen[v.id+'.victoires']){
    id=v.id+'.victoires';
    lines=victory;
  }else if(returned&&memory.returned&&!memory.seen[v.id+'.retour']){
    id=v.id+'.retour';
    lines=returned;
  }else{
    const next=variants.find(([key])=>!memory.seen[v.id+'.'+key]);
    if(next){id=v.id+'.'+next[0];lines=next[1]}
  }
  if(!lines){
    const retry=memory.seen[v.id+'.patience'];
    if(typeof retry==='number'&&S.t>=retry){
      for(const [key] of variants)delete memory.seen[v.id+'.'+key];
      delete memory.seen[v.id+'.patience'];
      return bruneFollowup(v,memory);
    }
    if(retry===undefined){memory.seen[v.id+'.patience']=S.t+90;persist()}
    const fatigue=fatiguePNJ[v.id];
    const line=fatigue?.[Math.floor(Math.random()*fatigue.length)]??v.n+' reprend son travail.';
    const choices=v.smith?[['Montre-moi tes armes.',null,()=>{endConversation();openArmory(v)}]]:[];
    conversationLine(v,line,choices);
    return true;
  }
  const [opening,a,ar,b,br]=lines;
  const finish=()=>{memory.seen[id]=true;persist();endConversation()};
  const answers=[[a,ar,finish],[b,br,finish]];
  if(v.smith)answers.push(['Montre-moi tes armes.',null,()=>{endConversation();openArmory(v)}]);
  conversationLine(v,opening,answers);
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

const witchTestRoutes = {
  combat:[1], départ:[3,1,2,2,3,1,1], potion:[3,4,1,2,3,1,1],
  collier:[3,4,1,1,4,3,3], alliance:[3,4,1,3,4,3,4]
};
function witchRoutesForProfile(){
  return settings.freeConversation
    ? {...witchTestRoutes, impatience:[3,3,4,2], insistance:[3,2,3,2,3]}
    : witchTestRoutes;
}
function stageWitchTest(name){
  const z=Object.values(ZD).find(zone=>zone.witch);
  if(!z)return;
  const memory=dialogueMemory();
  delete memory.witchAlly;
  delete memory.witchPotion;
  delete S.items.phoenix;
  S.witch=null;
  delete z._foes;
  delete S.zs[z.id];
  resumeDialogueTest();
  enterZone(z.id,{x:z.witch.x,y:z.witch.y+60});
  callWesternWitch();
  say('Parcours à saisir : '+witchRoutesForProfile()[name].join(' → '),10);
}
function stageFinalTest(mask){
  const z=Object.values(ZD).find(zone=>zone.foes?.some(([enemy])=>enemy==='maitre'));
  if(!z)return;
  const memory=dialogueMemory();
  if(mask&1)memory.katniss='allied';else delete memory.katniss;
  memory.witchAlly=!!(mask&2);
  delete memory.gorvanIntro;
  if(mask&4)S.owned.add('YD');else S.owned.delete('YD');
  delete S.zs[z.id];delete S.cleared[z.id];
  const point=z.foeAt?.maitre??{x:800,y:480};
  resumeDialogueTest();
  // Recréer les acteurs de l’essai sans laisser des points de vie d’un duel précédent.
  G.E=[];
  G.A=[];
  enterZone(z.id,{x:point.x,y:point.y+165});
  makeAllies();
  const boss=G.E.find(enemy=>enemy.t==='maitre');
  if(boss)aggro(boss);
}

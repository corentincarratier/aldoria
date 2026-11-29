const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = path.join(__dirname, '..', 'aldoria', 'v1');
const files = ['dialogues-brune.js', 'dialogues-catalogues.js', 'dialogues.js'];
const elements = new Map();
function element(){
  return {style:{}, children:[], replaceChildren(...children){this.children=children}};
}
const $ = id => {
  if(!elements.has(id))elements.set(id,element());
  return elements.get(id);
};
const npc = {id:'vieux-fou',hp:70,x:10,y:10};
const hero = {x:12,y:12};
const S = {};
const G = {p:hero,E:[],sc:1,ox:0,oy:0};
let saves = 0;
const sandbox = vm.createContext({
  G,S,$,keys:new Set(),joy:null,
  settings:{dialogues:true},
  document:{createElement:element},
  dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),
  persist:()=>saves++
});
vm.runInContext(files.map(file=>fs.readFileSync(path.join(source,file),'utf8')).join('\n'),sandbox);
const run = expression => vm.runInContext(expression,sandbox);
const catalog = run('dialoguesBrune');
const introIds = Object.keys(catalog.intro).map(id=>id+'.depart');
const jokeIds = Object.keys(catalog.absurdites);
assert.equal(introIds.length,7);
assert.equal(jokeIds.length,30);
assert.equal(new Set([...introIds,...jokeIds]).size,37);
for(const rows of Object.values(catalog.intro))assert.ok(rows.length===9&&rows.every(Boolean));
for(const rows of Object.values(catalog.absurdites))assert.ok(rows.length===4&&rows.every(Boolean));

sandbox.npc = npc;
const input = code => {
  sandbox.event = {code,preventDefault(){}};
  run('conversationInput(event)');
};
run('testConversation(npc)');
input('Digit2');
assert.equal(G.conversation.speaker,hero);
input('KeyF');
assert.equal(G.conversation.speaker,npc);
input('KeyF');
assert.equal(S.dialogues.seen['vieux-fou.depart'],true);
assert.equal(G.conversation,null);

for(let cycle=0;cycle<5;cycle++){
  const previous=S.dialogues.lastJoke;
  for(let i=0;i<jokeIds.length;i++){
    run('testConversation(npc)');
    assert.equal(G.conversation.choices.length,2);
    if(i===0&&cycle>0){input('Digit2');input('KeyF')}
    if(i===0)assert.notEqual(S.dialogues.lastJoke,previous);
    input('Escape');
  }
  assert.equal(new Set(S.dialogues.jokes).size,jokeIds.length);
}

run('testConversation(npc); G.conversation.hintAt=8');
input('Digit2');input('KeyF');
for(let i=0;i<8;i++){
  $('#conversation-choices').children[1].onclick();
  input('KeyF');
  input('KeyF');
}
assert.match($('#conversation-text').textContent,/extrême est/);
input('Digit2');
input('KeyF');
input('KeyF');
assert.equal(S.dialogues.rockHint,true);
hero.x+=20;
run('updateConversation()');
assert.equal(G.conversation,null);
assert.ok(saves>150);
console.log('37 entrées, cinq cycles aléatoires, choix clavier/souris, indice et interruption vérifiés.');

const worldState={npcDead:[],zs:{},items:{},cleared:{}};
Object.assign(S,worldState);
let hostile=0, potion=0;
sandbox.spawnE=(_,x,y,opts)=>{const e={x,y,...opts,hp:100,hpMax:100};G.E.push(e);return e};
sandbox.witchHostile=()=>hostile++;
sandbox.heal=amount=>potion+=amount;
sandbox.saveNow=()=>saves++;
sandbox.setTimeout=()=>0;
sandbox.bubble=()=>{};
G.st={hpMax:100};
G.A=[];
const katniss={id:'katniss',hp:70,x:hero.x,y:hero.y+35};
sandbox.katniss=katniss;
G.V=[katniss];
G.zid='2,1';
run('meetKatniss(0)');
input('Escape');
assert.equal(G.conversation.required,true);
const answer=n=>{input('Digit'+n);input('KeyF');input('KeyF')};
for(const choice of [2,4,4,1,3,2,1])answer(choice);
assert.equal(S.dialogues.katniss,'allied');
input('KeyF');
input('KeyF');
for(let option=1;option<=3;option++){
  G.E=[];
  katniss.hp=70;
  S.npcDead=['test'];
  run('meetKatniss(0)');
  answer(option);
  assert.equal(S.dialogues.katniss,'hostile');
  assert.ok(G.E.some(e=>e.idx===900));
  katniss.hp=70;
  G.E=[];
  run('meetKatniss(0)');
  assert.ok(G.E.some(e=>e.idx===900));
  delete S.dialogues.katniss;
}

const witch={id:'sorciere-ouest',hp:70,x:hero.x,y:hero.y+30};
sandbox.witch=witch;
for(const [route,expected] of [
  [[1,2,2,1],'hostile'],
  [[1,2,2,3,1,1],'nothing'],
  [[4,1,2,3,1,1],'potion'],
  [[4,1,1,4,3,3],'phoenix'],
  [[4,1,3,4,3,4],'allied']
]){
  G.V=[witch];G.E=[];S.witch=null;S.items={};delete S.dialogues.witchAlly;
  delete S.dialogues.witchPotion;
  potion=0;hostile=0;
  run('beginConversation(witch);westernWitchStep(witch,[])');
  for(const choice of route)answer(choice);
  const result=hostile?'hostile':S.dialogues.witchAlly?'allied':S.items.phoenix?'phoenix':potion?'potion':'nothing';
  assert.equal(result,expected);
  run('endConversation()');
}

sandbox.gorvan={hp:100,x:20,y:20};
for(let mask=0;mask<8;mask++){
  G.A=mask&4?[{id:'YD'}]:[];
  S.dialogues.katniss=mask&1?'allied':'declined';
  S.dialogues.witchAlly=Boolean(mask&2);
  run('gorvanAllies(gorvan);gorvanAllies(gorvan)');
  assert.equal(G.A.length,Number(Boolean(mask&1))+Number(Boolean(mask&2))+Number(Boolean(mask&4)));
}
console.log('Katniss : recrutement, trois choix hostiles et retour. Sorcière : cinq issues. Gorvan : huit compositions sans doublon.');

const ordinary = run('dialogueCatalogs');
const namedBrune = ['brom','ilda','joran','pia','gaspard','lise'];
const starters = run('otherNpcDialogues');
const oldBrune = run('bruneConversations');
const allIds = new Set([...introIds,...jokeIds]);
let count = 0;
for(const [id,entries] of Object.entries(ordinary)){
  const actual=Object.keys(entries).length+(namedBrune.includes(id)?1:0)+(starters[id]?1:0)+(oldBrune[id]?.length??0);
  assert.ok(actual>=(namedBrune.includes(id)?15:10),id+' : '+actual+' discussions');
  for(const [key,lines] of Object.entries(entries)){
    assert.match(key,/^[\p{L}\d-]+$/u);
    assert.equal(allIds.has(id+'.catalogue.'+key),false);
    allIds.add(id+'.catalogue.'+key);
    assert.equal(lines.length,5);
    assert.ok(lines.every(line=>typeof line==='string'&&line.trim().length));
    assert.notEqual(lines[1],lines[3]);
    assert.notEqual(lines[2],lines[4]);
    count++;
  }
}
const katnissPaths = run('katnissRoute');
const alternatives = run('katnissAlternatives');
const steps = run('dialogueKatniss.steps');
for(const [step,node] of Object.entries(steps)){
  assert.equal(node.choices.length,4);
  for(let i=0;i<4;i++)if(!katnissPaths[step].includes(i))assert.equal(alternatives[step][i].length,3);
}
console.log(count+' échanges du catalogue avec identifiants et deux réactions validés, '+Object.keys(ordinary).length+' PNJ couverts.');

sandbox.travelKeys=new Set(['KeyW']);
sandbox.travelCode=event=>event.code;
sandbox.settings.freeConversation=true;
sandbox.npc={...npc,id:'brom',x:10,y:10,hp:70};
G.p.x=12;
G.p.y=12;
G.t=10;
G.E=[];
G.bub=[];
const panel=$('#conversation');
panel.classList={add(){}};
panel.clientWidth=800;
panel.clientHeight=600;
const box=$('#conversation-line');
box.classList={toggle(){}};
box.style.setProperty=()=>{};
box.offsetWidth=340;
box.offsetHeight=60;
$('#conversation-choices').append=function(child){this.children.push(child)};
let outcomes=0;
sandbox.commitChoice=()=>outcomes++;
run('beginConversation(npc);conversationLine(npc,"Tu voulais me parler ?",[["Une réponse assez longue pour être lue sans presser la prochaine réplique.","Je t’écoute.",commitChoice]])');
input('KeyW');
assert.ok(sandbox.keys.has('KeyW'));
G.p.x=75;
run('updateConversation()');
assert.ok(G.conversation);
input('Digit1');
input('Digit1');
const next=G.conversation.advanceAt;
assert.ok(next>12);
input('KeyF');
assert.equal(G.conversation.speaker,G.p);
G.t=next;
run('updateConversation()');
assert.equal(G.conversation.speaker,sandbox.npc);
G.p.x=150;
G.t=next+10;
run('updateConversation()');
assert.equal(G.conversation,null);
assert.equal(outcomes,0);
assert.equal(panel.hidden,true);
console.log('Profil de refonte : déplacement, enchaînement automatique et annulation de la réponse hors portée.');

for(const route of [[3,4,2],[2,3,2,3]]){
  sandbox.route=route.slice(0,-1);
  sandbox.witchHostile=()=>outcomes++;
  G.p.x=12;
  G.V=[sandbox.npc];
  run('beginConversation(npc);westernWitchStep(npc,route)');
  input('Digit'+route.at(-1));
  for(let i=0;i<2;i++){
    G.t=G.conversation.advanceAt;
    run('updateConversation()');
  }
  assert.equal(G.conversation,null);
}
assert.equal(outcomes,2);
assert.equal(run('witchPatienceCost([4,1,3,4,3,4])'),0);
console.log('Sorcière : deux affrontements déclenchés par accumulation et parcours secret préservé.');

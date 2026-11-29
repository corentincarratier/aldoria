const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../aldoria/v1/alchimie.js'),'utf8');
vm.runInNewContext(source+`
const expected=[[1,2],[1,4],[3,4],[5,4],[4,2],[2,3,1],[9,2],[3,7,4],[1,7],[9,4,2],[9,2,3],[6,8,3]];
assert.equal(alchemyIngredients.length,9);
assert.equal(alchemyIngredients.filter(item=>item.rare).length,4);
assert.deepEqual(JSON.stringify(alchemyRecipes.map(recipe=>recipe.ingredients)),JSON.stringify(expected));
assert.equal(alchemyRecipes.filter(recipe=>recipe.plan).length,11);
assert.equal(alchemyRecipes[7].plan,false);
for(const [index,ingredients] of expected.entries()){
  const inventory=alchemyInventory({});
  const ids=ingredients.map(type=>{
    const {slot}=alchemyCollect(inventory,type,'site-'+type);
    return inventory.bag[slot].id;
  }).reverse();
  const skills={initiation:true,distillation:true,superior:true,stone:true};
  const before=JSON.stringify(inventory);
  assert.equal(alchemyCraft(inventory,[ids[0],ids[0]],skills),'combinaison');
  assert.equal(JSON.stringify(inventory),before);
  if(index>=8){
    assert.equal(alchemyCraft(inventory,ids,{}),'maîtrise');
    assert.equal(JSON.stringify(inventory),before);
  }
  if(index!==7)inventory.plans.push(index+1);
  assert.equal(alchemyCraft(inventory,ids,skills),index+1);
  assert.equal(inventory.bag[0].quality.power,2);
  assert.equal(JSON.parse(JSON.stringify(inventory)).bag[0].quality.power,2);
  assert.equal(inventory.plans.length,index===7?0:1);
  assert.ok(alchemyTransfer(inventory,{area:'bag',slot:0},{area:'belt',slot:0}));
  assert.ok(alchemyTransfer(inventory,{area:'belt',slot:0},{area:'bag',slot:11}));
}
const state=alchemyInventory({});
assert.equal(state.bag.length,12);
assert.equal(state.belt.length,4);
state.bag[0]={id:state.nextId++,kind:'weapon',type:'R'};
for(const slot of [0,1,2,4,5,6,8,9,10])assert.equal(alchemyItemAt(state,'bag',slot),state.bag[0]);
assert.equal(alchemyCanPlace(state,'bag',2,state.bag[0]),false);
assert.ok(alchemyCollect(state,1));
assert.ok(alchemyCollect(state,1));
assert.ok(alchemyCollect(state,2));
assert.equal(alchemyCollect(state,9,'rare'),null);
assert.equal(state.collected.length,0);
assert.ok(!alchemyTransfer(state,{area:'bag',slot:3},{area:'belt',slot:0}));
assert.ok(alchemyTransfer(state,{area:'bag',slot:3},{area:'reserve',slot:0}));
assert.ok(!alchemyTransfer(state,{area:'reserve',slot:0},{area:'bag',slot:2}));
assert.equal(state.reserve.length,1);
assert.ok(alchemyTransfer(state,{area:'reserve',slot:0},{area:'bag',slot:3}));
assert.ok(alchemyTransfer(state,{area:'bag',slot:3},{area:'reserve',slot:0}));
assert.ok(alchemyCollect(state,9,'rare'));
const reloaded=JSON.parse(JSON.stringify(state));
assert.equal(alchemyCollect(reloaded,9,'rare'),null);
assert.equal(reloaded.reserve.length,1);
console.log('9 ingrédients, 12 recettes, verrou de maîtrise, qualité sérialisée, plans, sac plein, réserve, ceinture et arme 3 × 3 vérifiés.');
`,{assert,console});

const enemy={x:75,y:30,r:10,hp:300,hpMax:300,d:{mag:true},dot:[],stun:0,freeze:0,act:{m:'cast'}};
const G={p:{x:50,y:30,hp:45,dot:[{}],buffs:{},stun:1,root:1,slow:{v:.5,t:2}},
  E:[enemy],st:{hpMax:100},cds:[2,6,3,7],F:[],t:10,shake:0};
const context={
  assert,console,G,enemy,
  dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),fx:()=>{},playCue:()=>{},
  heal:amount=>{G.p.hp=Math.min(G.st.hpMax,G.p.hp+amount)},
  hitE:(target,damage)=>{target.hp-=damage},
  steer:(_,actor,dx,dy,distance)=>{actor.x+=dx*distance;actor.y+=dy*distance}
};
vm.runInNewContext(source+`
const point={x:50,y:30};
const impact=type=>alchemyImpact({type,quality:alchemyQuality({})},point);
impact(1);
assert.equal(G.p.hp,80);
impact(2);
assert.equal(G.p.dot.length,0);
assert.equal(G.p.stun,0);
assert.equal(G.p.root,0);
impact(3);
assert.equal(enemy.hp,264);
impact(4);
assert.equal(enemy.dot[0].dps,9);
assert.equal(enemy.dot[0].t,6);
impact(5);
assert.equal(G.p.buffs.shadow,4);
impact(6);
assert.equal(G.p.hp,100);
assert.ok(G.cds.every(time=>time===0));
impact(7);
assert.equal(enemy.alchemyMorph,15);
impact(8);
assert.ok(enemy.hp<225);
assert.equal(enemy.freeze,3);
impact(9);
assert.equal(enemy.freeze,5);
impact(10);
updateAlchemyCombat(.1);
assert.equal(enemy.x,60);
impact(11);
updateAlchemyCombat(.02);
assert.equal(enemy.act,null);
assert.ok(enemy.stun>0);
const health=enemy.hp;
impact(12);
assert.equal(health-enemy.hp,180);
assert.equal(G.shake,13);
assert.ok(G.alchemyBlast.until>G.t);
console.log('Les 12 effets de potion ont été vérifiés isolément.');
`,context);

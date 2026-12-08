const $=s=>document.querySelector(s);
const prefs = AldoriaPreferences;
const settings = window.aldoriaSettings;
const accueil = $('#scr-home');
monterAccueil(accueil, {moderator: settings.moderator});
const isolatedProfile = settings.sandbox || settings.unification;
const storedGraphics = settings.webSlot && !isolatedProfile ? prefs.read(prefs.graphicsKey, settings.graphics) : settings.graphics;
const graphics = prefs.normalize(storedGraphics);
let showFrameRate = storedGraphics?.showFrameRate === true;
const frameMeter=$('#frameMeter');
let meterStart=0,meterFrames=0;
function resetFrameMeter(){
  meterStart=0;meterFrames=0;
  frameMeter.textContent='';
}
function refreshGraphics(){
  for(const panel of document.querySelectorAll('.graphics')) prefs.render(panel,graphics);
  const fps=accueil.querySelector('#accueil-fps');
  if(fps)fps.checked=showFrameRate;
}
function syncGraphics(){
  const value={...graphics,showFrameRate};
  if(settings.webSlot && !isolatedProfile)prefs.write(prefs.graphicsKey,value);
  const payload=JSON.stringify({type:'graphics',value});
  if(window.ipc)window.ipc.postMessage(payload);
  else window.parent.AldoriaGodot.save(payload);
}
document.addEventListener('change',event=>{
  const control=event.target;
  if(control.id==='showFrameRate'||control.id==='accueil-fps'){
    showFrameRate=control.checked;
    resetFrameMeter();
    frameMeter.hidden=!showFrameRate;
  }else if(control.dataset.graphics){
    prefs.change(graphics,control);
    if(G)resize();
  }else return;
  refreshGraphics();
  syncGraphics();
});
refreshGraphics();
// Un choix effectué au portail léger rejoint le ConfigFile à l'ouverture du jeu.
if(settings.webSlot && storedGraphics !== settings.graphics &&
    Object.entries({...graphics,showFrameRate}).some(([k,v])=>settings.graphics[k]!==v))syncGraphics();
const B=Object.fromEntries(N.map(n=>[n.id,n]));
const COST={r:0,e:1,p:1,m:1,o:1,a:2,k:3,l:5};const cost=n=>COST[n.t]+(RETIRED.has(n.id)||n.t==='r'?0:Math.floor(n.depth/400));
const BALANCE=window.aldoriaSettings.balance;
const TUNING=BALANCE.central;
const BASE=TUNING.damage_base;
const R={r:32,e:26,a:21,m:14,p:15,k:24,l:26,o:17};
const isActive=n=>n.t==='a'||(n.t==='l'&&/Recharge/.test(n.d));

/* ---------- sauvegarde : monde ouvert (clé aldoria-v2 ; l'ancienne campagne aldoria-v1 n'est pas reprise) ---------- */
let SKEY='aldoria-v2';
// L'expérience des ennemis conserve sa pondération régionale d'origine.
const regionTiers=[1,3,6,10,15,20,25,30,35,40,45,50,52,55];
const encounterTier=z=>Math.max(1,regionTiers.indexOf(z.lvl)+1);
const starsPerLevel=()=>Math.max(0,Math.round(TUNING.stars_per_level));
const needXp=level=>Math.max(1,Math.round(TUNING.xp_base+TUNING.xp_per_level*level));
function upgradeProgress(save){
  if(save.progressVersion===2)return;
  const oldLevel=S.lvl;
  let total=S.xp+(oldLevel-1)*60+35*oldLevel*(oldLevel-1)/2;
  let level=1;
  while(total>=35+5*level){total-=35+5*level;level++}
  S.lvl=level;S.xp=total;S.pts+=level-oldLevel;
}
const fresh=mode=>({owned:new Set(['root']),slots:[null,null,null,null],bag:[],bagUsed:[],bonus:0,mode:mode||'facile',xp:0,lvl:1,pts:0,
  world:3,progressVersion:2,legacySkillCosts:[],witch:null,zone:'2,6',pos:{x:800,y:760},hero:null,spawn:{z:'2,6',x:800,y:660},visited:{'2,6':1},cleared:{},opened:{},burnt:{},seen:{},items:{},plans:[],zs:{},seals:0,done:false,t:0,raid:{st:'todo',wave:0,dead:[]},talked:{},rep:50,npcDead:[],weapon:null,test:false});
const S=fresh();
let SAVED=false;
// deux sauvegardes séparées : la vraie partie (aldoria-v2) et le mode test (aldoria-test)
function loadSave(key){SKEY=key;for(const k of Object.keys(S))delete S[k];Object.assign(S,fresh());SAVED=false;
  try{const s=JSON.parse(window.aldoriaHost.storage.getItem(key)||'null');if(s&&s.zone){Object.assign(S,fresh(s.mode),s);if(s.world!==3){const f=fresh(s.mode);for(const k of ['zone','pos','spawn','visited','cleared','opened','burnt','seen','zs','seals','done','raid','talked','npcDead','witch'])S[k]=f[k];S.world=3}upgradeProgress(s);S.owned=new Set(['root',...(s.owned||[]).filter(i=>B[i]&&!RETIRED.has(i))]);S.legacySkillCosts=(s.legacySkillCosts??(s.owned||[])).filter(i=>S.owned.has(i));S.slots=(s.slots||[]).concat([null,null,null,null]).slice(0,4).map(i=>i&&B[i]&&S.owned.has(i)?i:null);SAVED=true}}catch(e){}}
loadSave('aldoria-v2');
const persist=()=>{if(window.aldoriaSettings.workshop)return;try{window.aldoriaHost.storage.setItem(SKEY,JSON.stringify({...S,owned:[...S.owned]}));SAVED=true}catch(e){}};
const starCount=()=>S.pts;
const budget=()=>S.test?99999:S.pts+S.bonus;
const spent=()=>[...S.owned].reduce((s,i)=>s+(S.legacySkillCosts?.includes(i)?COST[B[i].t]:cost(B[i])),0);
const has=id=>S.owned.has(id);
const bagCap=()=>!settings.alchemy&&has('AL1')?(has('AL6')?4:3):0;
const show=id=>{for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id===id)};
const updBar=()=>{};


/* ---------- règles de l'arbre ---------- */
let reveal=false,sel='C1',confirmId=null;
const reqOk=(n,set)=>!n.req.length||(n.all?n.req.every(i=>set.has(i)):n.req.some(i=>set.has(i)));
const blocked=n=>S.owned.has(SKILL_CHOICES[n.id])||(n.excl.length&&[...S.owned].some(i=>n.excl.includes(B[i].c)))||[...S.owned].some(i=>B[i].excl.includes(n.c));
const canBuy=n=>!isHidden(n)&&!S.owned.has(n.id)&&reqOk(n,S.owned)&&!blocked(n)&&spent()+cost(n)<=budget();
const reach=set=>{const r=new Set(['root']);let ch=true;while(ch){ch=false;for(const id of set){if(!r.has(id)&&reqOk(B[id],r)){r.add(id);ch=true}}}return r};
const canRefund=id=>{if(id==='root'||!S.owned.has(id))return false;const t=new Set(S.owned);t.delete(id);return reach(t).size===t.size};
const isHidden=n=>RETIRED.has(n.id)||(!(S.test&&reveal)&&(n.t==='l'||n.br.includes('secret'))&&!S.owned.has(n.id)&&!reqOk(n,S.owned));
const visibleSkills=()=>N.filter(n=>!isHidden(n));
const potOk=i=>S.owned.has(i)||(S.plans.includes(i)&&has('AL1'));
const cleanLoadout=()=>{S.slots=S.slots.map(s=>s&&S.owned.has(s)?s:null);S.bag=S.bag.filter(potOk).slice(0,bagCap())};

/* ---------- écran arbre ---------- */
const sv=$('#sv');const vb={x:0,y:0,w:1000,h:900};
const setVB=()=>{sv.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);const sc=Math.min(sv.clientWidth/vb.w,sv.clientHeight/vb.h);sv.classList.toggle('far',sc<0.5)};
const view=(cx,cy,w)=>{const ar=(sv.clientHeight||600)/(sv.clientWidth||800);vb.w=w;vb.h=w*ar;vb.x=cx-w/2;vb.y=cy-vb.h/2;setVB()};
const viewAll=()=>{
  const nodes=visibleSkills(),xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
  const left=Math.min(...xs)-100,right=Math.max(...xs)+100,top=Math.min(...ys)-60,bottom=Math.max(...ys)+90;
  const ar=(sv.clientHeight||600)/(sv.clientWidth||800);
  view((left+right)/2,(top+bottom)/2,Math.max(right-left,(bottom-top)/ar));
};
function selectedRoute(id,ownedAsRoots=false){
  const memo=new Map();
  function visit(key,trail){
    if(trail.has(key))return null;
    if(memo.has(key))return memo.get(key);
    const n=B[key],next=new Set(trail).add(key);
    if(ownedAsRoots&&has(key))return {nodes:new Set([key]),edges:new Set()};
    if(isHidden(n))return null;
    const options=n.req.map(parent=>({parent,path:visit(parent,next)})).filter(o=>o.path);
    const score=path=>[...path.nodes].reduce((v,k)=>v+(has(k)?0:cost(B[k])),0);
    const chosen=n.all?options:options.sort((a,b)=>score(a.path)-score(b.path)||a.path.nodes.size-b.path.nodes.size).slice(0,1);
    if(n.req.length&&(!chosen.length||n.all&&chosen.length!==n.req.length))return null;
    const nodes=new Set([key]),edges=new Set();
    for(const {parent,path} of chosen){
      for(const k of path.nodes)nodes.add(k);
      for(const edge of path.edges)edges.add(edge);
      edges.add(parent+'>'+key);
    }
    const path={nodes,edges};memo.set(key,path);return path;
  }
  return visit(id,new Set());
}
const pl=c=>`${c} point${c>1?'s':''}`;
function routePurchase(n){
  const route=selectedRoute(n.id,true);
  const missing=[...(route?.nodes||[])].filter(id=>!has(id));
  const total=missing.reduce((sum,id)=>sum+cost(B[id]),0);
  const owned=new Set([...S.owned,...missing]);
  const compatible=!!route&&missing.every(id=>!isHidden(B[id])&&!owned.has(SKILL_CHOICES[id])&&reqOk(B[id],owned)&&
    [...owned].every(other=>!B[id].excl.includes(B[other].c)&&!B[other].excl.includes(B[id].c)));
  return {owned,total,compatible,ready:compatible&&missing.length>0&&spent()+total<=budget()};
}
function learnRoute(n){
  if(G?.journal||!atSource()||isHidden(n))return;
  const purchase=routePurchase(n);
  if(!purchase.ready)return;
  S.owned=purchase.owned;
  const slot=S.slots.indexOf(null);
  if(isActive(n)&&slot>=0)S.slots[slot]=n.id;
}
function drawTreePanel(){
  const n=B[sel],o=has(n.id);
  {
    const purchase=routePurchase(n);
    const prerequisites=n.req.filter(id=>!isHidden(B[id])).map(id=>B[id].name).join(n.all?' et ':' ou ');
    const rq=prerequisites?'<p class="req">Nécessite : '+prerequisites+' ('+purchase.total+' ★)</p>':'';
    let btn;
    if(G?.journal==='Arbre')btn=o?'<p>Acquise</p>':`<button data-pin="${n.id}">${S.pinned===n.id?'Retirer le repère':'Repérer cette compétence'}</button>`;
    else if(n.id==='root')btn=`<button class="act" disabled>Toujours acquis</button>`;
    else if(o)btn=`<button class="act" disabled>Acquise${S.mode==='facile'?' · pour la retirer, réinitialise tout l\'arbre':' · définitive'}</button>`;
    else if(purchase.ready)btn=confirmId===n.id?`<button class="act buy" data-act="buy">Confirmer : c'est définitif</button>`:`<button class="act buy" data-act="${S.mode==='difficile'?'ask':'buy'}">Apprendre directement (${purchase.total} ★)</button>`;
    else btn=`<button class="act" disabled>${purchase.compatible?'Pas assez d’étoiles':'Impossible avec tes choix actuels'}</button>`;
    $('#det').innerHTML=`<span class="tag" style="background:${n.t==='l'?GOLD:COL[n.c]}">${CLS[n.c]} · ${n.br}</span><h3>${n.name}</h3><p class="req" style="margin-top:-2px">${TYP[n.t]} · ${pl(cost(n))}${IMPL(n)}</p><p>${n.d}</p>${rq}${n.excl.length?`<p class="req" style="color:#ff8a80">Condition : aucun point en ${n.excl.map(c=>CLS[c]).join(' ni en ')}.</p>`:''}${btn}`;
  }
  if(AB[n.id]&&!isHidden(n))showcase(n.id);
  renderLoadout('#slots','#alist','#bag','#plist');
  $('#reset').hidden=S.mode!=='facile'&&!S.test;$('#rev').hidden=$('#bonus').hidden=$('#allOn').hidden=!S.test;$('#modeNote').textContent=S.mode==='facile'?'Mode facile : tu peux réinitialiser tout l\'arbre quand tu veux. On ne retire pas une compétence seule.':'Mode difficile : tes choix sont définitifs, l\'arbre ne se réinitialise pas.';
  const b=budget(),s=spent();
  $('#ptsTxt').innerHTML=`${s} <small>/ ${b} points</small>`;
  const nodes=visibleSkills();
  const totc=nodes.reduce((a,x)=>a+cost(x),0);
  const learned=nodes.filter(n=>has(n.id)).length-1;
  $('#count').textContent=`${learned} compétences débloquées sur ${nodes.length-1}. L’arbre visible coûte ${totc} points. Étoiles gagnées : ${starCount()} (niveaux, zones libérées, coffres)${S.bonus?` + ${S.bonus} de test`:''}.`;
  $('#warn').hidden=s<=b;$('#warn').textContent=`Tu as dépensé ${s-b} point(s) de trop : retire des nœuds.`;
}
function renderLoadout(slotsSel,listSel,bagSel,potSel){
  cleanLoadout();
  $(slotsSel).style.gridTemplateColumns=`repeat(${S.slots.length},minmax(0,1fr))`;$(slotsSel).innerHTML=S.slots.map((s,i)=>`<div class="slot${s?' on':''}"><b>Touche ${i+1}</b>${s?B[s].name:'Vide'}</div>`).join('');
  const acts=N.filter(x=>isActive(x)&&has(x.id)),full=S.slots.every(Boolean);
  $(listSel).innerHTML=acts.length?acts.map(a=>{const eq=S.slots.includes(a.id);return `<div class="arow"><span style="color:${COL[a.c]}">${a.name}</span><button data-eq="${a.id}" ${!eq&&full?'disabled':''}>${eq?'Retirer':'Équiper'}</button></div>`}).join(''):`<p class="empty">Débloque une capacité active (losange) dans l'arbre pour l'équiper.</p>`;
  if(!bagSel)return;
  const cap=bagCap(),bg=$(bagSel);
  bg.style.gridTemplateColumns=`repeat(${Math.max(cap,3)},minmax(0,1fr))`;
  bg.innerHTML=cap?Array.from({length:cap},(_,i)=>S.bag[i]?`<button class="slot on" data-unbag="${i}"><b>Inventaire (A)</b>${potName(S.bag[i])}</button>`:`<div class="slot"><b>Inventaire (A)</b>Vide</div>`).join(''):'';
  const pots=N.filter(x=>x.t==='o'&&has(x.id)).map(x=>({id:x.id,name:x.name,c:x.c})).concat(has('AL1')?S.plans.map(i=>({id:i,name:XPOT[i].name,c:'D'})):[]);
  $(potSel).innerHTML=!cap?`<p class="empty">Débloque Alchimiste (au bout du Druide) pour avoir une sacoche de potions.</p>`:pots.length?pots.map(p=>`<div class="arow"><span style="color:${COL[p.c]}">${p.name}</span><button data-bag="${p.id}" ${S.bag.length>=cap?'disabled':''}>Ajouter</button></div>`).join(''):`<p class="empty">Débloque une potion (fiole) pour remplir ta sacoche.</p>`;
}
function loadoutClicks(e,after){
  const q=e.target.closest('[data-eq]'),b=e.target.closest('[data-bag]'),u=e.target.closest('[data-unbag]');
  if(q){const id=q.dataset.eq,i=S.slots.indexOf(id);if(i>=0)S.slots[i]=null;else{const f=S.slots.indexOf(null);if(f>=0)S.slots[f]=id}}
  else if(b){if(S.bag.length<bagCap())S.bag.push(b.dataset.bag)}
  else if(u)S.bag.splice(+u.dataset.unbag,1);
  else return;
  persist();after();
}
const renderTree=()=>{if(isHidden(B[sel])){sel='root';confirmId=null}drawSkillTree();drawTreePanel();updBar();persist()};
$('#det').addEventListener('click',e=>{if(G?.journal)return;const a=e.target.closest('[data-act]');if(!a)return;if(a.dataset.act==='ask'){confirmId=sel;renderTree();return}confirmId=null;if(a.dataset.act==='buy')learnRoute(B[sel]);if(a.dataset.act==='refund'&&canRefund(sel))S.owned.delete(sel);renderTree()});
for(const s of ['#alist','#bag','#plist'])$(s).addEventListener('click',e=>loadoutClicks(e,renderTree));
$('#reset').onclick=()=>{if(S.mode!=='facile')return;modal(`<h2>Réinitialiser l'arbre ?</h2><p>Toutes tes compétences sont retirées et tu récupères tous tes points.</p><div class="row"><button class="primary" data-m="doreset">Réinitialiser</button><button data-m="close">Annuler</button></div>`)};
$('#rev').onclick=e=>{reveal=!reveal;e.currentTarget.textContent=reveal?'Cacher les secrets':'Montrer les secrets';renderTree()};
$('#bonus').onclick=()=>{S.bonus+=10;renderTree()};
const zoomAt=(f,cx,cy)=>{const nw=Math.min(3200,Math.max(350,vb.w*f));const k=nw/vb.w;vb.x=cx-(cx-vb.x)*k;vb.y=cy-(cy-vb.y)*k;vb.w=nw;vb.h*=k;setVB()};
const toSvg=(px,py)=>{const r=sv.getBoundingClientRect();const sc=Math.min(r.width/vb.w,r.height/vb.h);const ox=(r.width-vb.w*sc)/2,oy=(r.height-vb.h*sc)/2;return[vb.x+(px-r.left-ox)/sc,vb.y+(py-r.top-oy)/sc]};
sv.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=toSvg(e.clientX,e.clientY);zoomAt(e.deltaY>0?1.12:1/1.12,x,y)},{passive:false});
let tdrag=null;
sv.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();tdrag={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y,moved:false,id:e.target.closest('[data-id]')?.dataset.id};sv.setPointerCapture(e.pointerId)});
sv.addEventListener('pointermove',e=>{if(!tdrag)return;const dx=e.clientX-tdrag.x,dy=e.clientY-tdrag.y;if(!tdrag.moved&&Math.hypot(dx,dy)<5)return;tdrag.moved=true;sv.classList.add('drag');const r=sv.getBoundingClientRect();const u=1/Math.min(r.width/vb.w,r.height/vb.h);vb.x=tdrag.vx-dx*u;vb.y=tdrag.vy-dy*u;setVB()});
sv.addEventListener('pointerup',()=>{if(tdrag&&!tdrag.moved&&tdrag.id){sel=tdrag.id;confirmId=null;renderTree()}tdrag=null;sv.classList.remove('drag')});
const vcenter=()=>[vb.x+vb.w/2,vb.y+vb.h/2];
$('#zIn').onclick=()=>zoomAt(1/1.25,...vcenter());
$('#zOut').onclick=()=>zoomAt(1.25,...vcenter());
$('#zAll').onclick=viewAll;
const tro=new ResizeObserver(()=>setVB());tro.observe(sv);

/* ---------- statistiques du héros ---------- */
function heroStats(){
  const s={range:0,hpFlat:0,hpPct:0,def:0,mdef:0,mel:0,rng:0,mag:0,el:{},atk:0,mv:0,crit:5,critDmg:50,dodge:0,parry:0,cdr:0,regen:0,heal:0,pdodge:0};
  const f=t=>parseFloat(String(t).replace(',','.'));
  const each=(d,re,fn)=>{for(const m of d.matchAll(re))fn(m)};
  for(const id of S.owned){
    const n=B[id];if(!n||id==='root'||n.t==='o')continue;
    const d=n.d.replace(/−/g,'-');if(/^(Dans la forêt|Près d'un)/.test(d))continue;
    each(d,/\+(\d+) PV max/g,m=>s.hpFlat+=f(m[1]));
    each(d,/\+(\d+) % de PV max/g,m=>s.hpPct+=f(m[1]));
    each(d,/\+(\d+) % de dégâts de mêlée/g,m=>s.mel+=f(m[1]));
    each(d,/\+(\d+) % de dégâts à distance/g,m=>s.rng+=f(m[1]));
    each(d,/\+(\d+) % de dégâts magiques/g,m=>s.mag+=f(m[1]));
    each(d,/\+(\d+) % de dégâts pour tous les éléments/g,m=>s.mag+=f(m[1]));
    each(d,/\+(\d+) % de dégâts (?:de |d')(feu|terre|eau|air|glace|foudre)(?: et (?:de |d')(feu|terre|eau|air))?/g,m=>{s.el[m[2]]=(s.el[m[2]]||0)+f(m[1]);if(m[3])s.el[m[3]]=(s.el[m[3]]||0)+f(m[1])});
    each(d,/\+(\d+) % de défense magique/g,m=>s.mdef+=f(m[1]));
    each(d,/\+(\d+) % de défense(?! magique)/g,m=>s.def+=f(m[1]));
    each(d,/[Rr]éduit les dégâts subis de (\d+) %/g,m=>s.def+=f(m[1]));
    each(d,/\+(\d+) % de vitesse d'attaque( et de déplacement)?/g,m=>{s.atk+=f(m[1]);if(m[2])s.mv+=f(m[1])});
    each(d,/\+(\d+) % de vitesse de déplacement( et d'attaque)?/g,m=>{s.mv+=f(m[1]);if(m[2])s.atk+=f(m[1])});
    each(d,/\+(\d+) % de chance de coup critique/g,m=>s.crit+=f(m[1]));
    each(d,/coups critiques infligent \+(\d+) %/g,m=>s.critDmg+=f(m[1]));
    each(d,/-(\d+) % de temps de recharge/g,m=>s.cdr+=f(m[1]));
    each(d,/\+(\d+) % (?:de chance )?d'esquive/g,m=>s.dodge+=f(m[1]));
    each(d,/\+(\d+) % de chance d'esquiver/g,m=>s.dodge+=f(m[1]));
    each(d,/(\d+) % de chance de parer/g,m=>s.parry+=f(m[1]));
    each(d,/[Cc]hance de parade \+(\d+) %/g,m=>s.parry+=f(m[1]));
    each(d,/(?:^|[.:] )(?:[Rr]égénère|[Rr]écupère) (\d+(?:,\d+)?) % de tes PV(?: max)? par seconde/g,m=>s.regen+=f(m[1]));
    each(d,/[Rr]égénération des PV \+(\d+(?:,\d+)?) %/g,m=>s.regen+=f(m[1]));
    each(d,/\+(\d+(?:,\d+)?) % de régénération des PV/g,m=>s.regen+=f(m[1]));
    each(d,/soins que tu reçois sont (\d+) %/g,m=>s.heal+=f(m[1]));
    if(/esquiver les flèches et les projectiles/.test(d))s.pdodge+=30;
    each(d,/\+(\d+) % de portée/g,m=>s.range+=f(m[1]));
  }
  if(has('XF1'))s.pdodge+=20;
  s.range+=0;
  s.hpMax=Math.round(((workshop?.config.heroHp??TUNING.hero_hp)+s.hpFlat)*(1+s.hpPct/100));s.arm=Math.round(20+s.def*2.5);s.marm=Math.round(20+s.mdef*2.5);
  s.cdr=Math.min(s.cdr,60);s.dodge=Math.min(s.dodge,60);s.parry=Math.min(s.parry,60);
  return s;
}

/* ---------- capacités ---------- */
// k : type d'effet. dmg en multiple de l'attaque de base (10). el : mel, rng ou un élément (magique).
const AB={
 C2:{k:'arc',r:120,cd:6,el:'mel'},
 C6:{k:'buff',b:'rage',dur:5,cd:20},
 P2:{k:'buff',b:'hot',v:0.05,dur:4,cd:20},
 P4:{k:'buff',b:'inv',dur:3,cd:25},
 W2:{k:'charge',stun:1,dist:320,cd:10,el:'mel'},
 W4:{k:'spin',r:115,dur:3,cd:15,el:'mel'},
 D2:{k:'zone',r:110,root:2,cd:12,el:'terre',range:420},
 D8:{k:'buff',b:'flower',dur:5,cd:18},
 TE3:{k:'zone',r:90,cd:7,el:'terre',range:420},
 TE8:{k:'nova',r:210,stun:1.5,cd:18,el:'terre',chan:0.5},
 TE10:{k:'zone',r:150,dur:5,softGround:true,cd:14,el:'terre',range:420},
 FE2:{k:'proj',boom:80,spd:620,cd:5,el:'feu',big:true},
 EA3:{k:'arc',r:190,push:170,cd:9,el:'eau'},
 MA4:{k:'zone',r:150,delay:0.4,cd:20,el:'feu',range:480,chan:0.6},
 MA7:{k:'lava',r:270,half:0.5,dur:4,cd:14,el:'feu'},
 BR4:{k:'zone',r:170,dur:5,blind:0.5,cd:16,el:'eau',range:420},
 GL4:{k:'proj',pierce:true,slow:0.4,spd:760,cd:7,el:'glace'},
 GL6:{k:'zone',r:140,freeze:2,cd:16,el:'glace',range:420,chan:0.4},
 AI3:{k:'nova',r:170,cd:8,el:'air'},
 AI8:{k:'tornado',r:80,slow:0.6,dur:5,cd:14,el:'air'},
 AI9:{k:'proj',spd:1000,cd:7,el:'air',big:true},
 FO5:{k:'chain',n:4,stun:0.5,cd:9,el:'foudre'},
 FO7:{k:'dash',dist:320,cd:6,el:'foudre',trail:true},
 R2:{k:'proj',pierce:true,spd:950,cd:9,el:'rng',big:true,arrow:true},
 F2:{k:'proj',spd:900,cd:8,el:'rng',big:true,arrow:true},
 F4:{k:'buff',b:'heavy',dur:8,cd:16},
 G3:{k:'recoil',spd:1050,cd:7,el:'rng',back:170},
 V2:{k:'behind',cd:8,el:'mel'},
 S3:{k:'buff',b:'shadow',dur:3,cd:12},
 S4:{k:'proj',spd:950,cd:10,el:'mel',big:true},
 SP:{k:'blink',r:130,stun:1,cd:4},
 EA10:{k:'zone',r:155,dur:3,cd:12,el:'eau',range:500,rain:1,chan:0.7},
 TM2:{k:'global',slow:0.7,dur:4,cd:30},
 TM4:{k:'global',freeze:3,cd:60},
 DS2:{k:'global',cd:45,el:'feu',chan:1},
 C15:{k:'buff',b:'counter',dur:0.8,cd:10,el:'mel'},
 D15:{k:'rootSweep',r:240,half:0.95,stun:1.3,cd:11,el:'plante'},
 D16:{k:'target',effect:'forest',range:500,cd:24,el:'plante'},
 D17:{k:'target',effect:'suplex',range:360,stun:2,cd:22,el:'plante'},
 TD1:{k:'buff',b:'harden',dur:3,cd:18,el:'terre'},
 FD1:{k:'arc',r:275,half:0.58,cd:12,el:'feu'},
 EW1:{k:'arc',r:240,half:0.65,push:260,launch:true,cd:11,el:'eau'},
 EW2:{k:'target',effect:'beam',range:470,dur:2,cd:14,el:'eau'},
 AW1:{k:'target',effect:'wind',range:445,slow:0.2,cd:5,el:'air'},
 BR7:{k:'illusion',dur:6,cd:19,el:'eau'},
 BR8:{k:'fog',dur:5,cd:32,el:'eau'},
 FO10:{k:'target',effect:'storm',range:470,chan:0.45,cd:32,el:'foudre'},
 ES2:{k:'portal',dur:2,cd:16,el:'arcane'},
 SA2:{k:'target',effect:'drain',range:365,dur:2,cd:12,el:'sang'},
 SA3:{k:'target',effect:'pact',range:365,dur:7,cd:20,el:'sang'}
};
for(const [id,stats] of Object.entries(BALANCE.spells))Object.assign(AB[id],stats);
function IMPL(n){if(isActive(n))return AB[n.id]?' · jouable':'';return ''}
// modificateurs liés à d'autres nœuds
function abil(id){
  const a={...AB[id]};
  if(id==='C2'&&has('C5'))a.full=true;
  if((id==='C2'||id==='C6')&&has('C7'))a.cd-=2;
  if(id==='W2'&&has('W7'))a.cd-=2;
  if(id==='R2'&&has('R5')){a.dmg*=1.4;a.wide=1}
  if(id==='FE2'&&has('FE6'))a.boom*=1.5;
  if(id==='AI3'&&has('AI5')){a.dmg*=1.3;a.push=140}
  if(id==='FO5'&&has('FO6')){a.n+=2;a.stun=1}
  if(id==='EW1'&&has('EA5'))a.dmg*=1.3;
  if(id==='SA2'&&has('SA5'))a.dmg*=1.35;
  if((a.el==='air'||a.el==='foudre')&&has('AI6'))a.cd*=0.9;
  if(workshop){
    if(a.dmg!==undefined)a.dmg*=workshop.config.spellPower;
    if(a.dps!==undefined)a.dps*=workshop.config.spellPower;
  }
  return a;
}

/* ---------- capacités : portée des sorts augmentée dans cast() ---------- */

function seeded(seed){let s=seed%2147483647||1;return()=>(s=s*16807%2147483647)/2147483647}
function groveRadius(f,a){
  const phase=f.x*.017+f.y*.031;
  return f.r*(1+.10*Math.sin(3*a+phase)+.075*Math.cos(5*a-phase)+.04*Math.sin(9*a+phase));
}
function insideGrove(f,o,inset=0){
  return Math.hypot(o.x-f.x,o.y-f.y)<groveRadius(f,Math.atan2(o.y-f.y,o.x-f.x))-inset;
}
let decorEnMemoire=null;
const SHORES={'4,6':[{d:'e',f:y=>1360+120*Math.sin(y/490)},{d:'s',f:x=>905+30*Math.sin(x/230)}],'4,5':[{d:'e',f:y=>1360-140*Math.sin(Math.PI*y/WH)}]};
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

/* =====================================================================
   MONDE OUVERT : 15 zones en rectangle (5 colonnes × 3 rangées)
   ===================================================================== */
const TAU=Math.PI*2;
const WW=1600,WH=1100,COLS=5,ROWS=7,GAP=205;
const LIEUTENANTS=[];
// carte de 5 colonnes x 7 rangées (35 zones) + lieux cachés hors grille (grottes, sous-sol)
const essai = window.aldoriaEssai;
const ZD = window.aldoriaHost.regions;
essai?.monde(ZD);
for(const k in ZD){const [c,r]=k.split(',').map(Number);Object.assign(ZD[k],{id:k,c,r})}
// Géométrie commune au sol, à la carte et aux déplacements.
function roundPathNetwork(z){
  const groups=[['roads',z.rw||96],['trails',trailWidth(z)]];
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const towards=(a,b,d)=>mix(a,b,d/(dist(a,b)||1));
  function arc(out,a,b,c){
    const n=Math.max(3,Math.ceil((dist(a,b)+dist(b,c))/14));
    for(let i=1;i<=n;i++){const t=i/n;out.push(mix(mix(a,b,t),mix(b,c,t),t))}
  }
  const bridges=[];
  for(const river of z.rivers||[]){
    const stream=riverPts(z,river);
    for(const spot of river.bridges||[]){
      const q=stream.reduce((best,p)=>dist([p.x,p.y],spot)<dist([best.x,best.y],spot)?p:best);
      bridges.push({spot,center:[q.x,q.y],axis:[-Math.sin(q.a),Math.cos(q.a)],reach:(river.w+84)/2+6});
    }
  }
  const locked=new Set();
  function shape(line,width){
    const knots=[];
    // Le tablier impose sa direction. Écarter les jalons situés sur le pont.
    const crossings=bridges.filter(b=>line.some(p=>dist(p,b.spot)<16));
    line=line.filter((p,i)=>!i||i===line.length-1||!crossings.some(b=>dist(p,b.spot)>=16&&dist(p,b.center)<b.reach+18));
    for(let i=0;i<line.length;i++){
      const p=line[i],bridge=bridges.find(b=>dist(p,b.spot)<16);
      if(bridge){
        const {center,axis,reach}=bridge;
        const approach=q=>{const sign=Math.sign((q[0]-center[0])*axis[0]+(q[1]-center[1])*axis[1])||1;
          const lip=[center[0]+sign*axis[0]*reach,center[1]+sign*axis[1]*reach];
          const guide=[lip[0]+sign*axis[0]*36,lip[1]+sign*axis[1]*36];locked.add(lip);return [guide,lip]};
        if(i)knots.push(...approach(line[i-1]));
        locked.add(center);knots.push(center);
        if(i+1<line.length)knots.push(...approach(line[i+1]).reverse());
      }else if(!i||dist(line[i-1],p)>.01){
        const outside=p[0]<0||p[1]<0||p[0]>WW||p[1]>WH;
        if(outside&&(i===0||i===line.length-1)){
          const guide=[p[0]<0?35:p[0]>WW?WW-35:p[0],p[1]<0?35:p[1]>WH?WH-35:p[1]];
          if(i)knots.push(guide,p);else knots.push(p,guide);
        }else knots.push(p);
      }
    }
    // Une longue traversée décrit une inflexion douce entre deux repères.
    const controls=[];
    for(let i=0;i<knots.length;i++){
      const p=knots[i],q=knots[i+1];controls.push(p);
      if(!q)continue;
      const length=dist(p,q);
      if(length>315){
        const bow=Math.min(44,length*.064)*((hashS(z.id+p.join(',')+q.join(','))%2)?1:-1);
        const mid=mix(p,q,.48);controls.push([mid[0]-(q[1]-p[1])*bow/length,mid[1]+(q[0]-p[0])*bow/length]);
      }
    }
    const out=[controls[0]];
    for(let i=1;i<controls.length-1;i++){
      const p=controls[i],a=controls[i-1],b=controls[i+1];
      const trim=Math.min(dist(p,a)*.49,dist(p,b)*.49,width*3.5);
      if(locked.has(p)||trim<1){out.push(p);continue}
      const start=towards(p,a,trim),end=towards(p,b,trim);
      out.push(start);arc(out,start,p,end);
    }
    out.push(controls.at(-1));return out;
  }
  const junctions=new Map();
  for(const [name,width] of groups)for(const line of z[name]||[]){
    for(let i=0;i<line.length;i++){
      const p=line[i],key=p.join(',');
      if(!junctions.has(key))junctions.set(key,{p,arms:[]});
      for(const next of [line[i-1],line[i+1]])if(next)junctions.get(key).arms.push({next,name,width});
    }
  }
  // Deux tronçons du même chemin forment un seul virage (notamment au château).
  for(const [name] of groups){
    const lines=z[name];if(!lines)continue;
    for(const {p,arms} of junctions.values()){
      if(arms.length!==2||arms.some(a=>a.name!==name))continue;
      const ends=lines.filter(l=>dist(l[0],p)<.01||dist(l.at(-1),p)<.01);
      if(ends.length!==2)continue;
      const [a,b]=ends;
      const left=dist(a.at(-1),p)<.01?a:a.slice().reverse();
      const right=dist(b[0],p)<.01?b:b.slice().reverse();
      lines.splice(lines.indexOf(a),1);lines.splice(lines.indexOf(b),1);lines.push(left.concat(right.slice(1)));
    }
  }
  for(const [name,width] of groups)if(z[name])z[name]=z[name].map(line=>shape(line,width));
  if(z.lake)z.lake.path=shape(z.lake.path,66);
  // Raccorder les bords intérieurs des bifurcations par des arcs tangentiels.
  for(const {p,arms} of junctions.values()){
    if(arms.length<3||z.plaza&&dist(p,[z.plaza.x,z.plaza.y])<z.plaza.r)continue;
    arms.sort((a,b)=>Math.atan2(a.next[1]-p[1],a.next[0]-p[0])-Math.atan2(b.next[1]-p[1],b.next[0]-p[0]));
    for(let i=0;i<arms.length;i++){
      const a=arms[i],b=arms[(i+1)%arms.length],la=dist(p,a.next),lb=dist(p,b.next);
      const cosine=((a.next[0]-p[0])*(b.next[0]-p[0])+(a.next[1]-p[1])*(b.next[1]-p[1]))/(la*lb);
      if(cosine<-.87)continue;
      const reach=Math.min(la*.45,lb*.45,1.8*Math.min(a.width,b.width));
      const first=towards(p,a.next,reach),last=towards(p,b.next,reach),turn=[first];
      arc(turn,first,p,last);
      z[a.name==='trails'||b.name==='trails'?'trails':'roads'].push(turn);
    }
  }
}
for(const z of Object.values(ZD))roundPathNetwork(z);

// passages fermés : montagne inaccessible, remparts de la ville, montagne du boss secret
const BLOCK=new Set(['0,0|1,0','1,0|2,0','1,0|1,1','2,0|3,0','4,1|4,2','4,4|4,5','3,5|4,5']);
const GATE='';
const zAt=(c,r)=>ZD[c+','+r];
const ekey=(a,b)=>{const [p,q]=[a,b].sort((x,y)=>x.r-y.r||x.c-y.c);return p.id+'|'+q.id};
function hashS(s){let h=7;for(const ch of s)h=(h*31+ch.charCodeAt(0))%2147483647;return h}
const DIRS={w:[-1,0],e:[1,0],n:[0,-1],s:[0,1]};
function passage(z,dir){const [dc,dr]=DIRS[dir],o=zAt(z.c+dc,z.r+dr);if(!o)return null;const k=ekey(z,o);if(BLOCK.has(k))return null;
  const rnd=seeded(hashS(k)),along=(dir==='w'||dir==='e')?WH:WW,pos=PASSPOS[k]??Math.round(along*(0.3+rnd()*0.4));
  return{dir,to:o,pos,half:(z.narrow&&z.narrow[dir])||Math.max(GAP,(z.open||{})[dir]||0),gate:k===GATE,open:k!==GATE||S.seals>=3}}
// sorties placées au bout des routes du hameau (étape 1)
const PASSPOS={'2,5|2,6':800,'1,6|2,6':640,'2,6|3,6':610,'0,6|1,6':640,'3,6|4,6':800,'0,5|0,6':1000,'1,5|1,6':1000,'3,5|3,6':1000,'4,5|4,6':1450,
 '0,5|1,5':500,'1,5|2,5':700,'2,5|3,5':550,'0,4|0,5':1000,'1,4|1,5':500,'2,4|2,5':950,'3,4|3,5':1000,
 '0,4|1,4':800,'1,4|2,4':800,'2,4|3,4':650,'3,4|4,4':650,'0,3|0,4':800,'1,3|1,4':500,'2,3|2,4':950,'3,3|3,4':1100,'4,3|4,4':900,
 '0,3|1,3':500,'1,3|2,3':550,'2,3|3,3':700,'3,3|4,3':600,'0,2|0,3':800,'1,2|1,3':800,'2,2|2,3':950,'3,2|3,3':900,'4,2|4,3':800,
 '0,2|1,2':500,'1,2|2,2':550,'2,2|3,2':700,'3,2|4,2':500,'0,1|0,2':800,'1,1|1,2':800,'2,1|2,2':950,'3,1|3,2':900,
 '0,1|1,1':600,'1,1|2,1':550,'2,1|3,1':550,'3,1|4,1':600,'0,0|0,1':1180,'2,0|2,1':950,'3,0|3,1':800,'3,0|4,0':500,'4,0|4,1':800};
function passages(z){return['n','s','w','e'].map(d=>passage(z,d)).filter(Boolean)}
const entryOf=(z,pa)=>pa.dir==='w'?{x:150,y:pa.pos}:pa.dir==='e'?{x:WW-150,y:pa.pos}:pa.dir==='n'?{x:pa.pos,y:150}:{x:pa.pos,y:WH-150};

// Le type de construction des régions anciennes fixe l'emprise au sol.
const HOUSE_TYPES=['cottage','long','tower','thatch','big','cottage2'];
const HOUSE_RADII={cottage:44,cottage2:44,long:52,tower:38,thatch:44,big:56,forge:40,hut:56};
function houseObstacle(zoneId,house,index){
  const type=house.v||HOUSE_TYPES[(hashS(zoneId)+index*3)%HOUSE_TYPES.length];
  const offset=type==='forge'?30:0;
  return {kind:'house',v:type,h:house,x:house.x,y:house.y-offset,r:HOUSE_RADII[type]||46,dy:offset};
}

/* terrain d'une zone : bords avec des passages, maisons, source, obstacles, forêts */
function terrain(z){
  if(z._ter)return z._ter;
  const c=z.ter||{},rnd=seeded(hashS(z.id)*7+13),T={rocks:[],forests:[],bridges:[],marsh:[],sand:[],rivers:[],deco:[],riv:[]};
  if(essai?.terrain(z,T))return z._ter=T;
  const res=[];
  for(const pa of passages(z)){const en=entryOf(z,pa);res.push({x:en.x,y:en.y,r:170})}
  for(const h of z.houses||[])res.push({x:h.x,y:h.y,r:120});
  if(z.fountain)res.push({x:z.fountain.x,y:z.fountain.y,r:130});
  for(const n of z.npcs||[])res.push({x:n.x,y:n.y,r:60});
  if(z.smith)res.push({x:z.smith.x,y:z.smith.y,r:70});
  if(z.boss)res.push({x:800,y:450,r:230});
  const free=(x,y,r)=>!followsPath({x,y},z.roads,(z.rw||96)+2*r)&&!followsPath({x,y},z.trails,trailWidth(z)+2*r)&&res.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r)&&T.rocks.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r+60);
  // bords : une rangée d'obstacles, sauf aux passages
  const ek=z.edge||'rock';
  if(z.edges&&!z.border)mkBorder(z);
  if(z.border)buildBorder(z,T,rnd);
  else for(const dir of ['n','s','w','e']){const pa=passage(z,dir),horiz=dir==='n'||dir==='s',L=horiz?WW:WH;
    for(let t=-10;t<=L+10;t+=54){if(pa&&Math.abs(t-pa.pos)<GAP+24){if(pa.gate&&!pa.open&&Math.abs(t-pa.pos)<GAP+24)T.rocks.push({x:horiz?t:(dir==='w'?6:WW-6),y:horiz?(dir==='n'?6:WH-6):t,r:34,kind:'gate'});continue}
      const j=(rnd()-0.5)*10;T.rocks.push({x:horiz?t:(dir==='w'?8+j:WW-8+j),y:horiz?(dir==='n'?8+j:WH-8+j):t,r:32+rnd()*8,kind:ek,edge:1})}}
  if(z.sea)for(let y=-20;y<WH+20;y+=46)T.rocks.push({x:40+Math.sin(y/80)*20,y,r:62,kind:'water',edge:1});
  z.houses?.forEach((house,index)=>T.rocks.push(houseObstacle(z.id,house,index)));
  for(const o of z.obst||[])T.rocks.push({...o});
  for(const g of z.groves||[]){const gg={...g};for(let it=0;it<8;it++){let moved=false;for(const [paths,w] of [[z.trails,trailWidth(z)/2+16],[z.roads,(z.rw||96)/2+16]]){const nr=nearestOnPaths(gg,paths);if(nr&&nr.d<gg.r*0.85+w){const k=(gg.r*0.85+w-nr.d)+4,dx=gg.x-nr.x,dy=gg.y-nr.y,L=Math.hypot(dx,dy)||1;gg.x+=dx/L*k;gg.y+=dy/L*k;moved=true}}if(!moved)break}T.forests.push(gg)}
  // marais et sable fixes ; fleuves ; lac de lave ; accessoires ; camp ; portails
  for(const m of z.marshAt||[])T.marsh.push({...m});
  for(const s0 of z.sand||[])T.sand.push({...s0});
  for(const rv of z.rivers||[]){const pts=riverPts(z,rv),skip=[];
    for(const b of rv.bridges||[]){let bi=0,bd=1e9;pts.forEach((q,i)=>{const d=Math.hypot(q.x-b[0],q.y-b[1]);if(d<bd){bd=d;bi=i}});const q=pts[bi];skip.push(q);T.bridges.push({x:q.x,y:q.y,ang:q.a,len:rv.w+84,w:92});res.push({x:q.x,y:q.y,r:130})}
    T.rivers.push({pts,w:rv.w,fade:rv.fade});
    for(const q of pts){if(skip.some(s1=>Math.hypot(s1.x-q.x,s1.y-q.y)<BRIDGE_SKIP))continue;const f=rv.fade?(q.wf||1):1;if(f<0.35)continue;const bank={x:q.x,y:q.y,r:rv.w*0.56*f,kind:'water',inv:1,riv:1};T.rocks.push(bank);T.riv.push(bank)}}
  if(z.lake){const L=z.lake,isl=L.island;
    for(let y=L.y0;y<=L.y1;y+=50)for(let x=L.x0;x<=L.x1;x+=50){let m=1e9;for(let i=0;i<L.path.length-1;i++)m=Math.min(m,segDist({x,y},L.path[i][0],L.path[i][1],L.path[i+1][0],L.path[i+1][1]));
      if(m<80)continue;if(isl&&Math.hypot(x-isl.x,y-isl.y)<isl.r+52)continue;T.rocks.push({x,y,r:36,kind:'lava',inv:1,lake:1})}}
  if(z.throne){T.deco.push({x:z.throne.x,y:z.throne.y,kind:'throne'});res.push({x:z.throne.x,y:z.throne.y,r:120})}
  if(z.camp){const c0=z.camp;res.push({x:c0.x,y:c0.y,r:210});
    [[-95,-45,'tent',44],[85,-60,'tent',44],[10,75,'tent',44],[-150,45,'barrel',16],[155,30,'barrel',16],[-35,-115,'crate',15],[135,-125,'barrel',16],[-10,-20,'crate',14]].forEach(([dx,dy,k,r],i)=>T.rocks.push({x:c0.x+dx,y:c0.y+dy,r,kind:k,v:i}));
    T.deco.push({x:c0.x+20,y:c0.y+12,kind:'fire'})}
  if(z.witch&&z.houses&&z.houses[0])res.push({x:z.houses[0].x,y:z.houses[0].y,r:160});
  if(z.coastal&&SHORES[z.id])for(const sh of SHORES[z.id])for(let t=0;t<=(sh.d==='e'?WH:WW);t+=22){const w=sh.f(t)+130;T.rocks.push(sh.d==='e'?{x:w+70,y:t,r:70,kind:'water',inv:1,deep:1,edge:1}:{x:t,y:w+70,r:70,kind:'water',inv:1,deep:1,edge:1})}
  for(const pt of z.portals||[]){res.push({x:pt.x,y:pt.y,r:140});T.deco.push({x:pt.x,y:pt.y,kind:pt.hole?'hole':pt.stairs?'stairs':'cave'})}
  for(const c1 of z.caves||[]){res.push({x:c1.x,y:c1.y,r:140});T.deco.push({x:c1.x,y:c1.y,kind:'cave',hidden:c1.hidden});if(c1.hidden)T.forests.push({x:c1.x,y:c1.y+10,r:96,hide:1,style:'mixed'})}
  for(const [kind,n,rg] of z.props||[]){for(let i=0,tries=0;i<n&&tries<400;tries++){const x=rg?rg.x0+rnd()*(rg.x1-rg.x0):90+rnd()*(WW-180),y=rg?rg.y0+rnd()*(rg.y1-rg.y0):90+rnd()*(WH-180),R=({cactus:17,deadtree:15,stone2:26}[kind])||0;
      if(!res.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+R))continue;
      if(T.rocks.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+(R||12)+(o.inv?4:30)))continue;
      if(R&&(followsPath({x,y},z.trails,trailWidth(z)+2*R)||followsPath({x,y},z.roads,(z.rw||96)+2*R)))continue;
      if(R){T.rocks.push({x,y,r:R,kind:kind==='stone2'?'spike':kind,v:rnd()})}else T.deco.push({x,y,kind,v:rnd()});i++}}
  // le coffre est caché : buisson par-dessus et deux rochers devant
  // le coffre est caché : sous un bois (zones forestières) ou dans un cercle de rochers ouvert qui bloque la vue
  if(z.chest){const ch=z.chest,a0=Math.atan2(WH/2-ch.y,WW/2-ch.x),rk=c.kind==='crystal'?'crystal':(ek==='hedge'||ek==='wall'||ek==='cliff'?'rock':ek);
    if(z.k==='forest'){ch.cover='wood';T.forests.push({x:ch.x,y:ch.y,r:74,hide:1});for(const s of [-0.85,0.85])T.rocks.push({x:ch.x+Math.cos(a0+s)*84,y:ch.y+Math.sin(a0+s)*84,r:30,kind:rk})}
    else{ch.cover='rocks';for(let i=0;i<9;i++){const a=a0+0.75+i*(Math.PI*2-1.5)/8;T.rocks.push({x:ch.x+Math.cos(a)*80,y:ch.y+Math.sin(a)*80,r:32,kind:rk,ring:1})}}
    res.push({x:ch.x,y:ch.y,r:110})}
  for(let i=0,tries=0;i<(c.rocks||0)&&tries<600;tries++){const r=(c.kind==='house'?34:22)+rnd()*28,x=140+rnd()*(WW-280),y=140+rnd()*(WH-280);if(free(x,y,r)){T.rocks.push({x,y,r,kind:c.kind||'rock'});i++}}
  for(let i=0,tries=0;i<(c.forests||0)&&tries<200;tries++){const x=120+rnd()*(WW-240),y=120+rnd()*(WH-240),r=80+rnd()*80;if(res.every(o=>o.r<160||Math.hypot(o.x-x,o.y-y)>o.r+r*0.4)){T.forests.push({x,y,r});i++}}
  for(let i=0,tries=0;i<(c.marsh||0)&&tries<200;tries++){const x=140+rnd()*(WW-280),y=140+rnd()*(WH-280),r=90+rnd()*90;if(res.every(o=>Math.hypot(o.x-x,o.y-y)>o.r*0.6+r*0.6)&&T.marsh.every(m=>Math.hypot(m.x-x,m.y-y)>m.r+r*0.5)){T.marsh.push({x,y,r});i++}}
  T.forests.forEach((f,i)=>f.i=i);
  return z._ter=T;
}
/* bordures dessinées d'un seul tenant (falaise, bois épais, rivière, palissade, rochers) :
   les cercles de collision sont invisibles (inv), le dessin se fait dans drawBorders */
const BORDER_DEPTH={cliff:85,woods:105,sea:95,boulders:70,canyon:95,snowcliff:92,volcanic:85,mountain:112,dunes:80,rampart:62,deadwoods:105,snowwoods:105,river:80};
// profondeur d'un bord en chaque point : vagues lentes + petites irrégularités, amincie près d'une ouverture
function borderProf(z,sg){if(sg._pf)return sg._pf;const rnd=seeded(hashS(z.id+sg.dir+sg.a)+3),D=BORDER_DEPTH[sg.kind]||70,p1=rnd()*9,p2=rnd()*9,p3=rnd()*9;
  if(z.id==='4,5'&&sg.dir==='w')return sg._pf=t=>1290-410*Math.exp(-((t-550)**2)/68000)+15*Math.sin(t/57);
  const sm=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
  return sg._pf=t=>{let d=D*(1+0.22*Math.sin(t/130+p1)+0.12*Math.sin(t/47+p2)+0.06*Math.sin(t/19+p3));
    if(sg.bay){const q=(t-sg.bay.at)/sg.bay.w;d+=sg.bay.d*Math.exp(-q*q)}
    if(sg.ta)d*=0.12+0.88*sm((t-sg.a)/170);if(sg.tb)d*=0.12+0.88*sm((sg.b-t)/170);return d}}
const SAND=42;
function buildBorder(z,T,rnd){
  for(const sg of z.border){const horiz=sg.dir==='n'||sg.dir==='s',pf=borderProf(z,sg);
    const at=(t,d)=>horiz?{x:t,y:sg.dir==='n'?d:WH-d}:{x:sg.dir==='w'?d:WW-d,y:t};
    const gt=t=>{if(!sg.gap)return 1;const g0=sg.gap[0],g1=sg.gap[1],dd=t<g0?g0-t:t>g1?t-g1:0;return dd>=130?1:0.1+0.9*Math.pow(dd/130,2)};
    if(sg.stone){const q=at(sg.stone[0],sg.stone[1]);T.rocks.push({x:q.x,y:q.y,r:30,kind:'spike',edge:1});continue}
    if(z.id==='4,5'&&sg.dir==='w'){for(let y=sg.a;y<=sg.b;y+=18)T.rocks.push({x:pf(y)-22,y,r:25,kind:'cliff',edge:1,inv:1});continue}
    if(sg.kind==='boulders'){for(let t=sg.a+20;t<=sg.b;){const r=22+rnd()*22,d=r*0.7+rnd()*40,q=at(t,d);T.rocks.push({x:q.x,y:q.y,r,kind:'spike',edge:1});if(rnd()<0.5){const q2=at(t+r*0.5,d+r*1.3);T.rocks.push({x:q2.x,y:q2.y,r:r*0.6,kind:'spike',edge:1})}t+=r*(1.1+rnd()*0.5)}continue}
    for(let t=sg.a;t<=sg.b;t+=26){if(sg.gap&&t>sg.gap[0]&&t<sg.gap[1])continue;const d=(pf(t)-(sg.kind==='sea'?SAND:0))*gt(t);if(d<18)continue;
      if(sg.kind==='sea'){const wl=d*0.45;if(wl<8)continue;const q0=at(t,-25);T.rocks.push({x:q0.x,y:q0.y,r:wl+25,kind:'water',edge:1,inv:1,deep:1});continue}
      const q=at(t,d*0.45);T.rocks.push({x:q.x,y:q.y,r:d*0.56,kind:(sg.kind==='sea'||sg.kind==='river')?'water':sg.kind,edge:1,inv:1})}
    // au pied d'une falaise qui s'abaisse, quelques blocs tombés
    if(sg.kind==='cliff')for(const end of [sg.ta&&'a',sg.tb&&'b'].filter(Boolean))for(let i=0;i<3;i++){const t=end==='a'?sg.a+40+i*45+rnd()*20:sg.b-40-i*45-rnd()*20,d=pf(t)+14+rnd()*30,q=at(t,d);T.rocks.push({x:q.x,y:q.y,r:13+rnd()*11,kind:'spike',edge:1})}}}
function nearestOnPaths(p,paths){let best=null,bd=1e9;for(const path of paths||[])for(let i=1;i<path.length;i++){const [x1,y1]=path[i-1],[x2,y2]=path[i],dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p.x-x1)*dx+(p.y-y1)*dy)/L)),cx=x1+dx*t,cy=y1+dy*t,d=Math.hypot(p.x-cx,p.y-cy);if(d<bd){bd=d;best={x:cx,y:cy,d}}}return best}
// courant : la rivière emporte (dans le sens de l'écoulement) ceux qui la traversent
function riverCurrent(l,o){const T=terrain(l);
  if(T.bridges.some(b=>{const dx=o.x-b.x,dy=o.y-b.y,along=dx*Math.cos(b.ang)+dy*Math.sin(b.ang),across=dy*Math.cos(b.ang)-dx*Math.sin(b.ang);return Math.abs(along)<=b.w/2&&Math.abs(across)<=b.len/2}))return null;
  for(const R of T.rivers){const hw=R.w*0.5;for(let i=0;i<R.pts.length;i+=2){const q=R.pts[i],f=R.fade?Math.max(0.2,q.wf||1):1;if(Math.hypot(q.x-o.x,q.y-o.y)<hw*f){return{x:Math.cos(q.a)*95,y:Math.sin(q.a)*95}}}}return null}
// une rivière sépare-t-elle deux points ? (les trouées des ponts ne comptent pas)
function riverBetween(a,b){const T=terrain(G.l);if(!T.riv.length)return false;return T.riv.some(k=>segDist(k,a.x,a.y,b.x,b.y)<k.r*0.7)}
function bridgeNear(o,R){const T=terrain(G.l);let best=null,bd=R;for(const b of T.bridges){const d=Math.hypot(b.x-o.x,b.y-o.y);if(d<bd){bd=d;best=b}}return best}
const cantSwim=e=>!(e.d.swim||e.d.fly);
const BRIDGE_SKIP=97;
function riverPts(z,rv){
  const cp=rv.pts,out=[],rnd=seeded(hashS(z.id+(rv.id||''))+5),ph=rnd()*6.28,amp=rv.wig??36;
  const Q=i=>cp[Math.max(0,Math.min(cp.length-1,i))];
  for(let i=0;i<cp.length-1;i++){const p0=Q(i-1),p1=Q(i),p2=Q(i+1),p3=Q(i+2),n=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/22));
    for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;
      out.push({x:0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                y:0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)})}}
  const e=cp[cp.length-1];out.push({x:e[0],y:e[1]});
  let L=0;for(let i=0;i<out.length;i++){const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)];out[i].a=Math.atan2(b.y-a.y,b.x-a.x);if(i>0)L+=Math.hypot(out[i].x-out[i-1].x,out[i].y-out[i-1].y);out[i].s=L}
  for(const q of out){const o=(Math.sin(q.s/95+ph)*0.6+Math.sin(q.s/37+ph*2)*0.4)*amp*Math.min(1,q.s/90,(L-q.s)/90);q.x+=-Math.sin(q.a)*o;q.y+=Math.cos(q.a)*o}
  if(rv.fade)for(const q of out)q.wf=0.15+0.85*Math.min(1,Math.max(0,(L-q.s)/340));
  return out}
/* bordures automatiques : z.edges = {n,s,w,e} avec un type ou une liste de types par côté ; ouverture au niveau de chaque passage */
function mkBorder(z){
  const E=z.edges,rnd=seeded(hashS(z.id)*3+1),out=[];
  for(const dir of ['n','s','w','e']){let kinds=E[dir];if(kinds==null)continue;if(!Array.isArray(kinds))kinds=[kinds];if(!kinds.length)continue;
    const L=(dir==='n'||dir==='s')?WW:WH,pa=passage(z,dir);
    const narrow=pa&&z.narrow&&z.narrow[dir],spans=(pa&&!narrow)?[[-30,pa.pos-pa.half,0,1],[pa.pos+pa.half,L+30,1,0]]:[[-30,L+30,0,0]];let ki=0;
    for(const [a,b,ta,tb] of spans){if(b-a<40)continue;
      const n=kinds.length===1?1:Math.max(2,Math.round((b-a)/650)),cuts=[a];for(let i=1;i<n;i++)cuts.push(a+(b-a)*i/n+(rnd()-0.5)*90);cuts.push(b);
      for(let i=0;i<n;i++)out.push({dir,a:cuts[i]-(i>0?26:0),b:cuts[i+1]+(i<n-1?26:0),kind:kinds[ki++%kinds.length],ta:(i===0&&ta)?1:0,tb:(i===n-1&&tb)?1:0,gap:narrow?[pa.pos-pa.half,pa.pos+pa.half]:null})}
    if(narrow){const dd=40,pp=[pa.pos-pa.half-44,pa.pos+pa.half+44];for(const t0 of pp)out.push({dir,a:t0-1,b:t0+1,kind:'boulders',ta:0,tb:0,stone:[t0,dd]})}}
  // Laisser le lit visible lorsque le cours d’eau franchit la limite de la zone.
  let banks=out;
  for(const rv of z.rivers||[])for(const [x,y] of [rv.pts[0],rv.pts.at(-1)]){
    const side=x<0?'w':x>WW?'e':y<0?'n':y>WH?'s':null;
    if(!side)continue;
    const t=side==='w'||side==='e'?y:x,half=rv.w*.75+24;
    banks=banks.flatMap(b=>b.dir!==side||b.b<t-half||b.a>t+half?[b]:
      [{...b,b:t-half,tb:1},{...b,a:t+half,ta:1}].filter(p=>p.b>p.a))}
  z.border=banks}
const dryTrail=(l,o)=>l.k==='swamp'&&followsPath(o,l.trails,trailWidth(l));
const inSand=(l,o)=>!dryTrail(l,o)&&!o.fly&&!(o.d&&o.d.fly)&&!(o.c&&o.c.fly)&&terrain(l).sand.some(m=>Math.hypot(m.x-o.x,m.y-o.y)<m.r);
function followsPath(o,paths,width){
  const r=width/2;
  return paths?.some(path=>path.some(([x,y],i)=>{
    if(!i)return false;
    const [px,py]=path[i-1];
    if(o.x<Math.min(x,px)-r||o.x>Math.max(x,px)+r||o.y<Math.min(y,py)-r||o.y>Math.max(y,py)+r)return false;
    return segDist(o,px,py,x,y)<=r;
  }));
}
function inMarsh(l,o){
  if(o.fly||o.d?.fly||o.c?.fly)return false;
  const within=patch=>Math.hypot(o.x-patch.x,o.y-patch.y)<patch.r;
  if(G?.l===l&&G.Z.some(z=>z.softGround&&z.t>=z.delay&&z.t<z.delay+z.dur&&within(z)))return true;
  return terrain(l).marsh.some(within)&&!followsPath(o,l.trails,trailWidth(l))&&!followsPath(o,l.roads,l.rw||96);
}
// Examine aussi les points intermédiaires des ruées instantanées.
function movementBlockedAt(l,x,y){
  const point={x,y};
  if(inMarsh(l,point)||riverCurrent(l,point))return true;
  const t=terrain(l);
  t.standingWater??=t.rocks.filter(k=>k.kind==='water'&&!k.riv);
  return t.standingWater.some(k=>Math.hypot(x-k.x,y-k.y)<k.r);
}
function dashFraction(actor,dx,dy){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8));
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    if(movementBlockedAt(G.l,actor.x+dx*t,actor.y+dy*t))return Math.max(0,(i-1)/steps);
  }
  return 1;
}
const allRocks=l=>G&&G.tmp&&G.tmp.length&&l===G.l?terrain(l).rocks.concat(G.tmp.filter(o=>o.t>=o.grow)):terrain(l).rocks;
const rockAt=(l,x,y,r=0)=>allRocks(l).find(o=>Math.hypot(o.x-x,o.y-y)<o.r+r);
const isBurnt=(l,f)=>((S.burnt||{})[l.id]||[]).includes(f.i);
const livingForests=l=>terrain(l).forests.filter(f=>!isBurnt(l,f));
const inForest=(l,o)=>!dryTrail(l,o)&&!o.fly&&!(o.d&&o.d.fly)&&!(o.c&&o.c.fly)&&livingForests(l).some(f=>insideGrove(f,o));
// un ennemi à l'orée (40 px du bord) garde toute sa vue et reste visible ; plus profond, il est masqué tant qu'il ne soupçonne rien
const forestMasked=e=>e.hp>0&&e.state==='idle'&&!(e.sus>0)&&!e.d.fly&&!e.d.boss&&livingForests(G.l).some(f=>insideGrove(f,e,6))&&dist(e,G.p)>150;
function pushOut(l,o,leap){const r=o.r||(o.c&&o.c.r)||12;if(o.fly||(o.d&&o.d.fly)||(o.c&&o.c.fly))return;for(const k of allRocks(l)){if(leap&&k.leap)continue;if(k.riv&&(o.hero||o.c||(o.d&&o.d.swim)))continue;const dx=o.x-k.x,dy=o.y-k.y,d=Math.hypot(dx,dy),m=k.r+r;if(d<m){if(d<0.01){o.x+=m;continue}o.x=k.x+dx/d*m;o.y=k.y+dy/d*m}}}
function nearRock(l,o,extra){return allRocks(l).some(k=>k.kind!=='water'&&Math.hypot(k.x-o.x,k.y-o.y)<k.r+(o.r||16)+extra)}
// ligne de vue : les obstacles solides la coupent (pas l'eau, pas la forêt)
function los(a,b){for(const k of allRocks(G.l)){if(k.kind==='water')continue;if(segDist(k,a.x,a.y,b.x,b.y)<k.r*0.8)return false}return true}

/* emplacements des ennemis d'une zone (toujours les mêmes) */
function zoneFoes(z){
  if(monsterLab && workshop.arena.zone===z.id){
    const {x,y}=workshop.arena;
    const hasFront=workshop.lineup.some(p=>!p.modules.includes('shieldCounter'));
    return workshop.lineup.map((p,idx)=>{
      const rear=hasFront&&p.modules.includes('shieldCounter')?100:0;
      return {t:p.base,profile:p,team:'atelier',idx,x:x+150+Math.floor(idx/3)*75+rear,y:y+[0,-65,65][idx%3],face:Math.PI};
    });
  }
  if(workshop&&!monsterLab&&z.id==='cour-brune')return [{t:workshop.config.enemy,x:830,y:670,face:Math.PI,idx:0}];
  if(z._foes)return z._foes;
  const rencontre=essai?.rencontre(z);if(rencontre)return z._foes=rencontre;
  const T=terrain(z),rnd=seeded(hashS(z.id)*13+5),out=[];
  const ents=passages(z).map(pa=>entryOf(z,pa));
  const ok=(x,y,r)=>!T.rocks.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+r+20)&&ents.every(e=>Math.hypot(e.x-x,e.y-y)>330)&&out.every(o=>Math.hypot(o.x-x,o.y-y)>150);
  let idx=0;
  for(const [t,originalCount] of (z.foes||[]).concat(z.witch&&S.witch==='hostile'?[['sorciere',1]]:[])){
    const unique=ET[t].boss||ET[t].elite||['roi','sorciere','katniss'].includes(t);
    const n=unique?originalCount:originalCount*2;
    let gx=null,gy=null;const at=(z.foeAt&&z.foeAt[t])||(t==='sorciere'&&z.witch);
    for(let i=0;i<n;i++){let x=0,y=0;
      if(at){x=at.x+(i?(rnd()-0.5)*150:0);y=at.y+(i?(rnd()-0.5)*150:0)}
      else if(ET[t].boss){x=800;y=430}
      else for(let k=0;k<200;k++){if(ET[t].pack&&gx!==null){x=gx+(rnd()-0.5)*160;y=gy+(rnd()-0.5)*160}else{x=180+rnd()*(WW-360);y=160+rnd()*(WH-320)}if(ok(x,y,ET[t].r))break}
      if(gx===null){gx=x;gy=y}
      const idl=ET[t].boss?'post':ET[t].pack||ET[t].erratic?'roam':rnd()<0.5?'patrol':'post';
      const pa=rnd()*6.283,pd=160+rnd()*160;
      out.push({idx:i<originalCount?idx++:10000+out.length,t,x,y,face:rnd()*6.283,idle:idl,px:Math.max(140,Math.min(WW-140,x+Math.cos(pa)*pd)),py:Math.max(140,Math.min(WH-140,y+Math.sin(pa)*pd))})}}
  const regular=out.filter(o=>!ET[o.t].boss&&!ET[o.t].elite&&!['roi','sorciere','katniss','capitaine'].includes(o.t));
  const removed=new Set();
  const count=Math.round(regular.length/5);
  for(let i=0;i<count;i++)removed.add(regular[Math.floor((i+0.5)*regular.length/count)].idx);
  return z._foes=out.filter(o=>!removed.has(o.idx));
}

/* =====================================================================
   ENNEMIS : peu nombreux, coriaces, et sans schéma évident
   - chacun choisit ses coups au hasard pondéré, en évitant de répéter le même ;
   - temps de préparation tirés au hasard, feintes, combos de longueur variable ;
   - visée sur ta position future avec une avance variable ;
   - certains attendent la fin de ton esquive avant de frapper ;
   - au plus deux ennemis ordinaires attaquent en même temps.
   ===================================================================== */
const ET={
 eteint:{n:'Éteint',spd:98,r:14,pref:[36,64],reach:88,vis:300,mv:{slash:3,combo:2,heavy:1.4,guard:1},desc:'Épée. Frappe vite ou fort, feinte, se met en garde.'},
 lancier:{n:'Lancier éteint',spd:92,r:14,pref:[110,170],reach:210,vis:320,mv:{thrust:3,lunge:2,sweep:1.6,hop:1},desc:'Lance. Garde ses distances, transperce, bondit.'},
 archere:{n:'Archère des brumes',spd:104,r:13,pref:[260,420],ranged:1,vis:380,mv:{shot:3,fan:1.4,snare:1,hop:1.4},desc:'Arc. Retient sa flèche plus ou moins longtemps avant de tirer.'},
 loup:{n:'Loup cendré',spd:175,r:13,pref:[30,70],pack:1,vis:200,heroOnly:1,mv:{bite:3,leap:1.6,howl:1},desc:'Chasse en meute : les autres te contournent.'},
 sorcier:{el:'feu',n:'Sorcier de cendre',spd:86,r:14,pref:[240,380],ranged:1,mag:1,vis:320,mv:{curve:2.4,mine:1.6,fan:1,blinkAway:2},desc:'Orbes qui tournent, mines qui attendent.'},
 brute:{el:'terre',n:'Brute',spd:68,r:24,pref:[40,90],vis:260,mv:{heavy:2,slam:1.6,throw:1.4,charge:1.2},desc:'Énorme. Charge, lance des rochers, fait trembler le sol.'},
 ombre:{n:'Ombre',spd:150,r:13,pref:[40,160],ghost:1,vis:300,mv:{blink:3,combo:2,smoke:1},desc:'Presque invisible. Réapparaît sur ton flanc.'},
 chauve:{n:'Chauve-souris',spd:190,r:11,fly:1,erratic:1,pref:[20,140],vis:220,fov:3.1,mv:{dive:3,bite:1},desc:'Vol erratique, plonge sur toi.'},
 golem:{el:'terre',n:'Golem de cristal',spd:58,r:22,pref:[60,260],vis:280,mv:{spikes:2.4,slam:1.4,heavy:1.2},desc:'Fait jaillir des pics de cristal qui te suivent.'},
 griffon:{el:'air',n:'Griffon des cimes',spd:150,r:20,fly:1,elite:1,pref:[60,220],vis:420,mv:{dive:2.4,gust:1.4,rake:1.6},desc:'Élite. Plonge, griffe, souffle des rafales.'},
 pillard:{n:'Pillard',spd:100,r:14,pref:[34,64],reach:84,vis:300,mv:{slash:3,combo:1.5,heavy:1},desc:'Hache et dague. Vise d\'abord les villageois.'},
 pillard_arc:{n:'Pillarde à l\'arc',spd:100,r:13,pref:[240,380],ranged:1,vis:360,mv:{shot:3,fan:1,hop:1.2},desc:'Tire sur les villageois de loin.'},
 brak:{n:'Brak, chef des pillards',spd:96,r:18,elite:1,pref:[40,80],reach:98,vis:340,mv:{heavy:2,combo:2,charge:1.2,slam:1},desc:'Grande épée. Charge et frappe le sol.'},
 vesna:{el:'glace',n:'Vesna, la Reine de Givre',spd:84,r:16,boss:1,mag:1,ranged:1,pref:[180,340],vis:440,mv:{icewall:2.2,frost:1.6,icicle:2,curve:1.2,blinkAway:1},desc:'Murs de glace, sol gelé qui ralentit.'},
 morwen:{el:'eau',n:'Morwen, la Veuve des Brumes',spd:90,r:16,boss:1,mag:1,ranged:1,pref:[200,360],vis:420,mv:{curve:2,mine:1.5,blinkAway:1.2,clones:1.2,mist:1,fog:1.2},desc:'Ses doubles n\'ont pas d\'ombre.'},
 clone:{el:'eau',n:'Double de brume',spd:90,r:16,mag:1,ranged:1,pref:[200,360],vis:420,noShadow:1,mv:{curve:1},desc:''},
 varek:{n:'Varek, la Lame Écarlate',spd:122,r:16,boss:1,pref:[50,200],reach:92,vis:420,mv:{dashchain:2.4,guard:1.2,throwBlade:1.4,combo:1.6,arena:1.4},desc:'Duelliste : enchaîne les ruées, pare et riposte.'},
 ignar:{el:'feu',n:'Ignar, le Forgeron de Cendre',spd:72,r:20,boss:1,pref:[50,170],reach:110,vis:420,mv:{heavy:2,slam:1.6,throw:1.4,fissure:1.8},desc:'Marteau, failles de lave, enclumes.'},
 orvain:{n:'Orvain, le Roi-Cendre',spd:94,r:18,boss:1,pref:[60,260],reach:100,vis:480,mv:{starfall:2,beam:1.4,combo:1.6,lunge:1.2,summon:0.8},desc:'Fait tomber les étoiles volées.'}
};
const MV={
 slash:{rng:[0,105],cd:[0.6,1.6],tell:[0.22,0.52],feint:0.2},
 bite:{rng:[0,74],cd:[0.5,1.3],tell:[0.14,0.36]},
 rake:{rng:[0,105],cd:[2,4],tell:[0.25,0.5]},
 combo:{rng:[0,100],cd:[2.5,4.5],tell:[0.25,0.45]},
 heavy:{rng:[0,130],cd:[3,6],tell:[0.55,1.05],feint:0.3},
 guard:{rng:[0,150],cd:[4,8],tell:[0.05,0.1]},
 thrust:{rng:[60,220],cd:[0.8,2],tell:[0.25,0.6],feint:0.15},
 lunge:{rng:[110,320],cd:[2.5,5],tell:[0.35,0.8]},
 leap:{rng:[100,300],cd:[2.8,5.5],tell:[0.5,0.85]},
 dive:{rng:[40,330],cd:[1.5,3.5],tell:[0.25,0.55]},
 sweep:{rng:[0,112],cd:[2.5,4.5],tell:[0.3,0.55]},
 hop:{rng:[0,130],cd:[2,4],tell:[0.05,0.12]},
 shot:{rng:[120,640],cd:[0.4,1.2],tell:[0.35,1.4]},
 fan:{rng:[100,540],cd:[3,6],tell:[0.4,0.8]},
 snare:{rng:[100,540],cd:[6,10],tell:[0.5,0.9]},
 howl:{rng:[0,520],cd:[7,12],tell:[0.45,0.7]},
 curve:{rng:[100,580],cd:[1.2,2.6],tell:[0.3,0.7]},
 mine:{rng:[80,540],cd:[5,8],tell:[0.5,0.8]},
 blinkAway:{rng:[0,150],cd:[3,6],tell:[0.15,0.3]},
 slam:{rng:[0,160],cd:[4,7],tell:[0.6,1.1]},
 throw:{rng:[180,660],cd:[3.5,6],tell:[0.5,0.9]},
 charge:{rng:[180,620],cd:[5,8],tell:[0.6,0.95]},
 blink:{rng:[60,540],cd:[2.5,5],tell:[0.35,0.6]},
 smoke:{rng:[0,95],cd:[5,8],tell:[0.1,0.2]},
 spikes:{rng:[80,540],cd:[3,5.5],tell:[0.4,0.7]},
 gust:{rng:[0,270],cd:[5,8],tell:[0.5,0.8]},
 dashchain:{rng:[80,440],cd:[4,6.5],tell:[0.3,0.6]},
 throwBlade:{rng:[150,540],cd:[5,8],tell:[0.4,0.7]},
 fissure:{rng:[0,640],cd:[5,8],tell:[0.6,0.9]},
 starfall:{rng:[0,900],cd:[6,9],tell:[0.6,0.9]},
 beam:{rng:[0,720],cd:[9,13],tell:[0.8,1.1]},
 summon:{rng:[0,900],cd:[16,22],tell:[0.9,1.2],cond:()=>G.E.filter(o=>o.summoned&&o.hp>0).length<2},
 clones:{rng:[0,900],cd:[12,16],tell:[0.8,1],cond:()=>!G.E.some(o=>o.t==='clone'&&o.hp>0)},
 mist:{rng:[0,720],cd:[8,12],tell:[0.5,0.8]},
 arena:{rng:[0,640],cd:[24,30],tell:[0.6,0.9],cond:()=>!G.tmp.some(o=>o.kind==='arena')},
 icewall:{rng:[0,720],cd:[6,9],tell:[0.5,0.8]},
 frost:{rng:[0,720],cd:[9,13],tell:[0.5,0.8]},
 icicle:{rng:[80,560],cd:[3,5],tell:[0.4,0.7]},
 fog:{rng:[0,900],cd:[18,24],tell:[0.6,0.9],cond:()=>!(G.fogT>0)}
};
const rr=([a,b])=>a+Math.random()*(b-a);
const ri=n=>Math.floor(Math.random()*n);
// ennemis ordinaires : plus faibles au départ, puis +12 % de PV et +7 % de dégâts par niveau de zone ; boss allégés
const tierK=z=>{
  const L=encounterTier(z)-1;
  return {hp:TUNING.enemy_hp_base*(1+TUNING.enemy_hp_per_tier*L),dmg:TUNING.enemy_damage_base*(1+TUNING.enemy_damage_per_tier*L)};
};
const BOSSK={hp:TUNING.boss_hp,dmg:TUNING.boss_damage};

function spawnE(t,x,y,o={}){
  const base=ET[t],k=t==='clone'?{hp:1,dmg:1}:base.boss?BOSSK:tierK(G.l);
  const d={...base,hp:base.hp*k.hp*G.hk,dmg:base.dmg*k.dmg};
  if(workshop&&!monsterLab&&G.zid==='cour-brune'&&t===workshop.config.enemy&&o.idx===0){
    const {enemyHp,enemyDamage,enemyXp}=workshop.config;
    Object.assign(d,{hp:enemyHp,dmg:enemyDamage,xp:enemyXp});
  }
  const profile=o.profile?structuredClone(o.profile):null;
  if(profile)Object.assign(d,{r:base.r*profile.size/100,reach:profile.reach,hp:profile.hp,dmg:profile.damage,xp:profile.xp,spd:profile.speed,
    el:profile.element,fly:profile.fly,armor:profile.armor/100,det:profile.detection,swim:profile.swim,pack:profile.modules.includes('pack'),mv:Object.fromEntries(profile.moves.map(m=>[m,base.mv[m]||1]))});
  const e={t,d,x,y,hx:x,hy:y,hp:d.hp,hpMax:d.hp,r:d.r,cd:{},slow:{v:0,t:0},stun:0,freeze:0,root:0,blind:0,dot:[],shield:0,
    face:o.face||0,homeFace:o.face||0,lookTo:o.face||0,lookT:Math.random()*2,idle:o.idle||'post',px:o.px||x,py:o.py||y,leg:0,
    state:'idle',sus:0,act:null,foot:'hold',footT:0,sd:Math.random()<0.5?1:-1,think:Math.random()*0.5,idx:o.idx};
  e.behaviors=profile?.modules||referenceProfiles[t]?.modules;
  if(e.behaviors?.includes('shieldCounter'))e.bulwark={chip:TUNING.bulwark_chip,brace:TUNING.bulwark_brace,pending:false};
  if(e.behaviors?.includes('feint'))e.feintCooldown=TUNING.feint_cooldown;
  if(profile){
    e.profile=profile;e.inspectAttacks=!!(monsterLab&&workshop.config.debug);e.attackRules=profile.rules;
    e.team=o.team;e.stages=profile.stages.slice();
    e.idle=profile.routine||e.idle;
    if(e.idle==='patrol'&&o.px===undefined){e.px=Math.min(WW-e.r,x+100);e.py=y}
    if(profile.phaseAt)e.stages.unshift({trigger:'health',value:profile.phaseAt,moves:profile.phaseMoves});
  }
  const roll=seeded(hashS(G.l.id+':'+t+':'+(o.idx??Math.round(x)))) ;
  e.personality=['prudent','audacieux','protecteur'][Math.floor(roll()*3)];
  if(profile)e.personality=e.behaviors.includes('protector')?'protecteur':e.behaviors.includes('caution')?'prudent':'neutre';
  e.cunning=0.65+roll()*0.7;e.leader=!profile&&!!o.leader;
  e.sleeping=!d.boss&&!e.leader&&roll()<0.18;
  e.ambush=(!profile||e.behaviors.includes('ambush'))&&!e.sleeping&&!d.boss&&inForest(G.l,e)&&roll()<0.65;
  if(e.leader){e.hp=e.hpMax=d.hp=Math.round(d.hp*1.2);d.dmg*=1.12}
  if(profile&&e.behaviors.includes('ambush')&&inForest(G.l,e)){e.sleeping=false;e.ambush=true}
  for(const m in d.mv)e.cd[m]=0.6+Math.random()*2.4;
  G.E.push(e);return e}

/* --- perception : trois rayons qu'on ne montre pas au joueur ---
   det : te repère si tu marches normalement ; sneak : te repère même en discrétion (Maj) ;
   tru : tout près, te repère même invisible. Alerté (un compagnon tué sans qu'il te voie) : rayons ×1,4. */
const DET={eteint:[260,105,45],lancier:[280,110,45],archere:[340,130,50],loup:[320,150,60],sorcier:[300,115,45],brute:[220,90,45],ombre:[300,140,60],chauve:[260,170,60],golem:[240,90,40],griffon:[380,150,60],
 pillard:[280,110,45],pillard_arc:[330,125,50],brak:[320,130,55],clone:[400,180,70],morwen:[420,200,75],varek:[420,200,75],ignar:[400,180,75],vesna:[420,200,75],orvain:[440,210,80]};
for(const t in DET){const [a,b,c]=DET[t];Object.assign(ET[t],{det:Math.round(a*0.72),sneak:Math.round(b*0.8),tru:Math.round(c*0.85)})}
// nouveaux ennemis de la carte 5 x 7 : déclinés des types existants, à retravailler
for(const [name,base,ov] of [
 ['orc_arc','archere',{n:'Archer orc'}],
 ['orc_lame','lancier',{n:'Combattant orc'}],
 ['orc_garde','brute',{n:'Garde orc',r:26}],
 ['orc_chaman','sorcier',{n:'Chaman du clan des Pins',r:21}],
 ['chien','loup',{n:'Chien errant',spd:165,desc:'Chasse en meute depuis le bois.'}],
 ['crapaud','loup',{heroOnly:0,n:'Crapaud géant',spd:125,r:15,pack:0,pref:[30,110],mv:{lunge:3,bite:2,hop:1.4},desc:'Bondit sur toi et s\'accroche.'}],
 ['ver','brute',{n:'Ver de terre géant',spd:105,r:22,ghost:1,elite:1,pref:[40,200],mv:{blink:3,slam:1.6,heavy:1.4,charge:1},desc:'Te suit sous terre et ressort pour mordre.'}],
 ['noye','eteint',{n:'Noyé',spd:78,desc:'Jaillit de la vase et s\'agrippe.'}],
 ['libellule','chauve',{n:'Libellule faucheuse',spd:205,desc:'Pique en rase-mottes au-dessus de l\'eau.'}],
 ['anguille','archere',{n:'Anguille à lanterne',desc:'Décharge près du pont.'}],
 ['sanglier','brute',{n:'Sanglier cuirassé',spd:92,r:18,pref:[40,200],mv:{charge:3,heavy:1.4,slash:1},desc:'Charge en ligne droite.'}],
 ['scorpion','lancier',{n:'Scorpion géant',desc:'Pince et dard.'}],
 ['momie','brute',{n:'Momie',spd:60,r:17,mv:{heavy:2,slash:2,slam:1},desc:'Bandelettes, lenteur, coups lourds.'}],
 ['guerrier','eteint',{n:'Guerrier du désert',spd:110,desc:'Cimeterre, vif.'}],
 ['esprit','ombre',{n:'Esprit du désert',desc:'Se dissipe puis revient dans ton dos.'}],
 ['pirate','pillard',{n:'Pirate',desc:'Sabre et crochet.'}],
 ['pirate_arc','pillard_arc',{n:'Pirate à l\'arbalète',desc:'Tire depuis les caisses.'}],
 ['capitaine','brak',{n:'Capitaine pirate',desc:'Grand sabre, mauvais caractère.'}],
 ['loup_neige','loup',{n:'Loup des neiges',spd:180,desc:'Meute blanche, presque invisible.'}],
 ['ours','brute',{n:'Ours',spd:105,r:19,swim:1,pref:[40,90],mv:{slash:2,heavy:1.6,charge:1.4},desc:'Rôde près de l\'eau, nage, griffe et charge.'}],
 ['yeti','brute',{n:'Yéti',desc:'Énorme, cogne fort.'}],
 ['garde','eteint',{n:'Garde du roi',desc:'Armure rouge, discipliné.'}],
 ['garde_lance','lancier',{n:'Hallebardier du roi',desc:'Hallebarde du roi.'}],
 ['garde_arc','archere',{n:'Archer du roi',desc:'Tire depuis les remparts.'}],
 ['sorciere','morwen',{n:'La sorcière du marais',spd:1,r:18,pref:[300,520],mv:{curve:2.4,mine:1.2,fan:1.6,throw:1.4},desc:'Immobile, mais ses projectiles et ses bouteilles ne ratent pas.'}],
 ['titan','golem',{n:'Gardien du Mont Solitaire',boss:1,mv:{spikes:2,slam:1.8,heavy:1.6,throw:1.2},desc:'Seul depuis des siècles.'}],
 ['maitre','varek',{n:'Gorvan, maître d\'armes du roi',desc:'Le plus redoutable duelliste du roi.'}],
 ['roi','orvain',{n:'Le roi',spd:135,r:16,boss:0,pref:[380,540],ranged:1,mag:0,mv:{},desc:'Terrifiant en paroles, lâche dans les faits : il fuit.'}],
 ['katniss','archere',{n:'Katniss',spd:125,elite:1,mv:{shot:3,fan:2,snare:1.2,hop:1.4},pref:[260,430],desc:'Archère extrêmement puissante.'}],
 ['abime','orvain',{n:'Le Dévoreur',mv:{starfall:2,beam:1.6,combo:1.6,lunge:1.2,slam:1.6,fissure:1.4,summon:0.8},desc:'Le boss le plus dur du jeu.'}]
])ET[name]={...ET[base],...ov};
Object.assign(MV,MonsterAI.attacks);
for(const [type,profile] of Object.entries(MonsterAI.profiles)){
  ET[type].mv={...ET[type].mv,...profile.extraMoves};
}
for(const [id,stats] of Object.entries(BALANCE.enemies))Object.assign(ET[id],stats);
const monsterLab = window.aldoriaSettings.monsterWorkshop;
const referenceProfiles=MonsterAI.profiles;
function perceiveCombat(kind,direction,target=G.p){
  if(target.buffs.invis || target.buffs.shadow)return;
  for(const actor of G.E){
    if(!actor.behaviors || actor.hp<=0 || actor.state!=='hunt' || actor.blind>0 || actor.sleeping)continue;
    if(!sees(actor,target)||!los(actor,target))continue;
    if(kind==='retreat' && Math.cos(direction-Math.atan2(target.y-actor.y,target.x-actor.x))<0.65)continue;
    MonsterAI.observe(actor,kind,G.t,target);
  }
}
const duelProfile=monsterLab&&new URL(document.baseURI).searchParams.get('profil');
const swordDuel=['bastion','lancier'].includes(duelProfile);
const monsterRoster=monsterLab?[MonsterEditor.create(swordDuel?duelProfile:'loup',ET)]:[];
const workshop = window.aldoriaSettings.workshop ? {
  arena:MonsterAI.arenas.court,lineup:[],
  classes: {
    R: {name:'Archer', entry:'R1', weapon:'R'},
    C: {name:'Combattant', entry:'C1', weapon:'C'},
    M: {name:'Magicien', entry:'M1', weapon:'S'}
  },
  config: {
    enemy:'brute', role:swordDuel?'C':'R', level:10, heroHp:TUNING.hero_hp, enemyHp:ET.brute.hp,
    enemyDamage:ET.brute.dmg, enemyXp:ET.brute.xp, enemyStars:1, spellPower:1
  },
  loadouts: {R:['R2'], C:['C2'], M:['FE2']},
  results: []
} : null;

function detK(e){return(e.alert?1.4:1)*(e.state==='search'?1.2:1)*(has('V1')?0.85:1)}
function fieldNotes(type){
  S.fieldGuide??={};
  return S.fieldGuide[type]??={kills:0,habitats:[],weaknesses:[],moves:[]};
}
const factions={
  loup:'meute',loup_neige:'meute du givre',garde:'couronne',garde_lance:'couronne',garde_arc:'couronne',maitre:'couronne',roi:'couronne',
  pirate:'équipage',pirate_arc:'équipage',capitaine:'équipage',pillard:'pillards',pillard_arc:'pillards',brak:'pillards'
};
function allies(a,b){if(a.team||b.team)return !!a.team&&a.team===b.team;return (factions[a.t]||a.t)===(factions[b.t]||b.t)}
function emitNoise(x,y,radius){
  G.noise={x,y,radius,until:G.t+0.7,zone:G.zid};
}
function investigate(e,point){
  if(e.state==='hunt'||e.state==='raid'||e.dummy)return;
  e.sleeping=false;e.ambush=false;e.state='search';e.last={x:point.x,y:point.y};e.searchT=4;
  e.lookTo=Math.atan2(point.y-e.y,point.x-e.x);
}
function acceptsRally(e){
  return !e.d.boss&&!e.behaviors?.includes('solitary')&&!e.behaviors?.includes('passive');
}
function nearestReinforcement(caller){
  let nearest=null,range=TUNING.rally_radius;
  for(const ally of G.E){
    if(ally===caller||ally.hp<=0||ally.dummy||!allies(caller,ally)||!acceptsRally(ally))continue;
    if(!['idle','sus','search'].includes(ally.state)||ally.ralliedUntil>G.t)continue;
    if(ally.behaviors?.includes('territory')&&dist(caller,{x:ally.hx,y:ally.hy})>330)continue;
    const distance=dist(caller,ally);
    if(distance<=range){nearest=ally;range=distance}
  }
  return nearest;
}
function answerRally(caller){
  const ally=nearestReinforcement(caller);
  if(!ally)return;
  investigate(ally,caller);
  ally.searchLook=0;
  ally.searchT+=dist(ally,caller)/Math.max(1,ally.d.spd*.6);
  ally.ralliedUntil=G.t+ally.searchT;
  fx('ring',caller.x,caller.y,85,signals.rally);
  fx('txt',ally.x,ally.y-ally.r-18,'En renfort',signals.rally,1);
  playCue('rally');
  if(monsterLab){
    caller.lastTactic='Renfort appelé · '+(ally.profile?.name||ally.d.n);
    ally.lastTactic='Rejoint '+(caller.profile?.name||caller.d.n);
  }
}
function hearNearby(e){
  const sound=G.noise;
  if(sound&&sound!==e.heard&&sound.zone===G.zid&&sound.until>G.t&&dist(e,sound)<sound.radius*e.cunning){
    e.heard=sound;investigate(e,sound);return;
  }
  if(e.state!=='search'&&!G.p.sneak&&!G.p.buffs.invis&&!G.p.buffs.shadow&&Math.hypot(G.pvx||0,G.pvy||0)>50&&dist(e,G.p)<105*e.cunning&&
     (!e.last||dist(e.last,G.p)>35))investigate(e,G.p);
}
function sees(e,p=G.p){
  if(G.totalFog>0)return 0;
  const D=e.d,d=dist(e,p),k=detK(e);
  if(cantSwim(e)&&riverBetween(e,p)&&!bridgeNear(e,320))return 0;
  if(e.sleeping){if(d>50)return 0;e.sleeping=false}
  if(e.ambush&&d>145)return 0;
  if(d<(D.tru||45)*k)return 2;
  if(p.buffs?.shadow||p.buffs?.invis)return 0;
  let R=(p.sneak?(D.sneak||100):(D.det||280))*k;if(p.inForest||p===G.illusion&&inForest(G.l,p))R*=0.55;
  if(e.state==='search'&&Math.abs(angD(Math.atan2(p.y-e.y,p.x-e.x),e.face))>1.35)return 0;
  if(d>R)return 0;if(!D.fly&&!los(e,p))return 0;return d<R*0.5?2:1}
const STRONG={feu:['plante','air'],eau:['feu','terre'],foudre:['eau','terre'],glace:['feu'],terre:['feu','air'],air:['eau']};
function elMult(el,e){const t=e.d.el;if(!el||!t)return 1;if(el===t)return 0.5;if((STRONG[el]||[]).includes(t))return 1.5;if((STRONG[t]||[]).includes(el))return 0.6;return 1}
const ENEMY_BLINKS=new Set(['blink','blinkAway','smoke','clones']);
const DASHY=new Set(['lunge','leap','dive','charge','dashchain','hop']);
function aggro(e,silent){
  e.sleeping=false;e.ambush=false;
  if(e.state==='hunt')return;const target=enemyTarget(e);e.lastSeen=sees(e,target)?{x:target.x,y:target.y}:{x:e.x,y:e.y};e.lostSight=0;e.state='hunt';e.sus=0;e.act=null;e.think=0.2+Math.random()*0.4;e.rt=0;
  if(settings.dialogues&&e.t==='maitre')gorvanAllies(e);
  if(e.d.boss&&BOSSTALK[e.t]&&!S.talked[e.t]){S.talked[e.t]=1;talk(BOSSTALK[e.t].intro,()=>{if(e.t==='varek'&&e.hp>0)startAct(e,'arena',0.25)})}
  if(!silent)fx('txt',e.x,e.y-e.r-16,'!',signals.alert,0.9);
  for(const o of G.E){if(o===e||o.hp<=0||o.state==='hunt')continue;const dd=dist(o,e);
    if(o.state==='raid')continue;
    if(!e.behaviors?.includes('solitary')&&!o.behaviors?.includes('solitary')&&allies(e,o)&&dd<(e.d.pack?520:e.leader?490:280))investigate(o,e);
  }
}
function lose(e){
  if(e.bulwark)e.bulwark.pending=false;
  e.state='search';e.act=null;e.guard=0;e.sus=0;e.lostSight=0;
  e.last=e.lastSeen||{x:e.x,y:e.y};e.searchT=(e.behaviors?.includes('tenacious')?8:5)+Math.min(6,dist(e,e.last)/Math.max(1,e.d.spd*0.6));
  e.searchLook=0;
}
function enemyTarget(e){return G.illusion&&sees(e,G.illusion)?G.illusion:G.p}
function dispelIllusion(){
  const clone=G.illusion;
  if(!clone)return;
  fx('ring',clone.x,clone.y,38,signals.illusionFade);
  G.illusion=null;
}

/* --- états hors combat : poste, ronde, errance --- */
function turnTo(e,a,rate,dt){const d=angD(a,e.face);e.face+=Math.max(-rate*dt,Math.min(rate*dt,d))}
function idleMove(e,dt){
  if(e.sleeping||e.ambush)return;
  const D={...e.d,spd:e.d.spd*(inMarsh(G.l,e)?0.4:1)*(inForest(G.l,e)?0.8:1)};e.lookT-=dt;
  if(e.state==='search'){const tx=e.last.x,ty=e.last.y,d=Math.hypot(tx-e.x,ty-e.y);e.searchT-=dt;
    if(d>30){const a=Math.atan2(ty-e.y,tx-e.x);turnTo(e,a,4,dt);enemyWalk(G.l,e,{x:tx,y:ty},D.spd*(e.ralliedUntil>G.t?1:.6)*dt)}
    else{e.searchLook=(e.searchLook||0)+dt;e.face+=dt*3.2;if(e.searchLook>=2)e.searchT=0;}
    if(e.searchT<=0){e.state='idle';e.last=null}return}
  if(e.state==='sus'){turnTo(e,e.lookTo,3.2,dt);return}
  if(e.idle==='post'){if(e.lookT<=0){e.lookT=1.2+Math.random()*2.8;e.lookTo=e.homeFace+(Math.random()-0.5)*2.6;if(Math.random()<0.18)e.lookTo=e.homeFace+Math.PI}
    const d=Math.hypot(e.hx-e.x,e.hy-e.y);if(d>20){const a=Math.atan2(e.hy-e.y,e.hx-e.x);turnTo(e,a,3,dt);enemyWalk(G.l,e,{x:e.hx,y:e.hy},D.spd*0.45*dt)}else turnTo(e,e.lookTo,1.4,dt);return}
  // ronde ou errance
  if(!e.goal||e.lookT<=0&&!e.goalMove){if(e.idle==='patrol'){e.leg^=1;e.goal=e.leg?{x:e.px,y:e.py}:{x:e.hx,y:e.hy}}else{const a=Math.random()*6.283,r=40+Math.random()*170;e.goal={x:e.hx+Math.cos(a)*r,y:e.hy+Math.sin(a)*r}}e.goalMove=1}
  const d=Math.hypot(e.goal.x-e.x,e.goal.y-e.y);
  if(e.goalMove&&d>18){const a=Math.atan2(e.goal.y-e.y,e.goal.x-e.x);turnTo(e,a,3,dt);if(Math.abs(angD(a,e.face))<0.6)enemyWalk(G.l,e,e.goal,D.spd*(D.erratic?0.7:0.42)*dt)}
  else if(e.goalMove){e.goalMove=0;e.lookT=0.8+Math.random()*2.4;e.lookTo=e.face+(Math.random()-0.5)*2.2}
  else turnTo(e,e.lookTo,1.3,dt)}

/* --- en chasse : jeu de jambes et choix des coups --- */
const attackers=()=>G.E.filter(o=>o.hp>0&&!o.d.boss&&o.act&&(o.act.ph==='tell'||o.act.ph==='go')&&!['guard','hop','rally'].includes(o.act.m)).length;
function pickFoot(e,d){
  const D=e.d,[lo,hi]=D.pref,ranged=D.ranged;let w;
  if(D.erratic)w={erratic:1};
  else if(d>hi)w={in:ranged?2:6,flank:ranged?1:2,strafe:1};
  else if(d<lo)w=ranged?{out:5,strafe:2}:{strafe:2,hold:1,out:1};
  else w=ranged?{strafe:4,hold:2,out:1}:{strafe:4,hold:1.5,in:2,flank:D.pack?4:1.5};
  if(ranged&&!los(e,enemyTarget(e)))w={in:3,flank:3};
  let s=0;for(const k in w)s+=w[k];let x=Math.random()*s;for(const k in w){x-=w[k];if(x<=0){e.foot=k;break}}
  e.footT=0.45+Math.random()*1.2;if(Math.random()<0.4)e.sd=-e.sd;
  if(e.foot==='erratic'){const a=Math.random()*6.283;e.ev={x:Math.cos(a),y:Math.sin(a)}}}
function formationTarget(e,p){
  if(e.behaviors?.includes('follow')||e.behaviors?.includes('support')){
    const lead=G.E.find(o=>o.hp>0&&o.state==='hunt'&&allies(e,o)&&!o.behaviors?.includes('support'));
    if(lead&&lead!==e&&dist(e,lead)<380){
      const angle=Math.atan2(lead.y-p.y,lead.x-p.x);
      const offset=e.behaviors.includes('support')?145:55;
      return {x:lead.x+Math.cos(angle)*offset,y:lead.y+Math.sin(angle)*offset+e.sd*35};
    }
  }
  if(['garde','garde_lance','garde_arc'].includes(e.t)){
    if(!e.post){
      const entry=passages(G.l).filter(pa=>pa.open).map(pa=>entryOf(G.l,pa)).sort((a,b)=>dist(e,a)-dist(e,b))[0];
      e.post=entry?{x:(e.hx+entry.x)/2,y:(e.hy+entry.y)/2}:{x:e.hx,y:e.hy};
    }
    const dx=p.x-e.post.x,dy=p.y-e.post.y,length=Math.hypot(dx,dy)||1;
    const reach=e.t==='garde_arc'?-100:Math.min(length,e.t==='garde_lance'?95:140);
    return {x:e.post.x+dx/length*reach,y:e.post.y+dy/length*reach};
  }
  if(e.t==='pirate'||e.t==='pirate_arc'){
    const ranged=e.t==='pirate_arc';
    const angle=Math.atan2(e.y-p.y,e.x-p.x);
    if(e.surroundAngle==null){
      const slots=G.E.filter(o=>o!==e&&o.t===e.t&&o.hp>0&&o.state==='hunt'&&o.surroundAngle!=null)
        .map(o=>o.surroundAngle).sort((a,b)=>a-b);
      let bestGap=0;
      e.surroundAngle=angle;
      for(let i=0;i<slots.length;i++){
        const next=i+1<slots.length?slots[i+1]:slots[0]+2*Math.PI;
        const gap=next-slots[i];
        if(gap>bestGap){bestGap=gap;e.surroundAngle=slots[i]+gap/2}
      }
      e.surroundAngle=Math.atan2(Math.sin(e.surroundAngle),Math.cos(e.surroundAngle));
    }
    const delta=e.surroundAngle-angle;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    const radius=ranged?205:Math.abs(turn)>0.48?84:42;
    const waypoint=angle+Math.max(-0.65,Math.min(0.65,turn));
    return {x:p.x+Math.cos(waypoint)*radius,y:p.y+Math.sin(waypoint)*radius,
      placing:Math.abs(turn)>0.45||dist(e,p)>radius+30};
  }
  return null;
}
function footwork(e,dt){
  const p=enemyTarget(e),D=e.d,d=dist(e,p)||1;e.footT-=dt;if(e.footT<=0){
    pickFoot(e,d);
    if(e.behaviors && !e.lostSight){
      const pack=e.behaviors.includes('pack')?G.E.filter(o=>o.hp>0&&o.state==='hunt'&&o.behaviors?.includes('pack')&&allies(o,e)&&dist(o,e)<360):[];
      const rank=pack.indexOf(e),habit=MonsterAI.habit(e,G.t,p);
      MonsterAI.takeCover(e,G.t,habit);
      if(e.behaviors.includes('versatile')){
        if(habit==='shot')e.weaponMode='melee';
        else if(habit==='melee')e.weaponMode='ranged';
        else e.weaponMode=d<100?'melee':'ranged';
      }
      const choices=MonsterAI.decide(e,{opening:p.stun>0,committed:MonsterAI.committedOpening(e,G.t,p),recentlyHit:G.t-e.impact?.time<1.5,
        blocked:e.behaviors.includes('tactical')&&!los(e,p),surprise:e.behaviors.includes('unpredictable')&&Math.random()<.4,distance:d,near:D.pref[0],far:D.pref[1],habit,packIndex:rank,packSize:pack.length});
      e.foot=choices[0].action;
      if(rank>0)e.sd=rank%2?1:-1;
      if(monsterLab)e.role=rank>0?'Flanc':pack.length>1?'Front':D.ranged?'Soutien':'Libre';
      if(monsterLab){e.choices=choices;e.habit=habit}
    }
  }
  const ux=(p.x-e.x)/d,uy=(p.y-e.y)/d,want=(D.pref[0]+D.pref[1])/2;let vx=0,vy=0,k=1;
  switch(e.foot){
    case 'in':vx=ux;vy=uy;break;
    case 'out':vx=-ux;vy=-uy;k=0.8;break;
    case 'strafe':{vx=-uy*e.sd;vy=ux*e.sd;const q=(d-want)/Math.max(want,60);vx+=ux*q*0.8;vy+=uy*q*0.8;k=0.72;break}
    case 'flank':{const fa=p.face+Math.PI+e.sd*0.9,tx=p.x+Math.cos(fa)*Math.max(40,want),ty=p.y+Math.sin(fa)*Math.max(40,want);vx=tx-e.x;vy=ty-e.y;k=1.05;break}
    case 'erratic':{vx=e.ev.x+ux*0.9;vy=e.ev.y+uy*0.9;if(d<D.pref[0]){vx-=ux*1.6;vy-=uy*1.6}break}
    default:k=0}
  const formation=formationTarget(e,p);
  const threat=G.fires.find(f=>dist(f,e)<f.r+100);
  const wounded=e.hp<e.hpMax*0.35;
  const friend=e.personality==='protecteur'&&G.E.find(o=>o!==e&&allies(o,e)&&o.hp>0&&o.hp<o.hpMax*0.4&&dist(o,e)<240);
  let priorityReason='';
  if(!D.boss&&threat&&D.el!=='feu'){priorityReason='Éviter le feu';vx=e.x-threat.x;vy=e.y-threat.y;k=1.25}
  else if(friend){priorityReason='Protéger un allié';vx=(friend.x+p.x)/2-e.x;vy=(friend.y+p.y)/2-e.y;k=1}
  else if(!D.boss&&wounded&&e.personality==='prudent'){priorityReason='Repli de prudence';vx=-ux;vy=-uy;k=0.8}
  else if(formation){priorityReason='Tenir la formation';vx=formation.x-e.x;vy=formation.y-e.y;k=Math.hypot(vx,vy)>12?0.95:0}
  else if(e.behaviors?G.t<e.coverUntil:(e.rangedHits||0)>=2&&e.cunning>0.95){
    const cover=terrain(G.l).rocks.find(r=>r.kind!=='water'&&dist(r,e)<190);
    if(cover){priorityReason='Prendre couvert';const away=Math.atan2(cover.y-p.y,cover.x-p.x);
      vx=cover.x+Math.cos(away)*(cover.r+e.r+5)-e.x;vy=cover.y+Math.sin(away)*(cover.r+e.r+5)-e.y;k=1}
    else{vx=-uy*e.sd+ux*0.5;vy=ux*e.sd+uy*0.5;k=1}
  }
  const bridge=cantSwim(e)&&riverBetween(e,p)&&bridgeNear(e,320);
  if(bridge){priorityReason='Traverser au pont';vx=bridge.x-e.x;vy=bridge.y-e.y;k=1}
  if(!bridge&&e.behaviors?.includes('avoidMud')&&inMarsh(G.l,e)){
    const ground=terrain(G.l).marsh.find(m=>dist(e,m)<m.r);
    if(ground){priorityReason='Rejoindre le bord du marais';vx=e.x-ground.x;vy=e.y-ground.y;k=1}
  }
  const L=Math.hypot(vx,vy);
  const sp=(wounded?0.82:1)*(e.personality==='audacieux'?1.12:1)*e.d.spd*(e.slow.t>0?1-e.slow.v:1)*(G.global.slowT>0?1-G.global.slow:1)*(G.l.cold?0.8:1)*(inForest(G.l,e)?0.8:1)*(inMarsh(G.l,e)?0.4:inSand(G.l,e)?0.75:1);
  if(e.root<=0){
    const pursuing=!priorityReason&&d>D.pref[1]&&!e.d.fly&&!los(e,p);
    if(monsterLab)e.tacticalReason=priorityReason||(pursuing?'Chercher un passage':e.choices?.[0]?.reason);
    if(pursuing||(e.foot==='in'&&vx===ux&&vy===uy))enemyWalk(G.l,e,p,sp*dt);
    else if(L>0.01&&k>0){
      const reach=L>2?L:Math.min(d,110);
      enemyWalk(G.l,e,{x:e.x+vx/L*reach,y:e.y+vy/L*reach},sp*k*dt);
    }
  }
  turnTo(e,Math.atan2(uy,ux),6,dt);return formation?.placing}
function moveRejection(e,m,p,d,feint){
  const M=MV[m],rule=e.attackRules?.[m],mode=e.weaponMode;
  if(!M)return 'Capacité absente';
  if((!feint||e.attackRules)&&e.cd[m]>0)return 'En recharge';
  if(d<M.rng[0]||d>M.rng[1]*(rule?.reach??1)+e.r)return 'Hors de portée';
  if(M.lockAim&&Math.abs(angD(Math.atan2(p.y-e.y,p.x-e.x),e.face))>.8)return 'Cible sur le flanc';
  if(M.cond&&!M.cond(e))return 'Condition de combat';
  if(m==='howl'&&!G.E.some(o=>o!==e&&allies(e,o)&&o.d.pack&&o.state==='hunt'&&o.hp>0&&dist(o,e)<520))return 'Aucun allié de meute';
  if(DASHY.has(m)&&inForest(G.l,e))return 'Broussailles';
  if((DASHY.has(m)||ENEMY_BLINKS.has(m))&&movementBlockedAt(G.l,e.x,e.y))return 'Appuis impossibles';
  const shot=M.shape==='arrow'||['shot','fan','snare','curve','throw'].includes(m);
  if((shot||M.shape==='line')&&!los(e,p))return 'Ligne de tir bloquée';
  if(mode==='melee'&&shot||mode==='ranged'&&['slash','combo','bite','rake','heavy','shove','thrust','doubleThrust'].includes(m))return 'Autre arme équipée';
  const equipped=mode||(e.d.ranged?'ranged':'melee');
  if(rule?.when==='wounded'&&e.hp>=e.hpMax*.5)return 'Réservée aux blessures';
  if(rule?.when==='opening'&&!(p.stun>0)&&!MonsterAI.committedOpening(e,G.t,p))return 'Attend une ouverture';
  if(['ranged','melee'].includes(rule?.when)&&rule.when!==equipped)return 'Arme requise';
  return '';
}
function pickMove(e,feint){
  const p=enemyTarget(e),d=dist(e,p),D=e.d;let tot=0;const c=[];
  if(e.inspectAttacks)e.considered=[];
  for(const m in D.mv){
    const M=MV[m],rule=e.attackRules?.[m],reason=moveRejection(e,m,p,d,feint);
    if(e.inspectAttacks)e.considered.push({move:m,reason});
    if(reason)continue;
    let w=D.mv[m]*(rule?.weight||1);
    if(e.biasGuard&&m==='guard'||e.biasFast&&M.tell[0]<.4)w*=3;if(m===e.lastM)w*=0.3;else if(m===e.lastM2)w*=0.7;
    if(p.rollT>-0.8&&(m==='shot'||m==='heavy'||m==='mine'||m==='throw'))w*=1.6;
    if(m==='guard'&&p.swingT>0&&d<120)w*=2.5;
    if(m==='hop'&&d<70)w*=2;
    c.push([m,w]);tot+=w}
  if(!feint){const pass=D.boss?0.6:1.2;c.push([null,pass]);tot+=pass}
  let x=Math.random()*tot;for(const [m,w] of c){x-=w;if(x<=0)return m}return null}
function aimAt(e,lead){const p=e.behaviors&&e.lostSight>0&&e.lastSeen?e.lastSeen:enemyTarget(e);if(p!==G.p)lead=0;return Math.atan2(p.y+(G.pvy||0)*lead-e.y,p.x+(G.pvx||0)*lead-e.x)}
function startAct(e,m,tell){
  if(observedEnemy(e)){const notes=fieldNotes(e.t);if(!notes.moves.includes(m))notes.moves.push(m)}

  const M=MV[m],k=e.rage?0.78:1;
  const a={m,ph:'tell',t:0,T:(tell??rr(M.tell))*k*(e.attackRules?.[m]?.windup||1),lead:[0,0,0.15,0.3,0.45][ri(5)]};
  if(M.lockAim){
    a.lockedAxis=true;a.lead=0;a.origin={x:e.x,y:e.y};
  }
  a.ang=aimAt(e,a.lead);
  if(!e.bulwark&&e.feintCooldown&&!e.feintedLastAttack&&!['guard','hop','howl'].includes(m)&&!(e.cd.feint>0)&&!e.lostSight){
    // Le faux départ conserve la pose du coup équipé, puis rend la main à la décision.
    a.withdrawAt=Math.max(.28,a.T*.65);
    a.T=Math.max(a.T,a.withdrawAt+.1);
    e.cd.feint=e.feintCooldown;
  }else if(!e.profile&&M.feint&&Math.random()<M.feint)a.feintAt=a.T*(0.45+Math.random()*0.35);
  if(m==='combo'||m==='rake')a.n=2+ri(3)+(e.finalPattern?1:0);
  if(m==='dashchain'){a.n=e.t==='maitre'&&e.hp<=e.hpMax*0.3?3+ri(2):1+ri(4);a.path=[]}
  e.act=a;e.cd[m]=rr(M.cd)*(e.finalPattern?0.72:1)*(e.attackRules?.[m]?.cooldown||1);e.lastM2=e.lastM;e.lastM=m;
  if(m==='blink')a.fade=1;
}
function brain(e,dt){
  const p=G.p,D=e.d;
  if(D.boss&&!e.finalPattern&&MonsterAI.phaseReady(e,'health',30,{})){
    e.finalPattern=true;combatEvent(D.n+' · Dernier assaut');
    for(const move of Object.keys(D.mv))e.cd[move]=Math.min(e.cd[move],0.45);
  }
  const stage=e.stages?.[(e.phase||1)-1];
  if(stage&&MonsterAI.phase(e,{
    time:e.combatTime||0,alliesLost:e.alliesLost||0,
    nearFire:stage.trigger==='fire'&&G.fires.some(f=>dist(e,f)<f.r+100)
  })){
    stagger(e,0.65);playCue('critical');fx('txt',e.x,e.y-e.r-20,'Phase '+e.phase+' · ouverture',GOLD,0.9);
    return;
  }
  if(e.act){
    const charging=e.act.m==='charge'&&e.act.ph==='go';
    const prevX=e.x,prevY=e.y;
    runAct(e,dt);
    if(charging&&e.behaviors&&e.act?.ph==='rec'&&Math.hypot(e.x-prevX,e.y-prevY)<D.spd*dt&&
      nearRock(G.l,e,8)){
      stagger(e,.65);playCue('hit');fx('txt',e.x,e.y-e.r-16,'Charge arrêtée',GOLD,.8);
    }
    return;
  }
  if(e.bulwark){
    if(!e.lostSight){
      const target=enemyTarget(e);
      turnTo(e,Math.atan2(target.y-e.y,target.x-e.x),3,dt);
      if(e.bulwark.pending&&!(e.cd.brace>0)&&attackers()<2){
        startAct(e,'heavy',TUNING.bulwark_windup);
        e.act.shieldCounter=true;
        e.bulwark.pending=false;
        e.attackReason='Écarte le bouclier pour riposter';
      }
    }
    return;
  }
  if(e.behaviors&&e.lostSight>0){
    if(e.lastSeen&&e.root<=0)enemyWalk(G.l,e,e.lastSeen,D.spd*dt);
    return;
  }
  if(footwork(e,dt))return;
  e.think-=dt;if(e.think>0)return;e.think=(e.profile?e.profile.reaction/1000:0.12+Math.random()*0.4)*(e.behaviors?.includes('impulsive') ? 0.65 : 1);
  if(e.behaviors?.includes('rally')&&!(e.cd.rally>0)&&nearestReinforcement(e)){
    e.act={m:'rally',ph:'tell',t:0,T:TUNING.rally_windup,ang:e.face,lead:0,signal:answerRally};
    e.cd.rally=TUNING.rally_cooldown;
    fx('txt',e.x,e.y-e.r-18,'Appel…',signals.rally,TUNING.rally_windup);
    if(monsterLab)e.attackReason='Appelle un allié en renfort';
    return;
  }
  if(!D.boss&&attackers()>=2){if(monsterLab)e.attackReason='Deux alliés attaquent déjà';return}
  if(e.behaviors?.includes('patient')&&!MonsterAI.habit(e,G.t,enemyTarget(e))&&!(enemyTarget(e).stun>0)&&D.pref[0]>dist(e,enemyTarget(e))){if(monsterLab)e.attackReason='Temporiser';return}
  if(e.behaviors){
    const threat=enemyTarget(e);
    e.biasGuard=e.behaviors.includes('defensive')&&threat.swingT>0;
    e.biasFast=e.behaviors.includes('opportunist')&&(threat.stun>0||MonsterAI.committedOpening(e,G.t,threat));
  }
  if(monsterLab)e.attackReason='Attendre la portée ou la récupération';
  const m=pickMove(e);
  if(!m)return;
  if(monsterLab){
    const reacts=e.biasFast&&(MV[m].tell[0]<.4||e.attackRules?.[m]?.when==='opening')&&MonsterAI.committedOpening(e,G.t,enemyTarget(e));
    e.attackReason=(MonsterAI.moves[m]||m)+(reacts?' · coup engagé observé':'');
  }
  startAct(e,m);
}
function recover(a,lo=0.25,hi=0.7){a.ph='rec';a.t=0;a.T=lo+Math.random()*(hi-lo)}
function runAct(e,dt){
  const a=e.act;a.t+=dt;
  if(a.ph!=='rec'&&(DASHY.has(a.m)||ENEMY_BLINKS.has(a.m))&&movementBlockedAt(G.l,e.x,e.y)){e.alpha=1;recover(a);return}
  if(a.ph==='tell'){
    if(a.m==='rally'){
      if(a.t>=a.T){a.signal(e);recover(a,.3,.45)}
      return;
    }
    if(!a.lockedAxis&&a.t<a.T*0.6)a.ang=aimAt(e,a.lead);
    e.face=a.ang;
    if(a.m==='blink')e.alpha=Math.max(0.05,1-a.t/a.T);
    if(a.withdrawAt&&a.t>=a.withdrawAt){
      e.feintedLastAttack=true;
      recover(a,.35,.5);
      fx('txt',e.x,e.y-e.r-14,'Feinte',signals.feint,.65);
      e.lastTactic='Feinte';
      return;
    }
    if(a.feintAt&&a.t>=a.feintAt){a.feintAt=0;
      if(Math.random()<0.6){const alt=pickMove(e,true);if(alt&&alt!==a.m&&MV[alt].rng[1]>=dist(e,G.p)-e.r){startAct(e,alt);e.act.T*=0.5;e.cd[a.m]=0.5;fx('txt',e.x,e.y-e.r-14,'feinte',signals.feint,0.7);return}}
      if(e.attackRules&&(!e.d.mv.hop||e.cd.hop>0)){recover(a);return}
      e.act={m:'hop',ph:'tell',t:0,T:0.04,ang:a.ang};e.cd.hop=0;return}
    if(a.t>=a.T){
      if(!a.lockedAxis&&!a.shieldCounter&&G.p.rollT>0&&!a.waited&&Math.random()<0.5){a.waited=1;a.T+=0.12+Math.random()*0.28;return}
      if(e.feintedLastAttack&&!['guard','hop','howl'].includes(a.m))e.feintedLastAttack=false;
      a.ph='go';a.t=0;exec(e,a)}
  }else if(a.ph==='go')goAct(e,a,dt);
  else if(a.t>=a.T)e.act=null}

/* --- coups --- */
function meleeHit(e,g,mul,o={}){
  const p=G.p;let hit=false;
  if(G.illusion&&inTele(g,G.illusion,G.illusion.r)){hit=true;dispelIllusion()}
  if(inTele(g,p,p.r)){hit=true;hurtP(e.d.dmg*mul,e.d.mag?'mag':'mel',e);if(o.stun&&p.inv<=0&&!(p.counteredAt===G.t))p.stun=Math.max(p.stun,o.stun);
    if(o.push&&p.inv<=0&&!(p.counteredAt===G.t)){const an=Math.atan2(p.y-e.y,p.x-e.x);startRecoil(p,an,o.push)}}
  if(!e.d.heroOnly)for(const al of G.A)if(al.dead<=0&&inTele(g,al,al.c.r))al.hp-=e.d.dmg*mul;
  if(g.k==='cone'){fx('slash',e.x,e.y,g.r,e.d.boss?signals.bossSlash:signals.enemySlash,0.22);G.F.at(-1).ang=g.a}
  else if(g.k==='circle')fx('ring',e.x,e.y,g.r,signals.enemySlash,0.3);
  return hit}
function eShot(e,ang,spd,mul,o={}){G.P.push({x:e.x,y:e.y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,r:o.r||(e.d.mag?8:6),dmg:e.d.dmg*mul,from:'e',life:o.life||2.4,mag:e.d.mag,col:o.col||(e.d.mag?signals.fireShot:signals.enemyArrow),src:e.t,arrow:o.arrow,slow:o.slow,curve:o.curve,curveT:o.curveT,wait:o.wait,spd,boomer:o.boomer,age:0,owner:e})}
function step(e,ang,d){const ox=e.x,oy=e.y;e.x+=Math.cos(ang)*d;e.y+=Math.sin(ang)*d;clampW(e);pushOut(G.l,e);return Math.hypot(e.x-ox,e.y-oy)}
function blinkTo(e,x,y){
  for(let i=0;i<10;i++){
    const r=Math.random()*40,a=Math.random()*6.28,tx=x+Math.cos(a)*r,ty=y+Math.sin(a)*r;
    if(tx<=40||ty<=40||tx>=WW-40||ty>=WH-40||rockAt(G.l,tx,ty,e.r+4))continue;
    if(dashFraction(e,tx-e.x,ty-e.y)<1)continue;
    fx('ring',e.x,e.y,26,e.t);e.x=tx;e.y=ty;fx('ring',tx,ty,30,e.t);return true;
  }
  return false;
}
function exec(e,a){
  const D=e.d,p=enemyTarget(e),ang=a.ang,reach=D.reach||88;
  const attack=MonsterAI.attacks[a.m];
  if(attack){
    const rule=e.attackRules?.[a.m];
    const power=attack.power*(rule?.power??1);
    const shape=MonsterAI.attackGeometry(e,a);
    if(attack.shape==='arrow'){
      eShot(e,ang,attack.speed,power,{arrow:true,life:shape.len/attack.speed});
    }else if(attack.shape==='line'){
      const origin=shape,len=shape.len;
      if(dist(e,origin)<=e.r){
        meleeHit(e,shape,power);
        spellLine(origin.x,origin.y,origin.x+Math.cos(ang)*len,origin.y+Math.sin(ang)*len,signals.enemySlash,.12);
        if(e.act!==a)return;
        if(attack.repeatAfter&&!a.second){a.second=true;a.ph='tell';a.t=0;a.T=attack.repeatAfter;return}
      }
    }else{
      meleeHit(e,shape,power,{push:attack.push});
    }
    recover(a,attack.recover[0]*(rule?.recovery??1),attack.recover[1]*(rule?.recovery??1));
    return;
  }
  switch(a.m){
    case 'slash':case 'bite':case 'rake':{step(e,ang,a.m==='bite'?42:24);meleeHit(e,{k:'cone',x:e.x,y:e.y,a:ang,r:a.m==='bite'?64:reach,half:0.95},a.m==='rake'?0.8:1);
      if(a.n>1){a.n--;a.ph='tell';a.t=0;a.T=0.16+Math.random()*0.3;return}recover(a);break}
    case 'combo':{step(e,ang,22);meleeHit(e,{k:'cone',x:e.x,y:e.y,a:ang,r:reach,half:0.9},0.75);
      if(--a.n>0){a.ph='tell';a.t=0;a.T=0.13+Math.random()*0.34;a.lead=[0,0.15,0.3][ri(3)];return}recover(a,0.35,0.95);break}
    case 'heavy':{if(!a.shieldCounter)step(e,ang,46);meleeHit(e,{k:'cone',x:e.x,y:e.y,a:ang,r:reach+32,half:1.3},2,{stun:0.4});G.shake=Math.max(G.shake||0,7);if(e.act===a){if(a.shieldCounter)recover(a,.14,.14);else recover(a,0.5,1.15)}break}
    case 'guard':a.T=0.8+Math.random()*0.9;e.guard=1;break;
    case 'thrust':{step(e,ang,18);meleeHit(e,{k:'line',x:e.x,y:e.y,a:ang,len:215,w:38},1.1);fx('bolt',e.x,e.y,0,signals.enemySlash,0.15);G.F.at(-1).x2=e.x+Math.cos(ang)*215;G.F.at(-1).y2=e.y+Math.sin(ang)*215;recover(a,0.3,0.8);break}
    case 'leap':{const L=Math.min(270,Math.max(110,dist(e,p)+18));a.T=0.7;a.spd=L/0.7;a.vx=Math.cos(ang)*a.spd;a.vy=Math.sin(ang)*a.spd;a.hit=0;a.home=1;break}
    case 'lunge':case 'dive':{const L=Math.min(320,Math.max(120,dist(e,p)+20+Math.random()*50));a.T=0.2;a.vx=Math.cos(ang)*L/0.2;a.vy=Math.sin(ang)*L/0.2;a.hit=0;break}
    case 'sweep':{meleeHit(e,{k:'circle',x:e.x,y:e.y,r:112},1,{push:90});recover(a,0.4,0.85);break}
    case 'hop':{const b=Math.atan2(e.y-p.y,e.x-p.x)+(Math.random()-0.5)*1.6;a.T=0.22;a.vx=Math.cos(b)*170/0.22;a.vy=Math.sin(b)*170/0.22;a.hit=1;break}
    case 'shot':eShot(e,ang,540,1,{arrow:1});recover(a,0.15,0.5);break;
    case 'snare':eShot(e,ang,600,0.7,{arrow:1,slow:0.6});recover(a,0.2,0.5);break;
    case 'fan':{const n=3+ri(3),sp=0.15+Math.random()*0.15,skip=Math.random()<0.45?ri(n):-1;for(let i=0;i<n;i++){if(i===skip)continue;eShot(e,ang+(i-(n-1)/2)*sp,D.mag?360:480,0.8,{arrow:!D.mag})}recover(a);break}
    case 'howl':{
      fx('ring',e.x,e.y,90,signals.feint);
      const delay=0.45+Math.random()*0.35;
      for(const ally of G.E){
        if(attackers()>=2)break;
        if(ally===e||!allies(e,ally)||!ally.d.pack||!ally.d.mv.leap||ally.hp<=0||ally.act||
          ally.state!=='hunt'||ally.stun>0||ally.freeze>0||ally.root>0||ally.cd.leap>0)continue;
        const target=enemyTarget(ally),range=dist(ally,target);
        if(dist(ally,e)>520||!sees(ally,target)||range<MV.leap.rng[0]||range>MV.leap.rng[1]+ally.r||
          inForest(G.l,ally)||movementBlockedAt(G.l,ally.x,ally.y))continue;
        if(moveRejection(ally,'leap',target,range,false))continue;
        startAct(ally,'leap',delay);
      }
      recover(a,0.2,0.4);break}
    case 'curve':{const n=e.rage||Math.random()<0.35?2:1;for(let i=0;i<n;i++){const w=(i?-1:1)*(Math.random()<0.5?-1:1)*(0.9+Math.random()*1.1);eShot(e,ang-w*0.45,300,1,{curve:w,curveT:0.9+Math.random()*0.3,r:9})}recover(a,0.2,0.6);break}
    case 'mine':{const n=2+ri(2)+(e.rage?1:0);for(let i=0;i<n;i++){const an=Math.random()*6.283,r=110+Math.random()*90,x=p.x+Math.cos(an)*r,y=p.y+Math.sin(an)*r,w=0.6+Math.random()*1.5;
        G.P.push({x,y,vx:0,vy:0,r:9,dmg:D.dmg,from:'e',life:w+2,mag:1,col:signals.mine,src:e.t,owner:e,wait:w,spd:520,mine:1});fx('ring',x,y,22,signals.mine)}recover(a,0.3,0.7);break}
    case 'blinkAway':{const an=Math.atan2(e.y-p.y,e.x-p.x)+(Math.random()-0.5)*2.2,r=200+Math.random()*90;blinkTo(e,Math.max(60,Math.min(WW-60,p.x+Math.cos(an)*r)),Math.max(60,Math.min(WH-60,p.y+Math.sin(an)*r)));recover(a,0.15,0.4);break}
    case 'slam':{meleeHit(e,{k:'circle',x:e.x,y:e.y,r:120},1.6,{stun:0.3});G.W.push({x:e.x,y:e.y,r:120,v:380+Math.random()*160,max:330+Math.random()*90,w:24,dmg:D.dmg*0.9,hit:0,col:G.l.k==='volcano'?signals.volcanicShock:signals.shock});G.shake=Math.max(G.shake||0,9);recover(a,0.6,1.2);break}
    case 'throw':{const lead=0.5+Math.random()*0.6,tx=p.x+(G.pvx||0)*lead,ty=p.y+(G.pvy||0)*lead;tele({k:'circle',x:tx,y:ty,r:78,delay:0.75+Math.random()*0.5,dmg:D.dmg*1.5,kind:'mel',vis:'rock',fx:'shock',col:e.t==='ignar'?signals.volcanicShock:signals.rock});recover(a,0.3,0.7);break}
    case 'charge':a.T=1+Math.random()*0.35;a.dir=ang;a.hit=0;break;
    case 'blink':{const an=p.face+Math.PI+(Math.random()-0.5)*3.0,r=55+Math.random()*30;e.alpha=1;if(!blinkTo(e,p.x+Math.cos(an)*r,p.y+Math.sin(an)*r)){recover(a);break}startAct(e,'slash',0.12+Math.random()*0.33);e.cd.slash=0.8;break}
    case 'smoke':{for(let q=0;q<18;q++)G.F.push({type:'smk',x:e.x+(AldoriaVisual.random()-0.5)*50,y:e.y+(AldoriaVisual.random()-0.5)*50,vx:(AldoriaVisual.random()-0.5)*40,vy:-20,col:signals.smoke,s:14+AldoriaVisual.random()*10,t:0,dur:1.2});const an=Math.atan2(e.y-p.y,e.x-p.x)+(Math.random()-0.5)*1.8;blinkTo(e,e.x+Math.cos(an)*230,e.y+Math.sin(an)*230);recover(a,0.3,0.8);break}
    case 'spikes':case 'fissure':case 'icicle':{const lava=a.m==='fissure',ice=a.m==='icicle',br=lava?(e.rage?3:2):ice?(e.rage?2:1):1;
      for(let b=0;b<br;b++){let x=e.x,y=e.y,dir=b===0?ang:ang+(Math.random()-0.5)*2.6;const n=lava?10:8;
        for(let i=0;i<n;i++){x+=Math.cos(dir)*46;y+=Math.sin(dir)*46;if(i%2===1&&b===0){const want=Math.atan2(p.y-y,p.x-x);dir+=Math.max(-0.45,Math.min(0.45,angD(want,dir)))}else if(b>0)dir+=(Math.random()-0.5)*0.5;
          if(x<20||y<20||x>WW-20||y>WH-20)break;tele({k:'circle',x,y,r:30,delay:0.32+i*0.08,dmg:D.dmg*(lava?1:1.1),kind:lava||ice?'mag':'mel',vis:'crack',fx:'spike',emitsLight:lava,col:lava?signals.lava:ice?signals.iceSpike:signals.frost,show:0.35});
          if(lava&&i%2===0)G.Z.push({x,y,r:34,t:0,delay:0.4+i*0.08,dur:8+Math.random()*3,dps:D.dmg*0.35,from:'e',col:signals.lava})}}
      recover(a,0.4,0.9);break}
    case 'gust':{meleeHit(e,{k:'cone',x:e.x,y:e.y,a:ang,r:270,half:0.55},0.6,{push:190});for(let q=0;q<22;q++){const aa=ang+(AldoriaVisual.random()-0.5)*1.1,v=300+AldoriaVisual.random()*250;G.F.push({type:'smk',x:e.x,y:e.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,col:signals.gust,s:6,t:0,dur:0.5})}recover(a,0.4,0.8);break}
    case 'dashchain':{const L=Math.min(360,Math.max(140,dist(e,p)+40));a.T=0.17;a.vx=Math.cos(ang)*L/0.17;a.vy=Math.sin(ang)*L/0.17;a.hit=0;a.sx=e.x;a.sy=e.y;break}
    case 'throwBlade':eShot(e,ang,440,1.2,{boomer:1,r:10,col:signals.blade,life:2.4});recover(a,0.3,0.6);break;
    case 'starfall':{const n=4+ri(3)+(e.rage?3:0);for(let i=0;i<n;i++){const lead=i===0?0.6:0,an=Math.random()*6.283,r=i===0?0:60+Math.random()*240,x=p.x+(G.pvx||0)*lead+Math.cos(an)*r,y=p.y+(G.pvy||0)*lead+Math.sin(an)*r;
        tele({k:'circle',x,y,r:72,delay:0.7+Math.random()*1.3,dmg:D.dmg*1.3,vis:'shadow',fx:'shock',col:signals.star,after:()=>{if(Math.random()<0.5&&dist({x,y},G.p)>60)G.tmp.push({x,y,r:28,kind:'star',t:0,grow:0,dur:9+Math.random()*3})}})}recover(a,0.3,0.7);break}
    case 'arena':{const cxm=(e.x+p.x)/2,cym=(e.y+p.y)/2,R=Math.max(270,Math.min(460,dist(e,p)/2+170)),n=Math.ceil(TAU*R/42);
      for(let i=0;i<n;i++){const an=i/n*TAU,x=cxm+Math.cos(an)*R,y=cym+Math.sin(an)*R;if(x<-10||y<-10||x>WW+10||y>WH+10)continue;G.tmp.push({x,y,r:24,kind:'arena',t:0,grow:0.6,dur:15,owner:e})}
      G.shake=Math.max(G.shake||0,6);bubble(e,'Personne ne sort du cercle.');recover(a,0.4,0.8);break}
    case 'icewall':{const k=ri(3),toP=Math.atan2(p.y-e.y,p.x-e.x),walls=[];
      if(k===0){const bx=p.x+Math.cos(toP)*95,by=p.y+Math.sin(toP)*95;walls.push([bx,by,toP+Math.PI/2])}
      else if(k===1){const side=toP+Math.PI/2*(Math.random()<0.5?1:-1);walls.push([p.x+Math.cos(side)*62,p.y+Math.sin(side)*62,toP+(Math.random()-0.5)*0.7])}
      else for(const s2 of [1,-1]){const side=toP+Math.PI/2*s2;walls.push([p.x+Math.cos(side)*80,p.y+Math.sin(side)*80,toP])}
      for(const [wx,wy,wa] of walls){const n=7+ri(3);for(let i=0;i<n;i++){const o=(i-(n-1)/2)*38,x=wx+Math.cos(wa)*o,y=wy+Math.sin(wa)*o;if(x<10||y<10||x>WW-10||y>WH-10||dist({x,y},p)<44)continue;G.tmp.push({x,y,r:21,kind:'ice',t:0,grow:0.55+i*0.03,dur:10})}}
      recover(a,0.3,0.7);break}
    case 'frost':{const pts=[[p.x+(G.pvx||0)*0.4,p.y+(G.pvy||0)*0.4]];for(let i=0;i<2+ri(2);i++){const an=Math.random()*TAU,r=80+Math.random()*240;pts.push([e.x+Math.cos(an)*r,e.y+Math.sin(an)*r])}
      for(const [x,y] of pts)G.Z.push({x,y,r:115,t:0,delay:0.6,dur:10,from:'e',col:signals.flood,slowP:0.45,dps:D.dmg*0.08});bubble(e,'Le froid te ralentit…');recover(a,0.3,0.6);break}
    case 'fog':{G.fogT=10;bubble(e,'Perds-toi dans ma brume.');recover(a,0.3,0.6);break}
    case 'beam':{const s=Math.random()<0.5?-1:1;a.T=2.4+Math.random()*1;a.ba=ang-s*(0.7+Math.random()*0.5);a.w=s*(0.75+Math.random()*0.55);a.rev=0.7+Math.random()*1.4;a.tick=0;break}
    case 'summon':{for(let i=0;i<2;i++){const an=Math.random()*6.283,o=spawnE('eteint',e.x+Math.cos(an)*90,e.y+Math.sin(an)*90);o.summoned=1;pushOut(G.l,o);clampW(o);aggro(o,true);fx('ring',o.x,o.y,30,signals.fireShot)}say('Le Roi-Cendre rallume deux Éteints !',2);recover(a,0.4,0.8);break}
    case 'clones':{const pts=[0,1,2].map(i=>{const an=Math.random()*6.283,r=230+Math.random()*80;return{x:Math.max(80,Math.min(WW-80,p.x+Math.cos(an)*r)),y:Math.max(80,Math.min(WH-80,p.y+Math.sin(an)*r))}});
      if(!blinkTo(e,pts[0].x,pts[0].y)){recover(a);break}for(const q of pts.slice(1)){const c=spawnE('clone',q.x,q.y);c.summoned=1;c.hp=c.hpMax=60;aggro(c,true);fx('ring',q.x,q.y,30,signals.mist)}say('Morwen se dédouble dans la brume…',2);recover(a,0.3,0.6);break}
    case 'mist':{G.Z.push({x:p.x,y:p.y,r:150,t:0,delay:0.7,dur:4,dps:D.dmg*0.25,from:'e',col:signals.mist});recover(a,0.3,0.6);break}
    default:recover(a)}
}
function goAct(e,a,dt){
  const p=enemyTarget(e),D=e.d;
  const hurtTarget=(damage,kind)=>p===G.p?hurtP(damage,kind,e):dispelIllusion();
  if(a.m==='guard'){e.guard=1;footwork(e,dt*0.4);if(a.t>=a.T){e.guard=0;e.act=null}return}
  if(a.m==='beam'){a.ba+=a.w*dt*(e.rage?1.25:1);if(a.rev>0){a.rev-=dt;if(a.rev<=0&&Math.random()<0.6)a.w=-a.w}a.tick-=dt;
    const beams=e.rage?[a.ba,a.ba+Math.PI]:[a.ba];
    for(const b of beams){if(a.tick<=0&&segDist(p,e.x,e.y,e.x+Math.cos(b)*720,e.y+Math.sin(b)*720)<p.r+16)hurtTarget(D.dmg*0.55,'mag')}
    if(a.tick<=0)a.tick=0.3;if(a.t>=a.T)recover(a,0.6,1.1);return}
  if(a.m==='charge'){const want=Math.atan2(p.y-e.y,p.x-e.x),d=angD(want,a.dir);a.dir+=Math.max(-1.5*dt,Math.min(1.5*dt,d));e.face=a.dir;
    const sp=D.spd*3.4*dt,f=dashFraction(e,Math.cos(a.dir)*sp,Math.sin(a.dir)*sp),moved=step(e,a.dir,sp*f);
    if(f<1){recover(a);return}
    if(!a.hit&&dist(e,p)<e.r+p.r+6){a.hit=1;hurtTarget(D.dmg*1.7,'mel');if(p===G.p&&p.inv<=0&&p.counteredAt!==G.t){p.stun=Math.max(p.stun,0.5);const an=a.dir;startRecoil(p,an,120)}}
    if(moved<sp*0.5){e.stun=1+Math.random()*0.5;G.shake=Math.max(G.shake||0,8);fx('txt',e.x,e.y-e.r-12,'sonné',signals.stun);e.act=null;return}
    if(a.t>=a.T)recover(a,0.5,1);return}
  // ruées : lunge, leap, dive, hop, dashchain
  if(a.home){const cur=Math.atan2(a.vy,a.vx),dd=angD(Math.atan2(p.y-e.y,p.x-e.x),cur),na=cur+Math.max(-1.1*dt,Math.min(1.1*dt,dd));a.vx=Math.cos(na)*a.spd;a.vy=Math.sin(na)*a.spd;e.face=na}
  const dx=a.vx*dt,dy=a.vy*dt,f=dashFraction(e,dx,dy);
  e.x+=dx*f;e.y+=dy*f;clampW(e);pushOut(G.l,e);if(f<1){recover(a);return}
  if(!a.hit&&dist(e,p)<e.r+p.r+8){a.hit=1;hurtTarget(D.dmg*(a.m==='dashchain'?1.2:1.5),'mel')}
  if(a.t>=a.T){
    if(a.m==='dashchain'){a.path.push([a.sx,a.sy,e.x,e.y]);if(--a.n>0){a.ph='tell';a.t=0;a.T=0.18+Math.random()*0.34;a.lead=[0,0.2,0.4][ri(3)];return}
      if(e.rage)for(const [x1,y1,x2,y2] of a.path)tele({k:'line',x:x1,y:y1,a:Math.atan2(y2-y1,x2-x1),len:Math.hypot(x2-x1,y2-y1),w:56,delay:0.55+Math.random()*0.3,dmg:D.dmg,kind:'mel',vis:'rift',col:signals.blade})}
    recover(a,a.m==='hop'?0.05:0.35,a.m==='hop'?0.2:0.85)}}

/* =====================================================================
   DIALOGUES : boss, villageois et héros
   ===================================================================== */
const BOSSTALK={
 morwen:{intro:[['Morwen',"Encore un porteur d'étoile… Ils brillent si fort, juste avant de s'éteindre.",'morwen'],['Aube',"Je viens chercher le Sceau.",'hero'],['Morwen',"Alors cherche-le. Dans la brume, tout le monde se ressemble.",'morwen']],
   rage:'Laquelle de nous est la vraie ?',death:[['Morwen',"La brume… se lève. Il te verra arriver, maintenant.",'morwen']]},
 varek:{intro:[['Varek',"Enfin quelqu'un qui tient debout. J'en avais assez des paysans.",'varek'],['Aube',"Je ne suis pas venu pour un duel.",'hero'],['Varek',"Dommage. Ici, on ne choisit pas : on entre dans le cercle, et un seul en sort.",'varek']],
   rage:'Plus vite ! Montre-moi tout !',death:[['Varek',"Belle lame… pour un berger. Le Sceau est à toi.",'varek']]},
 ignar:{intro:[['Ignar',"Le Roi m'a commandé une couronne. Il me manque une étoile pour la finir.",'ignar'],['Aube',"Elle restera dans ma poitrine.",'hero'],['Ignar',"Alors je fondrai la poitrine avec.",'ignar']],
   rage:'Le feu ! Encore du feu !',death:[['Ignar',"Ma forge… refroidit. Je n'avais jamais senti le froid.",'ignar']]},
 vesna:{intro:[['Vesna',"Personne ne monte jusqu'aux cimes sans raison.",'vesna'],['Aube',"On dit que tu gardes une étoile tombée.",'hero'],['Vesna',"Je la garde au chaud, sous la glace. Viens la prendre, si tu supportes le froid.",'vesna']],
   rage:'Gèle. Comme les autres.',death:[['Vesna',"Prends-la… Elle n'a jamais voulu de ma glace.",'vesna']]},
 orvain:{intro:[['Orvain',"Le petit berger. Je sens mon étoile battre dans ta poitrine.",'orvain'],['Aube',"Elle n'est pas à toi. Aucune ne l'est.",'hero'],['Orvain',"Tout ce qui brille m'appartient. Le ciel me l'a promis la nuit où il s'est fendu.",'orvain']],
   rage:'Brillez ! Brillez pour moi !',death:[['Orvain',"Ma couronne… elle était si froide…",'orvain'],['Aube',"Rendez-leur leur lumière.",'hero']]}
};
const NPCTALK={
 ilda:[[['Mère Ilda',"Tu as encore cette lueur dans la poitrine, petit. Depuis la Nuit Fendue, elle ne s'est jamais éteinte."],['Aube',"Elle brûle plus fort quand je me bats.",'hero'],['Mère Ilda',"Alors bats-toi pour ceux qui n'en ont pas. Et reviens boire à la source quand tu es blessé. C'est là que ton arbre peut pousser."]],
   [['Mère Ilda',"Les Éteints étaient des gens comme nous. Si tu en croises un que tu connais… ne t'arrête pas."]]],
 joran:[[['Joran',"Les Éteints ne voient pas dans leur dos. Mon cousin s'est glissé derrière l'un d'eux et l'a frappé avant qu'il se retourne."],['Joran',"Mais une fois qu'ils t'ont dans l'œil, ils ne te lâchent plus. Jamais."]],
   [['Joran',"Il paraît que des coffres traînent dans les coins des bois. Les anciens y cachaient ce qu'ils avaient de plus précieux."]]],
 gaspard:[[['Gaspard',"Tu vois la source ? Les trois routes pavées partent de là."],
   ['Gaspard',"Au nord, la Route des Saules passe entre la falaise et les bois."],
   ['Gaspard',"À l’ouest, les pavés traversent la Plaine de la Brune jusqu’au pont sur la rivière."],
   ['Gaspard',"À l’est, le chemin se partage dans la Clairière du Saule. Au nord, les bois. À l’est, le sable et la plage."]]],
 lise:[[['Lise',"Dans les bois, on ne voit rien venir. Mais eux non plus ne te voient pas, tant que tu restes sous les arbres."]],[['Lise',"Un sort de feu dans une forêt, et tout part en fumée. Ce qui brûle ne repousse pas."]]],
 pia:[[['Pia',"Tu vas à Bourg-Lanterne ? Ma tante Nell y habite. On dit que des pillards rôdent autour…"],['Aube',"Je passerai la voir.",'hero']],
   [['Pia',"Dans la mine, il fait tout noir. Moi, j'y vais jamais sans torche !"]]],
 oswin:[[['Oswin',"Toi ! Tu portes la lumière… Les pillards de Brak arrivent par les bois. Ils veulent nos réserves, et nos enfants pour porter leurs sacs."],['Aube',"Restez près des maisons. Je m'en occupe.",'hero'],['Oswin',"Ils s'en prendront aux plus faibles d'abord. Si tu nous sauves tous, l'étoile tombée dans notre puits sera à toi."]]],
 nell:[[['Nell',"Pia t'envoie ? Cette petite… Dis-lui que sa tante tient bon."]]],
 bastien:[[['Bastien',"J'ai une fourche et deux bras. Ça ne fait pas un soldat, mais ça fait un homme debout."]]],
 maelle:[[['Maëlle',"Les lanternes du bourg ont été allumées avec une poussière d'étoile. C'est pour ça que les Éteints n'osent pas approcher."]]],
 tobias:[[['Tobias',"T'as vu ? T'as vu comment tu les as eus ? Moi aussi, plus tard, je porterai une étoile !"]]],
 rosa:[[['Rosa',"Merci… Sans toi, il ne resterait que des cendres."]]],
 katniss:[[['Katniss',"Ici, c'est moi qui décide. Reste droit, étranger."]],[['Katniss',"La ville du roi est derrière nous. Ne crie pas, les murs écoutent."]]],
 gale:[[['Gale',"Katniss a l'œil sur tout. Moi, j'ai l'œil sur Katniss."]]],
 pita:[[['Pita',"Je fais le pain. Prends-en, ça réconforte avant la ville."]]],
 rufus:[[['Rufus',"Les gardes ont les grandes épées. Moi j'ai un bâton. Ça compte, un bâton."]]],
 paindepices:[[["Pain d'épices","On m'appelle Pain d'épices. Ne demande pas pourquoi."]]],
 saucisson:[[['Saucisson',"Saucisson, oui. Mon père avait faim, ce jour-là."]]],
 mirelle:[[['Mirelle',"Les loups descendent des monts. Ferme bien ta porte."]]],
 odo:[[['Odo',"Ce village était au bout de la route. Maintenant, la route s'arrête ici."]]],
 v1:[[['Marchande',"Des pommes, de la soie… et des prières pour le roi, gratuites."]]],
 v2:[[['Forgeron royal',"Je forge pour le roi. Ne me demande pas pour quoi faire."]]],
 v3:[[['Enfant',"Le roi fait peur, mais il court vite quand il a peur lui-même."]]],
 v4:[[['Vieille femme',"On dit que le roi a tué une paysanne pour s'amuser. Je ne sais plus qui."]]],
 v5:[[['Garde-forgeron',"Les épées de ces murs sont toutes pour toi, étranger. Je plaisante. Je crois."]]],
 v6:[[['Boulangère',"Le pain est cher depuis que les soldats mangent à la place."]]],
 v7:[[['Mendiant',"Le roi ne se souvient pas de ceux qu'il a tués. Moi si."]]],
 v8:[[['Tailleur',"Des uniformes rouges, encore des uniformes rouges, toujours des uniformes rouges."]]]
};
function talk(lines,then){if(G?.conversation)endConversation();if(!G||!lines||!lines.length){if(then)then();return}keys.clear();if(settings.dialogues){joy=null;G.mdown=false;G.chg=null;G.skillAim=null}G.dlg={lines,i:0,then};showDlg()}
function showDlg(){const d=G.dlg,[who,txt,pic]=d.lines[d.i];$('#dlg').hidden=false;$('#dlgName').textContent=settings.dialogues&&who==='Aube'?'Aaron de Nara':who;$('#dlgTxt').textContent=txt;
  const npc=(G.V||[]).find(v=>v.n===who);portrait($('#dlgPic'),pic||npc||null);$('#dlgMore').textContent=d.i<d.lines.length-1?'F ou Espace : suite · Échap : passer':'F ou Espace : fermer'}
function nextDlg(skip){const d=G&&G.dlg;if(!d)return;d.i++;if(skip||d.i>=d.lines.length){G.dlg=null;$('#dlg').hidden=true;last=performance.now();if(d.then)d.then();return}showDlg()}
$('#dlg').addEventListener('click',()=>nextDlg());
function whenFree(fn){if(G&&G.dlg)setTimeout(()=>whenFree(fn),300);else fn()}
function bubble(e,txt){if(G&&txt){G.bub=G.bub.filter(b=>b.e!==e);G.bub.push({e,txt,t:0})}}
function talkTo(v){if(settings.dialogues&&!(v.elder&&G.l.raid&&S.raid.st==='todo')&&!(v.id==='nell'&&has('VI1')&&!S.villageReward)&&testConversation(v))return;const z=G.l;
  if(v.id==='nell'&&has('VI1')&&!S.villageReward){S.villageReward=true;S.pts++;persist();talk([[v.n,'Entre gens du village, on s’entraide. Tiens, prends cette étoile.']]);return}
  if(v.elder&&z.raid&&S.raid.st==='todo'){startRaidTalk();return}
  let list=NPCTALK[v.id]||[[[v.n,'…']]];
  if(z.raid&&S.raid.st==='done'){const lost=S.raid.dead.length;list=v.elder?[[['Oswin',lost?`Nous enterrerons les nôtres demain. Sans toi, nous serions tous partis.`:`Tout le bourg est debout grâce à toi. Le puits t'a rendu son étoile, elle te revient.`]]]:list}
  S.talked[v.id]=(S.talked[v.id]||0);const d=list[S.talked[v.id]%list.length];S.talked[v.id]++;
  v.face=Math.atan2(G.p.y-v.y,G.p.x-v.x);talk(d.map(([n,t,p])=>[n,t,p]))}

/* =====================================================================
   VILLAGEOIS ET ATTAQUE DES PILLARDS (Bourg-Lanterne)
   ===================================================================== */
function spawnVillagers(z){G.V=[];(z.npcs||[]).forEach((n,i)=>{if(n.honorLt&&!(settings.dialogues&&n.id==='katniss')&&(S.rep??50)<n.honorLt)return;if(z.raid&&S.raid.dead.includes(n.id))return;if((S.npcDead||[]).includes(n.id))return;G.V.push({...n,i,hx:n.x,hy:n.y,hp:70,hpMax:70,r:n.small?11:14,face:Math.random()*TAU,wander:Math.random()*2})});
  /* armurier : seul endroit où l'on change d'arme ; il ne bouge pas et ne peut pas être blessé */
  if(settings.dialogues&&G.zid==='3,4'){
    const {x,y}=z.fountain;
    for(const npc of [{id:'paindepices',n:"Pain d’épices",x:x-75,y:y+62,col:'#947344',hair:'#5a3a22'},{id:'saucisson',n:'Saucisson',x:x+82,y:y+58,col:'#686846',hair:'#4e4137'}]){
      if(!S.npcDead.includes(npc.id))G.V.push({...npc,i:G.V.length,hx:npc.x,hy:npc.y,hp:70,hpMax:70,r:14,face:0,wander:1});
    }
  }
  if(settings.dialogues&&G.zid==='2,6'&&!S.npcDead.includes('vieux-fou')){
    const x=z.smith.x+95,y=z.smith.y+45;
    G.V.push({id:'vieux-fou',n:'Le Vieux Fou',x,y,hx:x,hy:y,hp:70,hpMax:70,r:14,i:G.V.length,face:0,wander:1});
  }
  if(z.smith)G.V.push({...z.smith,smith:1,i:G.V.length,hx:z.smith.x,hy:z.smith.y,hp:70,hpMax:70,r:15,face:Math.PI/2,wander:0})}
/* tir ami : le héros peut blesser et tuer les villageois ; sa réputation baisse */
function repChange(d){S.rep=Math.max(0,Math.min(100,(S.rep??50)+d))}
function hurtV(v,d,byHero){if(v.hp<=0)return;if(settings.freeConversation&&G.conversation?.npc===v&&d>0)endConversation();if(v.dialogueOnly){if(byHero){dismissWitch(v);witchHostile()}return}if(settings.dialogues&&byHero&&v.id==='katniss'){katnissHostile(v);return}if(G.conversation?.npc===v&&d>0)endConversation();if(v.smith){if(settings.dialogues&&byHero&&npcAggression[v.id]){reactToDialogueAggression(v);return}if(byHero&&!(v.repT>G.t)){v.repT=G.t+2;bubble(v,['Range ça, tu veux ?','Pas sur l\'armurier !'][ri(2)])}return}v.hp-=d;fx('txt',v.x,v.y-v.r-6,'-'+Math.round(d),signals.healthLost);
  if(byHero){v.fear=4;if(!(v.repT>G.t)){v.repT=G.t+1;repChange(-2)}if(v.hp>0){if(settings.dialogues&&npcAggression[v.id])reactToDialogueAggression(v);else bubble(v,['Hé ! Attention !','Arrête !','Pourquoi ?!'][ri(3)])}}
  if(v.hp<=0){v.hp=0;fx('die',v.x,v.y,v.r,signals.villager);
    if(byHero){repChange(-15);S.npcDead=S.npcDead||[];if(!S.npcDead.includes(v.id))S.npcDead.push(v.id);queueSay([[`Tu as tué ${v.n}. Ta réputation baisse.`,3]])}
    if(G.l.raid&&S.raid.st!=='done'&&!S.raid.dead.includes(v.id)){S.raid.dead.push(v.id);if(!byHero)queueSay([[`${v.n} est tombé${v.f?'e':''}…`,2.6]])}
    persist()}}
function updVillagers(dt){
  const raidOn=G.l.raid&&S.raid.st==='on';
  for(const v of G.V){if(v.hp<=0||v.dialogueOnly||!settings.freeConversation&&G.conversation?.npc===v)continue;if(v.smith){if(dist(v,G.p)<200)v.face=Math.atan2(G.p.y-v.y,G.p.x-v.x);continue}let th=null,td=170;
    if(raidOn)for(const e of G.E){if(e.hp<=0)continue;const d=dist(e,v);if(d<td){td=d;th=e}}
    if(v.fear>0){v.fear-=dt;if(dist(v,G.p)<260)th=G.p}
    let tx,ty,sp;
    if(th){const a=Math.atan2(v.y-th.y,v.x-th.x)+Math.sin(G.t*2+v.i)*0.6;tx=v.x+Math.cos(a)*100;ty=v.y+Math.sin(a)*100;sp=70;v.scared=1}
    else{v.scared=0;v.wander-=dt;if(v.wander<=0){v.wander=2+Math.random()*3.5;v.gx=v.hx+(Math.random()-0.5)*130;v.gy=v.hy+(Math.random()-0.5)*90}tx=v.gx??v.x;ty=v.gy??v.y;sp=38}
    const d=Math.hypot(tx-v.x,ty-v.y);if(d>6){const a=Math.atan2(ty-v.y,tx-v.x);v.face=a;steer(G.l,v,Math.cos(a),Math.sin(a),sp*dt);clampW(v);pushOut(G.l,v);v.walk=(v.walk||0)+sp*dt}}}
function startRaidTalk(){if(S.raid.st!=='todo')return;S.raid.st='talk';const o=G.V.find(v=>v.elder);if(o)o.face=Math.atan2(G.p.y-o.y,G.p.x-o.x);
  talk(NPCTALK.oswin[0].map(([n,t,p])=>[n,t,p]),()=>{S.raid.st='on';S.raid.wave=0;spawnWave(1);say('Les pillards attaquent ! Protège les villageois.',3)})}
function spawnWave(n,again){
  const z=G.l,w=z.raid.waves[n-1];if(!w)return;S.raid.wave=n;G.waveT=0;
  const gates=passages(z).map(pa=>entryOf(z,pa));
  const go=()=>{for(const [t,c] of w)for(let i=0;i<c;i++){const g=gates[ri(gates.length)],e=spawnE(t,g.x+(Math.random()-0.5)*120,g.y+(Math.random()-0.5)*120);e.summoned=1;e.state='raid';e.rcd=Math.random()*1.5;pushOut(G.l,e);clampW(e);fx('ring',e.x,e.y,30,signals.raid)}persist()};
  if(n===2&&!again)talk([['Brak',"Un berger ? On m'avait parlé d'un guerrier. Les gars, on prend tout, et lui avec.",'brak'],['Aube',"Viens le chercher.",'hero']],go);else go()}
function updRaid(dt){
  const z=G.l;if(G.raidCall>0){G.raidCall-=dt;if(G.raidCall<=0)startRaidTalk();return}
  if(!z.raid||S.raid.st!=='on'||settings.dialogues&&G.dlg)return;G.waveT=(G.waveT||0)+dt;
  const left=G.E.filter(e=>e.hp>0).length;
  if(S.raid.wave===1&&(left<=1&&G.waveT>4||G.waveT>40)){spawnWave(2);return}
  if(S.raid.wave===2&&left===0&&G.waveT>1){S.raid.st='done';const lost=S.raid.dead.length,tot=z.npcs.length;
    S.cleared[z.id]=1;S.pts+=1;let lines;
    if(!lost){S.pts+=1;lines=[['Oswin',"Ils fuient ! Et personne… personne n'est tombé.",oswinPortrait],['Oswin',"Le puits t'a gardé son étoile. Elle est à toi, porteur de lumière. (+1 étoile)",oswinPortrait],['Aube',"Gardez vos lanternes allumées.",'hero']]}
    else lines=[['Oswin',`Les pillards sont partis… mais ${lost} des nôtres ne se relèveront pas.`,oswinPortrait],['Aube',"J'aurais dû être plus rapide.",'hero'],['Oswin',"Tu as fait ce que personne d'autre n'a fait. Le bourg tient encore.",oswinPortrait]];
    if(!G.V.some(v=>v.elder&&v.hp>0))lines=[['Aube',`Les pillards sont partis. ${tot-lost} villageois sur ${tot} sont encore debout.`,'hero']];
    queueSay([['Bourg-Lanterne est libérée ! +1 étoile'+(lost?'':' · tous sauvés : +1 étoile'),3.5]]);saveNow();talk(lines)}}
function raidAI(e,dt){
  let v=null,bd=1e9;for(const o of G.V){if(o.hp<=0||o.smith)continue;const d=dist(o,e);if(d<bd){bd=d;v=o}}
  if(!v){aggro(e,true);return}
  const ranged=e.d.ranged,reach=ranged?300:e.r+v.r+26;
  if(e.rt>0){e.rt-=dt;e.face=Math.atan2(v.y-e.y,v.x-e.x);if(e.rt<=0){
      if(ranged){const an=e.face+(Math.random()-0.5)*0.12;G.P.push({x:e.x,y:e.y,vx:Math.cos(an)*480,vy:Math.sin(an)*480,r:6,dmg:e.d.dmg,from:'e',life:1.4,col:signals.enemyArrow,src:e.t,owner:e,arrow:1,vill:1})}
      else{fx('slash',e.x,e.y,e.r+40,signals.enemySlash,0.22);G.F.at(-1).ang=e.face;if(dist(e,v)<reach+22)hurtV(v,e.d.dmg)}
      e.rcd=0.9+Math.random()*1.2}return}
  if(bd>reach){const a=Math.atan2(v.y-e.y,v.x-e.x);turnTo(e,a,5,dt);enemyWalk(G.l,e,v,e.d.spd*1.05*dt)}
  else{e.face=Math.atan2(v.y-e.y,v.x-e.x);e.rcd=(e.rcd||0)-dt;if(e.rcd<=0)e.rt=0.4+Math.random()*0.55}}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const nearestE=(x,y,max=1e9,ex,flt)=>{let b=null,bd=max;for(const e of G.E){if(e===ex||e.hp<=0||(flt&&!flt(e)))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b};
function aimPoint(){const p=G.p;if(touchMode||!mouse.on){const e=nearestE(p.x,p.y,700);return e?{x:e.x,y:e.y}:{x:p.x+Math.cos(p.face)*200,y:p.y+Math.sin(p.face)*200}}
  return{x:(mouse.x-G.viewX)/G.sc,y:(mouse.y-G.viewY)/G.sc}}
const clampW=(o)=>{o.x=Math.max(o.r||10,Math.min(WW-(o.r||10),o.x));o.y=Math.max(o.r||10,Math.min(WH-(o.r||10),o.y))};
function mult(el){const s=G.st;let m=1;if(el==='mel')m+=s.mel/100;else if(el==='rng')m+=s.rng/100;else if(el){m+=s.mag/100+(s.el[el]||0)/100}if(G.p.buffs.rage)m+=0.3;const pp=G.p;if(pp.inForest&&has('D1'))m+=0.10;if(pp.inForest&&has('D14'))m+=0.15;if(el==='rng'&&pp.inForest&&has('R8'))m+=0.25;if(el==='terre'&&has('TE12')&&nearRock(G.l,pp,40))m+=0.25;if(G.p.buffs.shadowHit)m+=0.5;return m}
const inZ=(z,e)=>{const d=Math.hypot(e.x-z.x,e.y-z.y);if(d>=z.r+e.r)return false;if(!z.cone)return true;if(d<e.r+10)return true;const da=Math.abs(((Math.atan2(e.y-z.y,e.x-z.x)-z.cone.a+Math.PI*3)%(Math.PI*2))-Math.PI);return da<z.cone.half+Math.atan2(e.r,d)};
/* ---------- incendies ---------- */
const WALK=200; // vitesse de marche du héros : le feu avance à cette vitesse dans les bois en contact
function igniteForest(f,ox,oy){if(isBurnt(G.l,f)||G.fires.some(x=>x.ref===f))return;const px=ox??f.x,py=oy??f.y,a=Math.atan2(py-f.y,px-f.x),d=Math.min(f.r,Math.hypot(px-f.x,py-f.y));
  G.fires.push({ref:f,kind:'forest',x:f.x,y:f.y,r:f.r,t:0,dur:10+Math.random()*2,tick:0,ox:f.x+Math.cos(a)*d,oy:f.y+Math.sin(a)*d});fx('boom',f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,Math.min(f.r,70),signals.fireShot,0.5);if(G.fireSaid<2){G.fireSaid++;say('La forêt prend feu !',1.4)}}
function charForest(l,f){S.burnt=S.burnt||{};const b=S.burnt[l.id]||(S.burnt[l.id]=[]);if(!b.includes(f.i))b.push(f.i)}
function igniteHouse(k){if(G.fires.some(x=>x.ref===k)||(G.fireCd.get(k)||0)>G.t)return;G.fires.push({ref:k,kind:'house',x:k.x,y:k.y,r:k.r+70,t:0,dur:6,tick:0});fx('boom',k.x,k.y,k.r+40,signals.fireShot,0.5);if(G.fireSaid<2){G.fireSaid++;say('La maison prend feu !',1.4)}}
function igniteAt(x,y,r=0,onlyForest){const T=terrain(G.l);for(const f of T.forests)if(Math.hypot(f.x-x,f.y-y)<f.r+r)igniteForest(f,x,y);if(!onlyForest)for(const k of T.rocks)if(k.kind==='house'&&Math.hypot(k.x-x,k.y-y)<k.r+r)igniteHouse(k)}
function updFires(dt){
  for(const F of G.fires.slice()){F.t+=dt;F.tick-=dt;
    if(F.kind==='forest'){const front=F.t*WALK;
      // propagation : seuls les bois en contact s'embrasent, quand le front atteint leur bord
      for(const g of terrain(G.l).forests){if(g===F.ref||isBurnt(G.l,g)||G.fires.some(x=>x.ref===g)||Math.hypot(g.x-F.x,g.y-F.y)>F.r+g.r+12)continue;
        const dg=Math.max(0,Math.hypot(g.x-F.ox,g.y-F.oy)-g.r);if(front>=dg){const a=Math.atan2(F.oy-g.y,F.ox-g.x),e=Math.min(1,Math.hypot(g.x-F.ox,g.y-F.oy)/g.r);igniteForest(g,g.x+Math.cos(a)*g.r*e,g.y+Math.sin(a)*g.r*e)}}}
    const n=F.kind==='forest'?Math.ceil(F.r/14):5;
    for(let i=0;i<n;i++){if(AldoriaVisual.random()>0.55)continue;let x,y;if(F.kind==='forest'){const a=AldoriaVisual.random()*6.28,d=Math.sqrt(AldoriaVisual.random())*F.ref.r*0.9;x=F.x+Math.cos(a)*d;y=F.y+Math.sin(a)*d;if(Math.hypot(x-F.ox,y-F.oy)>F.t*WALK)continue}else{x=F.x+(AldoriaVisual.random()-0.5)*F.ref.r*1.6;y=F.y-F.ref.r*0.3+(AldoriaVisual.random()-0.5)*F.ref.r}
      G.F.push({type:'fl',x,y,vx:(AldoriaVisual.random()-0.5)*20,vy:-60-AldoriaVisual.random()*70,col:[signals.spark,signals.flame,signals.lava,signals.coal][Math.floor(AldoriaVisual.random()*4)],s:4+AldoriaVisual.random()*6,t:0,dur:0.5+AldoriaVisual.random()*0.4});
      if(AldoriaVisual.random()<0.15)G.F.push({type:'smk',x,y:y-10,vx:(AldoriaVisual.random()-0.5)*20,vy:-40-AldoriaVisual.random()*30,col:signals.soot,s:8+AldoriaVisual.random()*8,t:0,dur:1.3})}
    if(F.tick<=0){F.tick=0.5;for(const e of G.E){if(e.hp<=0||e.d.fly)continue;const dd=Math.hypot(e.x-F.x,e.y-F.y);if(dd<F.r+e.r*0.5&&(F.kind!=='forest'||Math.hypot(e.x-F.ox,e.y-F.oy)<F.t*WALK+e.r)){hitE(e,0.45,'feu',{dot:true});const cur=e.dot.find(x=>x.burn);if(!cur)e.dot.push({dps:BASE*0.15,t:1.5,el:'feu',burn:1})}}}}
  let char=false;
  for(const F of G.fires)if(F.t>=F.dur){if(F.kind==='forest'){charForest(G.l,F.ref);char=true}else{G.fireCd.set(F.ref,G.t+8);G.burnt=G.burnt||new Set();G.burnt.add(F.ref)}}
  G.fires=G.fires.filter(F=>F.t<F.dur);if(char)persist()}
function startRecoil(body,angle,distance,launch=false){
  if((body.d?.boss&&!launch)||(body===G.p&&has('TE6')))return;
  if(launch&&body.d){
    const weight=Math.max(1,(body.r||14)/14)*(body.d.boss?5:body.d.elite?2.1:1)*Math.max(1,Math.sqrt(body.hpMax/160));
    distance/=weight;
  }
  body.recoil={angle,distance,time:0,duration:launch?0.5:Math.min(0.32,0.14+distance/1400),launch,collided:false};
}
function advanceRecoil(body,dt){
  const motion=body.recoil;
  if(!motion)return false;
  const before=1-motion.time/motion.duration;
  motion.time=Math.min(motion.duration,motion.time+dt);
  const after=1-motion.time/motion.duration;
  let remaining=motion.distance*(before*before-after*after);
  while(remaining>0.001){
    const stride=Math.min(8,remaining),x=body.x,y=body.y;
    step(body,motion.angle,stride);
    const progress=(body.x-x)*Math.cos(motion.angle)+(body.y-y)*Math.sin(motion.angle);
    if(progress<stride*0.35){
      if(!motion.collided&&body.d&&body.hp>0&&(motion.launch||motion.distance>=60)){stagger(body,0.45);hitE(body,motion.launch?3.5:0.65,'mel',{extra:true,unblockable:true});combatEvent('Collision')}
      motion.collided=true;motion.distance=0;
      if(!motion.launch)body.recoil=null;
      break;
    }
    remaining-=stride;
  }
  if(motion.time>=motion.duration){body.recoil=null;if(motion.launch&&body.d&&body.hp>0)hitE(body,0.85,'mel',{extra:true,unblockable:true})}
  return true;
}
function markImpact(body,col,critical=false,element){
  playCue(body===G.p?'hurt':critical?'critical':'hit');
  body.impact={time:G.t,col,critical};
  fx('impact',body.x,body.y-body.r*0.35,body.r*(critical?1.45:1),col,critical?0.25:0.18);
  if(combatPalette[element])Object.assign(G.F.at(-1),{element,dur:.34});
}
function combatEvent(label){
  G.combatHistory??=[];
  if(G.combatHistory.at(-1)!==label)G.combatHistory.push(label);
  if(G.combatHistory.length>12)G.combatHistory.shift();
  say(label,1.1);
}
function stagger(e,seconds){
  e.guard=0;e.act=null;e.stun=Math.max(e.stun,seconds*(e.d.boss?0.4:1));
  e.exposedUntil=G.t+0.85;
}
function hitE(e,base,el,o={}){
  if(e.hp<=0)return;if(e.shield>0&&!o.unblockable){fx('txt',e.x,e.y-e.r,'bloqué',signals.guard);return}
  if(!o.unblockable&&e.d.parry&&Math.random()<e.d.parry&&!o.dot){fx('txt',e.x,e.y-e.r,'paré',signals.guard);return}
  const pp=G.p,hidden=pp.buffs.shadow||pp.buffs.invis;
  const heavy=!o.dot&&!o.extra&&(o.exec||o.push||o.from?.heavyKb||base>=2);
  const exposedBeforeHit=e.exposedUntil>G.t;
  const breaksGuard=heavy&&!o.basicMelee&&(!o.from?.basic||o.exec||o.from.heavyKb);
  const counterOpen=e.act?.shieldCounter&&e.act.ph==='tell';
  const braced=e.bulwark&&!counterOpen&&!exposedBeforeHit&&!(e.stun>0||e.freeze>0);
  if(braced&&!o.unblockable&&!o.dot&&!o.extra&&!breaksGuard){
    const chip=base*BASE*mult(el)*(1-(e.d.armor||0))*elMult(el,e)*e.bulwark.chip;
    e.hp-=chip;
    fx('txt',e.x,e.y-e.r-15,'Bouclier · '+Math.round(chip),signals.shieldChip,.55);
    playCue('hit');
    if(e.hp<=0)killE(e);
    else{
      if(sees(e,pp))aggro(e,true);
      if(e.state==='hunt'&&!e.bulwark.pending){e.bulwark.pending=true;e.cd.brace=e.bulwark.brace}
      e.lastTactic='Coup absorbé par le bouclier';
    }
    return;
  }
  if((e.guard||braced)&&breaksGuard){stagger(e,0.55);combatEvent('Garde brisée')}
  else if(!o.unblockable&&e.guard&&!o.dot&&Math.abs(angD(Math.atan2(pp.y-e.y,pp.x-e.x),e.face))<1.15){fx('txt',e.x,e.y-e.r,'paré',signals.gust);if(el==='mel'&&e.act&&e.act.m==='guard'&&(!e.attackRules||e.d.mv.slash&&e.cd.slash<=0)&&attackers()<2){e.guard=0;startAct(e,'slash',0.08+Math.random()*0.12)}return}
  const surprise=e.state!=='hunt'&&!o.dot&&!o.extra;
  let d=base*BASE*mult(el)*(1-(e.d.armor||0));let crit=o.crit||Math.random()*100<G.st.crit;if(crit&&!o.dot)d*=1+G.st.critDmg/100;
  if(has('AI10')&&e.slow.t>0&&(el==='air'))d*=1.25;
  if(has('GL7')&&e.freeze>0)d*=1.5;
  {const em=elMult(el,e);if(em!==1){d*=em;if(!o.dot)fx('txt',e.x,e.y-e.r-32,em>1?'efficace !':'résiste',signals.frost,0.9)}}
  const pact=e.bloodMark>G.t&&!o.extra;
  if(pact)d*=1.25;
  if(e.dummy)d=Math.min(d,e.hpMax);
  if(surprise&&!e.dummy){if(o.exec&&!e.d.boss&&!e.d.elite){d=Math.max(d,e.hp+1);fx('txt',e.x,e.y-e.r-18,'mise à mort',signals.stun,1.1)}else{d*=o.exec?2.5:2;fx('txt',e.x,e.y-e.r-18,'surprise ×'+(o.exec?'2,5':'2'),signals.stun,1)}}
  if(!o.dot&&!o.extra){
    if(exposedBeforeHit){d*=1.35;fx('txt',e.x,e.y-e.r-28,'point faible',GOLD)}
    if(heavy&&e.act?.ph==='tell'&&!(counterOpen&&o.basicMelee)){stagger(e,0.45);combatEvent('Attaque interrompue')}
  }
  if(e.dummy){e.dummyTotal=(e.dummyTotal||0)+d;e.firstStrike??=G.t;e.dummyHits=(e.dummyHits||0)+1;
    fx('txt',e.x,e.y-e.r,Math.round(d),combatPalette[el]||GOLD);
    markImpact(e,signals.impact,crit,el);e.hp=Math.max(1,e.hp-d);return true}
  if(d>0&&!o.dot&&!o.extra&&!e.dummy){
    emitNoise(e.x,e.y,210);e.rangedHits=o.from?(e.rangedHits||0)+1:0;
    const notes=fieldNotes(e.t);if(elMult(el,e)>1&&!notes.weaknesses.includes(el))notes.weaknesses.push(el);
  }
  if(d>0){
    e.trailHp=Math.max(e.hp,(e.trailHp??e.hp)-Math.max(0,G.t-(e.trailTime??G.t)-0.3)*e.hpMax);
    e.trailTime=G.t;
  }
  if(pact||o.lifeSteal)heal(Math.min(e.hp,d)*((pact?0.20:0)+(o.lifeSteal||0)));
  e.hp-=d;if(d>0&&!o.dot&&!o.extra)markImpact(e,crit?signals.critical:signals.impact,crit,el);if(!o.dot)fx('txt',e.x,e.y-e.r,Math.round(d),crit?signals.guard:combatPalette[el]||signals.damage);
  if(e.hp>0){if(G.totalFog>0||hidden&&dist(e,pp)>(e.d.tru||45)*detK(e)){if(e.state!=='hunt'){e.state='search';e.last=e.lastSeen||{x:e.x,y:e.y};e.searchT=4}}else aggro(e)}
  if(el==='feu'&&!o.dot){const bt=has('FE4')?4:2,bd=d*(has('FE4')?0.24:0.12),cur=e.dot.find(x=>x.burn);if(cur){cur.t=Math.max(cur.t,bt);cur.dps=Math.max(cur.dps,bd)}else e.dot.push({dps:bd,t:bt,el:'feu',burn:1})}
  if(o.slow)e.slow={v:o.slow,t:2};if(o.stun)e.stun=Math.max(e.stun,o.stun*(e.d.boss?0.4:1));if(o.freeze)e.freeze=Math.max(e.freeze,o.freeze*(e.d.boss?0.3:1));if(o.root)e.root=Math.max(e.root,o.root);
  if(o.from?.heavyKb)startRecoil(e,Math.atan2(o.from.vy,o.from.vx),70);
  else if(o.push&&e.hp>0&&!(counterOpen&&o.basicMelee))startRecoil(e,Math.atan2(e.y-o.py,e.x-o.px),o.push,!!o.launch);
  if(has('S2')&&!e.d.boss&&e.hp>0&&e.hp<e.hpMax*0.15)e.hp=0;
  if(has('V8')&&el==='mel'&&!o.dot&&Math.random()<0.5)e.dot.push({dps:3,t:4,el:'poison'});
  if(e.hp<=0)killE(e);
  return true;
}
function killE(e){if(e.dummy){e.hp=e.hpMax;return}G.kills++;e.hp=0;if(!e.summoned)fieldNotes(e.t).kills++;
  for(const ally of G.E){
    if(ally!==e&&ally.hp>0&&ally.stages?.length&&allies(ally,e))ally.alliesLost=(ally.alliesLost||0)+1;
  }
  if(!e.summoned&&e.idx!==undefined){const st=S.zs[G.zid]||(S.zs[G.zid]={dead:[],hp:{}});if(!st.dead.includes(e.idx))st.dead.push(e.idx);delete st.hp[e.idx]}
  const dropped=settings.alchemy&&recordCreatureLoot(alchemyInventory(S),G.zid,e);
  if(e.t==='morwen')for(const o of G.E)if(o.t==='clone')o.hp=0;
  if(!e.summoned&&!G.E.some(o=>o!==e&&o.hp>0&&o.state==='hunt'))G.finishSlow=0.26;
  const xp=Math.round((e.d.xp||0)*(e.d.boss?1:1+TUNING.enemy_xp_per_tier*(encounterTier(G.l)-1)));
  gainXp(xp);
  if(dropped)saveNow();
  if(G.duel?.actors.includes(e)&&!G.duel.result){
    G.duel.xp+=xp;
    if(G.duel.actors.every(actor=>actor.hp<=0)){
      S.pts+=workshop.config.enemyStars;
      finishWorkshopDuel('Victoire',G.duel.xp);
    }
  }else setTimeout(()=>G&&checkCleared(),0);
  if(e.state!=='hunt')for(const o of G.E)if(o!==e&&o.hp>0&&o.state!=='hunt'&&o.state!=='raid'&&dist(o,e)<480){o.alert=1;o.sus=Math.max(o.sus,0.25);o.lookTo=Math.atan2(e.y-o.y,e.x-o.x);if(o.state==='idle')o.state='sus';fx('txt',o.x,o.y-o.r-16,'?',signals.suspicion,0.8)}fx('die',e.x,e.y,e.r,e.t);
  for(let i=0;i<6;i++){const a=AldoriaVisual.random()*6.28,v=60+AldoriaVisual.random()*120;G.F.push({type:'pt',x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,col:e.t,t:0,dur:0.5})}
  if(has('FE10')&&e.dot.some(d=>d.el==='feu'&&d.t>0))for(const o of G.E)if(o!==e&&dist(o,e)<90)hitE(o,1.2,'feu',{dot:true});
  if(!settings.alchemy&&has('AL8')){const i=G.bagUsed.findIndex(u=>u);if(i>=0&&Math.random()<0.05){G.bagUsed[i]=false;say('Transmutation : une potion se remplit')}}
  if(e.d.boss)say(`${e.d.n} est vaincu !`,3);
  if(e.d.boss&&BOSSTALK[e.t])setTimeout(()=>G&&talk(BOSSTALK[e.t].death),600);
}
function hurtP(amount,kind,src){
  const p=G.p,s=G.st;if(G.over)return;
  if(p.roll&&p.roll.t>0.12&&!p.perfectRoll){p.perfectRoll=true;p.rollCd=Math.min(p.rollCd,0.55);combatEvent('Esquive parfaite');return}
  if(p.parryUntil>G.t&&kind==='mel'){p.parryUntil=0;if(src?.act)stagger(src,0.75);combatEvent('Parade parfaite');return}
  if(p.inv>0||p.buffs.inv||G.god)return;
  if(p.buffs.counter){
    delete p.buffs.counter;p.counteredAt=G.t;
    if(src?.d&&src.hp>0)hitE(src,3.5,'mel',{crit:true,push:150,px:p.x,py:p.y,launch:true,unblockable:true});
    combatEvent('Contre critique');return;
  }
  G.lastHit=G.t;
  if(kind==='proj'&&Math.random()*100<s.pdodge){fx('txt',p.x,p.y-24,'esquivé',signals.frost);return}
  if(Math.random()*100<s.dodge+(p.inForest&&has('V11')?20:0)){fx('txt',p.x,p.y-24,'esquivé',signals.frost);return}
  if(kind==='mel'&&Math.random()*100<s.parry){fx('txt',p.x,p.y-24,'paré',signals.guard);if(has('C13')&&src&&src.hp>0)hitE(src,1.5,'mel');return}
  let d=amount*G.dk*(p.buffs.harden?0.3:1);if(kind==='mag'&&has('WX'))d*=0.4;if(has('C14')&&nearRock(G.l,p,40))d*=0.8;
  const lost=absorb(d,kind);if(d>0&&G.duel&&!G.duel.result)G.duel.hits++;if(d>0)markImpact(p,lost>0?signals.wound:signals.armor);G.log=G.log||{};const lk=(src&&src.t)||kind;G.log[lk]=(G.log[lk]||0)+d;fx('txt',p.x,p.y-24,'-'+Math.round(d),lost>0?signals.healthLost:kind==='mag'?signals.magicArmor:signals.physicalArmor);
  if(has('PL'))heal(s.hpMax*0.02);
  if(src&&src.hp>0&&kind==='mel'){if(has('D9'))hitE(src,0.5,'terre',{dot:true});if(has('GL3'))src.slow={v:0.3,t:2};if(has('MA3'))src.dot.push({dps:4,t:3,el:'feu'})}
  checkDeath();
}
function checkDeath(){
  const p=G.p,s=G.st;
  if(p.hp<=0&&!G.over){
    if(S.items.phoenix&&(!settings.alchemy||consumePhoenix(alchemyInventory(S)))){S.items.phoenix=0;p.hp=s.hpMax;p.arm=s.arm;p.marm=s.marm;p.inv=2.5;p.dot=[];say('Le collier du phénix se consume : tu te relèves avec tous tes PV !',3.5);fx('ring',p.x,p.y,90,signals.volcanicShock);fx('ring',p.x,p.y,140,GOLD);persist();return}
    if(has('P5')&&!p.usedRempart){p.usedRempart=true;p.hp=1;p.inv=2;say('Dernier rempart !');return}
    if(has('TM3')&&!p.usedRewind&&p.hist.length){p.usedRewind=true;const h=p.hist[0];p.x=h.x;p.y=h.y;p.hp=Math.max(h.hp,s.hpMax*0.2);p.inv=1;say('Retour en arrière !');return}
    p.hp=0;G.over=true;
    if(G.duel&&!G.duel.result){finishWorkshopDuel('Défaite',0);hud();return}
    S.hero=null;S.pos={x:S.spawn.x,y:S.spawn.y+40};S.zone=S.spawn.z;zoneState();persist();hud();setTimeout(()=>modal(`<h2>Tu es tombé</h2><p class="help">Tu gardes ton niveau, tes étoiles et tes objets. Les ennemis encore debout dans cette zone ont récupéré leurs forces.</p><div class="row"><button class="primary" data-m="respawn">Se relever à la source</button><button data-m="home">Accueil</button></div>`),500);
  }
}
function absorb(d,kind){if(G.conversation&&d>0)endConversation();const p=G.p,bar=kind==='mag'?'marm':'arm',a=Math.min(p[bar],d);p[bar]-=a;d-=a;if(d>0){p.hp-=d;G.hpLost=true}return d}
function heal(v){const p=G.p;p.hp=Math.min(G.st.hpMax,p.hp+v*(1+G.st.heal/100))}
function fx(type,x,y,a,col,dur){G.F.push({type,x,y,a,col,t:0,dur:dur||(type==='txt'?0.8:0.4)})}
function canAim(i){
  return G && !G.over && !G.paused && !G.mapOpen && !G.dlg && !G.invOpen &&
    $('#scr-game').classList.contains('on') && AB[G.slots[i]] && !G.cds[i] && !G.p.chan && !(G.p.stun>0);
}
function beginAim(i,owner){
  if(canAim(i) && !G.skillAim) G.skillAim={i,owner,id:G.slots[i]};
}
function finishAim(owner){
  const aim=G?.skillAim;
  if(!aim || aim.owner!==owner)return;
  G.skillAim=null;
  if(canAim(aim.i) && G.slots[aim.i]===aim.id)cast(aim.i);
}
function updateAimPointer(e){
  if(G?.skillAim?.owner!==e.pointerId)return;
  const rect=cv.getBoundingClientRect();
  mouse.x=e.clientX-rect.left;mouse.y=e.clientY-rect.top;mouse.on=true;touchMode=false;
}
function validateSkillAim(){
  const aim=G.skillAim;
  if(aim&&(!canAim(aim.i)||G.slots[aim.i]!==aim.id))G.skillAim=null;
}
function spellTarget(point,a){
  return nearestE(point.x,point.y,72,null,e=>dist(e,point)<e.r+20&&dist(e,G.p)<=a.range*1.45&&los(G.p,e));
}
function spellEffect(delay,count,gap,run){
  (G.castEffects??=[]).push({delay,count,gap,run,index:0});
}
function spellLine(x,y,x2,y2,col,dur=0.24,type='spellLine'){
  G.F.push({type,x,y,x2,y2,col,t:0,dur});
}
function targetedSpell(a,target){
  const p=G.p;
  if(a.effect==='forest'){
    if(!inForest(G.l,p)||!inForest(G.l,target)){say('La cible et toi devez être en forêt.');return false}
    spellEffect(0,5,0.13,index=>{
      if(target.hp<=0||!inForest(G.l,target))return false;
      const angle=index*2.4,x=target.x+Math.cos(angle)*55,y=target.y+Math.sin(angle)*45;
      spellLine(x,y,target.x,target.y-26,'forestRoot',0.38,'rootLine');
      hitE(target,a.dmg/5,'plante',{stun:0.25,extra:index>0});
    });
  }else if(a.effect==='suplex'){
    const other=nearestE(target.x,target.y,270,target,e=>los(target,e));
    target.grab={x:target.x,y:target.y,time:0,dur:0.56,other,dmg:a.dmg,stun:a.stun};
    stagger(target,0.58);
  }else if(a.effect==='beam'||a.effect==='drain'){
    spellEffect(0,8,a.dur/8,()=>{
      if(target.hp<=0||dist(p,target)>a.range*1.45||!los(p,target))return false;
      const drain=a.effect==='drain';
      spellLine(p.x,p.y-10,target.x,target.y-10,drain?'bloodDrain':'waterBeam');
      hitE(target,a.dmg,a.el,{dot:true,lifeSteal:drain?(has('SA6')?0.65:0.40):0});
    });
  }else if(a.effect==='wind'){
    for(let i=0;i<2;i++)spellEffect(i*0.11,1,0,()=>{
      if(target.hp<=0)return false;
      const angle=Math.atan2(target.y-p.y,target.x-p.x),side=i?8:-8;
      G.P.push({spell:1,x:p.x-Math.sin(angle)*side,y:p.y+Math.cos(angle)*side,vx:Math.cos(angle)*920,vy:Math.sin(angle)*920,r:9,dmg:a.dmg,el:'air',slow:a.slow,from:'p',life:0.8,hit:new Set(),col:'windBlade',windTarget:target});
    });
  }else if(a.effect==='storm'){
    spellEffect(0,6,0.17,()=>{
      if(target.hp<=0)return false;
      spellLine(target.x+(AldoriaVisual.random()-0.5)*90,target.y-190,target.x,target.y,'stormBolt',0.31,'bolt');
      hitE(target,a.dmg,'foudre',{stun:0.32});
    });
  }else if(a.effect==='pact'){
    const sacrifice=G.st.hpMax*0.12;
    if(p.hp<=sacrifice){say('Il te faut plus de PV pour ce pacte.');return false}
    p.hp-=sacrifice;target.bloodMark=G.t+a.dur;
    spellLine(p.x,p.y,target.x,target.y,'bloodPact',0.45);
    fx('ring',target.x,target.y,32,'pactRing');
  }
  return true;
}
function sweepRoots(a,p,angle){
  const x=p.x,y=p.y,side=angle+Math.PI/2;
  for(const [i,sign] of [1,-1].entries())spellEffect(i*0.17,1,0,()=>{
    const sx=x+Math.cos(side)*sign*140,sy=y+Math.sin(side)*sign*140;
    const ex=x+Math.cos(angle-sign*0.42)*a.r,ey=y+Math.sin(angle-sign*0.42)*a.r;
    spellLine(sx,sy,ex,ey,'rootSweep',0.62,'rootLine');
    for(const e of G.E.slice())if(e.hp>0&&segDist(e,sx,sy,ex,ey)<e.r+33)hitE(e,a.dmg,a.el,{push:i?0:58,px:sx,py:sy,launch:!i});
  });
  spellEffect(0.36,1,0,()=>{
    for(const e of G.E.slice())if(inZ({x,y,r:a.r,cone:{a:angle,half:a.half}},e))hitE(e,a.dmg,a.el,{stun:a.stun});
    for(const sign of [-1,1])spellLine(x,y,x+Math.cos(angle+sign*a.half)*a.r,y+Math.sin(angle+sign*a.half)*a.r,'rootImpact',0.38,'rootLine');
  });
}
function updateSpellEffects(dt){
  const clone=G.illusion;
  if(clone){
    clone.life-=dt;
    if(clone.life<=0)dispelIllusion();
    else if(clone.goal){
      const goal=clone.goal,d=dist(goal,clone);
      if(d<6)clone.goal=null;
      else{clone.face=Math.atan2(goal.y-clone.y,goal.x-clone.x);step(clone,clone.face,Math.min(d,190*dt))}
    }
  }
  const current=G.castEffects||[];
  G.castEffects=[];
  for(const effect of current){
    effect.delay-=dt;
    while(effect.delay<=0&&effect.count>0){
      effect.count--;
      if(effect.run(effect.index++)===false){effect.count=0;break}
      effect.delay+=effect.gap;
    }
    if(effect.count>0)G.castEffects.push(effect);
  }
}
function advanceGrab(e,dt){
  const grab=e.grab;
  grab.time+=dt;
  const other=grab.other?.hp>0?grab.other:null;
  if(other){
    const frac=Math.min(1,grab.time/grab.dur),x=grab.x+(other.x-grab.x)*frac,y=grab.y+(other.y-grab.y)*frac;
    step(e,Math.atan2(y-e.y,x-e.x),dist(e,{x,y}));
  }
  if(grab.time<grab.dur)return;
  e.grab=null;
  hitE(e,grab.dmg,'plante',{stun:grab.stun,unblockable:true});
  if(other&&dist(other,e)<other.r+e.r+38)hitE(other,grab.dmg,'plante',{stun:grab.stun,unblockable:true});
  fx('boom',e.x,e.y,52,'throwImpact',0.4);
}
function projectileStep(b,dt){
  const mode=G.global.freeze>0?'freeze':G.global.slowT>0?'slow':'';
  if(!mode)return dt;
  const token=G.global[mode+'Token'];
  const scale=mode==='freeze'?0:1-G.global.slow;
  const state=(b.temporal??={});
  if(state[mode]?.token!==token)state[mode]={token,distance:b.from==='p'?80:0};
  const travel=state[mode],speed=Math.hypot(b.vx,b.vy);
  if(!(travel.distance>0&&speed>0))return dt*scale;
  const free=Math.min(dt,travel.distance/speed);
  travel.distance-=free*speed;
  return free+(dt-free)*scale;
}
function markTimeProjectiles(mode){
  const token=G.global[mode+'Token']={};
  for(const b of G.P)(b.temporal??={})[mode]={token,distance:0};
}
function redirectProjectile(b,x,y){
  const portal=G.portal;
  if(!portal||portal.until<=G.t||b.from!=='e'||!b.owner||b.owner.hp<=0||segDist(portal,x,y,b.x,b.y)>portal.r+b.r)return false;
  const target=b.owner,angle=Math.atan2(target.y-portal.y,target.x-portal.x),speed=Math.max(300,Math.hypot(b.vx,b.vy));
  const exit=target.r+45;
  b.x=target.x-Math.cos(angle)*exit;b.y=target.y-Math.sin(angle)*exit;
  b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;
  b.life=0.55;b.from='p';b.hit=new Set();b.spell=1;b.reflected=true;
  b.wait=0;b.boomer=0;b.curve=0;b.dmg/=BASE;b.el=b.mag?'arcane':null;b.col='reflectedShot';
  fx('ring',portal.x,portal.y,portal.r,'portalRing');
  fx('ring',b.x,b.y,29,'portalRing');
  return true;
}
function cast(i,fromChan,lockedTarget){
  if(!G||G.over||G.paused)return;const id=G.slots[i];if(!id||G.cds[i]>0||G.p.stun>0)return;if(G.p.chan&&!fromChan)return;
  const a=abil(id);if(!AB[id])return;const p=G.p,ap=fromChan||aimPoint();
  const {angle:ang,x:tx,y:ty}=spellEndpoint(p,ap,a);p.face=ang;
  const target=a.k==='target'?(lockedTarget||spellTarget(ap,a)):null;
  if(a.k==='target'&&(!target||target.hp<=0||dist(p,target)>a.range*1.45||!los(p,target))){say('Vise un ennemi à portée.',1);return}
  if(['dash','charge','behind','recoil','blink'].includes(a.k)&&movementBlockedAt(G.l,p.x,p.y)){say('Appuis impossibles sur ce terrain.',1.4);return}
  if(a.chan&&!fromChan){p.chan={i,t:a.chan,dur:a.chan,ap:{x:ap.x,y:ap.y},target,el:a.el};return}
  if(['dash','charge','behind','recoil'].includes(a.k)&&inForest(G.l,p)){say('Trop de broussailles pour foncer ici.',1.4);return}
  const opt={slow:a.slow,stun:a.stun,freeze:a.freeze,root:a.root,push:a.push,launch:!!a.push,px:p.x,py:p.y};
  const startX=p.x,startY=p.y;
  switch(a.k){
    case 'arc':for(const e of G.E){const d=dist(e,p);if(d>a.r+e.r)continue;let da=Math.abs(((Math.atan2(e.y-p.y,e.x-p.x)-ang+Math.PI*3)%(Math.PI*2))-Math.PI);if(a.full||da<(a.half||1.1))hitE(e,a.dmg,a.el,opt)}fx('arc',p.x,p.y,a.r,a.el||'mel');G.F.at(-1).ang=ang;G.F.at(-1).full=a.full;G.F.at(-1).half=a.half;break;
    case 'nova':
      for(const e of G.E)if(dist(e,p)<a.r+e.r)hitE(e,a.dmg,a.el,opt);
      if(id==='TE8'){
        fx('seisme',p.x,p.y,a.r,a.el||'mel',1.15);
        G.shake=Math.max(G.shake||0,5);
      }else fx('ring',p.x,p.y,a.r,a.el||'mel');
      break;
    case 'target':if(!targetedSpell(a,target))return;break;
    case 'rootSweep':sweepRoots(a,p,ang);break;
    case 'illusion':
      G.illusion={x:p.x+Math.cos(ang)*42,y:p.y+Math.sin(ang)*42,r:p.r,face:ang,life:a.dur,buffs:{}};
      pushOut(G.l,G.illusion);clampW(G.illusion);
      fx('ring',G.illusion.x,G.illusion.y,35,'illusionRing');break;
    case 'fog':
      G.totalFog=a.dur;
      for(const e of G.E)if(e.state==='hunt')lose(e);
      break;
    case 'portal':
      G.portal={x:p.x+Math.cos(ang)*60,y:p.y+Math.sin(ang)*60,angle:ang,r:49,until:G.t+a.dur};
      break;
    case 'spin':p.buffs.spin={t:a.dur,tick:0,a};break;
    case 'buff':
      if(a.b==='counter'||a.b==='harden')p.buffs[a.b]=a.dur;
      if(a.b==='rage')p.buffs.rage=a.dur;if(a.b==='heavy')p.buffs.heavy=a.dur;if(a.b==='inv')p.buffs.inv=a.dur;if(a.b==='hot')p.buffs.hot=a.dur;if(a.b==='flower')p.buffs.flower=a.dur;
      if(a.b==='shadow'){p.buffs.shadow=a.dur;p.buffs.shadowHit=has('V5')?2:0}
      fx('ring',p.x,p.y,40,'buffRing');break;
    case 'proj':G.P.push({spell:id,...projectileShape(a,G.st.range),x:p.x,y:p.y,vx:Math.cos(ang)*a.spd,vy:Math.sin(ang)*a.spd,dmg:a.dmg,el:a.el,pierce:a.pierce,boom:a.boom,slow:a.slow,from:'p',hit:new Set(),col:id,arrow:a.arrow,fire:a.el==='feu'});break;
    case 'lava':G.Z.push({spell:id,x:p.x,y:p.y,r:a.r,cone:{a:ang,half:a.half},t:0,dur:a.dur,delay:0,inst:a.dmg,dps:a.dps,burn:0.12,el:'feu',from:'p',done:false,tick:0.5,lava:1});for(let q=0;q<26;q++){const aa=ang+(AldoriaVisual.random()-0.5)*a.half*2,v=200+AldoriaVisual.random()*300;G.F.push({type:'fl',x:p.x,y:p.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,col:['emberLight','ember','emberDark'][q%3],s:5+AldoriaVisual.random()*5,t:0,dur:0.6})}break;
    case 'zone':if(id==='GL6'){G.Z.push(IcePrison.create(tx,ty,a));break}G.Z.push({spell:id,softGround:a.softGround,rain:a.rain,x:tx,y:ty,r:a.r,t:0,dur:a.dur||0.3,delay:a.delay||0,dmg:a.dmg||0,dps:a.dur&&a.dmg?a.dmg:0,inst:a.dur?0:a.dmg,slow:a.slow,root:a.root,freeze:a.freeze,blind:a.blind,el:a.el,from:'p',done:false,tick:0});break;
    case 'tornado':G.Z.push({spell:id,tornado:true,x:p.x,y:p.y,r:a.r,t:0,delay:0,dur:a.dur,dps:a.dmg,slow:a.slow,el:a.el,from:'p',vx:Math.cos(ang)*110,vy:Math.sin(ang)*110,tick:0});break;
    case 'chain':{let cur=nearestE(tx,ty,350)||nearestE(p.x,p.y,450);const hit=new Set();let from={x:p.x,y:p.y};for(let k=0;k<a.n&&cur;k++){hit.add(cur);hitE(cur,a.dmg,a.el,opt);fx('bolt',from.x,from.y,0,'foudre');G.F.at(-1).x2=cur.x;G.F.at(-1).y2=cur.y;from=cur;let nx=null,nd=260;for(const e of G.E){if(hit.has(e)||e.hp<=0)continue;const d=dist(e,cur);if(d<nd){nd=d;nx=e}}cur=nx}break}
    case 'recoil':{G.P.push({spell:id,...projectileShape(a,G.st.range),x:p.x,y:p.y,vx:Math.cos(ang)*a.spd,vy:Math.sin(ang)*a.spd,dmg:a.dmg,el:'rng',from:'p',hit:new Set(),col:'rng',arrow:true,heavyKb:1});p.roll={a:ang+Math.PI,t:0.18};p.inv=Math.max(p.inv,0.2);G.shake=Math.max(G.shake||0,5);fx('ring',p.x,p.y,36,'rng');break}
    case 'dash':{const sx=p.x,sy=p.y,dx=Math.cos(ang)*a.dist,dy=Math.sin(ang)*a.dist,f=dashFraction(p,dx,dy);p.x+=dx*f;p.y+=dy*f;clampW(p);if(a.inv)p.inv=0.4;if(a.trail){for(const e of G.E)if(segDist(e,sx,sy,p.x,p.y)<e.r+30)hitE(e,a.dmg,a.el,opt);fx('bolt',sx,sy,0,'foudre');G.F.at(-1).x2=p.x;G.F.at(-1).y2=p.y}break}
    case 'charge':{const e=nearestE(tx,ty,300)||nearestE(p.x,p.y,a.dist);if(!e)return;const an=Math.atan2(e.y-p.y,e.x-p.x),d=Math.max(0,dist(e,p)-e.r-p.r);const dx=Math.cos(an)*d,dy=Math.sin(an)*d,f=dashFraction(p,dx,dy);p.x+=dx*f;p.y+=dy*f;if(f<1)break;hitE(e,a.dmg,a.el,opt);p.inv=0.3;break}
    case 'behind':{const e=nearestE(tx,ty,300)||nearestE(p.x,p.y,600);if(!e)return;const an=Math.atan2(e.y-p.y,e.x-p.x);const dx=e.x+Math.cos(an)*(e.r+20)-p.x,dy=e.y+Math.sin(an)*(e.r+20)-p.y,f=dashFraction(p,dx,dy);if(f<1){say('Passage bloqué.',1.2);return}p.x+=dx;p.y+=dy;clampW(p);hitE(e,a.dmg,a.el,{crit:true});if(has('V5'))p.buffs.shadowHit=2;fx('ring',p.x,p.y,30,'shadow');break}
    case 'blink':{const bx=mouse.on&&!touchMode?ap.x:tx,by=mouse.on&&!touchMode?ap.y:ty;if(dashFraction(p,bx-p.x,by-p.y)<1){say('Passage bloqué.',1.2);return}fx('ring',p.x,p.y,40,'shadow');p.x=bx;p.y=by;clampW(p);for(const e of G.E)if(dist(e,p)<a.r)hitE(e,1,'mel',{stun:a.stun,push:80,px:p.x,py:p.y});fx('ring',p.x,p.y,a.r,'shadow');break}
    case 'global':if(a.slow){G.global.slow=a.slow;G.global.slowT=a.dur;markTimeProjectiles('slow')}if(a.freeze){G.global.freeze=a.freeze;markTimeProjectiles('freeze')}if(a.dmg)for(const e of G.E.slice())hitE(e,a.dmg,a.el);fx('flash',p.x,p.y,0,'flash',0.6);break;
  }
  const atTarget=a.k==='zone';
  if(id!=='GL6'&&a.k!=='target')G.F.push({type:'skillMotion',id,x:atTarget?tx:startX,y:atTarget?ty:startY,endX:p.x,endY:p.y,angle:ang,t:0,dur:a.k==='buff'||a.k==='spin'?a.dur:a.k==='global'?.85:.42});
  perceiveCombat('spell/'+id);
  playCue('spell');G.cds[i]=a.cd*(1-G.st.cdr/100);
}
function usePotion(i){
  if(!G||G.over||G.paused)return;const id=G.bag[i];if(!id||G.bagUsed[i])return;
  if(has('AL9')&&!G.usedFreePot){G.usedFreePot=true}else G.bagUsed[i]=true;
  const k=has('AL7')?1.5:1,p=G.p,ap=aimPoint(),ang=Math.atan2(ap.y-p.y,ap.x-p.x),dd=Math.min(400,Math.hypot(ap.x-p.x,ap.y-p.y)),tx=p.x+Math.cos(ang)*dd,ty=p.y+Math.sin(ang)*dd;
  if(id==='AL3'||id==='XP2')perceiveCombat('heal');
  if(id==='AL3'){heal(G.st.hpMax*0.4*k);fx('ring',p.x,p.y,40,'healing')}
  if(id==='XP1'){p.buffs.invis=4*k;fx('ring',p.x,p.y,50,'shadow');say('Élixir d\'ombre : tu es invisible',2)}
  if(id==='XP2'){G.cds=[0,0,0];heal(G.st.hpMax*0.25*k);fx('ring',p.x,p.y,60,'buffRing');say('Tonique des étoiles : capacités rechargées',2)}
  if(id==='AL2'){for(const e of G.E)if(Math.hypot(e.x-tx,e.y-ty)<90+e.r){hitE(e,3*k,'feu');e.dot.push({dps:6*k,t:3,el:'feu'})}fx('ring',tx,ty,90,'feu')}
  if(id==='AL4'){for(const e of G.E)if(Math.hypot(e.x-tx,e.y-ty)<110+e.r)e.dot.push({dps:e.hpMax*(e.d.boss?0.1:0.5)*k/5,t:5,el:'poison'});fx('ring',tx,ty,110,'tonic')}
  if(id==='AL5'){for(const e of G.E.slice())if(Math.hypot(e.x-tx,e.y-ty)<120+e.r){if(e.d.undead&&!e.d.boss){e.hp=0;killE(e)}else hitE(e,3*k,'eau')}fx('ring',tx,ty,120,'purification')}
}
const angD=(a,b)=>((a-b+Math.PI*3)%(Math.PI*2))-Math.PI;
function segDist(o,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1;let t=((o.x-x1)*dx+(o.y-y1)*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(x1+t*dx-o.x,y1+t*dy-o.y)}
// Déplacement au sol : chercher un détour lorsque le trajet vers le but est coupé.
function enemyWalk(l,e,goal,step){
  const r=e.r||12, rocks=allRocks(l);
  const clear=(a,b)=>rocks.every(k=>{
    if(k.riv&&e.d.swim)return true;
    const margin=k.r+r;
    if(k.x+margin<Math.min(a.x,b.x)||k.x-margin>Math.max(a.x,b.x)||
       k.y+margin<Math.min(a.y,b.y)||k.y-margin>Math.max(a.y,b.y))return true;
    return segDist(k,a.x,a.y,b.x,b.y)>=margin-0.01;
  });
  let target=goal;
  if(!e.d.fly&&!clear(e,goal)){
    let nav=e.detour;
    if(!nav||dist(nav.goal,goal)>48||G.t>=nav.until||
       (nav.path.length&&!clear(e,nav.path[0]))){
      const cell=28,queue=[{x:e.x,y:e.y,parent:null}],seen=new Set(['0,0']);
      let best=queue[0];
      for(let i=0;i<queue.length && i<384;i++){
        const cur=queue[i];
        if(dist(cur,goal)<dist(best,goal))best=cur;
        if(clear(cur,goal)){best=cur;break}
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
          const x=cur.x+dx*cell,y=cur.y+dy*cell,key=Math.round((x-e.x)/cell)+','+Math.round((y-e.y)/cell);
          if(seen.has(key)||x<r||y<r||x>WW-r||y>WH-r)continue;
          const next={x,y,parent:cur};
          if(clear(cur,next)){seen.add(key);queue.push(next)}
        }
      }
      const path=[];
      for(let cur=best;cur.parent;cur=cur.parent)path.push({x:cur.x,y:cur.y});
      nav=e.detour={goal:{x:goal.x,y:goal.y},path:path.reverse(),until:G.t+(path.length?8:1)};
    }
    while(nav.path.length>1&&clear(e,nav.path[1]))nav.path.shift();
    if(!nav.path.length)return;
    target=nav.path[0];
  }else e.detour=null;
  const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy);
  if(d){const k=Math.min(step/d,1);e.x+=dx*k;e.y+=dy*k}
  if(e.detour&&d<=step){
    e.detour.path.shift();
    if(!e.detour.path.length)e.detour=null;
  }
}

function steer(l,o,dx,dy,step){const r=o.r||(o.c&&o.c.r)||12;let nx=o.x+dx*step,ny=o.y+dy*step;
  if(!((o.d&&o.d.fly)||(o.c&&o.c.fly))){const tx=o.x+dx*(r+20),ty=o.y+dy*(r+20);
    const k=allRocks(l).find(k=>!(k.riv&&(o.hero||o.c||o.d?.swim))&&Math.hypot(k.x-tx,k.y-ty)<k.r+r);if(k){const ax=o.x-k.x,ay=o.y-k.y,al=Math.hypot(ax,ay)||1;let tx=-ay/al,ty=ax/al;if(tx*dx+ty*dy<0){tx=-tx;ty=-ty}nx=o.x+(tx*0.85+dx*0.15)*step;ny=o.y+(ty*0.85+dy*0.15)*step}}
  o.x=nx;o.y=ny}

function tele(o){G.TG.push(Object.assign({t:0,done:false,show:0.3,kind:'mag'},o))}
function inTele(g,o,r){if(g.k==='circle')return Math.hypot(o.x-g.x,o.y-g.y)<g.r+r;if(g.k==='cone'){const d=Math.hypot(o.x-g.x,o.y-g.y);return d<g.r+r&&Math.abs(angD(Math.atan2(o.y-g.y,o.x-g.x),g.a))<g.half+r/Math.max(d,1)}if(g.k==='line')return segDist(o,g.x,g.y,g.x+Math.cos(g.a)*g.len,g.y+Math.sin(g.a)*g.len)<g.w/2+r;return false}
function updTele(dt){const p=G.p;for(const g of G.TG){g.t+=dt;if(!g.done&&g.t>=g.delay){g.done=true;if(G.illusion&&inTele(g,G.illusion,G.illusion.r))dispelIllusion();if(inTele(g,p,p.r)){hurtP(g.dmg,g.kind);if(g.stun&&p.counteredAt!==G.t)p.stun=Math.max(p.stun,g.stun)}for(const a of G.A)if(a.dead<=0&&inTele(g,a,a.c.r))a.hp-=g.dmg;if(g.after)g.after()}}G.TG=G.TG.filter(g=>g.t<g.delay+g.show)}
function mageElement(){const e={};for(const id of S.owned){const m=id.match(/^(TE|FE|EA|AI|FO|GL|MA|BR)\d/);if(m)e[m[1]]=(e[m[1]]||0)+1}let k=null,v=0;for(const x in e)if(e[x]>v){v=e[x];k=x}const EN={TE:'terre',FE:'feu',EA:'eau',AI:'air',FO:'foudre',GL:'glace',MA:'feu',BR:'eau'};return{k,el:k?EN[k]:null}}
/* =====================================================================
   OBJETS, COFFRES, POTIONS SECRÈTES
   ===================================================================== */
const XPOT={XP1:{name:'Élixir d\'ombre',d:'Tu deviens invisible 4 s : les ennemis perdent ta trace.'},XP2:{name:'Tonique des étoiles',d:'Recharge toutes tes capacités et rend 25 % de tes PV.'}};
const potName=id=>XPOT[id]?XPOT[id].name:B[id]?B[id].name:id;

const fireMage=()=>[...S.owned].some(i=>/^(FE|MA)\d/.test(i));
function lightR(){const fl=Math.sin(G.t*11)*6+Math.sin(G.t*4.3)*5;if(!G.l.dark&&G.fogT>0)return 190+fl;if(fireMage())return 300+fl;if(S.items.torch&&S.items.torchOn!==false)return 320+fl;return 115}

/* =====================================================================
   PARTIE : démarrer, changer de zone, mourir, sauvegarder
   ===================================================================== */
let G=null;
const cv=$('#cv'),cx=cv.getContext('2d');
const cues={
  rally:['triangle',370,560,.32],
  fullCharge:['sine',740,1050,0.16],menu:['sine',510,680,0.075],swing:['triangle',260,68,0.11],
  bow:['triangle',650,155,0.12],spell:['sine',340,890,0.22],
  hit:['triangle',115,48,0.09],hurt:['sawtooth',142,58,0.16],critical:['triangle',820,285,0.17]
};
let audioCtx=null,muted=false;
try{muted=window.aldoriaHost.storage.getItem('aldoria-audio-muted')==='true'}catch{}
if(settings.webSlot && !isolatedProfile)muted=prefs.read(prefs.soundKey,muted)===true;
function setMuted(value){
  muted=value;
  if(settings.webSlot && !isolatedProfile)prefs.write(prefs.soundKey,muted);
  window.aldoriaHost.storage.setItem('aldoria-audio-muted',String(muted));
  if(!muted){unlockAudio();playCue('menu')}
}
accueil.addEventListener('reglages',()=>{$('#accueil-son').checked=!muted});
$('#accueil-son').onchange=e=>setMuted(!e.target.checked);
function unlockAudio(){
  if(muted)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{audioCtx=audioCtx||new Audio();if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{})}catch{}
}
addEventListener('pointerdown',unlockAudio,true);addEventListener('keydown',unlockAudio,true);
const lastCue={};
function playCue(name){
  if(muted||audioCtx?.state!=='running')return;
  const now=audioCtx.currentTime;
  if(now-(lastCue[name]??-1)<0.045)return;
  lastCue[name]=now;
  const [wave,from,to,duration]=cues[name],voice=audioCtx.createOscillator(),level=audioCtx.createGain();
  voice.type=wave;voice.frequency.setValueAtTime(from,now);voice.frequency.exponentialRampToValueAtTime(to,now+duration);
  level.gain.setValueAtTime(0.0001,now);level.gain.exponentialRampToValueAtTime(0.075,now+0.008);
  level.gain.exponentialRampToValueAtTime(0.0001,now+duration);
  voice.connect(level);level.connect(audioCtx.destination);voice.onended=()=>{voice.disconnect();level.disconnect()};
  voice.start(now);voice.stop(now+duration);
}
const keys=new Set();let mouse={x:0,y:0,on:false},touchMode=false,joy=null;
const say=(t,s)=>{if(!G)return;G.msg=t;G.msgT=s||2.4};
function queueSay(list){G.msgQ=(G.msgQ||[]).concat(list)}

function startWorld(){
  resetFrameMeter();frameMeter.hidden=!(S.test&&showFrameRate);
  $('#scr-game').classList.remove('map-open');
  $('#scr-game .hud').style.opacity=S.hudOpacity||1;
  const st=heroStats(),prof=heroProfile();
  G={t:0,st,prof,dk:S.mode==='facile'?TUNING.easy_damage:TUNING.hard_damage,hk:S.mode==='facile'?TUNING.easy_hp:TUNING.hard_hp,over:false,paused:false,kills:0,
    p:{hero:1,x:S.pos.x,y:S.pos.y,r:16,hp:st.hpMax,arm:st.arm,marm:st.marm,atkT:0,face:-Math.PI/2,buffs:{},inv:0,stun:0,root:0,slow:{v:0,t:0},hist:[],histT:0,usedRempart:false,usedRewind:false,still:0,dot:[],rollT:-9,rollCd:0},
    cds:[0,0,0,0],slots:S.slots.slice(),atkCd:0,chg:null,mdown:false,bag:S.bag.slice(),bagUsed:S.bag.map((_,i)=>!!(S.bagUsed||[])[i]),
    E:[],A:[],P:[],Z:[],F:[],TG:[],W:[],global:{slow:0,slowT:0,freeze:0},msgT:0,msg:'',msgQ:[],hudT:0,cam:{x:S.pos.x,y:S.pos.y},fires:[],fireCd:new Map(),fireSaid:0,lastHit:-99,saveT:0,mapOpen:false};
  if(S.hero){G.p.hp=Math.min(st.hpMax,S.hero.hp);G.p.arm=Math.min(st.arm,S.hero.arm);G.p.marm=Math.min(st.marm,S.hero.marm)}
  if(G.p.hp<=0)G.p.hp=st.hpMax;
  enterZone(S.zone,{x:S.pos.x,y:S.pos.y},true);S.weapon=weaponClass();
  updateDodgeMeter(G.p.rollCd);makeAllies();buildHud();show('scr-game');resize();
  last=performance.now();window.aldoriaHost.clockActive = true;
}
function zoneState(){
  if(!G||!G.zid)return;const z=ZD[G.zid],st=S.zs[G.zid]||{dead:[],hp:{}};st.hp={};
  for(const e of G.E)if(!e.summoned&&e.idx!==undefined&&e.hp>0&&e.hp<e.hpMax)st.hp[e.idx]=Math.round(e.hp/e.hpMax*1000)/1000;
  S.zs[G.zid]=st}
function enterZone(zid,pos,first){
  if(G?.conversation)endConversation();
  if(settings.dialogues&&G.zid!==zid)G.A=G.A.filter(ally=>!ally.narrative);
  if(!first){G.duel=null;zoneState();for(const F of G.fires||[])if(F.kind==='forest')charForest(G.l,F.ref)}
  if(settings.dialogues&&!first&&zid==='2,6'&&G.zid!==zid)dialogueMemory().returned=true;
  const z=ZD[zid];G.zid=zid;G.l=z;S.zone=zid;G.msgT=0;
  const newZone=!S.visited[zid];S.visited[zid]=1;
  G.E=[];G.P=[];G.Z=[];G.TG=[];G.W=[];G.fires=[];G.fireCd=new Map();G.burnt=new Set();G.tmp=[];G.fogT=0;G.totalFog=0;G.illusion=null;G.portal=null;G.castEffects=[];G.bub=[];G.nextAmbientSpeech=null;
  spawnVillagers(z);
  const st=S.zs[zid]||{dead:[],hp:{}};
  const roster=zoneFoes(z),leaders=new Set();
  for(const group of new Set(roster.map(f=>factions[f.t]).filter(Boolean))){
    const members=roster.filter(f=>factions[f.t]===group);
    if(members.length<2)continue;
    const chief=members.find(f=>['capitaine','brak','maitre'].includes(f.t))||members[0];
    leaders.add(chief.idx);
  }
  for(const f of roster){if(st.dead.includes(f.idx)||(S.cleared[z.id]&&f.idx>=10000))continue;const e=spawnE(f.t,f.x,f.y,{...f,leader:leaders.has(f.idx)});if(st.hp[f.idx])e.hp=e.hpMax*st.hp[f.idx]}
  G.p.recoil=null;G.p.x=pos.x;G.p.y=pos.y;G.cam={x:pos.x,y:pos.y};
  for(const a of G.A){a.x=pos.x+(Math.random()-0.5)*50;a.y=pos.y+(Math.random()-0.5)*50}
  if(!settings.dialogues&&z.honor&&(S.rep??50)<z.honor.lt&&!st.dead.includes(900)){for(const [t,x,y] of z.honor.foes){const e=spawnE(t,x,y,{idx:900,idle:'post'});if(st.hp[900])e.hp=e.hpMax*st.hp[900]}queueSay([['Katniss : « Un homme sans honneur ose entrer ici ? »',3.5]])}
  G.zoneT=0;G.banner={n:z.n,tag:(newZone?z.tag+' ':'')+(z.foes&&z.foes.length||z.raid?`Niveau recommandé : ${z.lvl}.`:''),t:0};
  if(z.raid){if(S.raid.st==='on')setTimeout(()=>G&&G.zid===zid&&spawnWave(S.raid.wave,true),400);else if(S.raid.st==='todo')G.raidCall=1.2}
  if(z.dark&&!S.items.torch&&!fireMage())say('Il fait noir… Une torche t\'aiderait, ou la magie du feu.',3.5);
  else if(z.dark)say(fireMage()?'Ta flamme éclaire la grotte.':'Tu allumes ta torche.',2.2);
  persist()}
function tryPass(dir){
  const pa=passage(G.l,dir);if(!pa)return false;const p=G.p,along=(dir==='w'||dir==='e')?p.y:p.x;
  if(Math.abs(along-pa.pos)>pa.half)return false;
  if(!pa.open){if((G.gateSaid||0)<G.t){G.gateSaid=G.t+3;say(`La porte est scellée : brise les trois Sceaux (${S.seals}/3).`,2.5)}return false}
  const o=pa.to,back={w:'e',e:'w',n:'s',s:'n'}[dir],bp=passage(o,back);
  // on ressort de l'autre côté à peu près au même endroit de l'ouverture
  const off=Math.max(-(bp.half-40),Math.min(bp.half-40,along-pa.pos)),bpos=bp.pos+off;
  const ent=dir==='w'?{x:WW-60,y:bpos}:dir==='e'?{x:60,y:bpos}:dir==='n'?{x:bpos,y:WH-60}:{x:bpos,y:60};
  enterZone(o.id,ent);return true}
function respawn(){
  closeModal();
  const sp=S.spawn,z=ZD[G.zid],st=S.zs[G.zid];if(st)st.hp={};
  const st2=heroStats();G.st=st2;G.p.hp=st2.hpMax;G.p.arm=st2.arm;G.p.marm=st2.marm;G.p.dot=[];G.p.stun=0;G.p.buffs={};G.p.inv=1.5;G.bagUsed=G.bag.map(()=>false);G.cds=[0,0,0,0];G.chg=null;G.mdown=false;
  G.E=[];G.zid=null;enterZone(sp.z,{x:sp.x,y:sp.y+40},true);
  for(const a of G.A){a.hp=a.hpMax;a.dead=0}
  G.over=false;say('Tu te relèves près de la source.',2.5);last=performance.now();window.aldoriaHost.clockActive = true}
function saveNow(){if(!G)return;S.pos={x:Math.round(G.p.x),y:Math.round(G.p.y)};S.hero={hp:G.p.hp,arm:G.p.arm,marm:G.p.marm};S.bagUsed=G.bagUsed.slice();zoneState();persist()}

/* XP, niveaux, étoiles */
function gainXp(v){if(!v)return;S.xp+=v;fx('txt',G.p.x,G.p.y-46,`+${v} XP`,signals.experience,1.1);
  while(S.xp>=needXp(S.lvl)){S.xp-=needXp(S.lvl);S.lvl++;const stars=starsPerLevel();S.pts+=stars;queueSay([[`Niveau ${S.lvl} ! +${stars} étoile${stars>1?'s':''} pour l'Arbre aux Étoiles`,3]]);fx('ring',G.p.x,G.p.y,70,GOLD);fx('ring',G.p.x,G.p.y,110,GOLD)}}
function checkCleared(){
  const z=G.l;if(!z.foes||!z.foes.length||S.cleared[z.id])return;
  const st=S.zs[z.id]||{dead:[],hp:{}};if(zoneFoes(z).some(o=>!st.dead.includes(o.idx)))return;
  S.cleared[z.id]=1;const gain=z.boss?TUNING.stars_per_boss:TUNING.stars_per_region;S.pts+=gain;
  queueSay([[`${z.n} est libérée ! +${gain} étoile${gain>1?'s':''}`,3.2]]);
  if(LIEUTENANTS.includes(z.boss)){S.seals=LIEUTENANTS.filter(b=>Object.values(ZD).some(q=>q.boss===b&&S.cleared[q.id])).length;
    queueSay([[S.seals>=3?'Les trois Sceaux sont brisés : la porte de la Citadelle s\'ouvre, au nord de la Plaine des Statues.':`Sceau brisé (${S.seals}/3).`,4]]);
    if(S.seals>=3)for(const k of ['2,0','2,1']){delete ZD[k]._ter;delete ZD[k]._foes}}
  if(z.final){S.done=true;persist();whenFree(()=>{if(!G)return;G.paused=true;modal(`<h2>Aldoria est libérée</h2><p class="lore">Le maître d'armes est tombé, le roi aussi. Au village, une tombe attend enfin quelqu'un qui se souvienne d'elle.</p><p class="help">Fin du prototype : niveau ${S.lvl}, ${S.pts} étoiles. Tu peux continuer à explorer.</p><div class="row"><button class="primary" data-m="resume">Continuer</button><button data-m="home">Accueil</button></div>`)})}
  persist()}

/* =====================================================================
   COMMANDES
   ===================================================================== */
const travelKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']);
if(settings.alchemy){travelKeys.delete('KeyA');travelKeys.add('KeyQ');travelKeys.add('KeyZ')}
function travelCode(event){
  const letter=event.key?.toLowerCase();
  return settings.alchemy&&/^[azqsdw]$/.test(letter)?'Key'+letter.toUpperCase():event.code;
}
function worldMapLayout(vw,vh){
  const ar=WW/WH,cw=Math.min(vw*0.9/COLS,(vh*0.8/ROWS)*ar),ch=cw/ar,ox=(vw-cw*COLS)/2,oy=(vh-ch*ROWS)/2+6;
  return {cw,ch,ox,oy};
}
function useWorldMapPoint(e){
  if(!S.test){setWorldMap(false);return}
  const rect=cv.getBoundingClientRect();
  const x=(e.clientX-rect.left)*G.vw/rect.width,y=(e.clientY-rect.top)*G.vh/rect.height;
  const {cw,ch,ox,oy}=worldMapLayout(G.vw,G.vh);
  const column=Math.floor((x-ox)/cw),row=Math.floor((y-oy)/ch);
  const zone=Object.values(ZD).find(z=>!z.hidden&&z.c===column&&z.r===row);
  if(!zone)return;
  const radius=G.p.r||16;
  const target={x:(x-(ox+zone.c*cw))*WW/cw,y:(y-(oy+zone.r*ch))*WH/ch,r:radius};
  clampW(target);
  const rocks=allRocks(zone);
  const free=(p)=>p.x>=radius&&p.y>=radius&&p.x<=WW-radius&&p.y<=WH-radius&&rocks.every(k=>Math.hypot(k.x-p.x,k.y-p.y)>=radius+k.r);
  let pos=free(target)?target:null;
  for(let d=8;!pos&&d<=Math.hypot(WW,WH);d+=12){
    const steps=Math.ceil(2*Math.PI*d/18);
    for(let i=0;i<steps;i++){
      const a=i*2*Math.PI/steps,p={x:target.x+d*Math.cos(a),y:target.y+d*Math.sin(a)};
      if(free(p)){pos=p;break}
    }
  }
  if(!pos)return;
  if(zone.id!==G.zid)enterZone(zone.id,pos);
  else {G.p.x=pos.x;G.p.y=pos.y;for(const ally of G.A){ally.x=pos.x;ally.y=pos.y}}
  G.p.roll=null;G.p.recoil=null;G.p.hist=[];G.p.histT=0;
  setWorldMap(false);camera(true);saveNow();
}
function setWorldMap(open){
  G.mapOpen=open;$('#scr-game').classList.toggle('map-open',open);
  if(settings.alchemy)renderMapNavigation(open);
  for(const code of keys)if(!travelKeys.has(code))keys.delete(code);
  joy=null;G.skillAim=null;G.chg=null;G.mdown=false;
}
addEventListener('keydown',e=>{
  if(e.target.closest?.('.graphics, #showFrameRate')&&e.code!=='Escape')return;
  if(workshop&&e.target.closest?.('#balance-form'))return;
  if(G&&G.invOpen){if((G.journal||G.alchemyMenu)&&isMapKey(e)&&!e.repeat){closeInv();setWorldMap(true);return}if((e.code==='KeyE'||e.code==='Escape'||(G.armOpen&&e.code==='KeyF'))&&!e.repeat)closeInv();return}
  if(!G||!$('#scr-game').classList.contains('on')){if(e.code==='Escape'&&$('#scr-tree').classList.contains('on')&&G)closeTree();return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(G.conversation&&conversationInput(e))return;
  if(G.dlg){if(!e.repeat&&['KeyF','Space','Enter','NumpadEnter'].includes(e.code))nextDlg();if(e.code==='Escape')nextDlg(true);return}
  const code=travelCode(e);
  if(G.mapOpen){if(!e.repeat&&(isMapKey(e)||e.code==='Escape'))setWorldMap(false);else if(travelKeys.has(code))keys.add(code);return}
  keys.add(code);
  if(G.paused||G.over){if(e.code==='Escape'&&G.paused&&!$('#modal').hidden&&G.pauseMenu)togglePause();return}
  if(settings.alchemy&&code==='KeyA'){if(!e.repeat){G.alchemyAim=null;G.skillAim=null;G.alchemyBelt=!G.alchemyBelt;buildHud()}return}
  const d=e.code.match(/^(?:Digit|Numpad)([1-4])$/);if(d&&!e.repeat){touchMode=false;if(G.alchemyBelt)alchemyBeginThrow(+d[1]-1,e.code);else beginAim(+d[1]-1,e.code)}
  if(['Escape','KeyE','KeyF','KeyT'].includes(e.code))G.skillAim=null;
  if(e.code==='KeyE'&&!e.repeat){if(settings.alchemy)openAlchemyMenu();else openInv();if(G.invOpen)completeBromExercise('inventaire')}
  if(e.code==='KeyR'&&!e.repeat&&!(G.p.parryReady>G.t)&&!G.p.stun&&!G.p.roll){G.p.parryUntil=G.t+0.19;G.p.parryReady=G.t+1.15;fx('ring',G.p.x,G.p.y,34,signals.parry,0.2)}
  if(e.code==='Space'&&!e.repeat)roll();
  if(e.code==='KeyF'&&!e.repeat)interact();
  if(isMapKey(e)&&!e.repeat){setWorldMap(true);completeBromExercise('carte');playCue('menu')}
  if(e.code==='KeyT'&&!e.repeat){openTree();if($('#scr-tree').classList.contains('on'))completeBromExercise('etoiles')}
  if(e.code==='Escape')togglePause()});
addEventListener('keyup',e=>{keys.delete(travelCode(e));if(settings.alchemy)alchemyReleaseThrow(e.code);finishAim(e.code)});
addEventListener('blur',()=>{keys.clear();if(G){G.skillAim=null;G.alchemyAim=null;G.mdown=false;G.chg=null}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse.x=e.offsetX;mouse.y=e.offsetY;mouse.on=true;touchMode=false}if(joy&&e.pointerId===joy.id){joy.dx=e.clientX-joy.x;joy.dy=e.clientY-joy.y}});
cv.addEventListener('pointerdown',e=>{if(G?.conversation){
  if(!settings.freeConversation)return;
  if(e.pointerType==='mouse'){
    if(e.button!==0)return;
    endConversation();
  }
}if(settings.dialogues&&G?.dlg)return;if(G&&G.mapOpen&&e.pointerType==='mouse'){if(!S.test||e.button===0)useWorldMapPoint(e);return}if(e.pointerType!=='mouse'){touchMode=true;if(!joy){joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};cv.setPointerCapture(e.pointerId)}}else{mouse.x=e.offsetX;mouse.y=e.offsetY;mouse.on=true;touchMode=false;if(e.button===0&&G&&!G.dlg&&!G.paused){
  const aim=G.skillAim;
  if(aim&&AB[aim.id]?.k==='target'){finishAim(aim.owner);return}
  if(G.illusion&&![...keys].some(key=>/^(?:Digit|Numpad)[1-4]$/.test(key))){
    G.illusion.goal=aimPoint();G.mdown=false;G.chg=null;return;
  }
  G.mdown=true;cv.setPointerCapture(e.pointerId)
}}});
addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&e.button===0&&G){G.mdown=false}});
addEventListener('pointermove',updateAimPointer);
addEventListener('pointerup',e=>{if(e.button===0){updateAimPointer(e);finishAim(e.pointerId)}});
addEventListener('pointercancel',e=>{if(G?.skillAim?.owner===e.pointerId)G.skillAim=null});
addEventListener('pointerdown',e=>{if(e.button===2&&(G?.skillAim||G?.alchemyAim)){G.skillAim=null;G.alchemyAim=null;e.preventDefault()}},true);
cv.addEventListener('contextmenu',e=>e.preventDefault());
const endJoy=e=>{if(joy&&e.pointerId===joy.id){const tap=e.type==='pointerup'&&!joy.dragged&&Math.hypot(e.clientX-joy.x,e.clientY-joy.y)<8;joy=null;if(G?.mapOpen&&tap)useWorldMapPoint(e)}};
cv.addEventListener('pointerup',endJoy);cv.addEventListener('pointercancel',endJoy);
$('#pauseBtn').onclick=()=>togglePause();
const fullscreenDoc = window.ipc ? document : window.parent.document;
const fullscreenActive=()=>Boolean(fullscreenDoc.fullscreenElement||fullscreenDoc.webkitFullscreenElement);
const fullscreenLabel=()=>fullscreenActive()?'Quitter le plein écran':'Plein écran';
function syncFullscreenButton(){
  const button=document.querySelector('[data-m="fullscreen"]');
  if(button)button.textContent=fullscreenLabel();
}
async function toggleGameFullscreen(){
  const active=fullscreenActive(),target=active?fullscreenDoc:fullscreenDoc.documentElement;
  const change=active?(target.exitFullscreen||target.webkitExitFullscreen):(target.requestFullscreen||target.webkitRequestFullscreen);
  if(!change)return;
  try{await change.call(target)}catch{
    const info=document.querySelector('[data-fullscreen-status]');
    if(info)info.textContent='Le navigateur a refusé le changement de plein écran.';
  }
  syncFullscreenButton();
}
fullscreenDoc.addEventListener('fullscreenchange',syncFullscreenButton);
fullscreenDoc.addEventListener('webkitfullscreenchange',syncFullscreenButton);

/* esquive : roulade courte, intouchable 0,3 s */
const DODGE_RECHARGE=1.4;
const dodgeFill=document.querySelector("#dodgeFill");
function updateDodgeMeter(remaining){
  const fraction=Math.max(0,Math.min(1,1-remaining/DODGE_RECHARGE));
  dodgeFill.style.transform=`scaleX(${fraction})`;
  dodgeFill.parentElement.setAttribute("aria-valuenow",Math.round(fraction*100));
}
function roll(){const p=G.p;if(p.rollCd>0||p.stun>0||p.chan||p.root>0)return;if(movementBlockedAt(G.l,p.x,p.y)){say('Impossible d’esquiver sur ce terrain.',1.2);return}
  let mx=0,my=0;if(keys.has('KeyW')||keys.has('KeyZ')||keys.has('ArrowUp'))my--;if(keys.has('KeyS')||keys.has('ArrowDown'))my++;if(!settings.alchemy&&keys.has('KeyA')||keys.has('KeyQ')||keys.has('ArrowLeft'))mx--;if(keys.has('KeyD')||keys.has('ArrowRight'))mx++;
  if(joy){mx=joy.dx;my=joy.dy}let a=Math.hypot(mx,my)>0.1?Math.atan2(my,mx):p.face;
  perceiveCombat('retreat',a);
  p.perfectRoll=false;p.roll={a,t:0.22};p.rollT=0.3;p.inv=Math.max(p.inv,0.3);p.rollCd=DODGE_RECHARGE;updateDodgeMeter(p.rollCd);for(let q=0;q<6;q++)G.F.push({type:'smk',x:p.x,y:p.y+10,vx:(AldoriaVisual.random()-0.5)*60,vy:(AldoriaVisual.random()-0.5)*30,col:signals.dust,s:5,t:0,dur:0.45})}

/* inventaire (touche A) : torche et potions */
function isMapKey(e){return !e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key?.toLowerCase()==='m'}
function openInv(){if(!G||G.dlg||G.over)return;G.mapOpen=false;G.skillAim=null;G.paused=true;G.invOpen=true;keys.clear();G.mdown=false;G.chg=null;
  openJournal('Profil')}
function packContents(){
  const pots=G.bag.map((id,i)=>`<li><b>⚗</b><span style="flex:1">${potName(id)}${XPOT[id]?' <span class="help">('+XPOT[id].d+')</span>':''}</span><button data-m="inv-pot-${i}" ${G.bagUsed[i]?'disabled':''}>${G.bagUsed[i]?'Utilisée':'Utiliser'}</button></li>`).join('');
  const torch=S.items.torch?`<li><b>🔥</b><span style="flex:1">Torche${S.items.torchOn===false?' (éteinte)':' (allumée)'}</span><button data-m="inv-torch">${S.items.torchOn===false?'Allumer':'Éteindre'}</button></li>`:'';
  return `<div class="pack"><section><h3>Équipement</h3><p>${WNAME[weaponClass()]}</p><h3>Capacités équipées</h3>${G.slots.filter(Boolean).map(id=>`<button data-skill="${id}">${B[id].name}</button>`).join(' ')||'<p>Aucune capacité équipée.</p>'}</section><canvas id="heroPortrait" width="280" height="280" aria-label="Personnage équipé"></canvas><section><h3>Sacoche</h3>${torch||pots?`<ul>${torch}${pots}</ul>`:'<p>Ta sacoche est vide.</p>'}</section></div>`;}
function profileContents(){
  const s=G.st,p=G.p,weapon=WPN[weaponClass()]||WPN.C,kind=rangedKind(),heavy=p.buffs.heavy?2:1;
  const scale=BASE*heavy*mult(kind==='mag'?staffEl():kind||'mel');
  const damage=kind?Math.round(scale*0.85*(kind==='mag'?1.3:1))+' – '+Math.round(scale*1.35*1.8*(kind==='mag'?1.3:1)):Math.round(scale*weapon.dmg);
  const rows=[['PV',Math.ceil(p.hp)+' / '+s.hpMax],['Armure physique',Math.ceil(p.arm)+' / '+s.arm],['Armure magique',Math.ceil(p.marm)+' / '+s.marm],['Dégâts par coup · '+WNAME[weaponClass()],damage],['Chance de critique',s.crit+' %'],['Dégâts critiques','× '+(1+s.critDmg/100).toLocaleString('fr-FR')],['Esquive',s.dodge+(p.inForest&&has('V11')?20:0)+' %'],['Parade',s.parry+' %'],['Esquive des projectiles',s.pdodge+' %'],['Vitesse de marche sur terrain libre',Math.round(200*(1+s.mv/100))+' unités/s'],['Vitesse d’attaque',(1/basicAttackInterval(kind,weapon)).toLocaleString('fr-FR',{maximumFractionDigits:2})+' att./s'],['Régénération de base',s.regen+' % des PV/s']];
  return '<p>Niveau '+S.lvl+'</p><dl class="sheet">'+rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')+'</dl>';
}
function journalNav(tab){
  return '<nav class="journalNav" aria-label="Menu du personnage">'+['Profil','Inventaire','Arbre','Bestiaire'].map(name=>`<button data-tab="${name}" aria-current="${name===tab?'page':'false'}">${name}</button>`).join('')+'</nav>';
}
function bestiaryContents(){
  const cards=Object.entries(ET).filter(([type])=>S.seen[type]).map(([type,mob])=>{
    const n=fieldNotes(type);
    return '<article><h3>'+mob.n+'</h3><p>'+mob.desc+'</p><p>'+n.habitats.join(' · ')+'</p><p>Victoires : '+n.kills+
      '</p><p>Faiblesses découvertes : '+(n.weaknesses.join(', ')||'à découvrir')+
      '</p>'+(n.moves.length?'<p>Gestes observés : '+n.moves.map(m=>moveLabel(m)).join(', ')+'</p>':'')+
      (n.kills?'<p>PV de base : '+mob.hp+' · Dégâts de base : '+mob.dmg+'</p>':'')+
      '<button data-study="'+type+'">Observer en mouvement</button></article>';
  });
  return '<div class="bestiary">'+(cards.join('')||'<p>Approche une créature pour ouvrir sa fiche.</p>')+'</div>';
}
function moveLabel(move){
  return ({slash:'taille',combo:'enchaînement',guard:'garde',dashchain:'ruées',shot:'tir',fan:'salve',lunge:'estoc',leap:'bond',beam:'rayon',starfall:'pluie d’étoiles',summon:'invocation',heavy:'frappe lourde',charge:'charge',bite:'morsure',rake:'griffes',dive:'plongeon',howl:'hurlement',arena:'arène',slam:'onde de choc',throwBlade:'lame lancée',fissure:'fissure',icicle:'pics de glace'})[move]||move;
}
document.addEventListener('click',event=>{
  const type=event.target.closest('[data-study]')?.dataset.study;
  if(!type||G?.journal!=='Bestiaire'||!S.seen[type])return;
  modal('<h2>'+ET[type].n+'</h2><canvas id="studyPortrait" width="240" height="160"></canvas>'+journalNav('Bestiaire'));
  drawStudy($('#studyPortrait'),type);
});
function openJournal(tab){
  playCue('menu');
  G.journal=tab;
  const tree=$('#scr-tree');
  tree.classList.toggle('reading',tab==='Arbre');
  $('#readNav')?.remove();
  if(tab==='Arbre'){
    closeModal();show('scr-tree');tree.insertAdjacentHTML('afterbegin','<div id="readNav">'+journalNav(tab)+'</div>');
    $('#trainTxt').textContent='Consulte les compétences. Rends-toi à une source pour dépenser tes étoiles.';
    renderTree();requestAnimationFrame(()=>{if(!vb.inited){viewAll();vb.inited=1}else setVB()});return;
  }
  show('scr-game');resize();
  const contents=tab==='Profil'?profileContents():tab==='Inventaire'?packContents():
    bestiaryContents();
  modal(journalNav(tab)+'<h2>'+tab+'</h2>'+contents+'<div class="row"><button data-m="inv-close">Retour au jeu (E)</button></div>');
  const portrait=$('#heroPortrait');
  if(portrait)drawJournalHero(portrait);
}
document.addEventListener('click',event=>{
  if(!G?.journal)return;
  const pin=event.target.closest('[data-pin]');
  if(pin&&G.journal==='Arbre'){S.pinned=S.pinned===pin.dataset.pin?null:pin.dataset.pin;persist();renderTree();return}
  const button=event.target.closest('[data-tab],[data-skill]');
  if(!button)return;
  if(button.dataset.skill)sel=button.dataset.skill;
  openJournal(button.dataset.tab||'Arbre');
});
function closeInv(){if(!G||!G.invOpen)return;if(settings.alchemy)closeAlchemyMenu();if(G.journal){G.journal=null;$('#readNav')?.remove();$('#scr-tree').classList.remove('reading');show('scr-game');resize()}G.invOpen=false;G.armOpen=false;closeModal();G.paused=false;last=performance.now();window.aldoriaHost.clockActive = true}

/* armurier (un par village) : le seul endroit où l'on change d'arme */
const WFROM={C:'Combattant',R:'Archer',S:'Magicien ou Druide',V:'Voleur',L:'Lancier'};
function openArmory(v,weaponsOnly=false){if(!G||G.dlg||G.over)return;completeBromExercise('armurerie');v.face=Math.atan2(G.p.y-v.y,G.p.x-v.x);G.paused=true;G.invOpen=true;G.armOpen=true;keys.clear();G.mdown=false;G.chg=null;
  if(settings.alchemy&&!weaponsOnly){openAlchemyMenu('forge');G.alchemyMenu.smith=v;return}
  const av=weaponsAvail(),cur=weaponClass();
  const rows=WLIST.map(w=>{const ok=av.includes(w),eq=cur===w;return `<li><b>⚔</b><span style="flex:1">${WNAME[w]} <span class="help">(${WFROM[w]})</span></span><button data-m="arm-${w}" ${eq||!ok?'disabled':''}>${eq?'Équipée':ok?'Prendre':'Pas apprise'}</button></li>`}).join('');
  modal(`<h2>${v.n}</h2><p>« ${av.length>1?'Laquelle tu veux aujourd\'hui ?':'Apprends une autre voie dans l\'Arbre aux Étoiles, et je t\'aurai l\'arme qui va avec.'} »</p><p class="help">Arme actuelle : <b>${WNAME[cur]}</b>. On ne change d'arme que chez l'armurier d'un village.</p><ul>${rows}</ul><div class="row"><button class="primary" data-m="inv-close">Fermer (F)</button></div>`)}

/* interactions : villageois, source, coffres */
function interactables(){
  const z=G.l,p=G.p,out=settings.alchemy?alchemyInteractables():[];
  for(const v of G.V||[])if(v.hp>0&&!(G.l.raid&&S.raid.st==='on'))out.push({x:v.x,y:v.y,r:72,label:settings.dialogues&&hasConversation(v)?`Parler à ${v.n}`:v.smith?`Changer d'arme avec ${v.n}`:`Parler à ${v.n}`,go:()=>v.smith&&!(settings.dialogues&&hasConversation(v))?openArmory(v):talkTo(v)});
  for(const pt of z.portals||[])out.push({x:pt.x,y:pt.y,r:90,label:pt.label,go:()=>usePortal(pt)});
  for(const c1 of z.caves||[])out.push({x:c1.x,y:c1.y,r:90,label:'Entrer dans la grotte',go:()=>usePortal({to:c1.to,at:c1.at||{x:200,y:930}})});
  if(z.witch&&S.witch!=='hostile'&&z.houses&&z.houses[0])out.push({x:z.houses[0].x,y:z.houses[0].y+60,r:200,label:settings.dialogues?"Crier : « Il y a quelqu'un ? »":'Crier devant la cabane',go:callWitch});
  if(z.fountain)out.push({x:z.fountain.x,y:z.fountain.y,r:80,label:'Se reposer à la source · <kbd>T</kbd>Arbre aux Étoiles',go:rest});
  if(z.chest&&!S.opened[z.chest.id]&&dist(p,z.chest)<105&&los(p,z.chest))out.push({x:z.chest.x,y:z.chest.y,r:70,label:'Ouvrir le coffre',go:()=>openChest(z.chest)});
  return out.filter(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.r)}
function interact(){const o=interactables()[0];if(o)o.go()}
function rest(){const p=G.p,s=G.st;p.hp=s.hpMax;p.arm=s.arm;p.marm=s.marm;p.dot=[];if(!settings.alchemy)G.bagUsed=G.bag.map(()=>false);S.spawn={z:G.zid,x:G.l.fountain.x,y:G.l.fountain.y};
  fx('ring',p.x,p.y,60,signals.fountain);fx('ring',p.x,p.y,100,GOLD);say(settings.alchemy?'Tu te reposes à la source : PV et défenses restaurés.':'Tu te reposes à la source : PV, défenses et potions rechargés. Tu reviendras ici si tu tombes.',3.2);saveNow()}
function usePortal(pt){if(!G||G.over)return;enterZone(pt.to,{x:pt.at.x,y:pt.at.y})}
function witchResume(){closeModal();if(G){G.paused=false;last=performance.now();window.aldoriaHost.clockActive = true}}
function callWitch(){if(settings.dialogues){callWesternWitch();return}keys.clear();G.mdown=false;G.chg=null;G.paused=true;
  if(S.witch==='friend'){modal(`<h2>La sorcière</h2><p class="lore">« Je t'ai tout donné, petit. Va. »</p><div class="row"><button class="primary" data-m="wch-end">Partir</button></div>`);return}
  modal(`<h2>La cabane de la sorcière</h2><p class="lore">Tu cries devant la porte. Elle s'ouvre en grinçant. « Qu'est-ce que vous voulez ? »</p><div class="row"><button class="primary" data-m="wch-who">Qui êtes-vous ?</button><button data-m="wch-kill">Je vais vous tuer, comme je tuerai tous les autres.</button><button data-m="wch-sorry">Excusez-moi, désolé du dérangement.</button></div>`)}
function witchTalk(m){
  const say2=(t,btns)=>modal(`<h2>La sorcière</h2><p class="lore">${t}</p><div class="row">${btns}</div>`);
  if(m==='sorry'){say2('« Passez votre chemin, alors. Le sentier monte vers le nord. »','<button class="primary" data-m="wch-end">Continuer</button>');return}
  if(m==='who'){say2('« Qui je suis ? Une vieille femme que les soldats du roi ont chassée de son village. Ici, la brume me protège. Et vous, vous venez pour quoi ? »','<button class="primary" data-m="wch-mother">« Pour venger ma mère. Le roi l\'a tuée. »</button><button data-m="wch-power">« Pour votre pouvoir. Donnez-le-moi. »</button><button data-m="wch-leave">« Pour rien. Je m\'en vais. »</button>');return}
  if(m==='mother'){S.items.phoenix=1;S.witch='friend';persist();modal(`<h2>La sorcière</h2><p class="lore">Elle se tait longtemps. « Alors tu es de ceux qui n'ont plus rien à perdre. Prends ceci : le collier du phénix. Il te relèvera une fois, avec toute ta vie. Une seule fois. »</p><p class="help">Collier du phénix obtenu : en cas de mort, tu te relèves avec 100 % de tes PV. Usage unique, il ne se recharge pas.</p><div class="row"><button class="primary" data-m="wch-end">Merci</button></div>`);return}
  if(m==='power'){say2('« Du pouvoir ? On ne le prend pas aux vieilles femmes. »','<button class="primary" data-m="wch-fight">Se battre</button><button data-m="wch-end">Renoncer</button>');return}
  if(m==='leave'){say2('« Alors va. Et ne reviens pas crier chez moi. »','<button class="primary" data-m="wch-end">Partir</button>');return}
  if(m==='kill'||m==='fight'){witchHostile();return}
  if(m==='end')witchResume()}
function witchHostile(){const z=G.l;S.witch='hostile';delete z._foes;const e=spawnE('sorciere',z.witch.x,z.witch.y,{idx:0,idle:'post'});witchResume();say('La sorcière attaque !',2.5);persist()}
function openChest(ch){if(settings.alchemy){if(!alchemyChest(ch))say('Le sac est plein.',2);return}S.opened[ch.id]=1;const g=ch.gift;let t='';
  if(g.star){S.pts+=g.star;t=`Coffre caché : +${g.star} étoile${g.star>1?'s':''} !`}
  if(g.item==='celeste'){S.items.celeste=1;t='Coffre caché : l\'épée céleste ! Elle portera plus loin et lancera une onde (effet à venir).'}
  if(g.item==='torch'){S.items.torch=1;t='Coffre caché : une torche ! Les grottes seront moins noires.'}
  if(g.plan){S.plans.push(g.plan);t=`Coffre caché : le plan de l'${XPOT[g.plan].name.replace(/^Élixir/,'Élixir').toLowerCase()}. `+(has('AL1')?'Tu pourras le mettre dans ta sacoche à une source (arbre, touche T).':'Il te faudra la sacoche d\'alchimiste (Druide) pour le préparer.')}
  for(let q=0;q<22;q++){const a=AldoriaVisual.random()*6.28,v=60+AldoriaVisual.random()*160;G.F.push({type:'fl',x:ch.x,y:ch.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,col:q%2?signals.suspicion:signals.guard,s:4,t:0,dur:0.9})}
  queueSay([[t,4]]);saveNow()}

/* arbre : on n'y dépense ses étoiles qu'auprès d'une source (touche T) */
function atSource(){const f=G&&G.l&&G.l.fountain;return !!f&&dist(G.p,f)<140}
function openTree(){
  if(!G||G.dlg)return;
  if(!atSource()){say('L\'Arbre aux Étoiles ne pousse qu\'auprès d\'une source : Hameau de Brune ou Bourg-Lanterne.',3);return}
  if(S.pinned&&B[S.pinned]){sel=S.pinned;const node=B[sel];view(node.x,node.y,600);vb.inited=1}
  G.paused=true;saveNow();G.avBefore=weaponsAvail();
  $('#trainTxt').textContent='Tu es à la source : dépense tes étoiles. Chaque niveau gagné, chaque zone libérée et certains coffres t\'en donnent.';
  show('scr-tree');renderTree();requestAnimationFrame(()=>{if(!vb.inited){viewAll();vb.inited=1}else setVB()})}
function closeTree(){
  if(!G)return;const ratio=G.p.hp/G.st.hpMax;G.st=heroStats();G.prof=heroProfile();G.p.hp=Math.min(G.st.hpMax,Math.max(G.p.hp,ratio*G.st.hpMax));G.p.arm=Math.min(G.p.arm,G.st.arm);G.p.marm=Math.min(G.p.marm,G.st.marm);
  G.slots=S.slots.slice();G.bag=S.bag.slice();G.bagUsed=G.bag.map((_,i)=>!!G.bagUsed[i]);G.cds=[0,0,0,0];G.chg=null;G.mdown=false;
  S.weapon=weaponClass();const nw=weaponsAvail().filter(w=>WLIST.includes(w)&&w!==S.weapon&&!(G.avBefore||[]).includes(w));
  if(nw.length&&G.V&&G.V.some(v=>v.smith))say(`Nouvelle arme possible : ${nw.map(w=>WNAME[w].toLowerCase()).join(', ')}. Va la prendre chez l'armurier.`,3.5);
  G.A=[];makeAllies();buildHud();show('scr-game');resize();G.paused=false;last=performance.now();window.aldoriaHost.clockActive = true}
$('#backGame').onclick=()=>G?.journal?closeInv():closeTree();

function openWorkshop(){
  if(G){
    G.paused=true;G.pauseMenu=false;G.skillAim=null;G.chg=null;G.mdown=false;
  }
  keys.clear();
  const cfg=workshop.config;
  const number=(name,label,min,max,step=1)=>`<label>${label}<input name="${name}" type="number" min="${min}" max="${max}" step="${step}" value="${cfg[name]}" required></label>`;
  const results=workshop.results.map(r=>`<tr title="${r.lineup} · Héros : ${r.config.heroHp} PV de base · Sorts ×${r.config.spellPower}"><td>${r.role}</td><td>${r.level}</td><td>${r.result}</td><td>${r.time.toFixed(1)} s</td><td>${r.hits}</td><td>${r.hp}/${r.maxHp}</td><td>${r.xp} XP · ${r.stars} ★</td></tr>`).join('');
  modal(`<h2>${monsterLab?'Atelier des monstres':'Atelier d’équilibrage'}</h2>
    ${settings.webSlot && window.parent===window.top ? '<a href="../../ateliers/" target="_top">Espace concepteur</a>' : ''}
    <p class="help">Cour de Brune · ${monsterLab?'Essai de comportement.':'Duel contre un troll.'} La classe de départ est offerte. Le niveau fixe le budget d’étoiles des autres compétences.</p>
    <form id="balance-form">
      ${monsterLab?'<section id="monster-editor"></section>':''}
      ${monsterLab?`<div class="monster-scene"><label>Terrain <select name="arena">${Object.entries(MonsterAI.arenas).map(([id,a])=>`<option value="${id}" ${(cfg.arena||'court')===id?'selected':''}>${a.name}</option>`).join('')}</select></label>
      <label><input type="checkbox" name="observeIdle" ${cfg.observeIdle?'checked':''}>Commencer hors combat</label>
      <label><input type="checkbox" name="debug" ${cfg.debug?'checked':''}>Afficher les décisions et les détours</label>
      <label><input type="checkbox" name="slow" ${cfg.slow?'checked':''}>Ralenti × 0,25</label></div>`:''}
      <div class="balance-grid">
        <label>Classe<select name="role">${Object.entries(workshop.classes).map(([id,c])=>`<option value="${id}" ${id===cfg.role?'selected':''}>${c.name}</option>`).join('')}</select></label>
        ${number('level','Niveau de départ',1,99)}
        ${number('heroHp','PV de base du héros',1,100000)}
        ${monsterLab?'':number('enemyHp','PV du monstre',1,100000)}
        ${monsterLab?'':number('enemyDamage','Dégâts de base du monstre',0,10000,.1)}
        ${monsterLab?'':number('enemyXp','XP du monstre',0,10000)}
        ${number('enemyStars','Étoiles du monstre',0,1000)}
        ${number('spellPower','Puissance des sorts (×)',0,10,.05)}
      </div>
      <div class="balance-grid" id="balance-loadout"></div>
      <p data-balance-error role="alert" class="help"></p>
      <div class="row"><button type="submit" class="primary">${G?'Relancer le combat':'Lancer le combat'}</button>
        ${monsterLab&&G?.duel&&!G.duel.result?'<button type="button" data-step>Avancer d’une image</button>':''}
        ${G&&!G.over&&!G.duel?.result?'<button type="button" data-m="resume">Reprendre</button>':''}</div>
    </form>
    ${results?`<div class="balance-results"><table><caption>Derniers duels</caption><thead><tr><th>Classe</th><th>Niv.</th><th>Issue</th><th>Temps</th><th>Coups reçus</th><th>PV</th><th>Gains</th></tr></thead><tbody>${results}</tbody></table></div>`:''}`);
  const form=$('#balance-form');
  if(monsterLab)form.querySelector('[data-step]')?.addEventListener('click',()=>{
    if(!G?.duel||G.duel.result)return;
    G.paused=false;
    update(1/30);
    if(!G.duel?.result){G.paused=true;draw();openWorkshop();document.querySelector('[data-step]')?.focus()}
  });
  if(monsterLab)MonsterEditor.mount(form.querySelector('#monster-editor'),monsterRoster,ET,G?.duel?.actors||[]);
  const draft={...workshop.loadouts};
  const renderLoadout=()=>{
    const role=form.elements.role.value;
    const active=N.filter(n=>n.c===role&&AB[n.id]&&!RETIRED.has(n.id)&&n.t!=='l'&&!n.br.includes('secret'));
    $('#balance-loadout').innerHTML=Array.from({length:4},(_,i)=>`<label>Sort ${i+1}<select name="spell${i}"><option value="">Vide</option>${active.map(n=>`<option value="${n.id}" ${draft[role][i]===n.id?'selected':''}>${n.name}</option>`).join('')}</select></label>`).join('');
  };
  form.addEventListener('change',event=>{
    if(event.target===form.elements.role)renderLoadout();
    else if(event.target.name.startsWith('spell')){
      draft[form.elements.role.value]=Array.from({length:4},(_,i)=>form.elements['spell'+i].value);
    }
  });
  renderLoadout();
  form.addEventListener('submit',startWorkshopDuel);
  if(monsterLab){
    form.querySelector('[data-actor]').focus({preventScroll:true});
    $('#mbox').scrollTop=0;
  }else form.elements.role.focus();
}

function placeWorkshopReserve(){
  const caller=G.E.find(e=>e.behaviors?.includes('rally'));
  if(!caller)return null;
  const ally=G.E.find(e=>e!==caller&&acceptsRally(e)&&!e.behaviors.includes('territory'));
  if(!ally)return null;
  const away=Math.atan2(caller.y-G.p.y,caller.x-G.p.x);
  for(let i=0;i<12;i++){
    const angle=away+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/6;
    const radius=TUNING.rally_radius*.85;
    const x=caller.x+Math.cos(angle)*radius,y=caller.y+Math.sin(angle)*radius;
    if(x<60||y<60||x>WW-60||y>WH-60||rockAt(G.l,x,y,ally.r+12)||movementBlockedAt(G.l,x,y))continue;
    if(dist({x,y},G.p)<ally.d.det+30||G.E.some(o=>o!==ally&&dist(o,{x,y})<525))continue;
    if(!ally.d.fly&&allRocks(G.l).some(k=>!(k.riv&&ally.d.swim)&&segDist(k,x,y,caller.x,caller.y)<k.r+ally.r))continue;
    ally.px+=x-ally.x;ally.py+=y-ally.y;
    ally.x=ally.hx=x;ally.y=ally.hy=y;
    return ally;
  }
  return null;
}
function startWorkshopDuel(event){
  event.preventDefault();
  const form=event.currentTarget;
  const values=new FormData(form);
  const role=values.get('role'),preset=workshop.classes[role];
  const cfg={...workshop.config,role};
  for(const field of form.querySelectorAll('.balance-grid > label > input[type=number]'))cfg[field.name]=field.valueAsNumber;
  const slots=Array.from({length:4},(_,i)=>values.get('spell'+i)||null);
  const builds=new Set(['root',preset.entry]);
  for(const id of new Set(slots.filter(Boolean))){
    const route=selectedRoute(id);
    if(route)for(const node of route.nodes)builds.add(node);
  }
  const error=$('[data-balance-error]');
  if(monsterLab){try{monsterRoster.forEach(MonsterEditor.validate)}catch(err){error.textContent=err.message;return}}
  if(slots.filter(Boolean).some(id=>!builds.has(id))||
      [...builds].some(id=>!reqOk(B[id],builds)||B[id].excl.some(cls=>[...builds].some(other=>B[other].c===cls))||builds.has(SKILL_CHOICES[id]))){
    error.textContent='Ces sorts ne peuvent pas être équipés ensemble.';
    return;
  }
  if(slots.filter(Boolean).length!==new Set(slots.filter(Boolean)).size){
    error.textContent='Choisis un sort différent pour chaque emplacement.';
    return;
  }
  const required=[...builds].reduce((sum,id)=>sum+cost(B[id]),0);
  const stars=(cfg.level-1)*starsPerLevel()+cost(B[preset.entry]);
  if(required>stars){
    error.textContent=`Ces compétences coûtent ${required} étoiles. Au niveau ${cfg.level}, tu en as ${stars}.`;
    return;
  }
  if(monsterLab){
    if(new Set(monsterRoster.map(p=>p.id)).size!==monsterRoster.length){error.textContent='Chaque monstre doit avoir un identifiant distinct.';return}
    cfg.arena=values.get('arena');
    workshop.arena=MonsterAI.arenas[cfg.arena];
    workshop.lineup=structuredClone(monsterRoster);
    cfg.slow=values.get('slow')==='on';
    cfg.debug=values.get('debug')==='on';
    cfg.observeIdle=values.get('observeIdle')==='on';
  }
  workshop.config=cfg;
  workshop.loadouts[role]=slots;
  const state=fresh('facile');
  Object.assign(state,{test:true,lvl:cfg.level,pts:stars,zone:workshop.arena.zone,
    pos:{x:workshop.arena.x,y:workshop.arena.y},spawn:{z:'cour-brune',x:175,y:355},owned:builds,slots,weapon:preset.weapon});
  for(const key of Object.keys(S))delete S[key];
  Object.assign(S,state);
  keys.clear();joy=null;mouse.on=false;
  startWorld();
  if(monsterLab){
    pushOut(G.l,G.p);
    for(const actor of G.E)pushOut(G.l,actor);
    if(cfg.arena==='fire'){
      const grove=terrain(G.l).forests[0];
      if(grove)igniteForest(grove,grove.x,grove.y);
    }
    if(cfg.arena==='fog')G.totalFog=4;
  }
  if(monsterLab&&G.banner){
    const counts=new Map();
    for(const actor of G.E)counts.set(actor.profile.name,(counts.get(actor.profile.name)||0)+1);
    const lineup=[...counts].map(([name,count])=>count>1?count+' × '+name:name).join(' · ');
    G.banner.tag=lineup.length<64?lineup:'Rencontre de '+G.E.length+' adversaires';
  }
  const target=G.E[0];
  G.duel={target,actors:G.E.slice(),hits:0,xp:0,startStars:stars};
  const reserve=monsterLab?placeWorkshopReserve():null;
  if(!cfg.observeIdle){
    for(const actor of G.duel.actors)if(actor!==reserve&&!actor.behaviors?.includes('passive')&&!actor.ambush)aggro(actor,true);
  }
  closeModal();
  cv.focus();
}

function finishWorkshopDuel(result,xp){
  const duel=G.duel;
  if(duel.result)return;
  duel.result=result;
  workshop.results.unshift({
    lineup:monsterLab?duel.actors.map(e=>e.profile.name).join(' + '):'Troll',
    role:workshop.classes[workshop.config.role].name,level:workshop.config.level,
    result,time:G.t,hits:duel.hits,config:{...workshop.config},hp:Math.max(0,Math.ceil(G.p.hp)),maxHp:G.st.hpMax,
    xp,stars:S.pts-duel.startStars
  });
  workshop.results.length=Math.min(9,workshop.results.length);
  openWorkshop();
}

const sandboxStops = [
  ['Combat · Plaine de la Brune', '1,6', 800, 430],
  ['Magie · Clairière du Saule', '3,6', 800, 430],
  ['Environnement · Marais des Brumes', '0,6', 800, 430],
  ['Village · Hameau de Brune', '2,6', 800, 760]
];
function sandboxMenu(){
  if(!settings.sandbox || !S.test)return '';
  return '<details open><summary>Aldoria Sandbox</summary><div class="row">'+sandboxStops
    .map(([label],i)=>'<button data-m="sandbox-'+i+'">'+label+'</button>').join('')+'</div></details>';
}
function togglePause(){if(!G||G.over||G.conversation)return;G.paused=!G.paused;G.pauseMenu=G.paused;
  if(G.paused){saveNow();modal(`<h2>Pause</h2>${sandboxMenu()}<details><summary>Graphismes</summary><div class="graphics"></div>${S.test?'<label><input id="showFrameRate" type="checkbox" '+(showFrameRate?'checked':'')+'> Afficher les FPS</label>':''}</details>${S.test&&window.aldoriaSettings.webSlot?'<a href="../sortileges.html" target="_blank" rel="noopener">Atelier des sorts</a> · <a href="../godot-brune/?equilibrage=1" target="_blank" rel="noopener">Équilibrage à Brune</a> · <a href="../" target="_blank" rel="noopener">Versions de test</a>':''}<button data-m="hud-opacity">HUD · ${Math.round((S.hudOpacity||1)*100)} %</button><details><summary>Historique du combat</summary><p>${(G.combatHistory||[]).join(" · ")||"Aucun événement"}</p></details><button data-m="fullscreen" ${(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?'':'disabled'}>${fullscreenLabel()}</button> <span data-fullscreen-status role="status"></span><button data-m="sound" aria-pressed="${!muted}">Son : ${muted?'coupé':'activé'}</button><p class="help">${G.l.n} · niveau ${S.lvl} · ${S.pts} étoiles · Sceaux ${S.seals}/3</p><ul><li><b>⌨</b><span><kbd>ZQSD</kbd> se déplacer · <kbd>Espace</kbd> esquiver · <kbd>R</kbd> parade précise · souris viser</span></li><li><b>⚔</b><span><kbd>Clic gauche</kbd> attaquer. Arc et magie : maintiens pour viser (le cône se resserre), puis encore pour un tir puissant. Un tir puissant sur un ennemi ordinaire qui ne t'a pas vu le tue net.</span></li><li><b>◐</b><span><kbd>Maj</kbd> discrétion : tu avances lentement et on te repère de moins loin. En mêlée, un coup discret sur un ennemi ordinaire qui ne t'a pas vu le tue net.</span></li><li><b>✦</b><span><kbd>1 2 3 4</kbd> capacités · armurier d'un village (⚒) pour changer d'arme · <kbd>E</kbd> inventaire (torche, potions)</span></li><li><b>⌂</b><span><kbd>F</kbd> parler, ouvrir, se reposer · <kbd>M</kbd> carte · <kbd>T</kbd> arbre (seulement à une source)</span></li></ul>${S.test?`<p class="help"><b>Mode test</b> : étoiles illimitées, tout débloquer dans l'arbre (T), toutes les zones visibles sur la carte (M).</p><div class="row"><button data-m="t-god">${G.god?'Invincible : oui':'Invincible : non'}</button><button data-m="t-lvl">+5 niveaux</button><button data-m="t-dummy">Mannequin · DPS</button><button data-m="t-heal">Soigner</button><button data-m="t-reset">Remettre les zones à zéro</button>${settings.dialogues?'<button data-m="dialogue-tools">Tester les dialogues</button>':''}${settings.alchemy?'<button data-m="alchemy-tools">Tester les potions</button>':''}</div>`:''}<div class="row">${workshop?`<button data-m="workshop">${monsterLab?'Atelier des monstres':'Atelier d’équilibrage'}</button>`:''}<button class="primary" data-m="resume">Reprendre</button><button data-m="home">${workshop?'Quitter':'Sauvegarder et quitter'}</button></div>`)}
  else{closeModal();last=performance.now();window.aldoriaHost.clockActive = true}}
function modal(h){$('#mbox').innerHTML=h;$('#modal').hidden=false;refreshGraphics()}
function closeModal(){$('#modal').hidden=true}
$('#modal').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
  if(m.startsWith('alchemy-')){alchemyModeratorAction(m.slice(8));return}
  if(m==='dialogue-tools'){dialogueModerator();return}
  if(m.startsWith('dialogue-')){dialogueModeratorAction(m.slice(9));return}
  if(m==='workshop'&&workshop){openWorkshop();return}
  if(m==='close'){closeModal();return}
  if(m.startsWith('wch-')){witchTalk(m.slice(4));return}
  if(m==='fullscreen'){toggleGameFullscreen();return}
  if(m==='hud-opacity'){S.hudOpacity=S.hudOpacity===0.75?1:0.75;$('#scr-game .hud').style.opacity=S.hudOpacity;b.textContent='HUD · '+Math.round(S.hudOpacity*100)+' %';persist();return}
  if(m==='sound'){
    setMuted(!muted);
    b.textContent='Son : '+(muted?'coupé':'activé');b.setAttribute('aria-pressed',String(!muted));
    return;
  }
  if(settings.sandbox && S.test && m.startsWith('sandbox-')){
    const stop=sandboxStops[Number(m.slice(8))];
    if(!stop || !ZD[stop[1]])return;
    const [,zone,x,y]=stop;
    enterZone(zone,{x,y});
    pushOut(G.l,G.p);
    G.paused=false;
    G.pauseMenu=false;
    closeModal();
    saveNow();
    last=performance.now();
    window.aldoriaHost.clockActive=true;
    return;
  }
  if(m==='resume'){closeModal();if(G){G.paused=false;G.pauseMenu=false;last=performance.now();window.aldoriaHost.clockActive = true}}
  if(m==='home'){
    closeModal();if(G)saveNow();G=null;
    if(settings.preproduction){window.top.location.href=new URL('../../ateliers/',window.parent.location.href).href;return}
    if(settings.sandbox){commencerTest();return}
    goHome()
  }
  if(m==='respawn')respawn();
  if(m==='t-god'){G.god=!G.god;closeModal();G.paused=false;togglePause();return}
  if(m==='t-lvl'){for(let i=0;i<5;i++)gainXp(needXp(S.lvl)-S.xp);closeModal();G.paused=false;togglePause();return}
  if(m==='t-dummy'&&S.test){
    G.E=G.E.filter(e=>!e.dummy);
    const e=spawnE('eteint',G.p.x+Math.cos(G.p.face)*75,G.p.y+Math.sin(G.p.face)*75);
    e.dummy=true;e.summoned=true;e.d={...e.d,n:'Mannequin',armor:0,parry:0};e.hp=e.hpMax=99999;
    pushOut(G.l,e);closeModal();G.paused=false;G.pauseMenu=false;last=performance.now();window.aldoriaHost.clockActive = true;return
  }
  if(m==='t-heal'){const st=G.st;G.p.hp=st.hpMax;G.p.arm=st.arm;G.p.marm=st.marm;G.bagUsed=G.bag.map(()=>false);G.cds=[0,0,0,0];closeModal();G.paused=false;togglePause();return}
  if(m==='t-reset'){S.zs={};S.cleared={};S.opened={};S.burnt={};S.raid={st:'todo',wave:0,dead:[]};S.npcDead=[];S.seals=0;S.witch=null;for(const k in ZD){delete ZD[k]._ter;delete ZD[k]._foes}enterZone(G.zid,{x:G.p.x,y:G.p.y});closeModal();G.paused=false;togglePause();return}
  if(m==='inv-close'){closeInv();return}
  if(m==='forge-weapons'&&G.alchemyMenu?.smith){const smith=G.alchemyMenu.smith;closeAlchemyMenu();openArmory(smith,true);return}
  if(m.startsWith('arm-')){
    const w=m.slice(4);
    if(!G.armOpen||!weaponsAvail().includes(w)||w===weaponClass())return;
    if(settings.alchemy&&!alchemySwapWeapon(w)){
      if(!$('#alchemy-armory-status')){
        const notice=document.createElement('p');
        notice.id='alchemy-armory-status';
        notice.role='status';
        notice.textContent='Libère neuf cases contiguës pour ranger ton arme.';
        $('#mbox').append(notice);
      }
      return;
    }
    closeInv();
    setWeapon(w);
    if(settings.alchemy)saveNow();
    return;
  }
  if(m==='inv-torch'){S.items.torchOn=S.items.torchOn===false;closeInv();say(S.items.torchOn?'Tu allumes ta torche.':'Tu éteins ta torche.',1.5);return}
  if(m.startsWith('inv-pot-')){const i=+m.slice(8);closeInv();usePotion(i);return}
  if(m==='new-facile'||m==='new-difficile'){closeModal();newGame(m.slice(4));return}
  if(m==='tuto-yes'){modal(`<h2>Les bases</h2><ul><li><b>⌨</b><span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> pour te déplacer.</span></li><li><b>⚔</b><span><kbd>Clic gauche</kbd> pour attaquer.</span></li><li><b>★</b><span>Tu gagnes des <b>étoiles</b> en montant de niveau et en trouvant des <b>coffres</b> cachés.</span></li><li><b>✦</b><span>Avec tes étoiles, tu apprends de <b>nouvelles compétences</b> dans l'Arbre aux Étoiles (<kbd>T</kbd>, près de la source du village). Tu les lances avec <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd>.</span></li></ul><div class="row"><button class="primary" data-m="tuto-go">C'est parti</button></div>`);return}
  if(m==='tuto-skip'||m==='tuto-go'){tutoDone();return}
  if(m==='doreset'){closeModal();S.owned=new Set(['root']);S.legacySkillCosts=[];S.slots=[null,null,null];S.bag=S.bag.filter(i=>XPOT[i]);renderTree()}});

/* =====================================================================
   ACCUEIL
   ===================================================================== */
function goHome(){
  if(workshop){show('scr-home');return}
  if(settings.unification){
    show('scr-home');
    $('#hContinue').hidden=true;
    $('#hNew').textContent='Jouer en mode modérateur';
    $('#hNew').focus();
    return;
  }
  if(S.test)loadSave('aldoria-v2');
  show('scr-home');const ok=SAVED;$('#hContinue').disabled=!ok;
  const saved=ok?JSON.parse(window.aldoriaHost.storage.getItem('aldoria-v2')):null;
  $('#hSave').textContent=ok?[saved.zone && ZD[S.zone]?.n, Number.isFinite(saved.lvl) && 'niveau '+S.lvl,
    Number.isFinite(saved.pts) && S.pts+' étoile'+(S.pts>1?'s':''), saved.mode].filter(v=>typeof v==='string'&&v).join(' · '):'Aucune partie en cours';
  $(ok?'#hContinue':'#hNew').focus()}
$('#hContinue').onclick=()=>{if(SAVED)startWorld()};
function commencerTest(){if(workshop){openWorkshop();return}loadSave('aldoria-test');if(!SAVED){const f=fresh('facile');for(const k of Object.keys(S))delete S[k];Object.assign(S,f);S.test=true;if(settings.dialogues){const brom=ZD[S.zone].smith;S.pos={x:brom.x-45,y:brom.y+28}}essai?.nouvellePartie(S,selectedRoute);for(const k in ZD)S.visited[k]=1;for(const k in ZD){delete ZD[k]._ter;delete ZD[k]._foes}persist()}S.test=true;startWorld();G.god=false;if(settings.dialogues){cv.tabIndex=0;cv.focus({preventScroll:true});say('Approche un villageois et appuie sur F pour lui parler.',5);return}say('Mode test : ta vraie partie n\'est pas touchée.',3)}
$('#allOn').onclick=()=>{if(!S.test)return;const was=reveal;reveal=true;let ch=true;while(ch){ch=false;for(const n of N)if(canBuy(n)){S.owned.add(n.id);ch=true}}reveal=was;renderTree()};
$('#hNew').onclick=settings.unification ? commencerTest : ()=>modal(SAVED?`<h2>Nouvelle partie</h2><p>Êtes-vous sûr ? Les données de votre partie précédente seront perdues.</p><p class="help">Choisis la difficulté. Facile : ennemis un peu moins forts et arbre réinitialisable. Difficile : choix de l'arbre définitifs.</p><div class="row"><button class="primary" data-m="new-facile">Oui, en facile</button><button class="primary" data-m="new-difficile">Oui, en difficile</button><button data-m="close">Annuler</button></div>`:`<h2>Nouvelle partie</h2><p class="help">Facile : ennemis un peu moins forts et arbre réinitialisable. Difficile : choix de l'arbre définitifs.</p><div class="row"><button class="primary" data-m="new-facile">Facile</button><button class="primary" data-m="new-difficile">Difficile</button><button data-m="close">Annuler</button></div>`);
function newGame(mode){
  const f=fresh(mode);for(const k of Object.keys(S))delete S[k];Object.assign(S,f);
  for(const k in ZD){delete ZD[k]._ter;delete ZD[k]._foes}
  persist();startWorld();
  // tutoriel proposé au tout début ; l'introduction arrive une fois la fenêtre fermée
  G.afterTuto=[['Un soir, le roi de la contrée est passé par ton village. Il a tué ta mère.',4.5],['Ton père est un dieu. Tu l\'as prié : il n\'a pas répondu.',4.5],['Alors tu iras toi-même, et tu massacreras tous ceux qui servent le roi, jusqu\'au roi.',5],['Parle aux villageois (touche F). Ton arbre ne pousse qu\'auprès d\'une source (touche T).',5]];
  setTimeout(()=>{if(!G||!G.afterTuto)return;G.paused=true;modal(`<h2>Tutoriel</h2><p>Veux-tu qu'on t'explique les bases avant de partir ?</p><div class="row"><button class="primary" data-m="tuto-yes">Oui, explique-moi</button><button data-m="tuto-skip">Passer le tutoriel</button></div>`)},120)}
function tutoDone(){closeModal();if(!G)return;G.paused=false;last=performance.now();window.aldoriaHost.clockActive = true;if(G.afterTuto){queueSay(G.afterTuto);G.afterTuto=null}}

/* =====================================================================
   BOUCLE
   ===================================================================== */
let last=0;
let nextPaint=0;
function present(){
  const now=performance.now();
  if(graphics.fps){
    const period=1000/graphics.fps;
    // Une échéance manquée de 1 ms à 30 Hz ne doit pas coûter une image entière.
    const early=nextPaint-now;
    if(early>2 && early<=period)return;
    if(!nextPaint || early>period || early<=-period)nextPaint=now;
    nextPaint+=period;
  }else nextPaint=0;
  draw();
  if(settings.alchemy&&!G.mapOpen)drawAlchemyOverlay();
  if(G.conversation)placeConversation();
  if(!frameMeter.hidden){
    const end=performance.now();
    if(!meterStart){meterStart=end;return}
    meterFrames++;
    if(end-meterStart>=1000){
      const ms=(end-meterStart)/meterFrames;
      frameMeter.textContent=(1000/ms).toFixed(1)+' FPS · '+ms.toFixed(1)+' ms';
      meterStart=end;meterFrames=0;
    }
  }
}
function loop(now){
  if(!G||G.paused||G.over)return;
  if(G.dlg&&!settings.dialogues){last=now;validateSkillAim();camera();present();window.aldoriaHost.clockActive = true;return}
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(G.mapOpen)updateMapWalk(dt);
  else if(G.finishSlow>0){G.finishSlow-=dt;update(dt*0.45)}
  else update(dt);
  validateSkillAim();camera();recordObservations();present();window.aldoriaHost.clockActive = true}
function walkingInput(p,s){
  // déplacement
  let mx=0,my=0;
  if(keys.has('KeyW')||settings.alchemy&&keys.has('KeyZ')||keys.has('ArrowUp'))my--;if(keys.has('KeyS')||keys.has('ArrowDown'))my++;if(!settings.alchemy&&keys.has('KeyA')||settings.alchemy&&keys.has('KeyQ')||keys.has('ArrowLeft'))mx--;if(keys.has('KeyD')||keys.has('ArrowRight'))mx++;
  if(joy){const l=Math.hypot(joy.dx,joy.dy);if(l>8){joy.dragged=true;mx=joy.dx/Math.max(l,50);my=joy.dy/Math.max(l,50)}}
  const ml=Math.hypot(mx,my);
  const current=riverCurrent(G.l,p);p.inWater=!!current;
  const inF=inForest(G.l,p);p.inForest=inF;p.inMarsh=inMarsh(G.l,p);p.inSand=!p.inMarsh&&inSand(G.l,p);p.sneak=keys.has('ShiftLeft')||keys.has('ShiftRight');
  let spd=200*(!p.inMarsh&&G.l.rk!=='dirt'&&followsPath(p,G.l.roads,G.l.rw||96)?1.15:1)*(1+s.mv/100)*(p.buffs.shadow?1.5:1)*(G.l.cold?0.8:1)*(p.slow.t>0?1-p.slow.v:1)*(inF&&!has('D14')?(has('D1')?0.95:0.8):1)*(inF&&has('V11')?1.15:1)*(p.inMarsh?0.45:1)*(p.inSand?0.72:1)*(p.inWater?0.75:1)*(p.sneak?0.55:1)*(G.chg?.moveSpeedFactor ?? 1);
  return {mx,my,ml,spd,current};
}
function walkHero(p,{mx,my,ml,spd,current},dt){
  if(current){p.x+=current.x*dt;p.y+=current.y*dt;clampW(p);pushOut(G.l,p);
    if(AldoriaVisual.random()<dt*8)G.F.push({type:'smk',x:p.x,y:p.y+8,vx:current.x*.25,vy:current.y*.25,col:signals.spray,s:5,t:0,dur:.5})}
  if(ml>0&&p.stun<=0&&p.root<=0&&!p.chan){const k=Math.min(1,ml);p.x+=mx/ml*k*spd*dt;p.y+=my/ml*k*spd*dt;clampW(p);pushOut(G.l,p);if(!mouse.on||touchMode)p.face=Math.atan2(my,mx);p.still=0}else p.still+=dt;
}
function crossMapEdge(p,mx,my,ml){
  if(ml>0){if(p.x<=p.r+2&&mx<0&&tryPass('w'))return true;if(p.x>=WW-p.r-2&&mx>0&&tryPass('e'))return true;if(p.y<=p.r+2&&my<0&&tryPass('n'))return true;if(p.y>=WH-p.r-2&&my>0&&tryPass('s'))return true}
  return false;
}
function advanceRoll(p,dt){
  const dx=Math.cos(p.roll.a)*520*dt,dy=Math.sin(p.roll.a)*520*dt,f=dashFraction(p,dx,dy);
  p.roll.t-=dt;p.x+=dx*f;p.y+=dy*f;clampW(p);pushOut(G.l,p,true);
  if(f<1){p.roll=null;p.rollT=0;return}
    for(let q=0;q<graphics.dust;q++){const bx=p.x-Math.cos(p.roll.a)*(10+AldoriaVisual.random()*14),by=p.y-Math.sin(p.roll.a)*(10+AldoriaVisual.random()*14)+6;G.F.push({type:'smk',x:bx+(AldoriaVisual.random()-0.5)*14,y:by+(AldoriaVisual.random()-0.5)*14,vx:-Math.cos(p.roll.a)*40+(AldoriaVisual.random()-0.5)*30,vy:-Math.sin(p.roll.a)*40-10,col:AldoriaVisual.random()<0.5?signals.feint:signals.rollDust,s:7+AldoriaVisual.random()*6,t:0,dur:0.55+AldoriaVisual.random()*0.35})}
    if(p.roll.t<=0)p.roll=null
}
function updateMapWalk(dt){
  const p=G.p,motion=walkingInput(p,G.st);
  if(p.roll)advanceRoll(p,dt);
  else if(p.recoil)advanceRecoil(p,dt);
  else walkHero(p,motion,dt);
  crossMapEdge(p,motion.mx,motion.my,motion.ml);
  camera();
}
function update(dt){
  const p=G.p,s=G.st;G.t+=dt;G.zoneT+=dt;S.t=(S.t||0)+dt;G.force=Math.max(0,(G.force||0)-dt);G.shake=Math.max(0,(G.shake||0)-dt*30);
  if(G.msgT<=0&&G.msgQ.length){const [t,d]=G.msgQ.shift();say(t,d)}
  for(const k of Object.keys(p.buffs)){if(k==='spin')continue;p.buffs[k]-=dt;if(p.buffs[k]<=0)delete p.buffs[k]}
  p.inv=Math.max(0,p.inv-dt);p.swingT=Math.max(0,(p.swingT||0)-dt);p.stun=Math.max(0,p.stun-dt);p.root=Math.max(0,p.root-dt);p.slow.t-=dt;p.rollT-=dt;if(p.rollCd>0){p.rollCd=Math.max(0,p.rollCd-dt);updateDodgeMeter(p.rollCd)}
  for(let i=0;i<G.slots.length;i++)G.cds[i]=Math.max(0,G.cds[i]-dt*(has('TM1')?1.25:1));
  G.global.slowT-=dt;G.global.freeze=Math.max(0,G.global.freeze-dt);
  p.histT+=dt;if(p.histT>0.5){p.histT=0;p.hist.push({x:p.x,y:p.y,hp:p.hp});if(p.hist.length>10)p.hist.shift()}
  const motion=walkingInput(p,s),{mx,my,ml}=motion;
  if(G.totalFog>0)G.totalFog=Math.max(0,G.totalFog-dt);
  updateSpellEffects(dt);
  if(settings.alchemy)updateAlchemyCombat(dt);
  if(p.chan){p.chan.t-=dt;p.face=Math.atan2(p.chan.ap.y-p.y,p.chan.ap.x-p.x);if(p.stun>0){p.chan=null;say('Canalisation interrompue !',1)}else if(p.chan.t<=0){const ch=p.chan;p.chan=null;cast(ch.i,ch.ap,ch.target)}}
  advanceRecoil(p,dt);
  if(p.roll)advanceRoll(p,dt);
  else walkHero(p,motion,dt);
  if(!G.conversation&&mouse.on&&!touchMode&&!p.chan){const ap=aimPoint();p.face=Math.atan2(ap.y-p.y,ap.x-p.x)}
  if(!p.roll)pushOut(G.l,p);clampW(p);
  // cactus : ils piquent au contact
  if(!p.roll&&(G.cactT||0)<G.t)for(const k of terrain(G.l).rocks)if(k.kind==='cactus'&&Math.hypot(k.x-p.x,k.y-p.y)<k.r+p.r+5){G.cactT=G.t+0.7;absorb(6*G.dk,'proj');fx('txt',p.x,p.y-30,'Aïe !',signals.thorn,0.7);break}
  // passages vers la zone voisine
  if(crossMapEdge(p,mx,my,ml))return;
  // régénération (aucune de base) ; les barres de défense se rechargent hors combat
  let rg=s.regen;if(p.inForest&&has('D14'))rg+=2;if(has('D11')&&p.still>0.5)rg+=3;if(p.buffs.hot)rg+=5;if(has('SA4')&&!G.E.some(e=>e.hp>0&&e.state==='hunt'))rg+=1;heal(s.hpMax*rg/100*dt);if(p.buffs.flower)heal(6*dt);
  const hunted=G.E.some(e=>e.hp>0&&e.state==='hunt');
  if(!hunted&&G.t-G.lastHit>5){p.arm=Math.min(s.arm,p.arm+s.arm*0.3*dt);p.marm=Math.min(s.marm,p.marm+s.marm*0.3*dt)}
  for(const d of p.dot){d.t-=dt;absorb(d.dps*dt*G.dk,'proj')}p.dot=p.dot.filter(d=>d.t>0);checkDeath();if(G.over)return;
  // invisibilité : les chasseurs perdent ta trace
  if(settings.dialogues)meetKatniss(dt);
  // attaque de base au clic gauche : arc et magie se chargent, les armes de mêlée frappent en zone
  if(!G.conversation&&!G.dlg)basicAttack(dt);
  if(G.bromExercise&&!G.conversation)updateBromExercise();
  else updateConversation();
  if(settings.freeConversation)updateAmbientSpeech();
  if(p.buffs.spin){const b=p.buffs.spin;b.t-=dt;b.tick-=dt;if(b.tick<=0){b.tick=0.3;for(const e of G.E)if(dist(e,p)<b.a.r+e.r)hitE(e,b.a.dmg,b.a.el);fx('ring',p.x,p.y,b.a.r,signals.damage,0.25)}if(b.t<=0)delete p.buffs.spin}
  G.auraT=(G.auraT||0)-dt;if(G.auraT<=0){G.auraT=0.5;
    if(has('FE5')){const r=has('FE7')?95:75,dm=has('FE7')?0.45:0.3;for(const e of G.E)if(e.state==='hunt'&&dist(e,p)<r+e.r)hitE(e,dm,'feu',{dot:true})}
    if(has('BR3')&&has('BR2'))for(const e of G.E)if(e.state==='hunt'&&dist(e,p)<110)hitE(e,0.15,'feu',{dot:true})}
  if(has('AI7')||has('XF1'))for(const e of G.E)if(dist(e,p)<(has('AI7')?130:95)+e.r){e.slow={v:0.25,t:0.3}}
  if(has('BR6'))for(const e of G.E)if(dist(e,p)<160)e.slow={v:0.2,t:0.3};
  G.pvx=(p.x-(G.lpx??p.x))/Math.max(dt,1e-3);G.pvy=(p.y-(G.lpy??p.y))/Math.max(dt,1e-3);G.lpx=p.x;G.lpy=p.y;
  // obstacles temporaires, brouillard, bulles
  for(const o of G.tmp){o.t+=dt;if(o.owner&&o.owner.hp<=0&&o.dur>o.t+0.6)o.dur=o.t+0.6}G.tmp=G.tmp.filter(o=>o.t<o.dur);
  if(G.fogT>0)G.fogT-=dt;
  for(const b of G.bub)b.t+=dt;G.bub=G.bub.filter(b=>b.t<3.2&&b.e.hp>0);
  const gf=G.global.freeze>0;
  const worldDt=gf?0:dt*(G.global.slowT>0?1-G.global.slow:1);
  if(worldDt>0){updVillagers(worldDt);updRaid(worldDt)}if(G.dlg&&!settings.dialogues)return;
  // ennemis
  for(const e of G.E){if(e.hp<=0||e.dummy)continue;
    if(e.act?.m==='charge' && e.act.ph==='go' && worldDt>0){
      for(let q=0;q<2;q++)G.F.push({type:'smk',x:e.x-Math.cos(e.face)*e.r,y:e.y-Math.sin(e.face)*e.r,
        vx:(AldoriaVisual.random()-.5)*40,vy:(AldoriaVisual.random()-.5)*40,col:signals.dust,s:5,t:0,dur:.4});
    }
    if(e.grab){advanceGrab(e,dt);continue}
    if(gf||e.alchemyMorph>G.t)continue;
    const edt=worldDt;
    if(e.state==='hunt'){
      if(e.stages?.length)e.combatTime=(e.combatTime||0)+edt;
      const target=enemyTarget(e);
      const visible=sees(e,target);
      if(visible){e.lostSight=0;e.lastSeen={x:target.x,y:target.y}}
      else if((e.lostSight=(e.lostSight||0)+edt)>0.35)lose(e);
    }
    for(const d of e.dot){d.t-=edt;e.hp-=d.dps*edt}e.dot=e.dot.filter(d=>d.t>0);if(e.dot.some(d=>d.el==='feu')&&AldoriaVisual.random()<0.35)G.F.push({type:'fl',x:e.x+(AldoriaVisual.random()-0.5)*e.r*1.4,y:e.y+(AldoriaVisual.random()-0.5)*e.r,vx:(AldoriaVisual.random()-0.5)*15,vy:-50-AldoriaVisual.random()*40,col:AldoriaVisual.random()<0.5?signals.flame:signals.cinder,s:3+AldoriaVisual.random()*3,t:0,dur:0.45});if(e.hp<=0){killE(e);continue}
    if(e.d.regen)e.hp=Math.min(e.hpMax,e.hp+e.hpMax*e.d.regen*edt);
    e.stun-=edt;e.freeze-=edt;e.root-=edt;e.blind-=edt;e.slow.t-=edt;e.shield-=edt;
    for(const k in e.cd)e.cd[k]-=edt;
    const recoiling=advanceRecoil(e,edt);
    if(e.stun>0||e.freeze>0){if(e.act&&e.act.ph!=='rec'){e.act=null;e.guard=0;e.alpha=1}continue}
    if(e.d.boss&&!e.rage&&e.hp<e.hpMax*(e.t==='maitre'?0.65:0.5)&&e.state==='hunt'){e.rage=1;e.shield=1;say(`${e.d.n.split(',')[0]} entre en furie !`,2.4);fx('ring',e.x,e.y,90,signals.rage);if(BOSSTALK[e.t])bubble(e,BOSSTALK[e.t].rage)}
    if(recoiling||e.iceWallUntil>G.t)continue;
    if(e.t==='sanglier'||e.behaviors?.includes('territory')){
      const home={x:e.hx,y:e.hy};
      if(e.state==='hunt'&&dist(p,home)>330){e.state='return';e.act=null;e.sus=0}
      if(e.state==='return'){
        if(dist(p,home)<185){aggro(e)}
        else if(dist(e,home)<18){e.state='idle';e.goal=null}
        else{const angle=Math.atan2(home.y-e.y,home.x-e.x);turnTo(e,angle,4,dt);enemyWalk(G.l,e,home,e.d.spd*edt)}
        continue;
      }
      if(e.state!=='hunt'&&dist(p,home)>330){idleMove(e,edt);continue}
    }
    if(e.state==='raid'){raidAI(e,edt);clampW(e);pushOut(G.l,e);continue}
    if(e.state!=='hunt'){
      if(!G.totalFog)hearNearby(e);
      const sight=enemyTarget(e),v=sees(e,sight);if(v){e.sus+=edt*v*(e.state==='search'?2.2:1);e.lookTo=Math.atan2(sight.y-e.y,sight.x-e.x);if(e.state==='idle')e.state='sus';if(e.sus>=(e.behaviors?.includes('assault') ? 0.38 : 0.55)&&!e.behaviors?.includes('passive'))aggro(e)}
      else{e.sus=Math.max(0,e.sus-edt*0.35);if(e.state==='sus'&&e.sus<=0)e.state='idle'}
      if(e.state!=='hunt'){idleMove(e,edt);clampW(e);continue}}
    if(cantSwim(e)&&riverBetween(e,p)&&!bridgeNear(e,320)){lose(e);idleMove(e,edt);clampW(e);continue}
    brain(e,edt);
    {const dd=dist(e,p),m=e.r+p.r-2;if(dd<m&&dd>0.01&&!(e.act&&e.act.ph==='go')){e.x=p.x+(e.x-p.x)/dd*m;e.y=p.y+(e.y-p.y)/dd*m}}
    for(const o of G.E){if(o===e||o.hp<=0)continue;const dd=dist(o,e),m=o.r+e.r;if(dd<m&&dd>0.01){const k=(m-dd)/2/dd;e.x-=(o.x-e.x)*k;e.y-=(o.y-e.y)*k}}
    clampW(e);pushOut(G.l,e)}
  G.E=G.E.filter(e=>e.hp>0);
  // compagnons
  for(const a of G.A){
    if(!worldDt)break;
    if(a.dead>0){a.dead-=worldDt;if(a.dead<=0){a.hp=a.hpMax;a.x=p.x;a.y=p.y}continue}
    if(a.hp<=0){a.dead=10;fx('die',a.x,a.y,a.c.r,(a.id==='Y1'&&a.c.n==='Fenrir'?'fenrir':a.id));continue}
    if(a.c.regen)a.hp=Math.min(a.hpMax,a.hp+a.hpMax*a.c.regen*worldDt);
    const e=nearestE(a.x,a.y,320,null,o=>o.state==='hunt');a.atkT-=worldDt;
    const goal=e&&dist(e,p)<450?e:p,gd=dist(goal,a),stop=goal===p?60:(a.c.rng?a.c.rng*0.8:a.c.r+goal.r+4);
    if(gd>stop){steer(G.l,a,(goal.x-a.x)/gd,(goal.y-a.y)/gd,a.c.spd*worldDt*(inForest(G.l,a)?(has('Y10')?1.1:0.8):1)*(inMarsh(G.l,a)?0.4:1));pushOut(G.l,a);clampW(a);a.face=Math.atan2(goal.y-a.y,goal.x-a.x)}
    if(e&&a.atkT<=0&&dist(e,a)<(a.c.rng||a.c.r+e.r+12)){a.atkT=1.1;const mk=has('Y5')?1+0.05*G.A.filter(x=>x.dead<=0).length:1;const ok=(has('Y6')?mult('mel'):1)*(has('Y10')&&inForest(G.l,a)?1.25:1);
      if(a.c.rng){const an=Math.atan2(e.y-a.y,e.x-a.x);G.P.push({x:a.x,y:a.y,vx:Math.cos(an)*600,vy:Math.sin(an)*600,r:6,dmg:a.c.dmg/10*mk*ok,el:null,from:'a',life:0.8,hit:new Set(),col:(a.id==='Y1'&&a.c.n==='Fenrir'?'fenrir':a.id),boom:a.c.boom||0})}
      else hitE(e,a.c.dmg/10*mk*ok,null)}}
  // projectiles
  for(const b of G.P){
    if(b.life<=0)continue;
    const elapsed=projectileStep(b,dt);
    if(elapsed<=0)continue;
    if(b.windTarget?.hp>0){
      const angle=Math.atan2(b.windTarget.y-b.y,b.windTarget.x-b.x);
      const speed=Math.hypot(b.vx,b.vy);
      b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;
    }
    if(b.from==='p'&&!b.reflected&&G.global.freeze<=0&&(b.exec||b.spell)){
      const incoming=G.P.find(o=>o.life>0&&o.from==='e'&&!o.boomer&&dist(o,b)<o.r+b.r+10);
      if(incoming){incoming.life=0;b.life=0;fx('ring',b.x,b.y,20,GOLD,0.18);continue}
    }
    if(b.wait!==undefined&&b.wait>0){b.wait-=elapsed;b.life-=elapsed;if(b.wait<=0){const target=b.owner?enemyTarget(b.owner):p,an=Math.atan2(target.y-b.y,target.x-b.x);b.vx=Math.cos(an)*b.spd;b.vy=Math.sin(an)*b.spd}continue}
    if(b.curve&&b.curveT>0){b.curveT-=elapsed;const an=Math.atan2(b.vy,b.vx)+b.curve*elapsed,v=Math.hypot(b.vx,b.vy);b.vx=Math.cos(an)*v;b.vy=Math.sin(an)*v}
    const bx=b.x,by=b.y;
    b.x+=b.vx*elapsed;b.y+=b.vy*elapsed;b.life-=elapsed;
    if(redirectProjectile(b,bx,by))continue;
    if(b.from==='e'&&G.illusion&&segDist(G.illusion,bx,by,b.x,b.y)<G.illusion.r+b.r){
      dispelIllusion();b.life=0;continue;
    }
    if(b.boomer){b.age+=elapsed;if(!b.back&&b.age>0.9){b.back=1;b.hitP=0}if(b.back&&b.owner&&b.owner.hp>0){const an=Math.atan2(b.owner.y-b.y,b.owner.x-b.x),v=Math.hypot(b.vx,b.vy);b.vx=Math.cos(an)*v;b.vy=Math.sin(an)*v;if(dist(b,b.owner)<20)b.life=0}}
    if(b.from==='p'&&b.spell&&(b.arrow||b.boomer)){
      const an=Math.atan2(b.vy,b.vx),ca=Math.cos(an),sa=Math.sin(an);
      if(AldoriaVisual.random()<0.6)G.F.push({type:'fl',x:b.x-ca*b.r+(AldoriaVisual.random()-0.5)*b.r,y:b.y-sa*b.r+(AldoriaVisual.random()-0.5)*b.r,vx:-b.vx*0.05,vy:-b.vy*0.05,col:b.fire?(AldoriaVisual.random()<0.5?signals.spark:signals.cinder):(AldoriaVisual.random()<0.5?signals.trail:b.col),s:b.r*0.5,t:0,dur:0.35})
    }
    if(b.fire&&!b.basic&&AldoriaVisual.random()<0.7)G.F.push({type:'pt',x:b.x,y:b.y,vx:(AldoriaVisual.random()-0.5)*40,vy:(AldoriaVisual.random()-0.5)*40,col:AldoriaVisual.random()<0.5?signals.flame:signals.cinder,t:0,dur:0.3});
    if(b.from==='p'&&b.fire&&!b.basic)igniteAt(b.x,b.y,0,true);
    {const rk=rockAt(G.l,b.x,b.y,0);if(rk&&rk.kind!=='water'&&!b.boomer){if(b.from==='p'&&b.fire&&!b.basic&&(rk.kind==='house'||rk.kind==='thouse')){igniteHouse(rk);if(b.boom)fx('boom',b.x,b.y,b.boom,b.col,0.35)}b.life=0;continue}}
    if(b.from==='e'){if(!b.hitP&&dist(b,p)<p.r+b.r){if(!b.boomer)b.life=0;else b.hitP=1;if(!(p.inForest&&has('R8')&&Math.random()<0.33)){hurtP(b.dmg,b.mag?'mag':'proj',b.owner||{t:b.src||'proj',hp:0});if(b.slow&&p.inv<=0&&p.counteredAt!==G.t)p.slow={v:b.slow,t:1.6}}}
      for(const a of G.A)if(a.dead<=0&&dist(a,b)<a.c.r+b.r){b.life=0;a.hp-=b.dmg}
      if(b.vill)for(const v of G.V)if(v.hp>0&&!v.smith&&dist(v,b)<v.r+b.r){b.life=0;hurtV(v,b.dmg)}}
    else for(const e of G.E){if(e.hp<=0||b.hit.has(e)||b.reflected&&e!==b.owner||b.windTarget&&e!==b.windTarget)continue;if(segDist(e,bx,by,b.x,b.y)<e.r+b.r){b.hit.add(e);
      if(b.boom){for(const o of G.E)if(dist(o,b)<b.boom+o.r)hitE(o,b.dmg,b.el==='mag'?'feu':b.el);fx('boom',b.x,b.y,b.boom,b.col,0.35);for(let q=0;q<10;q++){const aa=AldoriaVisual.random()*6.28,v=80+AldoriaVisual.random()*160;G.F.push({type:'pt',x:b.x,y:b.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,col:b.col,t:0,dur:0.4})}}else {const landed=hitE(e,b.dmg,b.el==='mag'?'feu':b.el,{slow:b.slow,from:b,exec:b.exec});if(landed&&b.mag2&&e.hp>0)hitE(e,b.dmg*0.45,b.mag2,{extra:true})}
      if(b.bounce){b.bounce=0;const n=nearestE(b.x,b.y,250,e);if(n){const an=Math.atan2(n.y-b.y,n.x-b.x),v=Math.hypot(b.vx,b.vy);b.vx=Math.cos(an)*v;b.vy=Math.sin(an)*v;b.life=0.5;continue}}
      if(!b.pierce){b.life=0;break}}}
    if(b.from==='p'&&!b.reflected&&!b.windTarget&&b.life>0)for(const v of G.V||[])if(v.hp>0&&!b.hit.has(v)&&dist(v,b)<v.r+b.r){b.hit.add(v);hurtV(v,BASE*b.dmg*0.8,true);if(!b.pierce){b.life=0;break}}
    if(b.x<0||b.y<0||b.x>WW||b.y>WH)b.life=0}
  G.P=G.P.filter(b=>b.life>0);
  // ondes de choc
  for(const w of G.W){w.r+=w.v*worldDt;if(worldDt&&!w.hit&&Math.abs(dist(w,p)-w.r)<w.w/2+p.r*0.6){w.hit=1;hurtP(w.dmg,'mel',{t:'onde',hp:0})}}G.W=G.W.filter(w=>w.r<w.max);
  // zones
  updFires(dt);
  for(const z of G.Z){z.t+=dt;if(z.tornado){z.x+=z.vx*dt;z.y+=z.vy*dt}
    if(z.t<z.delay)continue;
    if(z.prison){IcePrison.advance(z,dt,G.t,G.E,inZ,step,hitE);continue}
    if(z.from==='p'){
      if(!z.done){if(z.el==='feu'&&z.from==='p'){if(z.cone){for(const q of [0.35,0.7])igniteAt(z.x+Math.cos(z.cone.a)*z.r*q,z.y+Math.sin(z.cone.a)*z.r*q,z.r*0.2)}else igniteAt(z.x,z.y,z.r)}z.done=true;if(z.inst||z.freeze||z.root)for(const e of G.E)if(inZ(z,e))hitE(e,z.inst||0.01,z.el,{freeze:z.freeze,root:z.root});if(!z.cone)fx('ring',z.x,z.y,z.r,z.el||'mel')}
      z.tick-=dt;if(z.tick<=0){z.tick=0.5;for(const e of G.E)if(inZ(z,e)){if(z.dps)hitE(e,z.dps,z.el,{dot:true});if(z.burn){const cur=e.dot.find(x=>x.burn);const bd=BASE*mult('feu')*z.burn;if(cur){cur.t=Math.max(cur.t,2);cur.dps=Math.max(cur.dps,bd)}else e.dot.push({dps:bd,t:2,el:'feu',burn:1})}if(z.slow)e.slow={v:z.slow,t:0.6};if(z.blind)e.blind=0.6}}}
    else{
      if(!z.done){z.done=true;if(z.inst&&Math.hypot(p.x-z.x,p.y-z.y)<z.r+p.r)hurtP(z.inst,'mag');fx('ring',z.x,z.y,z.r,z.col||signals.fireShot)}
      if(z.dps&&Math.hypot(p.x-z.x,p.y-z.y)<z.r+p.r)hurtP(z.dps*zoneDt,'mag',{t:'brume',hp:0});
      if(z.slowP&&Math.hypot(p.x-z.x,p.y-z.y)<z.r+p.r&&p.inv<=0)p.slow={v:z.slowP,t:0.25}}}
  G.Z=G.Z.filter(z=>z.t<z.delay+z.dur);
  if(worldDt>0)updTele(worldDt);
  for(const f of G.F){f.t+=dt;if(f.vx){f.x+=f.vx*dt;f.y+=f.vy*dt}}G.F=G.F.filter(f=>f.t<f.dur);
  G.msgT-=dt;if(G.banner)G.banner.t+=dt;
  G.saveT-=dt;if(G.saveT<=0){G.saveT=4;saveNow()}
  G.hudT-=dt;if(G.hudT<=0){G.hudT=0.1;hud()}
}

/* =====================================================================
   ATTAQUE DE BASE
   Arc, magie, fiole : maintenir le clic. Le cône de visée se resserre jusqu'à une ligne
   (focus), puis la charge continue jusqu'à un tir puissant. Relâcher tire.
   Mêlée : chaque clic (ou clic maintenu) frappe tous les ennemis devant toi.
   ===================================================================== */
const WPN={L:{cd:0.74,dmg:2.25,r:149,half:0.36,kb:55},C:{cd:0.9,dmg:2.4,r:96,half:1.05,kb:90},V:{cd:0.25,dmg:1.6,r:76,half:0.85}};
const MELEE_SWING_TIME=0.18;
const SPREAD=0.55;
/* 4 armes seulement : épée (Combattant), arc (Archer), bâton (Magicien ou Druide), dagues (Voleur).
   L'épée, l'arc et les dagues sont les armes principales ; la magie s'y ajoute en dégâts magiques. */
const WLIST=['C','R','S','V','L'],WNAME={C:'Épée',R:'Arc',S:'Bâton',V:'Dagues',L:'Lance',N:'Épée'};
function classCounts(){const cnt={C:0,M:0,R:0,V:0,D:0};for(const id of S.owned){const n=B[id];if(n&&cnt[n.c]!==undefined)cnt[n.c]++}return cnt}
function weaponsAvail(){const c=classCounts(),out=[];if(c.C)out.push('C');if(c.R)out.push('R');if(has('M1')||c.D)out.push('S');if(c.V)out.push('V');if(has('VL1'))out.push('L');if(!out.length)out.push('N');return out}
function weaponClass(){const av=weaponsAvail();if(S.weapon&&av.includes(S.weapon))return S.weapon;const c=classCounts(),prim=av.filter(k=>k==='C'||k==='R'||k==='V').sort((a,b)=>c[b]-c[a]);return prim[0]||av[0]}
function rangedKind(){const w=weaponClass();return w==='R'?'rng':w==='S'?'mag':null}
function staffEl(){return mageElement().el||(classCounts().D?'plante':'arcane')}
function magEl(){if(weaponClass()==='S')return null;return mageElement().el||null}
function weaponName(){return WNAME[weaponClass()]}
function setWeapon(w){if(!weaponsAvail().includes(w)||w===weaponClass())return;S.weapon=w;G.chg=null;G.atkCd=Math.max(G.atkCd,0.25);G.prof=heroProfile();say('Arme : '+weaponName()+(magEl()?' (renforcée par ta magie)':''),1.6)}
const shotRange=(k,o)=>550*(1+(k==='rng'?G.st.range:0)/100)*(1+o*0.12);
function chargeInfo(){const c=G.chg;if(!c)return null;const k=rangedKind(),sp=1+G.st.atk/100,F=(k==='rng'?0.6:1.1)/sp,OC=(k==='rng'?0.8:1.3)/sp,fo=Math.min(1,c.t/F),o=Math.max(0,Math.min(1,(c.t-F)/OC));return{h:SPREAD*(1-fo)*(k==='rng'&&has('R1')?0.75:1),fo,o,k}}
function hitVillagersArc(x,y,r,an,half,dmg){for(const v of G.V||[])if(v.hp>0&&Math.hypot(v.x-x,v.y-y)<r+v.r&&Math.abs(angD(Math.atan2(v.y-y,v.x-x),an))<half)hurtV(v,dmg,true)}
function basicAttackInterval(kind,weapon){
  const base=kind==='rng'?0.25:kind==='mag'?0.7:weapon.cd;
  return base/((1+G.st.atk/100)*(G.p.buffs.heavy?0.7:1));
}
function basicAttack(dt){
  const p=G.p,hv=p.buffs.heavy?1:0,busy=p.stun>0||p.buffs.spin||p.chan||p.roll;
  G.atkCd=Math.max(0,G.atkCd-dt);
  const k=rangedKind();
  if(k){
    if(G.mdown&&!G.chg&&G.atkCd<=0&&!busy)G.chg={t:0,moveSpeedFactor:k==='rng'?0.70:0.25};
    if(G.chg){if(busy){G.chg=null;return}G.chg.t+=dt;if(!G.chg.fullCue&&chargeInfo().o>=1){G.chg.fullCue=true;playCue('fullCharge')}if(!G.mdown){fireShot(k,hv);G.atkCd=basicAttackInterval(k)}}
    return}
  if(G.mdown&&G.atkCd<=0&&!busy){
    const W=WPN[weaponClass()]||WPN.C,ap=aimPoint(),an=Math.atan2(ap.y-p.y,ap.x-p.x),me=magEl();p.face=an;
    perceiveCombat('melee');playCue('swing');G.atkCd=basicAttackInterval(k,W);p.swingT=MELEE_SWING_TIME;p.swing=(p.swing||0)+1;
    for(const e of G.E.slice())if(e.hp>0&&dist(e,p)<W.r+e.r&&Math.abs(angD(Math.atan2(e.y-p.y,e.x-p.x),an))<W.half+0.15){const landed=hitE(e,W.dmg*(hv?2:1),'mel',{basicMelee:!hv,exec:p.sneak,push:W.kb,px:p.x,py:p.y});if(landed&&me&&e.hp>0)hitE(e,W.dmg*0.45,me,{extra:true})}
    hitVillagersArc(p.x,p.y,W.r,an,W.half+0.15,BASE*W.dmg*0.8);
    if(has('W3')&&p.swing%3===0)for(const e of G.E)if(dist(e,p)<120)hitE(e,0.6,'mel');
    fx('slash',p.x,p.y,W.r,me||'mel',0.25);G.F.at(-1).ang=an}}
function fireShot(k,hv){
  if(settings.dialogues&&k==='rng')G.p.carmineShot=(G.p.carmineShot||0)+1;
  emitNoise(G.p.x,G.p.y,310);
  const p=G.p,s=G.st,ci=chargeInfo();G.chg=null;if(!ci)return;if(G.bromExercise?.id==='charge'&&ci.fo>0.45)G.bromExercise.fired=true;perceiveCombat('shot');playCue(k==='mag'?'spell':'bow');
  const ap=aimPoint(),base=Math.atan2(ap.y-p.y,ap.x-p.x),an=base+(Math.random()*2-1)*ci.h;p.face=base;
  const me=magEl(),el=k==='mag'?staffEl():k==='rng'?'rng':'feu',col=k==='mag'?(mageElement().k||'tonic'):me||(k==='rng'?'rng':'tonic');
  const power=(0.85+0.5*ci.fo)*(1+0.8*ci.o)*(hv?2:1)*(k==='mag'?1.3:1),full=ci.o>=1,spd=820+ci.o*380,range=shotRange(k,ci.o);
  const n=has('G2')&&k==='rng'?2:1;
  for(let q=0;q<n;q++){const a2=an+(q?0.12:0);G.P.push({x:p.x,y:p.y,vx:Math.cos(a2)*spd,vy:Math.sin(a2)*spd,r:full?10:ci.o>0.3?8:6,dmg:power,el,from:'p',life:range/spd,hit:new Set(),col,fire:el==='feu'||me==='feu',mag2:k!=='mag'?me:null,arrow:k==='rng',boom:k==='fiole'?45:0,bounce:has('G4')&&k==='rng'?1:0,basic:1,pierce:full,spell:ci.o>0.3,exec:full})}
  if(full){G.shake=Math.max(G.shake||0,4);fx('ring',p.x,p.y,34,signals.star)}}
function trailWidth(z){return z.id==='2,6'?32:z.k==='swamp'?76:44}
/* =====================================================================
   DESSIN : caméra, terrain, vision des ennemis, obscurité, carte
   ===================================================================== */
function camera(snap=false){
  const p=G.p,sc=Math.max(0.55,Math.min(1.6,Math.min(G.vw/1150,G.vh/760)));G.sc=sc;
  const vw=G.vw/sc,vh=G.vh/G.sc;let tx=p.x,ty=p.y;
  if(mouse.on&&!touchMode){
    tx+=Math.max(-120,Math.min(120,(mouse.x-G.vw/2)*0.15/sc));
    ty+=Math.max(-90,Math.min(90,(mouse.y-G.vh/2)*0.15/G.sc));
  }
  tx=vw>=WW?WW/2:Math.max(vw/2,Math.min(WW-vw/2,tx));ty=vh>=WH?WH/2:Math.max(vh/2,Math.min(WH-vh/2,ty));
  // Recentrer immédiatement après un déplacement qui ferait sortir le héros du cadre.
  if(snap || Math.abs(p.x-G.cam.x)>vw*0.45 || Math.abs(p.y-G.cam.y)>vh*0.45){
    G.cam.x=tx;G.cam.y=ty;
  }else{
    G.cam.x+=(tx-G.cam.x)*0.18;G.cam.y+=(ty-G.cam.y)*0.18;
  }
  G.viewX=G.vw/2-G.cam.x*sc;G.viewY=G.vh/2-G.cam.y*sc;
  const sh=G.shake||0;G.ox=G.viewX+(AldoriaVisual.random()-0.5)*sh;G.oy=G.viewY+(AldoriaVisual.random()-0.5)*sh}
function recordObservations(){
  let discovered=false;
  for(const e of G.E){
    if(!e.dummy&&!e.noted&&observedEnemy(e)){e.noted=true;S.seen[e.t]=true;const notes=fieldNotes(e.t);
      if(!notes.habitats.includes(G.l.n))notes.habitats.push(G.l.n);discovered=true}
  }
  if(discovered)persist();
}
function observedEnemy(e){
  if(G.totalFog>0&&dist(e,G.p)>42)return false;
  if(e.ambush&&e.state!=='hunt'&&dist(G.p,e)>145)return false;
  if(G.mapOpen||G.over||e.hp<=0||e.alpha===0||forestMasked(e))return false;
  const x=e.x*G.sc+G.viewX,y=e.y*G.sc+G.viewY;
  if(!(x>=0&&y>=0&&x<G.vw&&y<G.vh))return false;
  if(!G.l.dark&&!(G.fogT>0))return true;
  return dist(e,G.p)<lightR() || terrain(G.l).rocks.some(k=>k.kind==='crystal'&&dist(e,k)<k.r*2.2)
    || G.fires.some(f=>dist(e,f)<f.r*1.3) || G.P.some(b=>(b.fire||b.mag||b.spell)&&dist(e,b)<60)
    || G.TG.some(g=>g.emitsLight&&g.t>g.delay*0.5&&dist(e,g)<50);
}
/* =====================================================================
   INTERFACE EN JEU
   ===================================================================== */
function hud(){
  const p=G.p,s=G.st;
  $('#hpFill').style.width=Math.max(0,p.hp/s.hpMax*100)+'%';$('#armFill').style.width=Math.max(0,p.arm/s.arm*100)+'%';$('#marmFill').style.width=Math.max(0,p.marm/s.marm*100)+'%';$('#armTxt').textContent=`Défense ${Math.ceil(p.arm)}/${s.arm}`;$('#marmTxt').textContent=`Déf. magique ${Math.ceil(p.marm)}/${s.marm}`;
  const critical=p.hp>0&&p.hp<s.hpMax*0.25;
  $('#scr-game').classList.toggle('critical-health',critical);
  if(critical&&(G.heartbeat??0)<=G.t){playCue('hit');G.heartbeat=G.t+1.2}
  const boss=G.E.find(e=>e.hp>0&&e.d.boss&&e.state==='hunt');
  const badge=$('#bossStatus');badge.hidden=!boss;
  if(boss)badge.innerHTML=boss.d.n+(boss.d.el?' · '+boss.d.el:'')+(boss.finalPattern?' · Dernier assaut':boss.rage?' · Furie':'')+'<progress max="100" value="'+Math.ceil(boss.hp/boss.hpMax*100)+'"></progress>';
  $('#scr-game .hud').classList.toggle('at-rest',!boss&&!critical&&!G.E.some(e=>e.state==='hunt'&&e.hp>0));
  const effects=Object.keys(p.buffs).filter(k=>p.buffs[k]).map(k=>({shadow:'Ombre',invis:'Invisible',rage:'Rage',hot:'Régénération',spin:'Tourbillon'}[k]||k));
  if(p.root>0)effects.push('Immobilisé');if(p.stun>0)effects.push('Sonné');
  $('#hpTxt').textContent=`${Math.ceil(p.hp)} / ${s.hpMax} PV`;

  $('#zName').textContent=G.l.n+(G.l.raid&&S.raid.st==='on'?` · vague ${S.raid.wave}/2 · villageois ${G.V.filter(v=>v.hp>0&&!v.smith).length}/${G.l.npcs.length}`:'');$('#lvTxt').textContent=`Niveau ${S.lvl}`;$('#xpFill').style.width=Math.min(100,S.xp/needXp(S.lvl)*100)+'%';
  const free=budget()-spent();$('#ptTxt').textContent=free>0?`★ ${free} à dépenser`:'';
  $('#stTxt').textContent=weaponName()+(magEl()?'+'+magEl():'')+(p.sneak?' · discret':'')+(effects.length?' · '+effects.join(', '):'');
  $('#repTxt').hidden=settings.dialogues&&!S.test;
  $('#repTxt').textContent=`Réputation ${Math.round(S.rep)}`+(S.test?' · MODE TEST':'')+(G.god?' · invincible':'');
  if(!G.alchemyBelt)G.slots.forEach((id,i)=>{if(!id)return;const slot=$('#cd'+i).parentElement;if(slot){const was=slot.dataset.cooling==='1';slot.dataset.cooling=G.cds[i]>0?'1':'0';if(was&&!G.cds[i])slot.dataset.readyUntil=G.t+0.6;slot.classList.toggle('ready-flash',Number(slot.dataset.readyUntil)>G.t)}const a=abil(id),max=a.cd*(1-s.cdr/100),cd=G.cds[i];$('#cd'+i).style.setProperty('--angle',Math.min(1,cd/Math.max(0.001,max))*360+'deg');$('#cdt'+i).textContent=cd>0?Math.ceil(cd):''});
  const m=$('#msg');m.hidden=G.msgT<=0;if(G.msgT>0)m.textContent=G.msg;
  const it=interactables()[0],h=$('#hint');h.hidden=!it||G.mapOpen||!!G.conversation;if(it)h.innerHTML=`<kbd>F</kbd>${it.label}`}

/* accès pour les tests */
window.__aldoria={get G(){return G},S,ET,ZD,MV,has,heroStats,cast,elMult,heroProfile,inMarsh,update:dt=>update(dt),startWorld,newGame,enterZone,keys,passage,terrain,zoneFoes};
if(settings.freeConversation&&settings.moderator){
  Object.assign(window.__aldoria,{beginConversation,conversationLine,absorb,hurtV,openAlchemyMenu,
    openArmory,alchemyInventory,alchemyCollect,renderAlchemyMenu});
}


const COMP={Y1:{n:'Loup',hp:80,dmg:6,spd:170,r:12},YO1:{n:'Ours',hp:260,dmg:9,spd:120,r:18,taunt:1},YO2:{n:'Sanglier',hp:160,dmg:10,spd:150,r:15},YO4:{n:'Troll',hp:400,dmg:14,spd:100,r:20,regen:0.02},YB1:{n:'Oiseau tonnerre',hp:120,dmg:7,spd:200,r:13,rng:260,mag:1,fly:1},YB2:{n:'Griffon',hp:180,dmg:11,spd:210,r:16,fly:1},YB3:{n:'Wyverne',hp:220,dmg:8,spd:170,r:18,rng:240,fly:1},YD:{n:'Dragon',hp:600,dmg:22,spd:170,r:26,rng:300,mag:1,fly:1,boom:70},YH:{n:'Hræsvelg',hp:500,dmg:14,spd:190,r:26,rng:280,mag:1,fly:1,boom:90}};
function makeAllies(){for(const id of Object.keys(COMP))if(has(id)){const c={...COMP[id]};if(id==='Y1'){if(has('Y9'))c.dmg*=1.25;if(has('YF')){c.n='Fenrir';c.hp=700;c.dmg=26;c.r=24}}if(has('Y3'))c.hp*=1.3;if(has('Y7'))c.hp*=1.15;G.A.push({id,c,x:G.p.x+(Math.random()-0.5)*60,y:G.p.y+(Math.random()-0.5)*60,hp:c.hp,hpMax:c.hp,atkT:0,dead:0})}}
function buildHud(){
  if(settings.alchemy&&G.alchemyBelt){
    $("#hudSk").innerHTML=alchemyInventory(S).belt.map((item,i)=>`<button type="button" class="sk" data-alchemy-belt="${i}" ${item?"":"disabled"}><kbd>${i+1}</kbd><span>${item?alchemyRecipes[item.type-1].name:"Vide"}</span></button>`).join("");
    return;
  }
  const sk=G.slots.map((id,i)=>`<button class="sk" title="${id?B[id].d:'Emplacement libre'}" style="--skill-rim:${id?COL[B[id].c]:'#738189'}" data-sk="${i}" ${id?'':'disabled'}><kbd>${i+1}</kbd><span>${id?B[id].name:'Vide'}</span><span class="cd" id="cd${i}"></span><span class="cdt" id="cdt${i}"></span></button>`).join('');
  const pt='';
  $('#hudSk').innerHTML=sk+pt;
}
$('#hudSk').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-sk]'),p=e.target.closest('[data-pot]');if(e.pointerType!=='mouse')touchMode=true;if(G?.conversation)return;if(b&&e.button===0){beginAim(+b.dataset.sk,e.pointerId);if(G?.skillAim?.owner===e.pointerId){e.currentTarget.setPointerCapture(e.pointerId);updateAimPointer(e)}}if(p)usePotion(+p.dataset.pot);e.preventDefault()});
function resize(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1)*graphics.scale;cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);cx.setTransform(dpr,0,0,dpr,0,0);if(G&&r.width>0&&r.height>0){G.vw=r.width;G.vh=r.height;camera(true)}}
const gro=new ResizeObserver(()=>G&&resize());gro.observe(cv);
goHome();
// Godot cadence la simulation. La carte et les menus conservent leurs commandes V1.
window.aldoriaHost.advance = function(dt) {
  if(G && !G.paused && !G.over && window.aldoriaHost.clockActive) loop(last + 1000 * dt * (monsterLab&&workshop.config.slow?0.25:1));
  else if(meterStart)resetFrameMeter();
  return godotFrame();
};
window.addEventListener('blur',()=>{keys.clear();if(G){G.mdown=false;G.skillAim=null}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetFrameMeter();if(G)saveNow()}});
window.addEventListener('pagehide',()=>{if(G)saveNow()});
if(workshop)openWorkshop();
else if(window.aldoriaHost.moderator && !settings.unification) commencerTest();

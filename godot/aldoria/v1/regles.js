{
'use strict';
const $=s=>document.querySelector(s);
const profiles = {
  Faible: {scale: 0.65, fps: 30, dust: 1, shadows: 0},
  Normal: {scale: 0.85, fps: 60, dust: 2, shadows: 1},
  Élevé: {scale: 1, fps: 0, dust: 3, shadows: 1}
};
const graphicsFields = {
  scale: ['Résolution du jeu', [[0.65,'65 %'],[0.85,'85 %'],[1,'100 %']]],
  fps: ['Plafond du dessin', [[30,'30 FPS'],[60,'60 FPS'],[0,'Cadence du moteur']]],
  dust: ['Poussière de roulade', [[1,'Légère'],[2,'Moyenne'],[3,'Dense']]],
  shadows: ['Ombres de contact des personnages', [[0,'Masquées'],[1,'Visibles']]]
};
const graphicsKey = 'aldoria-graphismes-v1';
let storedGraphics = window.aldoriaSettings.graphics;
if(window.aldoriaSettings.webSlot){
  try { storedGraphics = JSON.parse(localStorage.getItem(graphicsKey)) ?? storedGraphics; } catch {}
}
const graphics = {...profiles.Élevé};
for(const [key,[,options]] of Object.entries(graphicsFields)){
  if(options.some(([value])=>value===storedGraphics?.[key])) graphics[key]=storedGraphics[key];
}
let showFrameRate=storedGraphics?.showFrameRate===true;
const frameMeter=$('#frameMeter');
let meterStart=0,meterFrames=0;
function resetFrameMeter(){
  meterStart=0;meterFrames=0;
  frameMeter.textContent='';
}
function refreshGraphics(){
  const preset=Object.keys(profiles).find(name=>Object.keys(graphics).every(key=>profiles[name][key]===graphics[key]));
  for(const panel of document.querySelectorAll('.graphics')){
    if(!panel.childElementCount){
      const fields={preset:['Qualité',[...Object.keys(profiles).map(name=>[name,name]),['custom','Personnalisée']]],...graphicsFields};
      for(const [key,[title,options]] of Object.entries(fields)){
        const label=document.createElement('label'), select=document.createElement('select');
        label.textContent=title;
        select.dataset.graphics=key;
        for(const [value,name] of options){
          const option=new Option(name,value);
          option.disabled=value==='custom';
          select.add(option);
        }
        label.append(select);panel.append(label);
      }
    }
    for(const select of panel.querySelectorAll('select')){
      const key=select.dataset.graphics;
      select.value=key==='preset'?(preset||'custom'):graphics[key];
    }
  }
}
document.addEventListener('change',event=>{
  const key=event.target.dataset.graphics;
  if(event.target.id==='showFrameRate'){
    showFrameRate=event.target.checked;
    resetFrameMeter();
    frameMeter.hidden=!showFrameRate;
  }else if(!key)return;
  if(key==='preset')Object.assign(graphics,profiles[event.target.value]);
  else if(key)graphics[key]=Number(event.target.value);
  refreshGraphics();
  if(G&&key)resize();
  const preferences={...graphics,showFrameRate};
  if(window.aldoriaSettings.webSlot){
    try {localStorage.setItem(graphicsKey,JSON.stringify(preferences))} catch {}
  }
  const payload=JSON.stringify({type:'graphics',value:preferences});
  if(window.ipc)window.ipc.postMessage(payload);
  else window.parent.AldoriaGodot.save(payload);
});
refreshGraphics();
const B=Object.fromEntries(N.map(n=>[n.id,n]));
const COST={r:0,e:1,p:1,m:1,o:1,a:2,k:3,l:5};const cost=n=>COST[n.t]+(RETIRED.has(n.id)||n.t==='r'?0:Math.floor(n.depth/400));
const BALANCE=window.aldoriaSettings.balance;
const TUNING=BALANCE.central;
const GOLD='#f2c14e';const BASE=TUNING.damage_base;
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
const bagCap=()=>has('AL1')?(has('AL6')?4:3):0;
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
function shape(n,fill,stroke,sw){
  const r=R[n.t],x=n.x,y=n.y;
  if(n.t==='a')return `<polygon points="${x},${y-r*1.25} ${x+r*1.25},${y} ${x},${y+r*1.25} ${x-r*1.25},${y}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  if(n.t==='m')return `<rect x="${x-r}" y="${y-r}" width="${r*2}" height="${r*2}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  if(n.t==='l'){let p='';for(let i=0;i<16;i++){const rr=i%2?r*0.55:r*1.25,an=i*Math.PI/8-Math.PI/2;p+=`${x+rr*Math.cos(an)},${y+rr*Math.sin(an)} `}return `<polygon points="${p}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`}
  if(n.t==='o')return `<rect x="${x-6}" y="${y-r-9}" width="12" height="12" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  if(n.t==='k')return `<circle cx="${x}" cy="${y}" r="${r+8}" fill="none" stroke="${stroke}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}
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
function drawSkillTree(){
  let ed='',nd='',lb='';
  const nodes=visibleSkills();
  for(const n of nodes)for(const q of n.req){const p=B[q];if(n.far.includes(q)||isHidden(p))continue;const on=has(n.id)&&has(q);const col=on?COL[n.c]:(n.t==='m'?'#af9160':n.all?'#2cc6b27a':'#4a4456');ed+=`<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${col}" stroke-width="${on?5:3}" ${n.all||n.t==='m'?'stroke-dasharray="10 8"':''} stroke-linecap="round"/>`}
  for(const n of nodes){
    const o=has(n.id),av=canBuy(n),lg=n.t==='l',col=lg?GOLD:COL[n.c];
    const fill=o?col:(av?'#1e1b26':'#211e29'),stroke=o?'#f6efe2':(av?col:(lg?'#7a6532':'#4a4456')),sw=o?2.5:(av?4:2.5);
    const r=R[n.t]*(n.t==='a'||n.t==='l'?1.25:1)+(n.t==='k'?8:0);
    nd+=`<g class="nd${av?' av':''}" data-id="${n.id}">${n.id===sel?`<circle cx="${n.x}" cy="${n.y}" r="${r+9}" fill="none" stroke="#f6efe2" stroke-width="2.5" stroke-dasharray="4 5"/>`:''}${shape(n,fill,stroke,sw)}<circle cx="${n.x}" cy="${n.y}" r="${r+10}" fill="transparent"/></g>`;
    lb+=`<text class="lbl${n.t==='e'||n.t==='r'?' e':''}" x="${n.x}" y="${n.y+r+21}" fill="${o?'#f6efe2':(av?col:(lg?'#b89a4e':'#8d8597'))}">${n.name}</text>`;
  }
  const route=selectedRoute(sel);
  const links=[...(route?.edges||[])].map(edge=>{
    const [p,q]=edge.split('>').map(k=>B[k]);
    if(isHidden(p)||isHidden(q))return '';
    return '<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'" stroke="#ffe39a" stroke-width="7" '+(q.t==='m'?'stroke-dasharray="10 8" ':'')+'stroke-linecap="round"/>';
  }).join('');
  sv.innerHTML=`<g>${ed}</g><g pointer-events="none">${links}</g><g>${nd}</g><g>${lb}</g>`;
}
const pl=c=>`${c} point${c>1?'s':''}`;
function showcase(id){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),a=abil(id);
  canvas.width=480;canvas.height=210;canvas.style.cssText='display:block;width:100%;margin:10px 0;background:radial-gradient(ellipse,#2b414c,#101c29);border-radius:8px';
  canvas.setAttribute('aria-label','Démonstration de '+B[id].name);
  const card=$('#det');card.querySelector('h3').after(canvas);
  const start=performance.now(),color=a.col||elCol(a.el);
  function draw(now){
    if(!canvas.isConnected||!canvas.getClientRects().length)return;
    const phase=((now-start)%2700)/1800,k=Math.min(1,Math.max(0,(phase-.15)/.8));
    const travel=['dash','behind','blink','charge'].includes(a.k);
    const hero={x:100+(travel?185*Math.min(1,k*2):a.k==='recoil'?-42*k:0),y:110};
    const target={x:a.k==='arc'||a.k==='spin'?180:285,y:110};
    c.clearRect(0,0,480,210);
    if(id==='GL6'){
      const age=(now-start)/1000%(a.chan+IceWake.travel+a.freeze+.65)-a.chan;
      const distance=Math.min(99,IceWake.radius({r:a.r},age/IceWake.travel));
      const frozen=age>=IceWake.travel&&age<IceWake.travel+a.freeze;
      IceWake.preview(c,age,a,false);
      ART.humanoid(c,285+distance*.52,118,18,Math.PI,{col:frozen?'#bfefff':'#805950',main:'sword',head:'helm',edge:'#201d24'});
      ART.humanoid(c,hero.x,hero.y,18,0,heroLook(heroProfile(),{}));
      IceWake.preview(c,age,a,true);
      requestAnimationFrame(draw);return;
    }
    ART.humanoid(c,target.x,target.y,18,Math.PI,{paintBody:paintedCostume('garde'),col:'#805950',main:'sword',head:'helm',edge:'#201d24'});
    heroPortrait(c,hero.x,hero.y,18,0,heroLook(heroProfile(),{swing:Math.sin(k*Math.PI)}));
    if(phase>.15&&phase<1.14){
      const center=a.k==='zone'?target:hero;
      c.save();c.translate(center.x,center.y);
      const scale=Math.min(1,83/(a.r||78));c.scale(scale,scale);
      drawSkillMotion(c,{id,x:travel?(100-hero.x)/scale:0,y:0,endX:0,endY:0,angle:0},k,{x:0,y:0});c.restore();
      if(a.k==='arc')combatSweep(c,{x:hero.x,y:hero.y,a:80,col:color,full:a.full,half:a.half},k);
      if(a.k==='chain'){stormBolt(c,{x:100,y:110,x2:285,y2:110,col:'#d4b4ff'},k);stormBolt(c,{x:285,y:110,x2:368,y2:66,col:'#d4b4ff'},k)}
      if(a.k==='proj'||a.k==='recoil'){
        const x=100+Math.min(1,k*1.45)*185;
        if(k<.69){if(a.arrow||a.k==='recoil'){c.strokeStyle='#ffdc93';c.lineWidth=3;c.beginPath();c.moveTo(x-23,110);c.lineTo(x,110);c.lineTo(x-6,106);c.stroke()}
          else spellFlight(c,{x,y:110,r:7,el:a.el,fire:a.el==='feu',col:color},0)}
        else{c.strokeStyle=color;c.beginPath();c.arc(285,110,2+(k-.69)*(a.boom?116:36),0,Math.PI*2);c.stroke()}
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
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
 FE2:{k:'proj',boom:80,spd:620,cd:5,el:'feu',col:'#ff7a3a',big:true},
 EA3:{k:'arc',r:190,push:170,cd:9,el:'eau'},
 MA4:{k:'zone',r:150,delay:0.4,cd:20,el:'feu',range:480,chan:0.6},
 MA7:{k:'lava',r:270,half:0.5,dur:4,cd:14,el:'feu'},
 BR4:{k:'zone',r:170,dur:5,blind:0.5,cd:16,el:'eau',range:420},
 GL4:{k:'proj',pierce:true,slow:0.4,spd:760,cd:7,el:'glace',col:'#9fe8ff'},
 GL6:{k:'zone',r:140,freeze:2,cd:16,el:'glace',range:420,chan:0.4},
 AI3:{k:'nova',r:170,cd:8,el:'air'},
 AI8:{k:'tornado',r:80,slow:0.6,dur:5,cd:14,el:'air'},
 AI9:{k:'proj',spd:1000,cd:7,el:'air',col:'#d6f5ff',big:true},
 FO5:{k:'chain',n:4,stun:0.5,cd:9,el:'foudre'},
 FO7:{k:'dash',dist:320,cd:6,el:'foudre',trail:true},
 R2:{k:'proj',pierce:true,spd:950,cd:9,el:'rng',col:'#ec8f3a',big:true,arrow:true},
 F2:{k:'proj',spd:900,cd:8,el:'rng',col:'#ec8f3a',big:true,arrow:true},
 F4:{k:'buff',b:'heavy',dur:8,cd:16},
 G3:{k:'recoil',spd:1050,cd:7,el:'rng',back:170},
 V2:{k:'behind',cd:8,el:'mel'},
 S3:{k:'buff',b:'shadow',dur:3,cd:12},
 S4:{k:'proj',spd:950,cd:10,el:'mel',col:'#a371f7',big:true},
 SP:{k:'blink',r:130,stun:1,cd:4},
 EA10:{k:'zone',r:155,dur:3,cd:12,el:'eau',range:500,rain:1,rainCol:'#8fd0ff',chan:0.7},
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
function drawTerrain(ctx,l){
  const t=terrain(l),brules=(S.burnt?.[l.id]||[]).length;
  const personnalise=t.rocks.some(o=>o.h?.apparenceGodot);
  if(G.fires?.length||personnalise||BRUNE.sheets.size<7){peindreTerrain(ctx,l);return}
  if(!decorEnMemoire||decorEnMemoire.terrain!==t||decorEnMemoire.brules!==brules){
    const canvas=decorEnMemoire?.canvas||document.createElement('canvas');
    canvas.width=WW;canvas.height=WH;
    peindreTerrain(canvas.getContext('2d'),l,true);
    decorEnMemoire={terrain:t,brules,canvas,feux:t.deco.filter(d=>d.kind==='fire')};
  }
  ctx.drawImage(decorEnMemoire.canvas,0,0);
  for(const d of decorEnMemoire.feux)drawDeco(ctx,d);
}
function peindreTerrain(ctx,l,fixe=false){
  const T=terrain(l),rnd=seeded(7);
  BRUNE.alentours(ctx,l);
  for(const d of T.deco||[])if(!fixe||d.kind!=='fire')drawDeco(ctx,d);
  for(const f of T.forests){const dead=isBurnt(l,f),F=!dead&&G&&G.fires&&G.fires.find(x=>x.ref===f);ctx.beginPath();for(let k=0;k<64;k++){const a=k*Math.PI/32,r=groveRadius(f,a),x=f.x+r*Math.cos(a),y=f.y+r*Math.sin(a);if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle=dead?'#14100d99':(FORESTFILL[f.style]||'#1f4a2a99');ctx.fill();
    const n=Math.round(f.r*f.r/350);for(let i=0;i<n;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*groveRadius(f,a)*0.94,x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d;
      if(dead||(F&&Math.hypot(x-F.ox,y-F.oy)<F.t*WALK)){if(BRUNE.tree(ctx,'dead',x,y,i))continue;ctx.fillStyle=i%2?'#241b17':'#1b1411';ctx.fillRect(x-1.5,y-12,3,18);ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x-7,y-1);ctx.moveTo(x,y-9);ctx.lineTo(x+6,y-4);ctx.strokeStyle='#241b17';ctx.lineWidth=1.5;ctx.stroke();continue}
      drawTree(ctx,f.style==='mixed'?['pine','oak','pine','birch'][i%4]:(f.style||'pine'),x,y,i)}}
  for(const b of T.bridges||[]){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.ang);if(BRUNE.bridge(ctx,b.w+9,b.len+6)){ctx.restore();continue}ctx.fillStyle='#00000030';ctx.fillRect(-b.w/2+4,-b.len/2+6,b.w,b.len);ctx.fillStyle='#7a6648';ctx.fillRect(-b.w/2,-b.len/2,b.w,b.len);ctx.strokeStyle='#4a3a28';ctx.lineWidth=2.5;for(let q=-b.len/2+8;q<b.len/2;q+=14){ctx.beginPath();ctx.moveTo(-b.w/2,q);ctx.lineTo(b.w/2,q);ctx.stroke()}ctx.fillStyle='#5a4630';ctx.fillRect(-b.w/2-4,-b.len/2,6,b.len);ctx.fillRect(b.w/2-2,-b.len/2,6,b.len);
    for(const side of [-1,1])for(const end of [-1,1]){
      const px=side*b.w/2,py=end*(b.len/2-4);
      ctx.fillStyle='#41382c';ctx.fillRect(px-4,py-4,8,8);
      ctx.fillStyle='#bc9c70';ctx.fillRect(px-3,py-4,6,3);
    }
    ctx.restore()}
  drawBorders(ctx,l);drawGates(ctx,l);
  for(const k of T.rocks){
    if(k.inv)continue;
    if(BRUNE.rock(ctx,k,l)){
      if(k.kind==='thouse'&&k.h?.cls){
        ctx.save();ctx.fillStyle=COL[k.h.cls[0]]||GOLD;ctx.strokeStyle='#433527';
        ctx.fillRect(k.x-6,k.y+2,12,12);ctx.strokeRect(k.x-6,k.y+2,12,12);ctx.restore();
      }
      continue;
    }
    if(k.kind==='house'&&!k.v&&BRUNE.house(ctx,{...k,v:'cottage'},l))continue;
    if(k.kind==='cactus'){drawCactus(ctx,k);continue}
    if(k.kind==='deadtree'){ctx.save();ctx.translate(k.x,k.y+8);ctx.scale(1.8,1.8);drawTree(ctx,'dead',0,0,0);ctx.restore();continue}
    if(k.kind==='tent'){drawTent(ctx,k);continue}
    if(k.kind==='barrel'||k.kind==='crate'){drawBarrel(ctx,k);continue}
    if(k.kind==='house'&&k.v){drawHouse(ctx,k,l);continue}
    if(k.kind==='spike'){drawSpike(ctx,k);continue}
    if(k.kind==='water'){blobPath(ctx,k.x,k.y,k.r+6,k.x*3+k.y,7,0.2);ctx.fillStyle='#2d6d8f';ctx.fill();blobPath(ctx,k.x-k.r*0.1,k.y-k.r*0.1,k.r*0.6,k.x+k.y,6,0.2);ctx.fillStyle='#3a86a8';ctx.fill();continue}
    ctx.beginPath();ctx.ellipse(k.x+4,k.y+k.r*0.7,k.r,k.r*0.35,0,0,7);ctx.fillStyle='#0006';ctx.fill();
    if(k.kind==='hedge'){blobPath(ctx,k.x,k.y,k.r,k.x+k.y*2,7,0.25);ctx.fillStyle='#24452b';ctx.fill();blobPath(ctx,k.x-k.r*0.25,k.y-k.r*0.25,k.r*0.6,k.x*2+k.y,6,0.25);ctx.fillStyle='#2f5a36';ctx.fill();continue}
    if(k.kind==='crystal'){ctx.beginPath();ctx.moveTo(k.x,k.y-k.r*1.3);ctx.lineTo(k.x+k.r*0.7,k.y-k.r*0.1);ctx.lineTo(k.x+k.r*0.35,k.y+k.r*0.7);ctx.lineTo(k.x-k.r*0.45,k.y+k.r*0.7);ctx.lineTo(k.x-k.r*0.75,k.y-k.r*0.2);ctx.closePath();ctx.fillStyle='#3f8fa8';ctx.fill();ctx.strokeStyle='#9fe8ff';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(k.x,k.y-k.r*1.3);ctx.lineTo(k.x+k.r*0.15,k.y+k.r*0.6);ctx.strokeStyle='#c8f6ff88';ctx.stroke();continue}
    if(k.kind==='gate'){ctx.beginPath();ctx.arc(k.x,k.y,k.r*0.8,0,7);ctx.fillStyle='#3a2050';ctx.fill();ctx.strokeStyle='#c99bff';ctx.lineWidth=3;ctx.stroke();continue}
    if(k.kind==='house'||k.kind==='thouse'){ctx.fillStyle='#5a4d3e';ctx.fillRect(k.x-k.r*0.8,k.y-k.r*0.5,k.r*1.6,k.r*1.1);ctx.beginPath();ctx.moveTo(k.x-k.r,k.y-k.r*0.45);ctx.lineTo(k.x,k.y-k.r*1.15);ctx.lineTo(k.x+k.r,k.y-k.r*0.45);ctx.closePath();ctx.fillStyle=k.h&&k.h.cls?ART.shade(COL[k.h.cls[0]],-0.45):'#3b2f28';ctx.fill();if(k.h&&k.h.cls){ctx.fillStyle='#1e1a16';ctx.fillRect(k.x-7,k.y+k.r*0.15,14,k.r*0.45);ctx.fillStyle='#ffd27a';ctx.fillRect(k.x-k.r*0.6,k.y-k.r*0.25,10,9);ctx.fillRect(k.x+k.r*0.6-10,k.y-k.r*0.25,10,9)}continue}
    if(k.kind==='pillar'){ctx.beginPath();ctx.arc(k.x,k.y,k.r*0.8,0,7);ctx.fillStyle='#6e6a74';ctx.fill();ctx.beginPath();ctx.arc(k.x,k.y,k.r*0.55,0,7);ctx.fillStyle='#8a8692';ctx.fill();continue}
    const col={cliff:'#2a2630',wall:'#7d7466',ice:'#b9dcef',lava:'#3a2520',rock:'#6b675f'}[k.kind]||'#6b675f';
    ctx.beginPath();ctx.moveTo(k.x-k.r,k.y+k.r*0.3);ctx.lineTo(k.x-k.r*0.6,k.y-k.r*0.7);ctx.lineTo(k.x+k.r*0.3,k.y-k.r);ctx.lineTo(k.x+k.r,k.y-k.r*0.1);ctx.lineTo(k.x+k.r*0.7,k.y+k.r*0.6);ctx.lineTo(k.x-k.r*0.5,k.y+k.r*0.7);ctx.closePath();ctx.fillStyle=col;ctx.fill();
    ctx.beginPath();ctx.moveTo(k.x-k.r*0.6,k.y-k.r*0.7);ctx.lineTo(k.x+k.r*0.3,k.y-k.r);ctx.lineTo(k.x+k.r*0.1,k.y-k.r*0.3);ctx.closePath();ctx.fillStyle='#ffffff22';ctx.fill();
    if(k.kind==='lava'){ctx.strokeStyle='#ff7a3a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(k.x-k.r*0.4,k.y);ctx.lineTo(k.x,k.y-k.r*0.4);ctx.lineTo(k.x+k.r*0.3,k.y+k.r*0.2);ctx.stroke()}}
}
const HOUSEV=['cottage','long','tower','thatch','big','cottage2'],HOUSER={cottage:44,cottage2:44,long:52,tower:38,thatch:44,big:56,forge:50,hut:56};
function drawTree(c,sty,x,y,i){
  if(BRUNE.tree(c,sty,x,y,i))return;
  if(sty==='oak'){c.beginPath();c.ellipse(x+3,y+8,11,4,0,0,7);c.fillStyle='#0003';c.fill();c.fillStyle='#4a3a28';c.fillRect(x-2,y-2,4,10);for(const [dx,dy,r] of [[-6,-6,7],[6,-7,7],[0,-12,8],[0,-5,8]]){c.beginPath();c.arc(x+dx,y+dy,r,0,7);c.fillStyle=i%2?'#3f7a3a':'#356b33';c.fill()}c.beginPath();c.arc(x-3,y-13,5,0,7);c.fillStyle='#ffffff16';c.fill();return}
  if(sty==='birch'){c.fillStyle='#d8d4c8';c.fillRect(x-1.5,y-12,3,20);c.fillStyle='#2a2a2a';for(let k=0;k<3;k++)c.fillRect(x-1.5,y-9+k*6,3,1.2);c.beginPath();c.ellipse(x,y-14,8,10,0,0,7);c.fillStyle=i%2?'#6a9a3a':'#7aaa44';c.fill();return}
  if(sty==='dead'){c.strokeStyle='#2a241c';c.lineWidth=2.2;c.beginPath();c.moveTo(x,y+7);c.lineTo(x,y-10);c.moveTo(x,y-3);c.lineTo(x-8,y-9);c.moveTo(x,y-6);c.lineTo(x+7,y-13);c.moveTo(x-8,y-9);c.lineTo(x-11,y-8);c.stroke();return}
  if(sty==='snow'||sty==='pine'){
    c.fillStyle='#554936';c.fillRect(x-1.5,y+1,3,8);
    for(let j=0;j<3;j++){
      const w=10-j*2,base=y+5-j*5;
      c.beginPath();c.moveTo(x,base-11);c.lineTo(x+w,base-1);c.lineTo(x+2,base+1);c.lineTo(x-w,base);c.closePath();
      c.fillStyle=['#284e3d','#356346','#487453'][j];c.fill();
      if(sty==='snow'){
        c.beginPath();c.moveTo(x,base-11);c.lineTo(x+w*.66,base-4);
        c.lineTo(x+1,base-5);c.lineTo(x-w*.66,base-3);c.closePath();
        c.fillStyle='#d8e7e5';c.fill();
      }
    }
    return;
  }
  c.beginPath();c.ellipse(x+3,y+7,8,3,0,0,7);c.fillStyle='#0003';c.fill();c.fillStyle='#4a3626';c.fillRect(x-1.5,y+3,3,5);
  for(let k=0;k<3;k++){const w=10-k*2.2,yy=y+4-k*7;c.beginPath();c.moveTo(x-w,yy);c.lineTo(x,yy-11);c.lineTo(x+w,yy);c.closePath();c.fillStyle=k===0?(i%2?'#2a6034':'#245230'):k===1?(i%2?'#2f6b3a':'#285c32'):(i%2?'#37783f':'#2f6b3a');c.fill()}
  c.beginPath();c.moveTo(x,y-14);c.lineTo(x+3,y-8);c.lineTo(x,y-9);c.closePath();c.fillStyle='#ffffff14';c.fill()}
function drawCactus(c,k){const x=k.x,y=k.y,s=k.v>0.5?1:0.85;c.beginPath();c.ellipse(x+4,y+10,12,5,0,0,7);c.fillStyle='#0004';c.fill();c.fillStyle='#4a8a4a';c.beginPath();c.roundRect(x-5*s,y-26*s,10*s,38*s,5);c.fill();c.beginPath();c.roundRect(x-16*s,y-14*s,6*s,16*s,3);c.fill();c.fillRect(x-16*s,y-4*s,12*s,5*s);c.beginPath();c.roundRect(x+10*s,y-20*s,6*s,18*s,3);c.fill();c.fillRect(x+4*s,y-8*s,12*s,5*s);c.strokeStyle='#d8e8b0';c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(x-3,y-22*s+i*7);c.lineTo(x-6,y-24*s+i*7);c.moveTo(x+3,y-22*s+i*7);c.lineTo(x+6,y-24*s+i*7);c.stroke()}}
function drawTent(c,k){const x=k.x,y=k.y,r=k.r,col=['#a8432f','#c9a24a','#3a6a8a'][Math.floor(k.v||0)%3];c.beginPath();c.ellipse(x+5,y+r*0.5,r*1.1,r*0.3,0,0,7);c.fillStyle='#0004';c.fill();c.beginPath();c.moveTo(x-r,y+r*0.5);c.lineTo(x,y-r*1.1);c.lineTo(x+r,y+r*0.5);c.closePath();c.fillStyle=col;c.fill();c.beginPath();c.moveTo(x,y-r*1.1);c.lineTo(x+r,y+r*0.5);c.lineTo(x+r*0.1,y+r*0.5);c.closePath();c.fillStyle='#0003';c.fill();c.fillStyle='#1e1a16';c.beginPath();c.moveTo(x-r*0.22,y+r*0.5);c.lineTo(x,y-r*0.15);c.lineTo(x+r*0.22,y+r*0.5);c.fill();c.strokeStyle='#e8dcc0';c.lineWidth=2;c.beginPath();c.moveTo(x,y-r*1.1);c.lineTo(x,y-r*1.4);c.stroke();c.fillStyle='#111';c.fillRect(x,y-r*1.4,14,8)}
function drawBarrel(c,k){const x=k.x,y=k.y,r=k.r;c.beginPath();c.ellipse(x+3,y+r*0.9,r,r*0.4,0,0,7);c.fillStyle='#0004';c.fill();if(k.kind==='crate'){c.fillStyle='#8a6a3a';c.fillRect(x-r,y-r,r*2,r*2);c.strokeStyle='#5a4220';c.lineWidth=2;c.strokeRect(x-r,y-r,r*2,r*2);c.beginPath();c.moveTo(x-r,y-r);c.lineTo(x+r,y+r);c.moveTo(x+r,y-r);c.lineTo(x-r,y+r);c.stroke();return}c.fillStyle='#7a5530';c.beginPath();c.roundRect(x-r*0.8,y-r,r*1.6,r*2,5);c.fill();c.strokeStyle='#3a2a18';c.lineWidth=2;for(const dy of[-0.45,0.45]){c.beginPath();c.moveTo(x-r*0.8,y+dy*r);c.lineTo(x+r*0.8,y+dy*r);c.stroke()}c.fillStyle='#9a7040';c.beginPath();c.ellipse(x,y-r,r*0.8,r*0.3,0,0,7);c.fill()}
function drawDeco(c,d){const x=d.x,y=d.y,v=d.v||0,t=G?G.t:0;
  if(BRUNE.prop(c,d,t))return;
  switch(d.kind){
   case 'tuft':c.strokeStyle='#5f8a46aa';c.lineWidth=1.6;c.beginPath();for(let i=-1;i<=1;i++){c.moveTo(x+i*3,y+3);c.lineTo(x+i*4-2+v*3,y-6+Math.abs(i)*2)}c.stroke();break;
   case 'reeds':c.strokeStyle='#6a7a3a';c.lineWidth=1.8;c.beginPath();for(let i=-2;i<=2;i++){c.moveTo(x+i*3,y+4);c.lineTo(x+i*3+v*4-2,y-14+Math.abs(i)*2)}c.stroke();c.fillStyle='#5a4a2a';c.fillRect(x+v*3-1,y-18,3,6);break;
   case 'bones':c.strokeStyle='#e8e0cc';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(x-9,y-2);c.lineTo(x+8,y+3);c.moveTo(x-6,y+5);c.lineTo(x+7,y-5);c.stroke();c.beginPath();c.arc(x+11*(v>0.5?1:-1),y-2,4,0,7);c.fillStyle='#e8e0cc';c.fill();break;
   case 'dune':c.fillStyle='#00000018';c.beginPath();c.ellipse(x+8,y+6,60+v*30,12,0,0,7);c.fill();c.fillStyle='#ffffff22';c.beginPath();c.ellipse(x,y,56+v*30,14,0,Math.PI,TAU);c.fill();break;
   case 'shell':c.fillStyle='#f4e8d0';c.beginPath();c.ellipse(x,y,4,3,v*3,0,7);c.fill();c.strokeStyle='#c8a888';c.lineWidth=1;c.stroke();break;
   case 'driftwood':c.strokeStyle='#8a7a62';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x-22,y+2);c.lineTo(x+20,y-4+v*6);c.stroke();break;
   case 'stump':c.fillStyle='#5a4630';c.beginPath();c.ellipse(x,y,9,6,0,0,7);c.fill();c.fillStyle='#a88a5a';c.beginPath();c.ellipse(x,y-2,7,4,0,0,7);c.fill();break;
   case 'mushroom':c.fillStyle='#e8dcc8';c.fillRect(x-1,y-2,3,6);c.fillStyle=v>0.5?'#c8483a':'#d8a85a';c.beginPath();c.ellipse(x,y-3,6,4,0,Math.PI,TAU);c.fill();break;
   case 'snowtuft':c.fillStyle='#ffffffcc';c.beginPath();c.ellipse(x,y,7+v*5,4,0,0,7);c.fill();c.fillStyle='#b8cad866';c.beginPath();c.ellipse(x+2,y+2,5,2.5,0,0,7);c.fill();break;
   case 'crack':c.strokeStyle='#120a08';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+12+v*14,y+8);c.lineTo(x+22+v*10,y+2);c.lineTo(x+34,y+14);c.stroke();c.strokeStyle='#ff7a2a66';c.lineWidth=1.3;c.stroke();break;
   case 'banner':c.fillStyle='#4a3830';c.fillRect(x-1,y-26,3,36);c.fillStyle='#8a1a22';c.beginPath();c.moveTo(x+2,y-26);c.lineTo(x+22,y-22);c.lineTo(x+16,y-14);c.lineTo(x+22,y-6);c.lineTo(x+2,y-10);c.closePath();c.fill();break;
   case 'fire':{const fl=0.7+0.3*Math.sin(t*9+x);c.fillStyle='#00000030';c.beginPath();c.ellipse(x,y+6,16,6,0,0,7);c.fill();c.fillStyle='#3a2a20';for(let i=0;i<5;i++){const a=i*1.26;c.fillRect(x+Math.cos(a)*10-3,y+Math.sin(a)*5,6,4)}c.fillStyle='#ff7a2a';c.beginPath();c.moveTo(x-7,y+3);c.quadraticCurveTo(x,y-22*fl,x+7,y+3);c.fill();c.fillStyle='#ffd27a';c.beginPath();c.moveTo(x-3,y+3);c.quadraticCurveTo(x,y-11*fl,x+3,y+3);c.fill();c.globalAlpha=0.16;c.beginPath();c.arc(x,y,70,0,7);c.fillStyle='#ff9a3a';c.fill();c.globalAlpha=1;break}
   case 'throne':{c.fillStyle='#00000040';c.beginPath();c.ellipse(x,y+30,60,14,0,0,7);c.fill();c.fillStyle='#3a1218';c.fillRect(x-54,y-6,108,34);c.fillStyle='#6a2030';c.fillRect(x-38,y-70,76,80);c.fillStyle='#8a2a3a';c.fillRect(x-30,y-62,60,62);c.fillStyle='#d8b24a';c.fillRect(x-42,y-76,12,26);c.fillRect(x+30,y-76,12,26);c.beginPath();c.moveTo(x-12,y-78);c.lineTo(x,y-96);c.lineTo(x+12,y-78);c.fill();break}
   case 'hole':{c.fillStyle='#00000050';c.beginPath();c.ellipse(x,y+6,34,18,0,0,7);c.fill();c.fillStyle='#050305';c.beginPath();c.ellipse(x,y,28,15,0,0,7);c.fill();c.strokeStyle='#4a3a34';c.lineWidth=4;c.stroke();break}
   case 'stairs':{c.fillStyle='#1a1216';c.fillRect(x-30,y-24,60,48);c.fillStyle='#3a3036';for(let i=0;i<4;i++)c.fillRect(x-26+i*3,y-20+i*10,52-i*6,6);break}
   case 'cave':{c.fillStyle='#00000040';c.beginPath();c.ellipse(x,y+12,50,16,0,0,7);c.fill();c.fillStyle='#4a4640';c.beginPath();c.ellipse(x,y,48,34,0,Math.PI,TAU);c.lineTo(x+48,y+14);c.lineTo(x-48,y+14);c.fill();c.fillStyle='#050408';c.beginPath();c.ellipse(x,y+4,30,22,0,Math.PI,TAU);c.lineTo(x+30,y+14);c.lineTo(x-30,y+14);c.fill();break}
  }}
const imagesEditeur=new Map();
function dessinerApparence(c,element,x,y){
  const skin=element?.apparenceGodot;
  if(!skin)return false;
  if(!imagesEditeur.has(skin.src)){
    const image=new Image();image.src=skin.src;imagesEditeur.set(skin.src,image);
  }
  const image=imagesEditeur.get(skin.src);
  if(!image.complete||!image.naturalWidth)return false;
  c.save();c.translate(x+skin.x,y+skin.y);c.scale(skin.sx,skin.sy);
  c.drawImage(image,-image.naturalWidth/2,-image.naturalHeight/2);c.restore();return true;
}
function drawHouse(c,k,zone){if(dessinerApparence(c,k.h,k.x,k.y+(k.dy||0)))return;const x=k.x,y=k.y+(k.dy||0),r=k.v==='forge'?50:k.r,v=k.v,t=G?G.t:0;
  if(BRUNE.house(c,k,zone))return;
  c.beginPath();c.ellipse(x+6,y+r*0.62,r*0.95,r*0.22,0,0,7);c.fillStyle='#00000038';c.fill();
  const win=(wx,wy,w=10,h=9)=>{c.fillStyle='#2a2018';c.fillRect(wx-1,wy-1,w+2,h+2);c.fillStyle='#ffd27a';c.fillRect(wx,wy,w,h);c.fillStyle='#2a2018';c.fillRect(wx+w/2-1,wy,2,h)};
  const door=(dx,dy,w,h,col='#3a2616')=>{c.fillStyle=col;c.fillRect(dx-w/2,dy,w,h);c.fillStyle='#c9a24a';c.fillRect(dx+w/4,dy+h/2,2,2)};
  const chimney=(cx0,cy0,smoke)=>{c.fillStyle='#6a5a50';c.fillRect(cx0-5,cy0-16,10,18);c.fillStyle='#3a302a';c.fillRect(cx0-6,cy0-18,12,4);if(smoke){for(let i=0;i<3;i++){const k2=((t*0.4+i/3)%1);c.globalAlpha=0.35*(1-k2);c.beginPath();c.arc(cx0+Math.sin(t+i)*4+k2*10,cy0-22-k2*34,4+k2*8,0,7);c.fillStyle='#bdb6ae';c.fill()}c.globalAlpha=1}};
  if(v==='cottage'||v==='cottage2'){const W=r*1.5,H=r*1.0,roof=v==='cottage'?'#8a3a2a':'#3e5a6a';
    c.fillStyle=v==='cottage'?'#d8c8a8':'#c8b89a';c.fillRect(x-W/2,y-H*0.45,W,H);chimney(x+W*0.28,y-r*0.75,1);
    c.beginPath();c.moveTo(x-W/2-8,y-H*0.4);c.lineTo(x,y-r*1.15);c.lineTo(x+W/2+8,y-H*0.4);c.closePath();c.fillStyle=roof;c.fill();
    c.strokeStyle='#0003';c.lineWidth=2;for(let i=1;i<4;i++){c.beginPath();c.moveTo(x-W/2*(1-i*0.22),y-H*0.4-(r*0.75-H*0.4+H*0.4)*i*0.22);c.lineTo(x+W/2*(1-i*0.22),y-H*0.4-(r*0.75-H*0.4+H*0.4)*i*0.22);c.stroke()}
    // Colombages, rive de toit et jardinières.
    c.fillStyle='#594438';for(const side of [-1,1])c.fillRect(x+side*(W/2-3)-2,y-H*.39,4,H*.92);
    c.fillRect(x-W/2-5,y-H*.41,W+10,3);
    for(let row=1;row<=3;row++){
      const yy=y-r*1.15+row*r*.18,span=(W/2+8)*row*.18/.75;
      c.strokeStyle='#e4c6a14d';c.beginPath();c.moveTo(x-span,yy);c.lineTo(x+span,yy);c.stroke();
      for(let dx=-span+5;dx<span-2;dx+=9){c.fillStyle='#241e252e';c.fillRect(x+dx,yy-3,1,3)}
    }
    for(const wx of [x-W*.38,x+W*.38-10]){const wy=y-H*.15+10;c.fillStyle='#754939';c.fillRect(wx-1,wy,12,3);
      for(let j=0;j<4;j++){c.fillStyle=j%2?'#b7836d':'#768753';c.fillRect(wx+j*3,wy-2-j%2,3,3)}}
    door(x,y+H*0.1,12,H*0.45);win(x-W*0.38,y-H*0.15);win(x+W*0.38-10,y-H*0.15);return}
  if(v==='long'){const W=r*2.1,H=r*0.85;c.fillStyle='#b8a890';c.fillRect(x-W/2,y-H*0.4,W,H);
    c.beginPath();c.moveTo(x-W/2-6,y-H*0.35);c.lineTo(x-W/2+16,y-r*0.95);c.lineTo(x+W/2-16,y-r*0.95);c.lineTo(x+W/2+6,y-H*0.35);c.closePath();c.fillStyle='#4a5260';c.fill();
    c.strokeStyle='#ffffff18';c.lineWidth=1.5;for(let i=-W/2+12;i<W/2-8;i+=12){c.beginPath();c.moveTo(x+i,y-r*0.92);c.lineTo(x+i-4,y-H*0.38);c.stroke()}
    door(x-W*0.12,y+H*0.05,12,H*0.5);win(x-W*0.38,y-H*0.18);win(x+W*0.1,y-H*0.18);win(x+W*0.3,y-H*0.18);return}
  if(v==='tower'){const W=r*1.1,H=r*1.5;c.fillStyle='#8a8478';c.fillRect(x-W/2,y-H*0.55,W,H);c.strokeStyle='#0002';c.lineWidth=1;for(let yy=y-H*0.5;yy<y+H*0.45;yy+=9){c.beginPath();c.moveTo(x-W/2,yy);c.lineTo(x+W/2,yy);c.stroke()}
    c.beginPath();c.moveTo(x-W/2-6,y-H*0.52);c.lineTo(x,y-r*1.75);c.lineTo(x+W/2+6,y-H*0.52);c.closePath();c.fillStyle='#2e3a5a';c.fill();
    c.beginPath();c.arc(x,y-H*0.22,5,0,7);c.fillStyle='#ffd27a';c.fill();door(x,y+H*0.12,12,H*0.33);return}
  if(v==='thatch'){c.beginPath();c.ellipse(x,y+r*0.05,r*0.85,r*0.55,0,0,7);c.fillStyle='#a89070';c.fill();
    c.beginPath();c.ellipse(x,y-r*0.35,r*0.98,r*0.62,0,Math.PI,TAU);c.lineTo(x+r*0.98,y-r*0.2);c.lineTo(x-r*0.98,y-r*0.2);c.closePath();c.fillStyle='#c9a24a';c.fill();
    c.strokeStyle='#8a6a2a';c.lineWidth=1.4;for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(x+i*r*0.2,y-r*0.2);c.lineTo(x+i*r*0.12,y-r*0.9);c.stroke()}
    door(x,y+r*0.02,12,r*0.42,'#4a3020');return}
  if(v==='big'){const W=r*1.7,H=r*1.25;c.fillStyle='#e2d4b4';c.fillRect(x-W/2,y-H*0.5,W,H);c.strokeStyle='#5a3a22';c.lineWidth=3;c.strokeRect(x-W/2,y-H*0.5,W,H);
    c.beginPath();c.moveTo(x-W/2,y);c.lineTo(x+W/2,y);c.moveTo(x-W*0.2,y-H*0.5);c.lineTo(x-W*0.2,y+H*0.5);c.moveTo(x+W*0.2,y-H*0.5);c.lineTo(x+W*0.2,y+H*0.5);c.moveTo(x-W/2,y-H*0.5);c.lineTo(x-W*0.2,y);c.moveTo(x+W/2,y-H*0.5);c.lineTo(x+W*0.2,y);c.stroke();
    chimney(x-W*0.3,y-r*0.95,1);c.beginPath();c.moveTo(x-W/2-10,y-H*0.45);c.lineTo(x-W*0.25,y-r*1.3);c.lineTo(x+W*0.25,y-r*1.3);c.lineTo(x+W/2+10,y-H*0.45);c.closePath();c.fillStyle='#6a2a22';c.fill();
    win(x-W*0.38,y-H*0.38);win(x+W*0.3,y-H*0.38);win(x-W*0.38,y+H*0.12);win(x+W*0.3,y+H*0.12);door(x,y+H*0.08,14,H*0.42);return}
  if(v==='hut'){// Cabane de sorcière sur un soubassement de pierre.
    const W=r*1.5,base=y+r*.66;
    const stilts=zone.k==='swamp',deck=y+r*.35;
    if(stilts){
      c.fillStyle='#48392a';c.fillRect(x-W/2-3,deck-1,W+6,5);
      for(const offset of [-.44,-.19,.21,.44]){
        const px=x+offset*W;
        c.fillStyle='#44392c';c.fillRect(px-3,deck+2,6,base-deck);
        c.fillStyle='#856b4c';c.fillRect(px-2,deck+3,2,base-deck-5);
        c.beginPath();c.ellipse(px,base+2,7,2,0,0,7);c.fillStyle='#51614a';c.fill();
      }
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(x+side*7,deck);c.lineTo(x+side*11,base+5);
        c.lineWidth=3;c.strokeStyle='#50402f';c.stroke();
      }
      for(let j=0;j<4;j++){
        c.fillStyle=j%2?'#9a8057':'#86704f';c.fillRect(x-8-j,deck+2+j*(base-deck)/3,16+j*2,3);
      }
    }else{
    c.fillStyle='#4c493b';c.fillRect(x-W/2-1,y+r*.30,W+2,base-(y+r*.30));
    c.fillStyle='#77715a';for(let i=0;i<5;i++)c.fillRect(x-W/2+i*W/5,y+r*.37,W/5-2,r*.17);
    c.fillStyle='#88806a';c.fillRect(x-12,base-5,24,5);
    c.fillStyle='#696452';c.fillRect(x-15,base,30,4);
    }
    c.fillStyle='#5a4630';c.fillRect(x-W/2,y-r*0.4,W,r*0.75);c.strokeStyle='#2a1c10';c.lineWidth=2;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x+i*W/7,y-r*0.4);c.lineTo(x+i*W/7,y+r*0.35);c.stroke()}
    c.beginPath();c.moveTo(x-W/2-12,y-r*0.35);c.quadraticCurveTo(x-W*0.2,y-r*1.1,x+6,y-r*1.45);c.quadraticCurveTo(x+W*0.3,y-r*1.0,x+W/2+12,y-r*0.35);c.closePath();c.fillStyle='#6a5a2a';c.fill();c.strokeStyle='#3a300f';c.lineWidth=2;c.stroke();
    door(x,y-r*0.05,14,stilts?r*.4:r*.71-5,'#2a1a0e');c.fillStyle='#9fe8a0';c.beginPath();c.arc(x+W*0.36,y-r*0.1,5,0,7);c.fill();c.globalAlpha=0.2;c.beginPath();c.arc(x+W*0.36,y-r*0.1,22,0,7);c.fill();c.globalAlpha=1;
    c.strokeStyle='#d8d0b0';c.lineWidth=2;c.beginPath();c.moveTo(x-W/2-20,y+r*0.6);c.lineTo(x-W/2-20,y-r*0.2);c.stroke();c.fillStyle='#d8d0b0';c.beginPath();c.arc(x-W/2-20,y-r*0.28,6,0,7);c.fill();return}
  if(v==='forge'){// forge ouverte : un fond en pierre avec le foyer, deux poteaux et un auvent ; Brom travaille dessous
    const W=r*2.2,top=y-62,base=y+34;
    c.fillStyle='#8a7a62';c.beginPath();c.ellipse(x,base-4,W*0.55,16,0,0,7);c.fill();
    c.fillStyle='#5e5a55';c.fillRect(x-W*0.42,top,W*0.84,58);c.fillStyle='#4a4642';for(let i=0;i<6;i++)c.fillRect(x-W*0.42+((i*37)%(W*0.8)),top+6+(i*13)%44,18,9);
    const gl=0.6+0.4*Math.sin(t*5);c.fillStyle='#1a1210';c.beginPath();c.roundRect(x-W*0.34,top+18,40,34,[14,14,2,2]);c.fill();c.fillStyle=`rgba(255,${120+Math.round(60*gl)},40,${0.6+0.3*gl})`;c.beginPath();c.roundRect(x-W*0.34+6,top+30,28,20,[10,10,2,2]);c.fill();
    chimney(x-W*0.34+20,top-16,1);
    c.fillStyle='#3a3a40';c.fillRect(x+W*0.1,y+6,26,9);c.fillRect(x+W*0.1+8,y+15,10,12);
    c.fillStyle='#6a4a2a';c.fillRect(x-W*0.5,top-4,8,base-top);c.fillRect(x+W*0.5-8,top-4,8,base-top);
    c.beginPath();c.moveTo(x-W*0.6,top+2);c.lineTo(x-W*0.45,top-30);c.lineTo(x+W*0.45,top-30);c.lineTo(x+W*0.6,top+2);c.closePath();c.fillStyle='#4a3830';c.fill();
    c.fillStyle='#5a463a';for(let i=0;i<7;i++){const xx=x-W*0.55+i*W*0.18;c.beginPath();c.moveTo(xx,top+2);c.lineTo(xx+W*0.09,top-28);c.lineTo(xx+W*0.12,top-28);c.lineTo(xx+W*0.04,top+2);c.fill()}
    return}}
function drawSpike(c,k){const x=k.x,y=k.y,r=k.r,rnd=seeded(Math.round(x*7+y*13));
  c.beginPath();c.ellipse(x+4,y+r*0.55,r*1.05,r*0.35,0,0,7);c.fillStyle='#0005';c.fill();
  const n=2+Math.floor(rnd()*2);for(let i=0;i<n;i++){const ox=(i-(n-1)/2)*r*0.55+(rnd()-0.5)*6,h=r*(1.3+rnd()*0.9)*(i===Math.floor(n/2)?1.15:0.8),w=r*(0.42+rnd()*0.18),lean=(rnd()-0.5)*r*0.5;
    c.beginPath();c.moveTo(x+ox-w,y+r*0.45);c.lineTo(x+ox+lean,y+r*0.45-h);c.lineTo(x+ox+w,y+r*0.45);c.closePath();c.fillStyle=i%2?'#6f6a63':'#827c73';c.fill();
    c.beginPath();c.moveTo(x+ox+lean,y+r*0.45-h);c.lineTo(x+ox+w,y+r*0.45);c.lineTo(x+ox+w*0.25,y+r*0.45);c.closePath();c.fillStyle='#0002';c.fill();
    c.strokeStyle='#ffffff26';c.lineWidth=1.5;c.beginPath();c.moveTo(x+ox+lean,y+r*0.45-h);c.lineTo(x+ox-w*0.55,y+r*0.3);c.stroke()}}
function drawGates(c,z){for(const dir of z.gates||[]){const pa=passage(z,dir);if(!pa)continue;const horiz=dir==='n'||dir==='s';
  for(const sgn of[-1,1]){const t=pa.pos+sgn*(pa.half+36),d=58,x=horiz?t:(dir==='w'?d:WW-d),y=horiz?(dir==='n'?d:WH-d):t;
    if(BRUNE.draw(c,'architecture',8,x,y-14,108))continue;
    c.beginPath();c.ellipse(x+5,y+30,44,14,0,0,7);c.fillStyle='#0005';c.fill();
    c.fillStyle='#6a645a';c.fillRect(x-30,y-52,60,84);c.fillStyle='#7d766a';c.fillRect(x-30,y-52,60,18);c.fillStyle='#4a453e';for(let i=-30;i<30;i+=20)c.fillRect(x+i,y-62,12,12);
    c.fillStyle='#1a1612';c.fillRect(x-7,y-14,14,24);c.fillStyle='#8a1a22';c.fillRect(x-4,y-40,8,16)}}}
function drawBorders(c,z){
  if(!z.border)return;const t=G?G.t:0;
  for(const sg of z.border){if(sg.kind==='boulders')continue;const horiz=sg.dir==='n'||sg.dir==='s',pf=borderProf(z,sg),rnd=seeded(hashS(z.id+sg.dir+sg.a)+11);
    const P=(tt,d)=>{tt+=Math.min(30,Math.max(0,d))*.52*Math.sin(d/37+sg.dir.charCodeAt(0));return horiz?[tt,sg.dir==='n'?d:WH-d]:[sg.dir==='w'?d:WW-d,tt]};
    const band=(fn,fill)=>{c.beginPath();let q=P(sg.a,-4);c.moveTo(q[0],q[1]);for(let tt=sg.a;tt<=sg.b;tt+=8){q=P(tt,fn(tt));c.lineTo(q[0],q[1])}q=P(sg.b,fn(sg.b));c.lineTo(q[0],q[1]);q=P(sg.b,-4);c.lineTo(q[0],q[1]);c.closePath();c.fillStyle=fill;c.fill()};
    if(CLIFFPAL[sg.kind]){const CP=CLIFFPAL[sg.kind];
      band(tt=>pf(tt)+12,CP[0]);band(pf,CP[1]);band(tt=>pf(tt)*0.78,CP[2]);band(tt=>pf(tt)*0.45,CP[3]);
      const stone=BRUNE.texture(c,sg.kind==='volcanic'?11:sg.kind==='snowcliff'?8:sg.kind==='dunes'?4:sg.kind==='canyon'?13:9);if(stone){c.save();c.globalAlpha*=.52;band(pf,stone);c.restore()}
      for(let t=sg.a+3;t<sg.b-18;){
        const span=12+rnd()*22,end=Math.min(t+span,sg.b),mid=(t+end)/2,d=pf(mid);
        const crown=P(mid,d*(.38+.16*rnd())),foot=P(end,pf(end)*.9),ridge=P(t,pf(t)*.72);
        c.beginPath();c.moveTo(...ridge);c.lineTo(...crown);c.lineTo(...foot);c.closePath();
        c.fillStyle=rnd()<.5?CP[4]:CP[5];c.fill();
        c.beginPath();c.moveTo(...crown);c.lineTo(...foot);c.strokeStyle=CP[6];c.lineWidth=1.3;c.stroke();t=end;
      }
      if(sg.kind==='volcanic'){c.strokeStyle='#ff7a2a';c.lineWidth=2;for(let tt=sg.a+20;tt<sg.b;tt+=34+rnd()*40){const d=pf(tt);if(d<24)continue;const q=P(tt,d*(0.2+rnd()*0.5)),q2=P(tt+(rnd()-0.5)*26,d*(0.2+rnd()*0.5)+10);c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q2[0],q2[1]);c.stroke()}}
      if(sg.kind==='snowcliff'){c.fillStyle='#ffffffcc';for(let tt=sg.a+12;tt<sg.b;tt+=22+rnd()*26){const d=pf(tt);if(d<24)continue;const q=P(tt,d*0.3*(0.6+rnd()*0.5));c.beginPath();c.ellipse(q[0],q[1],7+rnd()*8,5+rnd()*4,rnd()*3,0,7);c.fill()}}}
    else if(sg.kind==='rampart'){band(tt=>pf(tt)+6,'#00000044');band(pf,'#5e584e');band(tt=>pf(tt)*0.7,'#7a7366');const masonry=BRUNE.texture(c,14);if(masonry){c.save();c.globalAlpha*=.7;band(pf,masonry);c.restore()}c.fillStyle='#8f887a';for(let tt=sg.a+8;tt<sg.b;tt+=30){const d=pf(tt);if(d<20)continue;const q=P(tt,d-4);c.fillRect(q[0]-8,q[1]-8,16,16)}c.strokeStyle='#3a362f';c.lineWidth=2;c.beginPath();for(let tt=sg.a;tt<=sg.b;tt+=10){const q=P(tt,pf(tt)*0.7);tt===sg.a?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}c.stroke()}
    else if(sg.kind==='river'){band(tt=>pf(tt)+8,'#7a6a4c');band(pf,'#2f7596');band(tt=>pf(tt)*0.55,'#276484');const water=BRUNE.texture(c,15);if(water){c.save();c.globalAlpha*=.4;band(pf,water);c.restore()}c.strokeStyle='#d8eef855';c.lineWidth=2;for(let tt=sg.a+20;tt<sg.b;tt+=60+rnd()*50){const q=P(tt,pf(tt)*(0.3+rnd()*0.4));c.beginPath();c.arc(q[0],q[1],7,Math.PI*1.1,Math.PI*1.9);c.stroke()}}
    else if(WOODPAL[sg.kind]){const WP=WOODPAL[sg.kind];
      if(!sg._needles){
      const crowns=[new Path2D(),new Path2D()];
      for(let tt=sg.a-8;tt<=sg.b+8;tt+=13){
        const depth=pf(tt);
        for(let row=0;row<depth;row+=17){
          const q=P(tt+rnd()*10,row+rnd()*12),size=12+rnd()*10;
          const crown=crowns[Math.floor(rnd()*2)];
          crown.moveTo(q[0],q[1]-size*1.45);
          for(const [dx,dy] of [[.65,-.32],[.38,-.41],[.88,.1],[.48,0],[1,.52],[0,.42],[-.91,.55],[-.55,.05],[-.8,.15],[-.42,-.38],[-.59,-.3]])crown.lineTo(q[0]+dx*size,q[1]+dy*size);
          crown.closePath();
        }
      }
      sg._needles=crowns}
      sg._needles.forEach((p,i)=>{c.fillStyle=WP[1+i];c.fill(p)})}
    else if(sg.kind==='sea'){
      const wet=tt=>pf(tt)-SAND,foam=0.5+0.5*Math.sin(t*1.3);
      band(tt=>pf(tt)+6,'#b8a27a');band(pf,'#d6c49a');band(tt=>wet(tt)+12,'#b9a57c');
      band(tt=>wet(tt)+3*Math.sin(t*1.3+tt/60),'#3a86a8');band(tt=>wet(tt)*0.6,'#2f7596');band(tt=>wet(tt)*0.3,'#276484');
      c.strokeStyle=`rgba(240,250,255,${0.45+0.3*foam})`;c.lineWidth=3;c.beginPath();for(let tt=sg.a;tt<=sg.b;tt+=8){const q=P(tt,wet(tt)+3*Math.sin(t*1.3+tt/60)+1);tt===sg.a?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}c.stroke();
      c.strokeStyle='#d8eef855';c.lineWidth=2;for(let tt=sg.a+30;tt<sg.b;tt+=70+rnd()*60){const d=wet(tt)*(0.25+rnd()*0.45),q=P(tt+Math.sin(t*0.6+tt)*10,d);c.beginPath();if(horiz)c.arc(q[0],q[1]+6,9,Math.PI*1.15,Math.PI*1.85);else c.arc(q[0]+6,q[1],9,Math.PI*0.65,Math.PI*1.35);c.stroke()}
      for(let tt=sg.a+20;tt<sg.b;tt+=40+rnd()*50){const q=P(tt,pf(tt)-SAND*(0.2+rnd()*0.6));c.beginPath();c.ellipse(q[0],q[1],2.5+rnd()*2,1.8,rnd()*3,0,7);c.fillStyle='#efe4c8';c.fill()}}}}
/* routes pavées et place, dessinées une fois sur un calque de la taille de la zone */
const PATCHCOL={grass:['#527a3c','#456a32'],sand:['#d3b97e','#c2a566'],dirt:['#6e5c40','#5e4e36'],rock:['#5f5b53','#504c45'],snow:['#f0f5f9','#dde8ef'],swamp:['#2f3d2b','#273423'],ash:['#3c3430','#2f2926'],lava:['#b02a10','#7a1a08']};
// Dessin en pixels de deux unités. Les branches d'un même matériau partagent leur surface.
function paintPaths(ctx,z,lines,width,material,plaza=null,fade=false){
  if(!lines.length&&!plaza)return;
  const step=2,cols=Math.ceil(WW/step),rows=Math.ceil(WH/step);
  const depth=new Float32Array(cols*rows);depth.fill(-999);
  const seed=hashS(z.id+material);
  function grain(x,y){
    let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;
    h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
  }
  function noise(x,y,size){
    const u=x/size,v=y/size,i=Math.floor(u),j=Math.floor(v);
    let a=u-i,b=v-j;a*=a*(3-2*a);b*=b*(3-2*b);
    const top=grain(i,j)*(1-a)+grain(i+1,j)*a;
    return top*(1-b)+(grain(i,j+1)*(1-a)+grain(i+1,j+1)*a)*b;
  }
  function segment(a,b,r,remaining){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),pad=r+14;
    const minX=Math.max(0,Math.floor((Math.min(a[0],b[0])-pad)/step)),maxX=Math.min(cols-1,Math.ceil((Math.max(a[0],b[0])+pad)/step));
    const minY=Math.max(0,Math.floor((Math.min(a[1],b[1])-pad)/step)),maxY=Math.min(rows-1,Math.ceil((Math.max(a[1],b[1])+pad)/step));
    for(let j=minY;j<=maxY;j++)for(let i=minX;i<=maxX;i++){
      const x=i*step-a[0],y=j*step-a[1],t=len?Math.max(0,Math.min(1,(x*dx+y*dy)/(len*len))):0;
      let d=r-Math.hypot(x-t*dx,y-t*dy);
      if(typeof remaining==='number'&&remaining<160){const worn=Math.max(0,1-(remaining+(1-t)*len)/160);
        d-=worn*(r*.55+(1-noise(x+a[0],y+a[1],26))*r*1.15);
      }
      const k=j*cols+i;if(d>depth[k])depth[k]=d;
    }
  }
  for(const line of lines){
    let remaining=0;
    for(let i=line.length-1;i>0;i--){const a=line[i-1],b=line[i];segment(a,b,width/2,fade?remaining:null);remaining+=Math.hypot(b[0]-a[0],b[1]-a[1])}
  }
  if(fade)for(const line of lines){
    const end=line.at(-1),previous=line.at(-2),dx=end[0]-previous[0],dy=end[1]-previous[1],len=Math.hypot(dx,dy);
    if(!len)continue;
    for(const [distance,side,radius] of [[13,-.14,.17],[34,.12,.12],[59,-.05,.075]]){
      const x=end[0]+dx/len*distance-dy/len*width*side,y=end[1]+dy/len*distance+dx/len*width*side;
      segment([x,y],[x+dx/len*radius*width,y+dy/len*radius*width],width*radius,false);
    }
  }
  const canvas=document.createElement('canvas');canvas.width=cols;canvas.height=rows;
  const pen=canvas.getContext('2d'),img=pen.createImageData(cols,rows);
  const basalt=material==='basalte',paved=material==='pave',stone=basalt||paved,mud=material==='marais';
  const masonry=z.k==='city'||z.k==='castle',village=z.k==='village';
  const soilEdges=z.blend||[];
  const base=basalt?[83,72,70]:masonry?[151,143,131]:village?[165,149,124]:[154,145,119];
  const soil=basalt?[73,57,57]:mud?[111,102,75]:z.cold?[153,110,73]:z.k==='coast'?[183,158,111]:[141,116,83];
  const sx=basalt?31:masonry?24:21,sy=basalt?22:masonry?17:15;
  const sites=new Map();
  function site(i,j){
    const key=i+j*256;
    if(!sites.has(key))sites.set(key,[(i+.12+.76*grain(i,j))*sx,(j+.12+.76*grain(j+19,i))*sy,grain(i-13,j+5)]);
    return sites.get(key);
  }
  // Les rangs concentriques de la place accompagnent la source et débouchent sur les rues.
  function ringStone(x,y,r){
    const a=Math.atan2(y,x),radius=Math.hypot(x,y);
    const run=radius+Math.min(1,radius/45)*(1.7*Math.sin(a*3)+1.1*Math.sin(a*5+.4));
    const row=Math.floor(run/13),across=run%13;
    const count=Math.max(5,Math.round(2*Math.PI*(row+.5)*13/22));
    const angle=Math.atan2(y,x)/(2*Math.PI)+1;
    const along=(angle*count+(row%2)*.5)%1;
    const joint=Math.min(across,13-across,along*22,(1-along)*22);
    const tone=grain(Math.floor(angle*count+(row%2)*.5)%count,row);
    const band=row===Math.floor((r-22)/13)||row===3;
    return (tone-.5)*24+(band?12:0)+(joint<.9?-23:across<2.8?10:across>11?-7:0);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*cols+i,x=i*step,y=j*step;
    const plazaDist=plaza?Math.hypot(x-plaza.x,y-plaza.y):Infinity;
    const square=plaza?plaza.r-plazaDist:-999;
    // Une transition concave de chaque rue vers le parvis.
    const delta=Math.max(0,1-Math.abs(depth[k]-square)/70);
    const surface=Math.max(square,depth[k])+(plaza?17.5*delta*delta:0);
    if(surface< -13)continue;
    const large=noise(x,y,68),detail=noise(x,y,16),fine=grain(i,j);
    const verge=large*.65+detail*.35;
    const edge=surface+(large-.5)*(masonry?5:15)+(detail-.5)*(stone?4:7);
    const shoulder=basalt||z.cold?2:masonry?2:2+verge*7;
    if(edge< -shoulder)continue;
    const center=Math.max(0,width/2-depth[k]);
    const rut=Math.exp(-(((center/width-.22)*12)**2));
    let light=(large-.5)*20+(detail-.5)*9+(fine-.5)*5;
    let cover=0;
    if(stone){
      // Les pierres s'enfoncent dans la terre par groupes sur les accotements.
      const lip=masonry||basalt?1:1+9*noise(x+410,y,33);
      cover=Math.max(0,Math.min(1,(edge-lip+5)/8));
      if(paved&&soilEdges.length){
        const distance=Math.min(...soilEdges.map(dir=>dir==='n'?y:dir==='s'?WH-y:dir==='e'?WW-x:x));
        cover*=Math.max(0,Math.min(1,(distance+(large-.5)*76)/250));
      }
      if(cover>0){
        const gx=Math.floor(x/sx),gy=Math.floor(y/sy);let first=Infinity,second=Infinity,tone=0,near;
        for(let v=gy-1;v<=gy+1;v++)for(let u=gx-1;u<=gx+1;u++){
          const p=site(u,v),d=((p[0]-x)/sx)**2+((p[1]-y)/sy)**2;
          if(d<first){second=first;first=d;tone=p[2];near=p}else if(d<second)second=d;
        }
        if(!masonry&&!basalt&&edge<width*.26&&tone<.26)cover*=.18;
        const joint=Math.sqrt(second)-Math.sqrt(first);
        const bevel=(near[0]-x)/sx+(near[1]-y)/sy;
        let relief=(tone-.5)*33+(joint<.10?-30:joint<.28?Math.max(-11,Math.min(14,bevel*26)):bevel*5);
        if(plaza&&square>2){
          const blend=Math.min(1,square/12);
          relief=relief*(1-blend)+ringStone(x-plaza.x,y-plaza.y,plaza.r)*blend;
        }
        light+=cover*relief;
      }
    }else{
      // Deux bandes de passage discontinues dans la terre, presque effacées au marais.
      const wear=width>34?rut:Math.exp(-(center*center)/80);
      light+=wear*(large*13+3)+(mud?(noise(x*.6,y*1.7,16)-.5)*16:0);
      if(edge>0&&detail>.63&&fine>.94)light+=18;
    }
    const p=k*4;
    for(let c=0;c<3;c++)img.data[p+c]=soil[c]+(base[c]-soil[c])*cover+light;
    const fringe=stone&&!z.cold&&!masonry&&!basalt?detail*6+fine*3:detail*2;
    const alpha=Math.max(0,Math.min(1,(edge+shoulder-fringe)/(masonry?2:4)));
    img.data[p+3]=Math.round(255*alpha*alpha);
  }
  pen.putImageData(img,0,0);
  pen.save();pen.globalCompositeOperation='source-atop';BRUNE.material(pen,basalt?11:paved?3:mud?6:2,stone?.27:.34,0,0,cols,rows,.55);pen.restore();
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,0,0,WW,WH);ctx.restore();
}
// contour organique (pas un cercle) : lobes irréguliers lissés
function blobPath(c,x,y,r,seed,lobes=7,wob=0.22){const rnd=seeded(Math.abs(Math.round(seed))+11),n=lobes+Math.floor(rnd()*3),pts=[],ph=rnd()*6.28;
  for(let i=0;i<n;i++){const a=ph+i/n*6.283,k=1+(rnd()-0.5)*2*wob;pts.push([x+Math.cos(a)*r*k,y+Math.sin(a)*r*k*0.94])}
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],m0=mid(pts[n-1],pts[0]);c.beginPath();c.moveTo(m0[0],m0[1]);
  for(let i=0;i<n;i++){const p=pts[i],q=mid(p,pts[(i+1)%n]);c.quadraticCurveTo(p[0],p[1],q[0],q[1])}c.closePath()}
const SHORES={'4,6':[{d:'e',f:y=>1360+120*Math.sin(y/490)},{d:'s',f:x=>905+30*Math.sin(x/230)}],'4,5':[{d:'e',f:y=>1360-140*Math.sin(Math.PI*y/WH)}]};
function groundLayer(z){if(!(z.trails||z.roads||z.plaza||z.patches||z.rivers||z.lake||z.sand||z.paved))return null;if(z._ground)return z._ground;
  const T=terrain(z),cv2=document.createElement('canvas');cv2.width=WW;cv2.height=WH;const c0=cv2.getContext('2d'),rnd=seeded(hashS(z.id)+99);
  const blob=(k,x,y,rx,ry,rot)=>{const col=PATCHCOL[k]||PATCHCOL.grass;c0.save();c0.translate(x,y);c0.rotate(rot||0);c0.scale(1,ry/rx);const g=c0.createRadialGradient(0,0,rx*0.55,0,0,rx);g.addColorStop(0,col[0]);g.addColorStop(0.7,col[0]+'cc');g.addColorStop(1,col[0]+'00');c0.fillStyle=g;c0.beginPath();c0.arc(0,0,rx,0,7);c0.fill();c0.restore();
    BRUNE.patch(c0,k,x,y,rx,ry,rot,z);
    c0.save();c0.beginPath();c0.ellipse(x,y,rx*0.85,ry*0.85,rot||0,0,7);c0.clip();const n=Math.round(rx*ry/1800);for(let i=0;i<n;i++){const px=x+(rnd()-0.5)*rx*1.8,py=y+(rnd()-0.5)*ry*1.8;c0.fillStyle=col[1]+'88';c0.beginPath();c0.ellipse(px,py,3+rnd()*6,2+rnd()*3,rnd()*3,0,7);c0.fill()}
    if(k==='sand'){c0.strokeStyle='#ffffff26';c0.lineWidth=2;for(let i=0;i<n/3;i++){const px=x+(rnd()-0.5)*rx*1.7,py=y+(rnd()-0.5)*ry*1.7;c0.beginPath();c0.arc(px,py,10+rnd()*16,Math.PI*1.1,Math.PI*1.9);c0.stroke()}}
    c0.restore()};
  if(z.paved&&!BRUNE.pavement(c0,z,WW,WH)){c0.fillStyle='#6d665b';c0.fillRect(0,0,WW,WH);for(let y=0;y<WH;y+=22)for(let x=(y/22%2)*15;x<WW;x+=30){const sh=rnd();c0.fillStyle=sh<0.33?'#797266':sh<0.66?'#6a6358':'#82796c';c0.beginPath();c0.roundRect(x+1,y+1,27,19,3);c0.fill();if(sh<.18){c0.strokeStyle='#504d454f';c0.lineWidth=1;c0.beginPath();c0.moveTo(x+7,y+1);c0.lineTo(x+11,y+7);c0.lineTo(x+9,y+11);c0.stroke()}}}
  for(const p of z.patches||[])blob(p.k,p.x,p.y,p.rx,p.ry,p.rot);
  for(const s0 of z.sand||[])blob('sand',s0.x,s0.y,s0.r,s0.r*0.82,0);
  if(z.coastal&&SHORES[z.id]){const shs=SHORES[z.id]; // une seule mer : sable, eau claire, eau plus sombre, puis eau profonde
    for(const [offset,color] of [[-25,'#cabb8d'],[0,'#83afa9'],[32,'#528c97'],[86,'#346c83']])for(const sh of shs){
      c0.beginPath();
      if(sh.d==='e'){c0.moveTo(WW,0);for(let y=0;y<=WH;y+=10)c0.lineTo(sh.f(y)+offset+5*Math.sin(y/35),y);c0.lineTo(WW,WH)}
      else{c0.moveTo(0,WH);for(let x=0;x<=WW;x+=10)c0.lineTo(x,sh.f(x)+offset+5*Math.sin(x/35));c0.lineTo(WW,WH)}
      c0.closePath();c0.fillStyle=color;c0.fill();c0.save();c0.clip();BRUNE.material(c0,offset<0?5:15,offset<0?.33:.23,0,0,WW,WH);c0.restore()}}
  // fleuves
  c0.lineCap='round';c0.lineJoin='round';
  const stroke=(river,w,col)=>{const pts=river.pts;
    if(river.fade){c0.strokeStyle=col;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];c0.lineWidth=w*(a.wf+b.wf)/2;c0.beginPath();c0.moveTo(a.x,a.y);c0.lineTo(b.x,b.y);c0.stroke()}return}
    c0.beginPath();pts.forEach((q,i)=>i?c0.lineTo(q.x,q.y):c0.moveTo(q.x,q.y));c0.strokeStyle=col;c0.lineWidth=w;c0.stroke()};
  const rivs=T.rivers||[];
  for(const R of rivs)stroke(R,R.w+26,'#6b5c40aa');
  for(const R of rivs)stroke(R,R.w+8,'#82aba0');
  for(const R of rivs)stroke(R,R.w,'#528785');
  for(const R of rivs)stroke(R,R.w*0.55,'#437979');
  const eau=BRUNE.texture(c0,15,1.4);if(eau){c0.save();c0.globalAlpha=.42;for(const R of rivs)stroke(R,R.w-4,eau);c0.restore()}
  for(const R of rivs){c0.strokeStyle='#e0f2f877';c0.lineWidth=2;
    for(let i=3;i<R.pts.length-3;i+=4){const q=R.pts[i],a=q.a,ox=Math.cos(a+1.6)*R.w*0.2,oy=Math.sin(a+1.6)*R.w*0.2;c0.beginPath();c0.moveTo(q.x+ox,q.y+oy);c0.lineTo(q.x+Math.cos(a)*14+ox,q.y+Math.sin(a)*14+oy);c0.stroke()}}
  // Galets, joncs et rides d'eau le long de la tangente à chaque berge.
  for(const river of rivs){
    for(const q of river.pts){
      for(const side of [-1,1]){
        if(rnd()<0.52)continue;
        const d=side*(river.w*(q.wf??1)/2+2+rnd()*8);
        const x=q.x-Math.sin(q.a)*d,y=q.y+Math.cos(q.a)*d;
        c0.fillStyle='#9e9a7e';c0.beginPath();c0.ellipse(x,y,4+rnd()*5,2+rnd()*2,q.a,0,7);c0.fill();
        if(rnd()<0.45){c0.strokeStyle='#64734c';c0.lineWidth=2;c0.beginPath();
          for(let j=-1;j<=1;j++){c0.moveTo(x+j,y);c0.lineTo(x+j*4,y-5-rnd()*7)}c0.stroke()}
      }
    }
  }
  // lac de lave : un tout petit chemin de pierre mène à l'île
  if(z.lake){const L=z.lake;
    c0.fillStyle='#2a1612';c0.beginPath();c0.roundRect(L.x0-26,L.y0-26,L.x1-L.x0+52,L.y1-L.y0+52,150);c0.fill();
    const g=c0.createLinearGradient(0,L.y0,0,L.y1);g.addColorStop(0,'#d4400f');g.addColorStop(0.5,'#c0310c');g.addColorStop(1,'#a8260e');c0.fillStyle=g;c0.beginPath();c0.roundRect(L.x0,L.y0,L.x1-L.x0,L.y1-L.y0,130);c0.fill();c0.save();c0.clip();BRUNE.material(c0,11,.28,L.x0,L.y0,L.x1-L.x0,L.y1-L.y0,1.6);c0.restore();
    for(let i=0;i<70;i++){const x=L.x0+rnd()*(L.x1-L.x0),y=L.y0+rnd()*(L.y1-L.y0);c0.fillStyle=rnd()<0.5?'#ff8a2a66':'#ffcf5a44';c0.beginPath();c0.ellipse(x,y,10+rnd()*28,5+rnd()*10,rnd()*3,0,7);c0.fill()}
    paintPaths(c0,z,[L.path],66,'basalte');
    if(L.island){const I=L.island;c0.fillStyle='#2a1c18';c0.beginPath();c0.arc(I.x,I.y,I.r+14,0,7);c0.fill();c0.fillStyle='#4a3a34';c0.beginPath();c0.arc(I.x,I.y,I.r,0,7);c0.fill();c0.strokeStyle='#1a0e0a';c0.lineWidth=3;for(let i=0;i<7;i++){const a=i*0.9;c0.beginPath();c0.moveTo(I.x+Math.cos(a)*I.r*0.2,I.y+Math.sin(a)*I.r*0.2);c0.lineTo(I.x+Math.cos(a+0.2)*I.r*0.7,I.y+Math.sin(a+0.2)*I.r*0.7);c0.stroke()}}}
  if(z.k!=='swamp')paintPaths(c0,z,z.trails||[],trailWidth(z),'terre');
  paintPaths(c0,z,z.roads||[],z.rw||96,z.rk==='dirt'?'terre':'pave',z.plaza,!!z.fade?.end);
  return z._ground=cv2}
// Le fond courant est peint une fois ; les personnages et les effets restent animés.
let reliefZone, reliefCanvas;
function relief(z){
  if(reliefZone===z)return reliefCanvas;
  const tile=reliefCanvas||document.createElement('canvas');
  tile.width=WW;tile.height=WH;
  const c=tile.getContext('2d'),rand=seeded(hashS(z.id));
  BRUNE.material(c,BRUNE.materialOf(z),.79,0,0,WW,WH,1.25);
  const stone=['mont','cave','volcano','city','castle'].includes(z.k);
  const sand=z.k==='desert'||z.k==='coast';
  for(let i=0;i<55;i++){
    const x=rand()*WW,y=rand()*WH,r=50+rand()*140;
    c.save();c.translate(x,y);c.scale(1,.42);
    const wash=c.createRadialGradient(0,0,0,0,0,r);
    wash.addColorStop(0,z.theme[1]+'bd');wash.addColorStop(1,z.theme[1]+'00');
    c.fillStyle=wash;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  for(let i=0;i<330;i++){
    const x=rand()*WW,y=rand()*WH,w=4+rand()*14;
    c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);
    if(z.cold||sand){
      c.strokeStyle=z.cold?'#f0f7fa65':'#d7bb814a';
      c.quadraticCurveTo(x+w,y-4,x+w*2,y-2);
    }else if(stone){
      c.strokeStyle=z.k==='volcano'?'#945f4c66':'#a39ba042';
      c.lineTo(x+w*.45,y-3);c.lineTo(x+w,y-2);c.lineTo(x+w*1.3,y-5);
    }else if(z.k==='swamp'){
      c.strokeStyle='#9bb99a4d';c.quadraticCurveTo(x+w,y+3,x+w*2,y);
    }else{
      c.strokeStyle=z.k==='forest'?'#a59a594a':'#8eaa634d';
      c.lineTo(x-3,y-4);c.moveTo(x+2,y);c.lineTo(x+5,y-5);
      c.moveTo(x+6,y+1);c.lineTo(x+9,y-2);
    }
    c.stroke();
  }
  reliefZone=z;reliefCanvas=tile;return tile;
}
function decor(ctx,l,k,ox,oy){
  ctx.drawImage(relief(l),-ox*k,-oy*k,WW*k,WH*k);
  const gl=groundLayer(l);if(gl)ctx.drawImage(gl,-ox*k,-oy*k,WW*k,WH*k);
}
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
  z.houses&&z.houses.forEach((h,i)=>{const v=h.v||HOUSEV[(hashS(z.id)+i*3)%HOUSEV.length];if(v==='forge')T.rocks.push({x:h.x,y:h.y-30,r:40,kind:'house',h,v,dy:30});else T.rocks.push({x:h.x,y:h.y,r:HOUSER[v]||46,kind:'house',h,v})});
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
const CLIFFPAL={cliff:['#00000040','#575049','#6c645a','#7a7266','#857c6f','#665e54','#8f8678'],
 canyon:['#00000040','#8a4a2a','#a85a32','#c26e3c','#b0603a','#7a3e22','#d28a54'],
 snowcliff:['#00000030','#8fa4b4','#b4c6d4','#dbe7ef','#e8f0f6','#9fb2c2','#f4f8fb'],
 volcanic:['#00000050','#2a1c18','#3a2620','#4a302a','#523630','#2a1a16','#6a4036'],
 mountain:['#00000040','#4a4750','#5e5b66','#726f7a','#7a7782','#58555f','#8a8794'],
 dunes:['#00000022','#bfa56e','#d0b87f','#dcc790','#e3d1a0','#c0a770','#eee0b4']};
const WOODPAL={woods:['#16291b','#1f3f28','#27502f','#2e5a34'],deadwoods:['#1b1d14','#2a2a1c','#33321f','#3d3b27'],snowwoods:['#27463a','#2f5646','#e0ecf2','#bcd0da']};
const FORESTFILL={dead:'#2a2a1c88',snow:'#3a5a4a66',oak:'#2a5a2899',birch:'#3a6a3299'};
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
 eteint:{n:'Éteint',spd:98,r:14,col:'#5a5666',pref:[36,64],reach:88,vis:300,mv:{slash:3,combo:2,heavy:1.4,guard:1},desc:'Épée. Frappe vite ou fort, feinte, se met en garde.'},
 lancier:{n:'Lancier éteint',spd:92,r:14,col:'#5f5a52',pref:[110,170],reach:210,vis:320,mv:{thrust:3,lunge:2,sweep:1.6,hop:1},desc:'Lance. Garde ses distances, transperce, bondit.'},
 archere:{n:'Archère des brumes',spd:104,r:13,col:'#4a5a5a',pref:[260,420],ranged:1,vis:380,mv:{shot:3,fan:1.4,snare:1,hop:1.4},desc:'Arc. Retient sa flèche plus ou moins longtemps avant de tirer.'},
 loup:{n:'Loup cendré',spd:175,r:13,col:'#5a5560',pref:[30,70],pack:1,vis:200,heroOnly:1,mv:{bite:3,leap:1.6,howl:1},desc:'Chasse en meute : les autres te contournent.'},
 sorcier:{el:'feu',n:'Sorcier de cendre',spd:86,r:14,col:'#7a2a1a',pref:[240,380],ranged:1,mag:1,vis:320,mv:{curve:2.4,mine:1.6,fan:1,blinkAway:2},desc:'Orbes qui tournent, mines qui attendent.'},
 brute:{el:'terre',n:'Brute',spd:68,r:24,col:'#6f7a66',pref:[40,90],vis:260,mv:{heavy:2,slam:1.6,throw:1.4,charge:1.2},desc:'Énorme. Charge, lance des rochers, fait trembler le sol.'},
 ombre:{n:'Ombre',spd:150,r:13,col:'#2a1f3a',pref:[40,160],ghost:1,vis:300,mv:{blink:3,combo:2,smoke:1},desc:'Presque invisible. Réapparaît sur ton flanc.'},
 chauve:{n:'Chauve-souris',spd:190,r:11,col:'#3a2a4a',fly:1,erratic:1,pref:[20,140],vis:220,fov:3.1,mv:{dive:3,bite:1},desc:'Vol erratique, plonge sur toi.'},
 golem:{el:'terre',n:'Golem de cristal',spd:58,r:22,col:'#6fb8c8',pref:[60,260],vis:280,mv:{spikes:2.4,slam:1.4,heavy:1.2},desc:'Fait jaillir des pics de cristal qui te suivent.'},
 griffon:{el:'air',n:'Griffon des cimes',spd:150,r:20,col:'#d8b26a',fly:1,elite:1,pref:[60,220],vis:420,mv:{dive:2.4,gust:1.4,rake:1.6},desc:'Élite. Plonge, griffe, souffle des rafales.'},
 pillard:{n:'Pillard',spd:100,r:14,col:'#6a4a2a',pref:[34,64],reach:84,vis:300,mv:{slash:3,combo:1.5,heavy:1},desc:'Hache et dague. Vise d\'abord les villageois.'},
 pillard_arc:{n:'Pillarde à l\'arc',spd:100,r:13,col:'#5a4a30',pref:[240,380],ranged:1,vis:360,mv:{shot:3,fan:1,hop:1.2},desc:'Tire sur les villageois de loin.'},
 brak:{n:'Brak, chef des pillards',spd:96,r:18,col:'#7a3a1a',elite:1,pref:[40,80],reach:98,vis:340,mv:{heavy:2,combo:2,charge:1.2,slam:1},desc:'Grande épée. Charge et frappe le sol.'},
 vesna:{el:'glace',n:'Vesna, la Reine de Givre',spd:84,r:16,col:'#7fd0ff',boss:1,mag:1,ranged:1,pref:[180,340],vis:440,mv:{icewall:2.2,frost:1.6,icicle:2,curve:1.2,blinkAway:1},desc:'Murs de glace, sol gelé qui ralentit.'},
 morwen:{el:'eau',n:'Morwen, la Veuve des Brumes',spd:90,r:16,col:'#3a4a48',boss:1,mag:1,ranged:1,pref:[200,360],vis:420,mv:{curve:2,mine:1.5,blinkAway:1.2,clones:1.2,mist:1,fog:1.2},desc:'Ses doubles n\'ont pas d\'ombre.'},
 clone:{el:'eau',n:'Double de brume',spd:90,r:16,col:'#3a4a48',mag:1,ranged:1,pref:[200,360],vis:420,noShadow:1,mv:{curve:1},desc:''},
 varek:{n:'Varek, la Lame Écarlate',spd:122,r:16,col:'#8a1a22',boss:1,pref:[50,200],reach:92,vis:420,mv:{dashchain:2.4,guard:1.2,throwBlade:1.4,combo:1.6,arena:1.4},desc:'Duelliste : enchaîne les ruées, pare et riposte.'},
 ignar:{el:'feu',n:'Ignar, le Forgeron de Cendre',spd:72,r:20,col:'#4a3020',boss:1,pref:[50,170],reach:110,vis:420,mv:{heavy:2,slam:1.6,throw:1.4,fissure:1.8},desc:'Marteau, failles de lave, enclumes.'},
 orvain:{n:'Orvain, le Roi-Cendre',spd:94,r:18,col:'#3a2a30',boss:1,pref:[60,260],reach:100,vis:480,mv:{starfall:2,beam:1.4,combo:1.6,lunge:1.2,summon:0.8},desc:'Fait tomber les étoiles volées.'}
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
 ['orc_arc','archere',{n:'Archer orc',col:'#627e48'}],
 ['orc_lame','lancier',{n:'Combattant orc',col:'#597947'}],
 ['orc_garde','brute',{n:'Garde orc',r:26,col:'#46653c'}],
 ['orc_chaman','sorcier',{n:'Chaman du clan des Pins',r:21,col:'#4c794f'}],
 ['chien','loup',{n:'Chien errant',spd:165,col:'#8a5a36',desc:'Chasse en meute depuis le bois.'}],
 ['crapaud','loup',{heroOnly:0,n:'Crapaud géant',spd:125,r:15,col:'#5a7a3a',pack:0,pref:[30,110],mv:{lunge:3,bite:2,hop:1.4},desc:'Bondit sur toi et s\'accroche.'}],
 ['ver','brute',{n:'Ver de terre géant',spd:105,r:22,col:'#8a6a58',ghost:1,elite:1,pref:[40,200],mv:{blink:3,slam:1.6,heavy:1.4,charge:1},desc:'Te suit sous terre et ressort pour mordre.'}],
 ['noye','eteint',{n:'Noyé',spd:78,col:'#4a6a62',desc:'Jaillit de la vase et s\'agrippe.'}],
 ['libellule','chauve',{n:'Libellule faucheuse',spd:205,col:'#3a8a8a',desc:'Pique en rase-mottes au-dessus de l\'eau.'}],
 ['anguille','archere',{n:'Anguille à lanterne',col:'#4a6a8a',desc:'Décharge près du pont.'}],
 ['sanglier','brute',{n:'Sanglier cuirassé',spd:92,r:18,col:'#6a4a3a',pref:[40,200],mv:{charge:3,heavy:1.4,slash:1},desc:'Charge en ligne droite.'}],
 ['scorpion','lancier',{n:'Scorpion géant',col:'#7a4a22',desc:'Pince et dard.'}],
 ['momie','brute',{n:'Momie',spd:60,r:17,col:'#c8b88a',mv:{heavy:2,slash:2,slam:1},desc:'Bandelettes, lenteur, coups lourds.'}],
 ['guerrier','eteint',{n:'Guerrier du désert',spd:110,col:'#a8793a',desc:'Cimeterre, vif.'}],
 ['esprit','ombre',{n:'Esprit du désert',col:'#c9a86a',desc:'Se dissipe puis revient dans ton dos.'}],
 ['pirate','pillard',{n:'Pirate',col:'#3a5a7a',desc:'Sabre et crochet.'}],
 ['pirate_arc','pillard_arc',{n:'Pirate à l\'arbalète',col:'#3a4a6a',desc:'Tire depuis les caisses.'}],
 ['capitaine','brak',{n:'Capitaine pirate',col:'#2a3a5a',desc:'Grand sabre, mauvais caractère.'}],
 ['loup_neige','loup',{n:'Loup des neiges',spd:180,col:'#dfe8ee',desc:'Meute blanche, presque invisible.'}],
 ['ours','brute',{n:'Ours',spd:105,r:19,col:'#6b4a30',swim:1,pref:[40,90],mv:{slash:2,heavy:1.6,charge:1.4},desc:'Rôde près de l\'eau, nage, griffe et charge.'}],
 ['yeti','brute',{n:'Yéti',col:'#e8eef2',desc:'Énorme, cogne fort.'}],
 ['garde','eteint',{n:'Garde du roi',col:'#7a2a3a',desc:'Armure rouge, discipliné.'}],
 ['garde_lance','lancier',{n:'Hallebardier du roi',col:'#7a2a3a',desc:'Hallebarde du roi.'}],
 ['garde_arc','archere',{n:'Archer du roi',col:'#6a2a3a',desc:'Tire depuis les remparts.'}],
 ['sorciere','morwen',{n:'La sorcière du marais',spd:1,r:18,col:'#3a5a3a',pref:[300,520],mv:{curve:2.4,mine:1.2,fan:1.6,throw:1.4},desc:'Immobile, mais ses projectiles et ses bouteilles ne ratent pas.'}],
 ['titan','golem',{n:'Gardien du Mont Solitaire',boss:1,col:'#7a7a86',mv:{spikes:2,slam:1.8,heavy:1.6,throw:1.2},desc:'Seul depuis des siècles.'}],
 ['maitre','varek',{n:'Gorvan, maître d\'armes du roi',col:'#6a1a28',desc:'Le plus redoutable duelliste du roi.'}],
 ['roi','orvain',{n:'Le roi',spd:135,r:16,boss:0,col:'#6a2a3a',pref:[380,540],ranged:1,mag:0,mv:{},desc:'Terrifiant en paroles, lâche dans les faits : il fuit.'}],
 ['katniss','archere',{n:'Katniss',spd:125,col:'#6a5a4a',elite:1,mv:{shot:3,fan:2,snare:1.2,hop:1.4},pref:[260,430],desc:'Archère extrêmement puissante.'}],
 ['abime','orvain',{n:'Le Dévoreur',col:'#2a1030',mv:{starfall:2,beam:1.6,combo:1.6,lunge:1.2,slam:1.6,fissure:1.4,summon:0.8},desc:'Le boss le plus dur du jeu.'}]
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
  fx('ring',caller.x,caller.y,85,'#eac77c');
  fx('txt',ally.x,ally.y-ally.r-18,'En renfort','#eac77c',1);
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
  if(e.d.boss&&BOSSTALK[e.t]&&!S.talked[e.t]){S.talked[e.t]=1;talk(BOSSTALK[e.t].intro,()=>{if(e.t==='varek'&&e.hp>0)startAct(e,'arena',0.25)})}
  if(!silent)fx('txt',e.x,e.y-e.r-16,'!','#ff8a3a',0.9);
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
  fx('ring',clone.x,clone.y,38,'#9ee9e3');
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
    fx('txt',e.x,e.y-e.r-18,'Appel…','#eac77c',TUNING.rally_windup);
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
      fx('txt',e.x,e.y-e.r-14,'Feinte','#cfc6b4',.65);
      e.lastTactic='Feinte';
      return;
    }
    if(a.feintAt&&a.t>=a.feintAt){a.feintAt=0;
      if(Math.random()<0.6){const alt=pickMove(e,true);if(alt&&alt!==a.m&&MV[alt].rng[1]>=dist(e,G.p)-e.r){startAct(e,alt);e.act.T*=0.5;e.cd[a.m]=0.5;fx('txt',e.x,e.y-e.r-14,'feinte','#cfc6b4',0.7);return}}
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
  if(g.k==='cone'){fx('slash',e.x,e.y,g.r,e.d.boss?'#ffb0a0':'#e8ded0',0.22);G.F.at(-1).ang=g.a}
  else if(g.k==='circle')fx('ring',e.x,e.y,g.r,'#e8ded0',0.3);
  return hit}
function eShot(e,ang,spd,mul,o={}){G.P.push({x:e.x,y:e.y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,r:o.r||(e.d.mag?8:6),dmg:e.d.dmg*mul,from:'e',life:o.life||2.4,mag:e.d.mag,col:o.col||(e.d.mag?'#ff7a3a':'#d9c7a0'),src:e.t,arrow:o.arrow,slow:o.slow,curve:o.curve,curveT:o.curveT,wait:o.wait,spd,boomer:o.boomer,age:0,owner:e})}
function step(e,ang,d){const ox=e.x,oy=e.y;e.x+=Math.cos(ang)*d;e.y+=Math.sin(ang)*d;clampW(e);pushOut(G.l,e);return Math.hypot(e.x-ox,e.y-oy)}
function blinkTo(e,x,y){
  for(let i=0;i<10;i++){
    const r=Math.random()*40,a=Math.random()*6.28,tx=x+Math.cos(a)*r,ty=y+Math.sin(a)*r;
    if(tx<=40||ty<=40||tx>=WW-40||ty>=WH-40||rockAt(G.l,tx,ty,e.r+4))continue;
    if(dashFraction(e,tx-e.x,ty-e.y)<1)continue;
    fx('ring',e.x,e.y,26,e.d.col);e.x=tx;e.y=ty;fx('ring',tx,ty,30,e.d.col);return true;
  }
  return false;
}
function exec(e,a){
  const D=e.d,p=enemyTarget(e),ang=a.ang,reach=D.reach||88;
  const attack=MonsterAI.attacks[a.m];
  if(attack){
    const rule=e.attackRules?.[a.m];
    const power=attack.power*(rule?.power??1);
    const reachFactor=rule?.reach??1;
    if(attack.shape==='arrow'){
      eShot(e,ang,attack.speed,power,{arrow:true,life:attack.rng[1]*reachFactor/attack.speed});
    }else if(attack.shape==='line'){
      const origin=a.origin||e,len=attack.reach*reachFactor;
      if(dist(e,origin)<=e.r){
        meleeHit(e,{k:'line',x:origin.x,y:origin.y,a:ang,len,w:attack.width},power);
        spellLine(origin.x,origin.y,origin.x+Math.cos(ang)*len,origin.y+Math.sin(ang)*len,'#e8ded0',.12);
        if(e.act!==a)return;
        if(attack.repeatAfter&&!a.second){a.second=true;a.ph='tell';a.t=0;a.T=attack.repeatAfter;return}
      }
    }else{
      meleeHit(e,{k:'cone',x:e.x,y:e.y,a:ang,r:attack.reach*reachFactor,half:attack.half},power,{push:attack.push});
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
    case 'thrust':{step(e,ang,18);meleeHit(e,{k:'line',x:e.x,y:e.y,a:ang,len:215,w:38},1.1);fx('bolt',e.x,e.y,0,'#e8ded0',0.15);G.F.at(-1).x2=e.x+Math.cos(ang)*215;G.F.at(-1).y2=e.y+Math.sin(ang)*215;recover(a,0.3,0.8);break}
    case 'leap':{const L=Math.min(270,Math.max(110,dist(e,p)+18));a.T=0.7;a.spd=L/0.7;a.vx=Math.cos(ang)*a.spd;a.vy=Math.sin(ang)*a.spd;a.hit=0;a.home=1;break}
    case 'lunge':case 'dive':{const L=Math.min(320,Math.max(120,dist(e,p)+20+Math.random()*50));a.T=0.2;a.vx=Math.cos(ang)*L/0.2;a.vy=Math.sin(ang)*L/0.2;a.hit=0;break}
    case 'sweep':{meleeHit(e,{k:'circle',x:e.x,y:e.y,r:112},1,{push:90});recover(a,0.4,0.85);break}
    case 'hop':{const b=Math.atan2(e.y-p.y,e.x-p.x)+(Math.random()-0.5)*1.6;a.T=0.22;a.vx=Math.cos(b)*170/0.22;a.vy=Math.sin(b)*170/0.22;a.hit=1;break}
    case 'shot':eShot(e,ang,540,1,{arrow:1});recover(a,0.15,0.5);break;
    case 'snare':eShot(e,ang,600,0.7,{arrow:1,slow:0.6});recover(a,0.2,0.5);break;
    case 'fan':{const n=3+ri(3),sp=0.15+Math.random()*0.15,skip=Math.random()<0.45?ri(n):-1;for(let i=0;i<n;i++){if(i===skip)continue;eShot(e,ang+(i-(n-1)/2)*sp,D.mag?360:480,0.8,{arrow:!D.mag})}recover(a);break}
    case 'howl':{
      fx('ring',e.x,e.y,90,'#cfc6b4');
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
        G.P.push({x,y,vx:0,vy:0,r:9,dmg:D.dmg,from:'e',life:w+2,mag:1,col:'#c59bff',src:e.t,owner:e,wait:w,spd:520,mine:1});fx('ring',x,y,22,'#c59bff')}recover(a,0.3,0.7);break}
    case 'blinkAway':{const an=Math.atan2(e.y-p.y,e.x-p.x)+(Math.random()-0.5)*2.2,r=200+Math.random()*90;blinkTo(e,Math.max(60,Math.min(WW-60,p.x+Math.cos(an)*r)),Math.max(60,Math.min(WH-60,p.y+Math.sin(an)*r)));recover(a,0.15,0.4);break}
    case 'slam':{meleeHit(e,{k:'circle',x:e.x,y:e.y,r:120},1.6,{stun:0.3});G.W.push({x:e.x,y:e.y,r:120,v:380+Math.random()*160,max:330+Math.random()*90,w:24,dmg:D.dmg*0.9,hit:0,col:G.l.k==='volcano'?'#ff9a3a':'#ffe2b0'});G.shake=Math.max(G.shake||0,9);recover(a,0.6,1.2);break}
    case 'throw':{const lead=0.5+Math.random()*0.6,tx=p.x+(G.pvx||0)*lead,ty=p.y+(G.pvy||0)*lead;tele({k:'circle',x:tx,y:ty,r:78,delay:0.75+Math.random()*0.5,dmg:D.dmg*1.5,kind:'mel',vis:'rock',fx:'shock',col:e.t==='ignar'?'#ff9a3a':'#9a9086'});recover(a,0.3,0.7);break}
    case 'charge':a.T=1+Math.random()*0.35;a.dir=ang;a.hit=0;break;
    case 'blink':{const an=p.face+Math.PI+(Math.random()-0.5)*3.0,r=55+Math.random()*30;e.alpha=1;if(!blinkTo(e,p.x+Math.cos(an)*r,p.y+Math.sin(an)*r)){recover(a);break}startAct(e,'slash',0.12+Math.random()*0.33);e.cd.slash=0.8;break}
    case 'smoke':{for(let q=0;q<18;q++)G.F.push({type:'smk',x:e.x+(Math.random()-0.5)*50,y:e.y+(Math.random()-0.5)*50,vx:(Math.random()-0.5)*40,vy:-20,col:'#2a2433',s:14+Math.random()*10,t:0,dur:1.2});const an=Math.atan2(e.y-p.y,e.x-p.x)+(Math.random()-0.5)*1.8;blinkTo(e,e.x+Math.cos(an)*230,e.y+Math.sin(an)*230);recover(a,0.3,0.8);break}
    case 'spikes':case 'fissure':case 'icicle':{const lava=a.m==='fissure',ice=a.m==='icicle',br=lava?(e.rage?3:2):ice?(e.rage?2:1):1;
      for(let b=0;b<br;b++){let x=e.x,y=e.y,dir=b===0?ang:ang+(Math.random()-0.5)*2.6;const n=lava?10:8;
        for(let i=0;i<n;i++){x+=Math.cos(dir)*46;y+=Math.sin(dir)*46;if(i%2===1&&b===0){const want=Math.atan2(p.y-y,p.x-x);dir+=Math.max(-0.45,Math.min(0.45,angD(want,dir)))}else if(b>0)dir+=(Math.random()-0.5)*0.5;
          if(x<20||y<20||x>WW-20||y>WH-20)break;tele({k:'circle',x,y,r:30,delay:0.32+i*0.08,dmg:D.dmg*(lava?1:1.1),kind:lava||ice?'mag':'mel',vis:'crack',fx:'spike',col:lava?'#ff7a2a':ice?'#e8f8ff':'#9fe8ff',show:0.35});
          if(lava&&i%2===0)G.Z.push({x,y,r:34,t:0,delay:0.4+i*0.08,dur:8+Math.random()*3,dps:D.dmg*0.35,from:'e',col:'#ff7a2a'})}}
      recover(a,0.4,0.9);break}
    case 'gust':{meleeHit(e,{k:'cone',x:e.x,y:e.y,a:ang,r:270,half:0.55},0.6,{push:190});for(let q=0;q<22;q++){const aa=ang+(Math.random()-0.5)*1.1,v=300+Math.random()*250;G.F.push({type:'smk',x:e.x,y:e.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,col:'#e8f2ff',s:6,t:0,dur:0.5})}recover(a,0.4,0.8);break}
    case 'dashchain':{const L=Math.min(360,Math.max(140,dist(e,p)+40));a.T=0.17;a.vx=Math.cos(ang)*L/0.17;a.vy=Math.sin(ang)*L/0.17;a.hit=0;a.sx=e.x;a.sy=e.y;break}
    case 'throwBlade':eShot(e,ang,440,1.2,{boomer:1,r:10,col:'#e5534b',life:2.4});recover(a,0.3,0.6);break;
    case 'starfall':{const n=4+ri(3)+(e.rage?3:0);for(let i=0;i<n;i++){const lead=i===0?0.6:0,an=Math.random()*6.283,r=i===0?0:60+Math.random()*240,x=p.x+(G.pvx||0)*lead+Math.cos(an)*r,y=p.y+(G.pvy||0)*lead+Math.sin(an)*r;
        tele({k:'circle',x,y,r:72,delay:0.7+Math.random()*1.3,dmg:D.dmg*1.3,vis:'shadow',fx:'shock',col:'#fff3c0',after:()=>{if(Math.random()<0.5&&dist({x,y},G.p)>60)G.tmp.push({x,y,r:28,kind:'star',t:0,grow:0,dur:9+Math.random()*3})}})}recover(a,0.3,0.7);break}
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
      for(const [x,y] of pts)G.Z.push({x,y,r:115,t:0,delay:0.6,dur:10,from:'e',col:'#3f9fe0',slowP:0.45,dps:D.dmg*0.08});bubble(e,'Le froid te ralentit…');recover(a,0.3,0.6);break}
    case 'fog':{G.fogT=10;bubble(e,'Perds-toi dans ma brume.');recover(a,0.3,0.6);break}
    case 'beam':{const s=Math.random()<0.5?-1:1;a.T=2.4+Math.random()*1;a.ba=ang-s*(0.7+Math.random()*0.5);a.w=s*(0.75+Math.random()*0.55);a.rev=0.7+Math.random()*1.4;a.tick=0;break}
    case 'summon':{for(let i=0;i<2;i++){const an=Math.random()*6.283,o=spawnE('eteint',e.x+Math.cos(an)*90,e.y+Math.sin(an)*90);o.summoned=1;pushOut(G.l,o);clampW(o);aggro(o,true);fx('ring',o.x,o.y,30,'#ff7a3a')}say('Le Roi-Cendre rallume deux Éteints !',2);recover(a,0.4,0.8);break}
    case 'clones':{const pts=[0,1,2].map(i=>{const an=Math.random()*6.283,r=230+Math.random()*80;return{x:Math.max(80,Math.min(WW-80,p.x+Math.cos(an)*r)),y:Math.max(80,Math.min(WH-80,p.y+Math.sin(an)*r))}});
      if(!blinkTo(e,pts[0].x,pts[0].y)){recover(a);break}for(const q of pts.slice(1)){const c=spawnE('clone',q.x,q.y);c.summoned=1;c.hp=c.hpMax=60;aggro(c,true);fx('ring',q.x,q.y,30,'#9fe8e0')}say('Morwen se dédouble dans la brume…',2);recover(a,0.3,0.6);break}
    case 'mist':{G.Z.push({x:p.x,y:p.y,r:150,t:0,delay:0.7,dur:4,dps:D.dmg*0.25,from:'e',col:'#9fe8e0'});recover(a,0.3,0.6);break}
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
    if(moved<sp*0.5){e.stun=1+Math.random()*0.5;G.shake=Math.max(G.shake||0,8);fx('txt',e.x,e.y-e.r-12,'sonné','#ffe066');e.act=null;return}
    if(a.t>=a.T)recover(a,0.5,1);return}
  // ruées : lunge, leap, dive, hop, dashchain
  if(a.home){const cur=Math.atan2(a.vy,a.vx),dd=angD(Math.atan2(p.y-e.y,p.x-e.x),cur),na=cur+Math.max(-1.1*dt,Math.min(1.1*dt,dd));a.vx=Math.cos(na)*a.spd;a.vy=Math.sin(na)*a.spd;e.face=na}
  const dx=a.vx*dt,dy=a.vy*dt,f=dashFraction(e,dx,dy);
  e.x+=dx*f;e.y+=dy*f;clampW(e);pushOut(G.l,e);if(f<1){recover(a);return}
  if(!a.hit&&dist(e,p)<e.r+p.r+8){a.hit=1;hurtTarget(D.dmg*(a.m==='dashchain'?1.2:1.5),'mel')}
  if(a.t>=a.T){
    if(a.m==='dashchain'){a.path.push([a.sx,a.sy,e.x,e.y]);if(--a.n>0){a.ph='tell';a.t=0;a.T=0.18+Math.random()*0.34;a.lead=[0,0.2,0.4][ri(3)];return}
      if(e.rage)for(const [x1,y1,x2,y2] of a.path)tele({k:'line',x:x1,y:y1,a:Math.atan2(y2-y1,x2-x1),len:Math.hypot(x2-x1,y2-y1),w:56,delay:0.55+Math.random()*0.3,dmg:D.dmg,kind:'mel',vis:'rift',col:'#e5534b'})}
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
function portrait(cv2,who){const c=cv2.getContext('2d');c.clearRect(0,0,72,72);c.save();c.translate(36,40);c.scale(1.6,1.6);
  if(who==='hero')heroIcon(c,0,0,14);else if(who&&ET[who])enemyIcon(c,who,0,0,14);else if(who&&who.col&&!dessinerApparence(c,who,0,0))ART.humanoid(c,0,0,who.small?11:14,0,{paintBody:paintedCostume(BRUNE.villager(who),0,who),col:who.col,head:'hair',hair:who.hair,glow:0});c.restore()}
function talk(lines,then){if(!G||!lines||!lines.length){if(then)then();return}keys.clear();G.dlg={lines,i:0,then};showDlg()}
function showDlg(){const d=G.dlg,[who,txt,pic]=d.lines[d.i];$('#dlg').hidden=false;$('#dlgName').textContent=who;$('#dlgTxt').textContent=txt;
  const npc=(G.V||[]).find(v=>v.n===who);portrait($('#dlgPic'),pic||npc||null);$('#dlgMore').textContent=d.i<d.lines.length-1?'F ou Espace : suite · Échap : passer':'F ou Espace : fermer'}
function nextDlg(skip){const d=G&&G.dlg;if(!d)return;d.i++;if(skip||d.i>=d.lines.length){G.dlg=null;$('#dlg').hidden=true;last=performance.now();if(d.then)d.then();return}showDlg()}
$('#dlg').addEventListener('click',()=>nextDlg());
function whenFree(fn){if(G&&G.dlg)setTimeout(()=>whenFree(fn),300);else fn()}
function bubble(e,txt){if(G&&txt){G.bub=G.bub.filter(b=>b.e!==e);G.bub.push({e,txt,t:0})}}
function talkTo(v){const z=G.l;
  if(v.id==='nell'&&has('VI1')&&!S.villageReward){S.villageReward=true;S.pts++;persist();talk([[v.n,'Entre gens du village, on s’entraide. Tiens, prends cette étoile.']]);return}
  if(v.elder&&z.raid&&S.raid.st==='todo'){startRaidTalk();return}
  let list=NPCTALK[v.id]||[[[v.n,'…']]];
  if(z.raid&&S.raid.st==='done'){const lost=S.raid.dead.length;list=v.elder?[[['Oswin',lost?`Nous enterrerons les nôtres demain. Sans toi, nous serions tous partis.`:`Tout le bourg est debout grâce à toi. Le puits t'a rendu son étoile, elle te revient.`]]]:list}
  S.talked[v.id]=(S.talked[v.id]||0);const d=list[S.talked[v.id]%list.length];S.talked[v.id]++;
  v.face=Math.atan2(G.p.y-v.y,G.p.x-v.x);talk(d.map(([n,t,p])=>[n,t,p]))}

/* =====================================================================
   VILLAGEOIS ET ATTAQUE DES PILLARDS (Bourg-Lanterne)
   ===================================================================== */
function spawnVillagers(z){G.V=[];(z.npcs||[]).forEach((n,i)=>{if(n.honorLt&&(S.rep??50)<n.honorLt)return;if(z.raid&&S.raid.dead.includes(n.id))return;if((S.npcDead||[]).includes(n.id))return;G.V.push({...n,i,hx:n.x,hy:n.y,hp:70,hpMax:70,r:n.small?11:14,face:Math.random()*TAU,wander:Math.random()*2})});
  /* armurier : seul endroit où l'on change d'arme ; il ne bouge pas et ne peut pas être blessé */
  if(z.smith)G.V.push({...z.smith,smith:1,i:G.V.length,hx:z.smith.x,hy:z.smith.y,hp:70,hpMax:70,r:15,face:Math.PI/2,wander:0})}
/* tir ami : le héros peut blesser et tuer les villageois ; sa réputation baisse */
function repChange(d){S.rep=Math.max(0,Math.min(100,(S.rep??50)+d))}
function hurtV(v,d,byHero){if(v.hp<=0)return;if(v.smith){if(byHero&&!(v.repT>G.t)){v.repT=G.t+2;bubble(v,['Range ça, tu veux ?','Pas sur l\'armurier !'][ri(2)])}return}v.hp-=d;fx('txt',v.x,v.y-v.r-6,'-'+Math.round(d),'#ff8a80');
  if(byHero){v.fear=4;if(!(v.repT>G.t)){v.repT=G.t+1;repChange(-2)}if(v.hp>0)bubble(v,['Hé ! Attention !','Arrête !','Pourquoi ?!'][ri(3)])}
  if(v.hp<=0){v.hp=0;fx('die',v.x,v.y,v.r,'#c9b98a');
    if(byHero){repChange(-15);S.npcDead=S.npcDead||[];if(!S.npcDead.includes(v.id))S.npcDead.push(v.id);queueSay([[`Tu as tué ${v.n}. Ta réputation baisse.`,3]])}
    if(G.l.raid&&S.raid.st!=='done'&&!S.raid.dead.includes(v.id)){S.raid.dead.push(v.id);if(!byHero)queueSay([[`${v.n} est tombé${v.f?'e':''}…`,2.6]])}
    persist()}}
function updVillagers(dt){
  const raidOn=G.l.raid&&S.raid.st==='on';
  for(const v of G.V){if(v.hp<=0)continue;if(v.smith){if(dist(v,G.p)<200)v.face=Math.atan2(G.p.y-v.y,G.p.x-v.x);continue}let th=null,td=170;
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
  const go=()=>{for(const [t,c] of w)for(let i=0;i<c;i++){const g=gates[ri(gates.length)],e=spawnE(t,g.x+(Math.random()-0.5)*120,g.y+(Math.random()-0.5)*120);e.summoned=1;e.state='raid';e.rcd=Math.random()*1.5;pushOut(G.l,e);clampW(e);fx('ring',e.x,e.y,30,'#c8862a')}persist()};
  if(n===2&&!again)talk([['Brak',"Un berger ? On m'avait parlé d'un guerrier. Les gars, on prend tout, et lui avec.",'brak'],['Aube',"Viens le chercher.",'hero']],go);else go()}
function updRaid(dt){
  const z=G.l;if(G.raidCall>0){G.raidCall-=dt;if(G.raidCall<=0)startRaidTalk();return}
  if(!z.raid||S.raid.st!=='on')return;G.waveT=(G.waveT||0)+dt;
  const left=G.E.filter(e=>e.hp>0).length;
  if(S.raid.wave===1&&(left<=1&&G.waveT>4||G.waveT>40)){spawnWave(2);return}
  if(S.raid.wave===2&&left===0&&G.waveT>1){S.raid.st='done';const lost=S.raid.dead.length,tot=z.npcs.length;
    S.cleared[z.id]=1;S.pts+=1;let lines;
    if(!lost){S.pts+=1;lines=[['Oswin',"Ils fuient ! Et personne… personne n'est tombé.",{col:'#6a5a7a',hair:'#d8d0c8'}],['Oswin',"Le puits t'a gardé son étoile. Elle est à toi, porteur de lumière. (+1 étoile)",{col:'#6a5a7a',hair:'#d8d0c8'}],['Aube',"Gardez vos lanternes allumées.",'hero']]}
    else lines=[['Oswin',`Les pillards sont partis… mais ${lost} des nôtres ne se relèveront pas.`,{col:'#6a5a7a',hair:'#d8d0c8'}],['Aube',"J'aurais dû être plus rapide.",'hero'],['Oswin',"Tu as fait ce que personne d'autre n'a fait. Le bourg tient encore.",{col:'#6a5a7a',hair:'#d8d0c8'}]];
    if(!G.V.some(v=>v.elder&&v.hp>0))lines=[['Aube',`Les pillards sont partis. ${tot-lost} villageois sur ${tot} sont encore debout.`,'hero']];
    queueSay([['Bourg-Lanterne est libérée ! +1 étoile'+(lost?'':' · tous sauvés : +1 étoile'),3.5]]);saveNow();talk(lines)}}
function raidAI(e,dt){
  let v=null,bd=1e9;for(const o of G.V){if(o.hp<=0||o.smith)continue;const d=dist(o,e);if(d<bd){bd=d;v=o}}
  if(!v){aggro(e,true);return}
  const ranged=e.d.ranged,reach=ranged?300:e.r+v.r+26;
  if(e.rt>0){e.rt-=dt;e.face=Math.atan2(v.y-e.y,v.x-e.x);if(e.rt<=0){
      if(ranged){const an=e.face+(Math.random()-0.5)*0.12;G.P.push({x:e.x,y:e.y,vx:Math.cos(an)*480,vy:Math.sin(an)*480,r:6,dmg:e.d.dmg,from:'e',life:1.4,col:'#d9c7a0',src:e.t,owner:e,arrow:1,vill:1})}
      else{fx('slash',e.x,e.y,e.r+40,'#e8ded0',0.22);G.F.at(-1).ang=e.face;if(dist(e,v)<reach+22)hurtV(v,e.d.dmg)}
      e.rcd=0.9+Math.random()*1.2}return}
  if(bd>reach){const a=Math.atan2(v.y-e.y,v.x-e.x);turnTo(e,a,5,dt);enemyWalk(G.l,e,v,e.d.spd*1.05*dt)}
  else{e.face=Math.atan2(v.y-e.y,v.x-e.x);e.rcd=(e.rcd||0)-dt;if(e.rcd<=0)e.rt=0.4+Math.random()*0.55}}
function drawVillager(c,v){if(v.hp<=0)return;shadow(c,v.x,v.y,v.r);
  if(!dessinerApparence(c,v,v.x,v.y))ART.humanoid(c,v.x,v.y,v.r,v.face,{paintBody:paintedCostume(BRUNE.villager(v),0,v,G.t),col:v.col,head:'hair',hair:v.hair,walk:v.walk||0,glow:0,lw:1.2,main:v.smith?'hammer':undefined});
  if(v.smith){c.fillStyle=GOLD;c.font='700 16px Alegreya Sans';c.textAlign='center';c.fillText('⚒',v.x,v.y-v.r-12)}
  if(v.hp<v.hpMax)hpBar(c,v.x,v.y-v.r-12,30,v.hp/v.hpMax,'#7bd66b');
  const near=dist(v,G.p)<160;if(near||v.scared){c.fillStyle=v.scared?'#ffd27a':'#efe7d8';c.font='700 12px Alegreya Sans';c.textAlign='center';c.fillText(v.scared?v.n+' !':v.n,v.x,v.y+v.r+16)}
  if(v.elder&&G.l.raid&&S.raid.st==='todo'){c.fillStyle=GOLD;c.font='700 20px Cinzel';c.textAlign='center';c.fillText('!',v.x,v.y-v.r-14-Math.abs(Math.sin(G.t*3))*5)}}
/* obstacles temporaires : cercle du duel, murs de glace, étoiles fichées */
function drawTmp(c){for(const o of G.tmp){const k=Math.min(1,o.t/Math.max(o.grow,0.01)),a=Math.min(1,(o.dur-o.t)/0.6),solid=o.t>=o.grow;c.save();c.globalAlpha=Math.max(0,a)*(solid?1:0.35+0.4*k);
  if(o.kind==='ice'){const r=o.r*(solid?1:0.4+0.6*k);c.beginPath();c.moveTo(o.x,o.y-r*1.5);c.lineTo(o.x+r*0.8,o.y-r*0.2);c.lineTo(o.x+r*0.5,o.y+r*0.8);c.lineTo(o.x-r*0.6,o.y+r*0.8);c.lineTo(o.x-r*0.85,o.y-r*0.3);c.closePath();c.fillStyle='#bfe9ffdd';c.fill();c.strokeStyle='#ffffff';c.lineWidth=2;c.stroke()}
  else if(o.kind==='arena'){c.beginPath();c.arc(o.x,o.y,o.r*(solid?1:k),0,7);c.fillStyle='#3a1a1e';c.fill();c.strokeStyle='#e5534b';c.lineWidth=3;c.stroke();c.strokeStyle='#ffb0a0';c.lineWidth=2;c.beginPath();c.moveTo(o.x,o.y-o.r*1.4*k);c.lineTo(o.x,o.y+o.r*0.3);c.stroke()}
  else{c.beginPath();c.arc(o.x,o.y,o.r,0,7);c.fillStyle='#5a4a2a';c.fill();c.beginPath();c.arc(o.x,o.y,o.r*0.55,0,7);c.fillStyle='#fff3c0';c.shadowColor='#f2c14e';c.shadowBlur=16;c.fill()}
  c.restore()}}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const nearestE=(x,y,max=1e9,ex,flt)=>{let b=null,bd=max;for(const e of G.E){if(e===ex||e.hp<=0||(flt&&!flt(e)))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b};
function aimPoint(){const p=G.p;if(touchMode||!mouse.on){const e=nearestE(p.x,p.y,700);return e?{x:e.x,y:e.y}:{x:p.x+Math.cos(p.face)*200,y:p.y+Math.sin(p.face)*200}}
  return{x:(mouse.x-G.ox)/G.sc,y:(mouse.y-G.oy)/G.sc}}
const clampW=(o)=>{o.x=Math.max(o.r||10,Math.min(WW-(o.r||10),o.x));o.y=Math.max(o.r||10,Math.min(WH-(o.r||10),o.y))};
function mult(el){const s=G.st;let m=1;if(el==='mel')m+=s.mel/100;else if(el==='rng')m+=s.rng/100;else if(el){m+=s.mag/100+(s.el[el]||0)/100}if(G.p.buffs.rage)m+=0.3;const pp=G.p;if(pp.inForest&&has('D1'))m+=0.10;if(pp.inForest&&has('D14'))m+=0.15;if(el==='rng'&&pp.inForest&&has('R8'))m+=0.25;if(el==='terre'&&has('TE12')&&nearRock(G.l,pp,40))m+=0.25;if(G.p.buffs.shadowHit)m+=0.5;return m}
const inZ=(z,e)=>{const d=Math.hypot(e.x-z.x,e.y-z.y);if(d>=z.r+e.r)return false;if(!z.cone)return true;if(d<e.r+10)return true;const da=Math.abs(((Math.atan2(e.y-z.y,e.x-z.x)-z.cone.a+Math.PI*3)%(Math.PI*2))-Math.PI);return da<z.cone.half+Math.atan2(e.r,d)};
/* ---------- incendies ---------- */
const WALK=200; // vitesse de marche du héros : le feu avance à cette vitesse dans les bois en contact
function igniteForest(f,ox,oy){if(isBurnt(G.l,f)||G.fires.some(x=>x.ref===f))return;const px=ox??f.x,py=oy??f.y,a=Math.atan2(py-f.y,px-f.x),d=Math.min(f.r,Math.hypot(px-f.x,py-f.y));
  G.fires.push({ref:f,kind:'forest',x:f.x,y:f.y,r:f.r,t:0,dur:10+Math.random()*2,tick:0,ox:f.x+Math.cos(a)*d,oy:f.y+Math.sin(a)*d});fx('boom',f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,Math.min(f.r,70),'#ff7a3a',0.5);if(G.fireSaid<2){G.fireSaid++;say('La forêt prend feu !',1.4)}}
function charForest(l,f){S.burnt=S.burnt||{};const b=S.burnt[l.id]||(S.burnt[l.id]=[]);if(!b.includes(f.i))b.push(f.i)}
function igniteHouse(k){if(G.fires.some(x=>x.ref===k)||(G.fireCd.get(k)||0)>G.t)return;G.fires.push({ref:k,kind:'house',x:k.x,y:k.y,r:k.r+70,t:0,dur:6,tick:0});fx('boom',k.x,k.y,k.r+40,'#ff7a3a',0.5);if(G.fireSaid<2){G.fireSaid++;say('La maison prend feu !',1.4)}}
function igniteAt(x,y,r=0,onlyForest){const T=terrain(G.l);for(const f of T.forests)if(Math.hypot(f.x-x,f.y-y)<f.r+r)igniteForest(f,x,y);if(!onlyForest)for(const k of T.rocks)if(k.kind==='house'&&Math.hypot(k.x-x,k.y-y)<k.r+r)igniteHouse(k)}
function updFires(dt){
  for(const F of G.fires.slice()){F.t+=dt;F.tick-=dt;
    if(F.kind==='forest'){const front=F.t*WALK;
      // propagation : seuls les bois en contact s'embrasent, quand le front atteint leur bord
      for(const g of terrain(G.l).forests){if(g===F.ref||isBurnt(G.l,g)||G.fires.some(x=>x.ref===g)||Math.hypot(g.x-F.x,g.y-F.y)>F.r+g.r+12)continue;
        const dg=Math.max(0,Math.hypot(g.x-F.ox,g.y-F.oy)-g.r);if(front>=dg){const a=Math.atan2(F.oy-g.y,F.ox-g.x),e=Math.min(1,Math.hypot(g.x-F.ox,g.y-F.oy)/g.r);igniteForest(g,g.x+Math.cos(a)*g.r*e,g.y+Math.sin(a)*g.r*e)}}}
    const n=F.kind==='forest'?Math.ceil(F.r/14):5;
    for(let i=0;i<n;i++){if(Math.random()>0.55)continue;let x,y;if(F.kind==='forest'){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*F.ref.r*0.9;x=F.x+Math.cos(a)*d;y=F.y+Math.sin(a)*d;if(Math.hypot(x-F.ox,y-F.oy)>F.t*WALK)continue}else{x=F.x+(Math.random()-0.5)*F.ref.r*1.6;y=F.y-F.ref.r*0.3+(Math.random()-0.5)*F.ref.r}
      G.F.push({type:'fl',x,y,vx:(Math.random()-0.5)*20,vy:-60-Math.random()*70,col:['#ffd27a','#ffb347','#ff7a2a','#ff4a1a'][Math.floor(Math.random()*4)],s:4+Math.random()*6,t:0,dur:0.5+Math.random()*0.4});
      if(Math.random()<0.15)G.F.push({type:'smk',x,y:y-10,vx:(Math.random()-0.5)*20,vy:-40-Math.random()*30,col:'#3a3430',s:8+Math.random()*8,t:0,dur:1.3})}
    if(F.tick<=0){F.tick=0.5;for(const e of G.E){if(e.hp<=0||e.d.fly)continue;const dd=Math.hypot(e.x-F.x,e.y-F.y);if(dd<F.r+e.r*0.5&&(F.kind!=='forest'||Math.hypot(e.x-F.ox,e.y-F.oy)<F.t*WALK+e.r)){hitE(e,0.45,'feu',{dot:true});const cur=e.dot.find(x=>x.burn);if(!cur)e.dot.push({dps:BASE*0.15,t:1.5,el:'feu',burn:1})}}}}
  let char=false;
  for(const F of G.fires)if(F.t>=F.dur){if(F.kind==='forest'){charForest(G.l,F.ref);char=true}else{G.fireCd.set(F.ref,G.t+8);G.burnt=G.burnt||new Set();G.burnt.add(F.ref)}}
  G.fires=G.fires.filter(F=>F.t<F.dur);if(char)persist()}
function drawFires(c){
  for(const f of G.burnt||[]){if(G.fires.some(x=>x.ref===f))continue;c.globalAlpha=0.35;if(f.kind==='house'){c.fillStyle='#120c0a';c.fillRect(f.x-f.r*0.8,f.y-f.r*1.1,f.r*1.6,f.r*1.7)}c.globalAlpha=1}
  for(const F of G.fires){const k=F.t/F.dur,pulse=0.75+0.25*Math.sin(G.t*9+F.x),fade=k<0.1?k/0.1:k>0.8?(1-k)/0.2:1,rr=F.kind==='forest'?Math.min(F.ref.r,40+F.t*WALK*0.8):F.ref.r*1.4;
    const g=c.createRadialGradient(F.x,F.y,rr*0.1,F.x,F.y,rr*1.1);g.addColorStop(0,`rgba(255,170,60,${0.55*pulse*fade})`);g.addColorStop(0.7,`rgba(255,80,20,${0.35*pulse*fade})`);g.addColorStop(1,'rgba(255,60,10,0)');
    c.beginPath();c.arc(F.x,F.y,rr*1.1,0,7);c.fillStyle=g;c.fill();
    if(F.kind==='house'){c.globalAlpha=0.5*fade;c.beginPath();c.arc(F.x,F.y,F.r,0,7);c.strokeStyle='#ff7a2a';c.setLineDash([6,8]);c.lineWidth=2;c.stroke();c.setLineDash([]);c.globalAlpha=1}}}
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
const combatPalette={feu:'#ffa272',eau:'#80cfff',glace:'#bbecff',foudre:'#ffdf69',terre:'#dbb180',plante:'#95d988',air:'#b8ebc8',poison:'#9cda73'};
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
  if(e.hp<=0)return;if(e.shield>0&&!o.unblockable){fx('txt',e.x,e.y-e.r,'bloqué','#f2c14e');return}
  if(!o.unblockable&&e.d.parry&&Math.random()<e.d.parry&&!o.dot){fx('txt',e.x,e.y-e.r,'paré','#f2c14e');return}
  const pp=G.p,hidden=pp.buffs.shadow||pp.buffs.invis;
  const heavy=!o.dot&&!o.extra&&(o.exec||o.push||o.from?.heavyKb||base>=2);
  const exposedBeforeHit=e.exposedUntil>G.t;
  const breaksGuard=heavy&&!o.basicMelee&&(!o.from?.basic||o.exec||o.from.heavyKb);
  const counterOpen=e.act?.shieldCounter&&e.act.ph==='tell';
  const braced=e.bulwark&&!counterOpen&&!exposedBeforeHit&&!(e.stun>0||e.freeze>0);
  if(braced&&!o.unblockable&&!o.dot&&!o.extra&&!breaksGuard){
    const chip=base*BASE*mult(el)*(1-(e.d.armor||0))*elMult(el,e)*e.bulwark.chip;
    e.hp-=chip;
    fx('txt',e.x,e.y-e.r-15,'Bouclier · '+Math.round(chip),'#d4dfdd',.55);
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
  else if(!o.unblockable&&e.guard&&!o.dot&&Math.abs(angD(Math.atan2(pp.y-e.y,pp.x-e.x),e.face))<1.15){fx('txt',e.x,e.y-e.r,'paré','#e8f2ff');if(el==='mel'&&e.act&&e.act.m==='guard'&&(!e.attackRules||e.d.mv.slash&&e.cd.slash<=0)&&attackers()<2){e.guard=0;startAct(e,'slash',0.08+Math.random()*0.12)}return}
  const surprise=e.state!=='hunt'&&!o.dot&&!o.extra;
  let d=base*BASE*mult(el)*(1-(e.d.armor||0));let crit=o.crit||Math.random()*100<G.st.crit;if(crit&&!o.dot)d*=1+G.st.critDmg/100;
  if(has('AI10')&&e.slow.t>0&&(el==='air'))d*=1.25;
  if(has('GL7')&&e.freeze>0)d*=1.5;
  {const em=elMult(el,e);if(em!==1){d*=em;if(!o.dot)fx('txt',e.x,e.y-e.r-32,em>1?'efficace !':'résiste','#9fe8ff',0.9)}}
  const pact=e.bloodMark>G.t&&!o.extra;
  if(pact)d*=1.25;
  if(e.dummy)d=Math.min(d,e.hpMax);
  if(surprise&&!e.dummy){if(o.exec&&!e.d.boss&&!e.d.elite){d=Math.max(d,e.hp+1);fx('txt',e.x,e.y-e.r-18,'mise à mort','#ffe066',1.1)}else{d*=o.exec?2.5:2;fx('txt',e.x,e.y-e.r-18,'surprise ×'+(o.exec?'2,5':'2'),'#ffe066',1)}}
  if(!o.dot&&!o.extra){
    if(exposedBeforeHit){d*=1.35;fx('txt',e.x,e.y-e.r-28,'point faible',GOLD)}
    if(heavy&&e.act?.ph==='tell'&&!(counterOpen&&o.basicMelee)){stagger(e,0.45);combatEvent('Attaque interrompue')}
  }
  if(e.dummy){e.dummyTotal=(e.dummyTotal||0)+d;e.firstStrike??=G.t;e.dummyHits=(e.dummyHits||0)+1;
    fx('txt',e.x,e.y-e.r,Math.round(d),combatPalette[el]||GOLD);
    markImpact(e,'#ff7266',crit,el);e.hp=Math.max(1,e.hp-d);return true}
  if(d>0&&!o.dot&&!o.extra&&!e.dummy){
    emitNoise(e.x,e.y,210);e.rangedHits=o.from?(e.rangedHits||0)+1:0;
    const notes=fieldNotes(e.t);if(elMult(el,e)>1&&!notes.weaknesses.includes(el))notes.weaknesses.push(el);
  }
  if(d>0){
    e.trailHp=Math.max(e.hp,(e.trailHp??e.hp)-Math.max(0,G.t-(e.trailTime??G.t)-0.3)*e.hpMax);
    e.trailTime=G.t;
  }
  if(pact||o.lifeSteal)heal(Math.min(e.hp,d)*((pact?0.20:0)+(o.lifeSteal||0)));
  e.hp-=d;if(d>0&&!o.dot&&!o.extra)markImpact(e,crit?'#ffd36a':'#ff7266',crit,el);if(!o.dot)fx('txt',e.x,e.y-e.r,Math.round(d),crit?'#f2c14e':combatPalette[el]||'#efe7d8');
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
  if(e.t==='morwen')for(const o of G.E)if(o.t==='clone')o.hp=0;
  if(!e.summoned&&!G.E.some(o=>o!==e&&o.hp>0&&o.state==='hunt'))G.finishSlow=0.26;
  const xp=Math.round((e.d.xp||0)*(e.d.boss?1:1+TUNING.enemy_xp_per_tier*(encounterTier(G.l)-1)));
  gainXp(xp);
  if(G.duel?.actors.includes(e)&&!G.duel.result){
    G.duel.xp+=xp;
    if(G.duel.actors.every(actor=>actor.hp<=0)){
      S.pts+=workshop.config.enemyStars;
      finishWorkshopDuel('Victoire',G.duel.xp);
    }
  }else setTimeout(()=>G&&checkCleared(),0);
  if(e.state!=='hunt')for(const o of G.E)if(o!==e&&o.hp>0&&o.state!=='hunt'&&o.state!=='raid'&&dist(o,e)<480){o.alert=1;o.sus=Math.max(o.sus,0.25);o.lookTo=Math.atan2(e.y-o.y,e.x-o.x);if(o.state==='idle')o.state='sus';fx('txt',o.x,o.y-o.r-16,'?','#ffe9a0',0.8)}fx('die',e.x,e.y,e.r,e.d.col);for(let i=0;i<6;i++){const a=Math.random()*6.28,v=60+Math.random()*120;G.F.push({type:'pt',x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,col:e.d.col,t:0,dur:0.5})}
  if(has('FE10')&&e.dot.some(d=>d.el==='feu'&&d.t>0))for(const o of G.E)if(o!==e&&dist(o,e)<90)hitE(o,1.2,'feu',{dot:true});
  if(has('AL8')){const i=G.bagUsed.findIndex(u=>u);if(i>=0&&Math.random()<0.05){G.bagUsed[i]=false;say('Transmutation : une potion se remplit')}}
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
  if(kind==='proj'&&Math.random()*100<s.pdodge){fx('txt',p.x,p.y-24,'esquivé','#9fe8ff');return}
  if(Math.random()*100<s.dodge+(p.inForest&&has('V11')?20:0)){fx('txt',p.x,p.y-24,'esquivé','#9fe8ff');return}
  if(kind==='mel'&&Math.random()*100<s.parry){fx('txt',p.x,p.y-24,'paré','#f2c14e');if(has('C13')&&src&&src.hp>0)hitE(src,1.5,'mel');return}
  let d=amount*G.dk*(p.buffs.harden?0.3:1);if(kind==='mag'&&has('WX'))d*=0.4;if(has('C14')&&nearRock(G.l,p,40))d*=0.8;
  const lost=absorb(d,kind);if(d>0&&G.duel&&!G.duel.result)G.duel.hits++;if(d>0)markImpact(p,lost>0?'#ff665d':'#8ddfff');G.log=G.log||{};const lk=(src&&src.t)||kind;G.log[lk]=(G.log[lk]||0)+d;fx('txt',p.x,p.y-24,'-'+Math.round(d),lost>0?'#ff8a80':kind==='mag'?'#c9a7ff':'#b9c6d6');
  if(has('PL'))heal(s.hpMax*0.02);
  if(src&&src.hp>0&&kind==='mel'){if(has('D9'))hitE(src,0.5,'terre',{dot:true});if(has('GL3'))src.slow={v:0.3,t:2};if(has('MA3'))src.dot.push({dps:4,t:3,el:'feu'})}
  checkDeath();
}
function checkDeath(){
  const p=G.p,s=G.st;
  if(p.hp<=0&&!G.over){
    if(S.items.phoenix){S.items.phoenix=0;p.hp=s.hpMax;p.arm=s.arm;p.marm=s.marm;p.inv=2.5;p.dot=[];say('Le collier du phénix se consume : tu te relèves avec tous tes PV !',3.5);fx('ring',p.x,p.y,90,'#ff9a3a');fx('ring',p.x,p.y,140,GOLD);persist();return}
    if(has('P5')&&!p.usedRempart){p.usedRempart=true;p.hp=1;p.inv=2;say('Dernier rempart !');return}
    if(has('TM3')&&!p.usedRewind&&p.hist.length){p.usedRewind=true;const h=p.hist[0];p.x=h.x;p.y=h.y;p.hp=Math.max(h.hp,s.hpMax*0.2);p.inv=1;say('Retour en arrière !');return}
    p.hp=0;G.over=true;
    if(G.duel&&!G.duel.result){finishWorkshopDuel('Défaite',0);hud();return}
    S.hero=null;S.pos={x:S.spawn.x,y:S.spawn.y+40};S.zone=S.spawn.z;zoneState();persist();hud();setTimeout(()=>modal(`<h2>Tu es tombé</h2><p class="help">Tu gardes ton niveau, tes étoiles et tes objets. Les ennemis encore debout dans cette zone ont récupéré leurs forces.</p><div class="row"><button class="primary" data-m="respawn">Se relever à la source</button><button data-m="home">Accueil</button></div>`),500);
  }
}
function absorb(d,kind){const p=G.p,bar=kind==='mag'?'marm':'arm',a=Math.min(p[bar],d);p[bar]-=a;d-=a;if(d>0){p.hp-=d;G.hpLost=true}return d}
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
function drawSkillAim(c){
  const aim=G.skillAim;
  if(!aim)return;
  if(!canAim(aim.i)||G.slots[aim.i]!==aim.id){G.skillAim=null;return}
  const p=G.p,a=abil(aim.id),point=aimPoint(),angle=Math.atan2(point.y-p.y,point.x-p.x);
  const range=(a.range||450)*1.45;
  const distance=Math.min(range,Math.hypot(point.x-p.x,point.y-p.y));
  const x=p.x+Math.cos(angle)*distance,y=p.y+Math.sin(angle)*distance;
  c.save();c.lineWidth=2;c.strokeStyle='#a4efff';c.fillStyle='rgba(126,226,255,0.20)';
  function circle(cx,cy,r,filled=true){
    c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);if(filled)c.fill();c.stroke();
  }
  function corridor(length,radius){
    c.save();c.translate(p.x,p.y);c.rotate(angle);
    c.beginPath();c.moveTo(0,-radius);c.lineTo(length,-radius);
    c.arc(length,0,radius,-Math.PI/2,Math.PI/2);c.lineTo(0,radius);
    c.arc(0,0,radius,Math.PI/2,Math.PI*1.5);c.closePath();c.fill();c.stroke();c.restore();
  }
  if(a.k==='arc'||a.k==='lava'||a.k==='rootSweep'){
    const half=a.full?Math.PI:(a.half||1.1);
    c.beginPath();c.moveTo(p.x,p.y);c.arc(p.x,p.y,a.r,angle-half,angle+half);c.closePath();c.fill();c.stroke();
  }else if(a.k==='proj'||a.k==='recoil'){
    const life=a.arrow||a.k==='recoil'?1.3*(1+G.st.range/100):2.1;
    corridor(a.spd*life,a.k==='recoil'?12:a.wide?14:a.big?9:6);
  }else if(a.k==='tornado')corridor(110*a.dur,a.r);
  else if(a.k==='dash')corridor(a.dist,a.trail?30:p.r);
  else if(a.k==='zone'){circle(p.x,p.y,range,false);circle(x,y,a.r)}
  else if(a.k==='blink'){
    const landing={...(mouse.on&&!touchMode?point:{x,y}),r:p.r};clampW(landing);
    c.strokeRect(p.r,p.r,WW-2*p.r,WH-2*p.r);circle(landing.x,landing.y,a.r);
  }else if(['chain','charge','behind'].includes(a.k)){
    const chain=a.k==='chain',search=chain?350:300,fallback=chain?450:a.dist||600;
    circle(p.x,p.y,Math.max(range+search,fallback),false);
    const target=nearestE(x,y,search)||nearestE(p.x,p.y,fallback);
    if(target)circle(target.x,target.y,target.r+4);
  }else if(a.k==='target'){
    circle(p.x,p.y,range,false);
    const target=spellTarget(point,a);
    if(target)circle(target.x,target.y,target.r+5);
  }else if(a.k==='global')c.fillRect(0,0,WW,WH);
  else circle(p.x,p.y,a.r||p.r);
  c.restore();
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
      spellLine(x,y,target.x,target.y-26,'#aa7b50',0.38,'rootLine');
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
      spellLine(p.x,p.y-10,target.x,target.y-10,drain?'#f15d83':'#78d4ff');
      hitE(target,a.dmg,a.el,{dot:true,lifeSteal:drain?(has('SA6')?0.65:0.40):0});
    });
  }else if(a.effect==='wind'){
    for(let i=0;i<2;i++)spellEffect(i*0.11,1,0,()=>{
      if(target.hp<=0)return false;
      const angle=Math.atan2(target.y-p.y,target.x-p.x),side=i?8:-8;
      G.P.push({spell:1,x:p.x-Math.sin(angle)*side,y:p.y+Math.cos(angle)*side,vx:Math.cos(angle)*920,vy:Math.sin(angle)*920,r:9,dmg:a.dmg,el:'air',slow:a.slow,from:'p',life:0.8,hit:new Set(),col:'#b9f5e7',windTarget:target});
    });
  }else if(a.effect==='storm'){
    spellEffect(0,6,0.17,()=>{
      if(target.hp<=0)return false;
      spellLine(target.x+(Math.random()-0.5)*90,target.y-190,target.x,target.y,'#ffe275',0.31,'bolt');
      hitE(target,a.dmg,'foudre',{stun:0.32});
    });
  }else if(a.effect==='pact'){
    const sacrifice=G.st.hpMax*0.12;
    if(p.hp<=sacrifice){say('Il te faut plus de PV pour ce pacte.');return false}
    p.hp-=sacrifice;target.bloodMark=G.t+a.dur;
    spellLine(p.x,p.y,target.x,target.y,'#df3c63',0.45);
    fx('ring',target.x,target.y,32,'#c54161');
  }
  return true;
}
function sweepRoots(a,p,angle){
  const x=p.x,y=p.y,side=angle+Math.PI/2;
  for(const [i,sign] of [1,-1].entries())spellEffect(i*0.17,1,0,()=>{
    const sx=x+Math.cos(side)*sign*140,sy=y+Math.sin(side)*sign*140;
    const ex=x+Math.cos(angle-sign*0.42)*a.r,ey=y+Math.sin(angle-sign*0.42)*a.r;
    spellLine(sx,sy,ex,ey,'#996947',0.62,'rootLine');
    for(const e of G.E.slice())if(e.hp>0&&segDist(e,sx,sy,ex,ey)<e.r+33)hitE(e,a.dmg,a.el,{push:i?0:58,px:sx,py:sy,launch:!i});
  });
  spellEffect(0.36,1,0,()=>{
    for(const e of G.E.slice())if(inZ({x,y,r:a.r,cone:{a:angle,half:a.half}},e))hitE(e,a.dmg,a.el,{stun:a.stun});
    for(const sign of [-1,1])spellLine(x,y,x+Math.cos(angle+sign*a.half)*a.r,y+Math.sin(angle+sign*a.half)*a.r,'#ba8859',0.38,'rootLine');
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
  fx('boom',e.x,e.y,52,'#a98459',0.4);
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
  b.wait=0;b.boomer=0;b.curve=0;b.dmg/=BASE;b.el=b.mag?'arcane':null;b.col='#c9a8ff';
  fx('ring',portal.x,portal.y,portal.r,'#b382ff');
  fx('ring',b.x,b.y,29,'#b382ff');
  return true;
}
function cast(i,fromChan,lockedTarget){
  if(!G||G.over||G.paused)return;const id=G.slots[i];if(!id||G.cds[i]>0||G.p.stun>0)return;if(G.p.chan&&!fromChan)return;
  const a=abil(id);if(!AB[id])return;const p=G.p,ap=fromChan||aimPoint(),ang=Math.atan2(ap.y-p.y,ap.x-p.x);p.face=ang;
  const range=(a.range||450)*1.45,dd=Math.min(range,Math.hypot(ap.x-p.x,ap.y-p.y)),tx=p.x+Math.cos(ang)*dd,ty=p.y+Math.sin(ang)*dd;
  const target=a.k==='target'?(lockedTarget||spellTarget(ap,a)):null;
  if(a.k==='target'&&(!target||target.hp<=0||dist(p,target)>a.range*1.45||!los(p,target))){say('Vise un ennemi à portée.',1);return}
  if(['dash','charge','behind','recoil','blink'].includes(a.k)&&movementBlockedAt(G.l,p.x,p.y)){say('Appuis impossibles sur ce terrain.',1.4);return}
  if(a.chan&&!fromChan){p.chan={i,t:a.chan,dur:a.chan,ap:{x:ap.x,y:ap.y},target,col:elCol(a.el)};return}
  if(['dash','charge','behind','recoil'].includes(a.k)&&inForest(G.l,p)){say('Trop de broussailles pour foncer ici.',1.4);return}
  const opt={slow:a.slow,stun:a.stun,freeze:a.freeze,root:a.root,push:a.push,launch:!!a.push,px:p.x,py:p.y};
  const startX=p.x,startY=p.y;
  switch(a.k){
    case 'arc':for(const e of G.E){const d=dist(e,p);if(d>a.r+e.r)continue;let da=Math.abs(((Math.atan2(e.y-p.y,e.x-p.x)-ang+Math.PI*3)%(Math.PI*2))-Math.PI);if(a.full||da<(a.half||1.1))hitE(e,a.dmg,a.el,opt)}fx('arc',p.x,p.y,a.r,elCol(a.el));G.F.at(-1).ang=ang;G.F.at(-1).full=a.full;G.F.at(-1).half=a.half;break;
    case 'nova':
      for(const e of G.E)if(dist(e,p)<a.r+e.r)hitE(e,a.dmg,a.el,opt);
      if(id==='TE8'){
        fx('seisme',p.x,p.y,a.r,elCol(a.el),1.15);
        G.shake=Math.max(G.shake||0,5);
      }else fx('ring',p.x,p.y,a.r,elCol(a.el));
      break;
    case 'target':if(!targetedSpell(a,target))return;break;
    case 'rootSweep':sweepRoots(a,p,ang);break;
    case 'illusion':
      G.illusion={x:p.x+Math.cos(ang)*42,y:p.y+Math.sin(ang)*42,r:p.r,face:ang,life:a.dur,buffs:{}};
      pushOut(G.l,G.illusion);clampW(G.illusion);
      fx('ring',G.illusion.x,G.illusion.y,35,'#a8e9e3');break;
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
      fx('ring',p.x,p.y,40,'#f2c14e');break;
    case 'proj':G.P.push({spell:1,x:p.x,y:p.y,vx:Math.cos(ang)*a.spd,vy:Math.sin(ang)*a.spd,r:a.wide?14:a.big?9:6,dmg:a.dmg,el:a.el,pierce:a.pierce,boom:a.boom,slow:a.slow,from:'p',life:(a.arrow?1.3*(1+G.st.range/100):2.1),hit:new Set(),col:a.col||'#fff',arrow:a.arrow,fire:a.el==='feu'});break;
    case 'lava':G.Z.push({x:p.x,y:p.y,r:a.r,cone:{a:ang,half:a.half},t:0,dur:a.dur,delay:0,inst:a.dmg,dps:a.dps,burn:0.12,el:'feu',from:'p',done:false,tick:0.5,lava:1});for(let q=0;q<26;q++){const aa=ang+(Math.random()-0.5)*a.half*2,v=200+Math.random()*300;G.F.push({type:'fl',x:p.x,y:p.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,col:['#ffd27a','#ff9a2a','#ff5a1a'][q%3],s:5+Math.random()*5,t:0,dur:0.6})}break;
    case 'zone':if(id==='GL6'){G.Z.push(IceWake.create(tx,ty,a));break}G.Z.push({softGround:a.softGround,rain:a.rain,rainCol:a.rainCol,x:tx,y:ty,r:a.r,t:0,dur:a.dur||0.3,delay:a.delay||0,dmg:a.dmg||0,dps:a.dur&&a.dmg?a.dmg:0,inst:a.dur?0:a.dmg,slow:a.slow,root:a.root,freeze:a.freeze,blind:a.blind,el:a.el,from:'p',done:false,tick:0});break;
    case 'tornado':G.Z.push({tornado:true,x:p.x,y:p.y,r:a.r,t:0,delay:0,dur:a.dur,dps:a.dmg,slow:a.slow,el:a.el,from:'p',vx:Math.cos(ang)*110,vy:Math.sin(ang)*110,tick:0});break;
    case 'chain':{let cur=nearestE(tx,ty,350)||nearestE(p.x,p.y,450);const hit=new Set();let from={x:p.x,y:p.y};for(let k=0;k<a.n&&cur;k++){hit.add(cur);hitE(cur,a.dmg,a.el,opt);fx('bolt',from.x,from.y,0,'#ffe066');G.F.at(-1).x2=cur.x;G.F.at(-1).y2=cur.y;from=cur;let nx=null,nd=260;for(const e of G.E){if(hit.has(e)||e.hp<=0)continue;const d=dist(e,cur);if(d<nd){nd=d;nx=e}}cur=nx}break}
    case 'recoil':{G.P.push({spell:1,x:p.x,y:p.y,vx:Math.cos(ang)*a.spd,vy:Math.sin(ang)*a.spd,r:12,dmg:a.dmg,el:'rng',from:'p',life:1.3*(1+G.st.range/100),hit:new Set(),col:'#ec8f3a',arrow:true,heavyKb:1});p.roll={a:ang+Math.PI,t:0.18};p.inv=Math.max(p.inv,0.2);G.shake=Math.max(G.shake||0,5);fx('ring',p.x,p.y,36,'#ec8f3a');break}
    case 'dash':{const sx=p.x,sy=p.y,dx=Math.cos(ang)*a.dist,dy=Math.sin(ang)*a.dist,f=dashFraction(p,dx,dy);p.x+=dx*f;p.y+=dy*f;clampW(p);if(a.inv)p.inv=0.4;if(a.trail){for(const e of G.E)if(segDist(e,sx,sy,p.x,p.y)<e.r+30)hitE(e,a.dmg,a.el,opt);fx('bolt',sx,sy,0,'#ffe066');G.F.at(-1).x2=p.x;G.F.at(-1).y2=p.y}break}
    case 'charge':{const e=nearestE(tx,ty,300)||nearestE(p.x,p.y,a.dist);if(!e)return;const an=Math.atan2(e.y-p.y,e.x-p.x),d=Math.max(0,dist(e,p)-e.r-p.r);const dx=Math.cos(an)*d,dy=Math.sin(an)*d,f=dashFraction(p,dx,dy);p.x+=dx*f;p.y+=dy*f;if(f<1)break;hitE(e,a.dmg,a.el,opt);p.inv=0.3;break}
    case 'behind':{const e=nearestE(tx,ty,300)||nearestE(p.x,p.y,600);if(!e)return;const an=Math.atan2(e.y-p.y,e.x-p.x);const dx=e.x+Math.cos(an)*(e.r+20)-p.x,dy=e.y+Math.sin(an)*(e.r+20)-p.y,f=dashFraction(p,dx,dy);if(f<1){say('Passage bloqué.',1.2);return}p.x+=dx;p.y+=dy;clampW(p);hitE(e,a.dmg,a.el,{crit:true});if(has('V5'))p.buffs.shadowHit=2;fx('ring',p.x,p.y,30,'#a371f7');break}
    case 'blink':{const bx=mouse.on&&!touchMode?ap.x:tx,by=mouse.on&&!touchMode?ap.y:ty;if(dashFraction(p,bx-p.x,by-p.y)<1){say('Passage bloqué.',1.2);return}fx('ring',p.x,p.y,40,'#a371f7');p.x=bx;p.y=by;clampW(p);for(const e of G.E)if(dist(e,p)<a.r)hitE(e,1,'mel',{stun:a.stun,push:80,px:p.x,py:p.y});fx('ring',p.x,p.y,a.r,'#a371f7');break}
    case 'global':if(a.slow){G.global.slow=a.slow;G.global.slowT=a.dur;markTimeProjectiles('slow')}if(a.freeze){G.global.freeze=a.freeze;markTimeProjectiles('freeze')}if(a.dmg)for(const e of G.E.slice())hitE(e,a.dmg,a.el);fx('flash',p.x,p.y,0,'#fff',0.6);break;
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
  if(id==='AL3'){heal(G.st.hpMax*0.4*k);fx('ring',p.x,p.y,40,'#57b36a')}
  if(id==='XP1'){p.buffs.invis=4*k;fx('ring',p.x,p.y,50,'#a371f7');say('Élixir d\'ombre : tu es invisible',2)}
  if(id==='XP2'){G.cds=[0,0,0];heal(G.st.hpMax*0.25*k);fx('ring',p.x,p.y,60,'#f2c14e');say('Tonique des étoiles : capacités rechargées',2)}
  if(id==='AL2'){for(const e of G.E)if(Math.hypot(e.x-tx,e.y-ty)<90+e.r){hitE(e,3*k,'feu');e.dot.push({dps:6*k,t:3,el:'feu'})}fx('ring',tx,ty,90,'#ff7a3a')}
  if(id==='AL4'){for(const e of G.E)if(Math.hypot(e.x-tx,e.y-ty)<110+e.r)e.dot.push({dps:e.hpMax*(e.d.boss?0.1:0.5)*k/5,t:5,el:'poison'});fx('ring',tx,ty,110,'#7bd66b')}
  if(id==='AL5'){for(const e of G.E.slice())if(Math.hypot(e.x-tx,e.y-ty)<120+e.r){if(e.d.undead&&!e.d.boss){e.hp=0;killE(e)}else hitE(e,3*k,'eau')}fx('ring',tx,ty,120,'#fff2b0')}
}
const angD=(a,b)=>((a-b+Math.PI*3)%(Math.PI*2))-Math.PI;
function segDist(o,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1;let t=((o.x-x1)*dx+(o.y-y1)*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(x1+t*dx-o.x,y1+t*dy-o.y)}
const elCol=el=>({feu:'#ff7a3a',eau:'#4f8ff7',glace:'#9fe8ff',air:'#d6f5ff',plante:'#80bd68',sang:'#ec567c',arcane:'#bd9af5',foudre:'#ffe066',terre:'#b08a5a',rng:'#ec8f3a',mel:'#efe7d8'}[el]||'#efe7d8');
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
function drawTele(c){for(const g of G.TG){const k=Math.min(1,g.t/g.delay),col=g.col||'#ff7a3a';c.save();
  const path=s=>{c.beginPath();if(g.k==='circle')c.arc(g.x,g.y,g.r*s,0,7);else if(g.k==='cone'){c.moveTo(g.x,g.y);c.arc(g.x,g.y,g.r*s,g.a-g.half,g.a+g.half);c.closePath()}else{const ca=Math.cos(g.a),sa=Math.sin(g.a),nx=-sa*g.w/2,ny=ca*g.w/2,L=g.len;c.moveTo(g.x+nx,g.y+ny);c.lineTo(g.x+ca*L+nx,g.y+sa*L+ny);c.lineTo(g.x+ca*L-nx,g.y+sa*L-ny);c.lineTo(g.x-nx,g.y-ny);c.closePath()}};
  if(!g.done){
    if(g.vis==='shadow'){c.beginPath();c.ellipse(g.x,g.y,g.r*(0.35+0.65*k),g.r*(0.35+0.65*k)*0.8,0,0,7);c.fillStyle=`rgba(0,0,0,${0.15+0.4*k})`;c.fill();const fy=g.y-(1-k)*260;c.beginPath();c.arc(g.x,fy,6+g.r*0.08,0,7);c.fillStyle=g.col||'#ff9a3a';c.fill();c.beginPath();c.arc(g.x,fy-8,4,0,7);c.fillStyle='#ffd27a';c.fill()}
    else if(g.vis==='rock'){c.beginPath();c.ellipse(g.x,g.y,g.r*(0.3+0.7*k),g.r*(0.3+0.7*k)*0.8,0,0,7);c.fillStyle=`rgba(0,0,0,${0.15+0.4*k})`;c.fill();const fy=g.y-(1-k)*300;c.beginPath();c.arc(g.x,fy,14,0,7);c.fillStyle=g.col||'#8a8278';c.fill();c.strokeStyle='#0008';c.lineWidth=2;c.stroke()}
    else if(g.vis==='crack'){c.strokeStyle=g.col||'#9fe8ff';c.globalAlpha=0.3+0.6*k;c.lineWidth=2;for(let q=0;q<4;q++){const aa=q*1.57+g.x*0.01;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.x+Math.cos(aa)*g.r*k,g.y+Math.sin(aa)*g.r*k*0.7);c.stroke()}}
    else if(g.vis==='rift'){c.globalAlpha=0.2+0.55*k;const ca=Math.cos(g.a),sa=Math.sin(g.a);c.strokeStyle=col;c.lineWidth=2+3*k;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.x+ca*g.len,g.y+sa*g.len);c.stroke()}
  }else{
    const q=Math.max(0,1-(g.t-g.delay)/g.show);c.globalAlpha=q;
    if(g.fx==='spike'){c.fillStyle=g.col||'#9fe8ff';for(let q=0;q<3;q++){const ox=(q-1)*12;c.beginPath();c.moveTo(g.x+ox-8,g.y+8);c.lineTo(g.x+ox,g.y-g.r-6+q%2*10);c.lineTo(g.x+ox+8,g.y+8);c.closePath();c.fill()}}
    else if(g.fx==='shock'){c.beginPath();c.arc(g.x,g.y,g.r*(0.7+0.3*(1-q)),0,7);c.lineWidth=10;c.strokeStyle='#ffe2b0';c.stroke()}
    else if(g.fx==='streak'){path(1);c.fillStyle='#ffffff55';c.fill()}
    else if(g.fx==='cone'){path(1);c.fillStyle=col+'aa';c.fill()}
    else{path(1);c.fillStyle=g.vis==='rift'?'#c9a7ff':'#ffb347';c.fill()}
  }
  c.restore()}}
function shadow(c,x,y,r){if(!graphics.shadows)return;c.beginPath();c.ellipse(x,y+r*0.85,r*1.05,r*0.35,0,0,7);c.fillStyle='#0006';c.fill()}
function hpBar(c,x,y,w,v,col,trail=0){c.fillStyle='#000b';c.fillRect(x-w/2,y,w,5);if(trail>v){c.fillStyle='#ffcf81';c.fillRect(x-w/2,y,w*Math.min(1,trail),5)}c.fillStyle=col;c.fillRect(x-w/2,y,w*Math.max(0,v),5)}
function shapePath(c,kind,x,y,r,a){c.beginPath();const P=(ang,rr)=>[x+Math.cos(ang)*rr,y+Math.sin(ang)*rr];let pts=[];
  if(kind==='star')for(let i=0;i<8;i++)pts.push(P(a+i*Math.PI/4,i%2?r*0.42:r*1.3));
  else if(kind==='sq')for(let i=0;i<4;i++)pts.push(P(a+Math.PI/4+i*Math.PI/2,r*1.2));
  else if(kind==='hex')for(let i=0;i<6;i++)pts.push(P(a+i*Math.PI/3,r*1.15));
  else if(kind==='tri')pts=[P(a,r*1.4),P(a+2.3,r*1.05),P(a-2.3,r*1.05)];
  else if(kind==='dia')pts=[P(a,r*1.45),P(a+1.57,r*0.8),P(a+Math.PI,r*1.05),P(a-1.57,r*0.8)];
  else if(kind==='leaf'){const [x1,y1]=P(a,r*1.4),[x2,y2]=P(a+Math.PI,r*1.2);c.moveTo(x1,y1);c.quadraticCurveTo(...P(a+1.57,r*1.3),x2,y2);c.quadraticCurveTo(...P(a-1.57,r*1.3),x1,y1);c.closePath();return}
  else{c.arc(x,y,r,0,7);return}
  c.moveTo(...pts[0]);for(const q of pts.slice(1))c.lineTo(...q);c.closePath()}
const ELC={TE:'#b08a5a',FE:'#ff5a3a',EA:'#4f8ff7',AI:'#d6f5ff',FO:'#ffe066',GL:'#9fe8ff',MA:'#ff7a2a',BR:'#b9b4c8'};
function mageElement(){const e={};for(const id of S.owned){const m=id.match(/^(TE|FE|EA|AI|FO|GL|MA|BR)\d/);if(m)e[m[1]]=(e[m[1]]||0)+1}let k=null,v=0;for(const x in e)if(e[x]>v){v=e[x];k=x}const EN={TE:'terre',FE:'feu',EA:'eau',AI:'air',FO:'foudre',GL:'glace',MA:'feu',BR:'eau'};return{k,el:k?EN[k]:null,col:k?ELC[k]:'#8fa6ff',pcol:k==='FE'||k==='MA'?'#ff8a2a':k?ELC[k]:'#9db8ff'}}
function classLook(c){
  if(c==='C'){const p=[...S.owned].filter(i=>/^P/.test(i)).length,w=[...S.owned].filter(i=>/^W/.test(i)).length;return p>w?{shape:'hex',col:'#e8d48a',name:'Paladin'}:{shape:'sq',col:'#e5534b',name:w?'Guerrier':'Combattant'}}
  if(c==='M')return{shape:'star',col:mageElement().col,name:'Mage'};
  if(c==='R')return{shape:'tri',col:'#ec8f3a',name:'Archer'};
  if(c==='V')return{shape:'dia',col:'#a371f7',name:[...S.owned].some(i=>/^Y/.test(i))?'Dresseur':'Voleur'};
  return{shape:'leaf',col:'#57b36a',name:'Druide'};
}
function heroProfile(){
  const cnt={C:0,M:0,R:0,V:0,D:0};for(const id of S.owned){const n=B[id];if(n&&cnt[n.c]!==undefined)cnt[n.c]++}
  const order=Object.keys(cnt).filter(k=>cnt[k]>0).sort((a,b)=>cnt[b]-cnt[a]);
  const me=mageElement();
  if(!order.length)return{shape:'circle',col:'#f3ead9',name:'Aube',el:me.el,pcol:me.pcol};
  const a=classLook(order[0]),r={...a,el:me.el,pcol:me.pcol,cls:order[0]};
  if(order[1]&&cnt[order[1]]>=3&&cnt[order[1]]>=cnt[order[0]]*0.5){const b=classLook(order[1]);r.shape2=b.shape;r.col2=b.col;r.name=a.name+' et '+b.name.toLowerCase()}
  return r;
}
const ALLYLOOK={Y1:'wolf',YO1:'bear',YO2:'boar',YO4:'troll',YB1:'bird',YB2:'griffon',YB3:'wyvern',YD:'dragon',YH:'eagle'};
function classGear(c){
  if(c==='C'){const p=[...S.owned].filter(i=>/^P/.test(i)).length,w=[...S.owned].filter(i=>/^W/.test(i)).length;return p>w?{main:'sword',off:'shield'}:{main:'sword'}}
  if(c==='M')return{main:'staff'};
  if(c==='R')return{main:'bow'};
  if(c==='V')return{main:'dagger',off:'dagger'};
  return [...S.owned].some(i=>/^AL/.test(i))?{main:'staff',off:'flask'}:{main:'staff'};
}
const TWO=new Set(['greatsword','bow','spear','hammer']);
function heroGear(pf){
  if(weaponClass()==='L')return{main:'spear'};
  const cnt={C:0,M:0,R:0,V:0,D:0};for(const id of S.owned){const n=B[id];if(n&&cnt[n.c]!==undefined)cnt[n.c]++}
  const order=Object.keys(cnt).filter(k=>cnt[k]>0).sort((a,b)=>cnt[b]-cnt[a]);
  if(!order.length)return{main:'sword'};
  {let w=weaponClass();if(w==='S')w=order.includes('M')?'M':'D';if(w!=='N'&&order.includes(w)){order.splice(order.indexOf(w),1);order.unshift(w)}}
  const a=classGear(order[0]),g={main:a.main,off:a.off};
  if(order[1]&&cnt[order[1]]>=3&&cnt[order[1]]>=cnt[order[0]]*0.5){const b=classGear(order[1]);
    if(TWO.has(g.main)||TWO.has(b.main))g.back=b.main;else{g.off=b.main;if(b.main==='staff')g.cry2=pf.pcol}}
  return g;
}
function heroLook(pf,extra={}){const gr=heroGear(pf);return Object.assign({col:pf.col==='#f3ead9'?'#3d5a9a':pf.col,head:'cape',hair:'#5a3a22',cape:'#8e2a3a',crown:0,main:gr.main,off:gr.off,back:gr.back,cry:pf.pcol,cry2:gr.cry2,shieldCol:'#2d4a8a'},extra)}
function heroPortrait(c,x,y,r,f,g){
  const h=window.aldoriaHost,side=96*r/19;
  if(!h.archerReady){ART.humanoid(c,x,y,r,f,g);return}
  if(g.main==='bow'){c.save();c.translate(x,y);c.rotate(f);c.drawImage(h.archer,-side/2,-side/2,side,side);c.restore();return}
  ART.humanoid(c,x,y,r,f,{...g,paintBody:ink=>ink.drawImage(h.archer,-side/2,-side/2,side,side)});
}
function heroIcon(c,x,y,r){heroPortrait(c,x,y,r,-Math.PI/2,heroLook(heroProfile(),{glow:.5}))}
/* ---------- projectiles : ennemis en rouge sombre, alliés en clair, sorts bien plus visibles ---------- */
// Effets de combat dessinés dans le repère local du projectile.
function drawSkillMotion(c,f,k,actor=G.p){
  const a=AB[f.id],turn=Math.PI*2,fade=Math.sin(Math.PI*Math.min(1,k*4))*.12+1-k;
  const follow=a.k==='buff'||a.k==='spin',x=follow?actor.x:f.x,y=follow?actor.y:f.y;
  const r=a.r||36,color=({rage:'#ff6848',hot:'#9cf1ab',inv:'#ffe38c',flower:'#eb97cd',shadow:'#ad85da',heavy:'#ffad68'})[a.b]||a.col||(a.k==='global'&&!a.el?'#a9baff':elCol(a.el));
  c.save();c.translate(x,y);c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;c.globalAlpha=Math.min(1,fade)*.85;c.lineCap='round';
  if(a.k==='global'){
    const rad=36+165*k;
    c.beginPath();c.arc(0,0,rad,0,turn);c.stroke();
    for(let j=0;j<12;j++){const angle=j*turn/12;c.save();c.rotate(angle);c.beginPath();c.moveTo(rad-8,0);c.lineTo(rad,0);c.stroke();c.restore();}
    if(a.el==='feu'){for(let j=0;j<14;j++){const angle=j*turn/14;c.save();c.rotate(angle);c.beginPath();c.moveTo(rad-16,-3);c.lineTo(rad+10,0);c.lineTo(rad-12,4);c.fill();c.restore();}c.restore();return;}
    c.rotate((a.freeze?Math.min(k,.2):k)*5);c.beginPath();c.moveTo(0,-rad*.65);c.lineTo(0,0);c.lineTo(rad*.42,0);c.stroke();
  }else if(a.k==='buff'||a.k==='spin'){
    const count=a.b==='inv'?6:a.b==='heavy'?3:8;
    for(let j=0;j<count;j++){
      const angle=j*turn/count+k*(a.k==='spin'?15:4),radius=a.k==='spin'?r:25;
      c.save();c.rotate(angle);c.translate(radius,0);c.beginPath();
      if(a.b==='inv'){c.moveTo(-5,-8);c.lineTo(4,-6);c.lineTo(7,0);c.lineTo(3,7);c.lineTo(-5,8);c.closePath();c.stroke();}
      else if(a.b==='flower'||a.b==='hot'){c.ellipse(0,0,6,2.6,.55,0,turn);c.fill();}
      else{c.moveTo(-3,-9);c.quadraticCurveTo(9,-3,0,8);c.lineTo(-2,2);c.fill();}
      c.restore();
    }
  }else if(['charge','behind','blink','dash'].includes(a.k)){
    const dx=f.endX-x,dy=f.endY-y;
    for(let j=0;j<4;j++){let u=(k+j*.14)%1;c.beginPath();c.ellipse(dx*u,dy*u,5+6*u,12*(1-u)+2,f.angle,0,turn);c.stroke();}
  }else if(a.k==='zone'||a.k==='nova'||a.k==='tornado'||a.k==='lava'){
    for(let j=0;j<10;j++){
      const angle=a.k==='lava'?f.angle+(j/9-.5)*a.half*2:j*turn/10;
      const radial=r*(.18+.78*k)*(j%2?.85:1),px=Math.cos(angle)*radial,py=Math.sin(angle)*radial;
      c.beginPath();c.moveTo(px*.65,py*.65);
      if(a.el==='terre'){c.lineTo(px*.8+5,py*.8-3);c.lineTo(px,py);if(a.root)c.quadraticCurveTo(px+6,py-9,px-2,py-15);c.stroke();}
      else if(a.el==='glace'){c.moveTo(px-4,py);c.lineTo(px+1,py-20*Math.sin(k*Math.PI));c.lineTo(px+5,py);c.fill();}
      else if(a.el==='feu'){c.moveTo(px-4,py);c.quadraticCurveTo(px+9,py-6,px-3,py-18*(1-k));c.lineTo(px+3,py);c.fill();}
      else{c.beginPath();c.arc(0,0,Math.max(1,radial),angle+k,angle+k+.4);c.stroke();}
    }
  }else{
    c.rotate(f.angle);
    for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(12+k*20,j*4);c.quadraticCurveTo(22+k*20,j*9,38+k*24,j*12);c.stroke();}
  }
  c.restore();
}
function spellFlight(c,b,angle){
  const r=b.r,t=G.t,ice=b.el==='glace',fire=b.fire;
  const color=fire?'#ff7128':ice?'#90e2ff':b.col;
  c.save();c.translate(b.x,b.y);c.rotate(angle);c.scale(r,r);
  const halo=c.createRadialGradient(0,0,0,0,0,3.4);
  halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
  c.globalAlpha=.45;c.fillStyle=halo;c.fillRect(-3.4,-3.4,6.8,6.8);c.globalAlpha=1;
  for(let j=0;j<3;j++){
    const wave=Math.sin(t*19+j*2+b.y*.011),length=3.8+j*.85;
    const tail=c.createLinearGradient(-length,0,.7,0);
    tail.addColorStop(0,'transparent');tail.addColorStop(.68,color);tail.addColorStop(1,'#fff9d7');
    c.fillStyle=tail;c.beginPath();c.moveTo(.9,0);
    c.bezierCurveTo(.6,-1,-2,-.85+wave*.35,-length,wave+j*.22-.2);
    c.quadraticCurveTo(-2,.4+wave*.4,.9,0);c.fill();
  }
  if(ice){
    for(const [side,tint] of [[-1,'#68bdeb'],[1,'#e7fbff']]){
      c.fillStyle=tint;c.beginPath();c.moveTo(1.9,0);c.lineTo(-.45,side*.86);c.lineTo(-1.65,0);c.fill();
    }
  }else{
    c.fillStyle=fire?'#fff2ab':'#faf7ff';c.beginPath();c.ellipse(.15,0,.78,.48,0,0,7);c.fill();
    for(let j=0;j<6;j++){
      const u=(t*1.7+j/6)%1;c.globalAlpha=1-u;c.fillStyle=color;
      c.beginPath();c.arc(-1-u*6,Math.sin(j*7+u*4)*u*1.65,.16*(1-u)+.035,0,7);c.fill();
    }
  }
  c.restore();
}
function combatSweep(c,f,k){
  const progress=1-(1-k)**3,span=f.full?Math.PI*2:(f.half||1.1)*2;
  const tip=(f.ang||0)-span/2+span*progress;
  c.save();c.translate(f.x,f.y);
  for(let j=0;j<8;j++){
    const end=tip-j*.13,start=end-.19,r=f.a*(.98-j*.012);
    c.globalAlpha=(1-k)*(1-j/8);c.strokeStyle=j===0?'#fffaf1':f.col;
    c.lineWidth=(j===0?2:5)*(1-.6*k);c.beginPath();c.arc(0,0,r,start,end);c.stroke();
  }
  c.restore();
}
function stormBolt(c,f,k){
  const dx=f.x2-f.x,dy=f.y2-f.y,length=Math.hypot(dx,dy);
  if(length<1)return;
  c.save();c.translate(f.x,f.y);c.rotate(Math.atan2(dy,dx));
  const segments=Math.min(22,Math.max(4,Math.ceil(length/17)));
  const offset=i=>i===0||i===segments?0:Math.sin(i*17.3+f.x*.1+Math.floor(k*3)*.7)*Math.min(11,length*.09);
  for(const [width,color] of [[7,f.col],[1.6,'#fffbe9']]){
    c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=(width>2?.28:1)*(1-k);c.beginPath();c.moveTo(0,0);
    for(let j=1;j<=segments;j++)c.lineTo(length*j/segments,offset(j));c.stroke();
  }
  c.lineWidth=1;c.strokeStyle=f.col;
  for(let j=2;j<segments-1;j+=4){
    const x=length*j/segments,y=offset(j),side=j%3?1:-1;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+side*9);c.lineTo(x+11,y+side*8);c.lineTo(x+16,y+side*16);c.stroke();
  }
  c.restore();
}
function elementalBurst(c,f,k){
  const ice=f.element==='glace',fire=f.element==='feu',col=elCol(f.element);
  c.save();c.translate(f.x,f.y);
  for(let i=0;i<9;i++){
    const a=i*2.4+f.x*.09,r=f.a*(.2+(1-(1-k)**2)*(1+i%3*.42));
    c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r+(ice||fire?14*k*k:0));c.rotate(a+k*(i%3-1));
    c.fillStyle=i%3?col:'#fff7db';c.beginPath();c.moveTo(5*(1-k),0);c.lineTo(0,-1.8);c.lineTo(ice?-5:-2,0);c.lineTo(0,1.8);c.fill();c.restore();
  }
  c.restore();
}
function drawShot(c,b){
  if(b.from==='p'&&!b.arrow&&!b.boomer&&(b.spell||b.fire||b.basic&&['glace','air','foudre','eau'].includes(b.el))){
    spellFlight(c,b,Math.atan2(b.vy,b.vx));return;
  }
  const an=Math.atan2(b.vy,b.vx),ca=Math.cos(an),sa=Math.sin(an),foe=b.from==='e',spell=b.spell&&!foe,t=G.t;
  c.save();
  // traînée
  if(spell){const L=b.arrow?90:60,g=c.createLinearGradient(b.x,b.y,b.x-ca*L,b.y-sa*L);g.addColorStop(0,b.col+'cc');g.addColorStop(1,b.col+'00');c.strokeStyle=g;c.lineWidth=b.r*1.8;c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-ca*L,b.y-sa*L);c.stroke();
    if(Math.random()<0.6)G.F.push({type:'fl',x:b.x-ca*b.r+(Math.random()-0.5)*b.r,y:b.y-sa*b.r+(Math.random()-0.5)*b.r,vx:-b.vx*0.05,vy:-b.vy*0.05,col:b.fire?(Math.random()<0.5?'#ffd27a':'#ff5a1a'):(Math.random()<0.5?'#ffffff':b.col),s:b.r*0.5,t:0,dur:0.35})}
  else if(foe){c.strokeStyle='#ff2a2a55';c.lineWidth=b.r*1.4;c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-ca*18,b.y-sa*18);c.stroke()}
  // halo de camp : rouge pulsé pour l'ennemi, doré pour les sorts du héros
  if(foe){const pu=1+0.15*Math.sin(t*14+b.x*0.05);c.beginPath();c.arc(b.x,b.y,(b.r+5)*pu,0,7);c.fillStyle='#ff1e1e33';c.fill();c.strokeStyle='#ff3a3acc';c.lineWidth=1.6;c.stroke()}
  else if(spell){c.beginPath();c.arc(b.x,b.y,b.r*2.4,0,7);const g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r*2.4);g.addColorStop(0,b.col+'aa');g.addColorStop(1,b.col+'00');c.fillStyle=g;c.fill();
    c.save();c.translate(b.x,b.y);c.rotate(t*6);c.strokeStyle='#ffe9a0';c.lineWidth=1.5;c.setLineDash([4,5]);c.beginPath();c.arc(0,0,b.r*1.75,0,7);c.stroke();c.setLineDash([]);c.restore()}
  if(b.arrow){
    const big=b.r>8,L=big?b.r*4.5:b.r*3+8;
    c.strokeStyle=foe?'#3a2a20':spell?'#fff3c0':'#d9c7a0';c.lineWidth=big?5:2.5;c.lineCap='round';c.beginPath();c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x,b.y);c.stroke();
    if(spell){c.strokeStyle=b.col;c.lineWidth=1.5;c.beginPath();c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x,b.y);c.stroke()}
    const hw=big?b.r*0.9:4.5,hl=big?b.r+6:7;c.fillStyle=foe?'#ff4a3a':spell?'#ffffff':'#e6e9ee';c.beginPath();c.moveTo(b.x+ca*hl,b.y+sa*hl);c.lineTo(b.x-sa*hw,b.y+ca*hw);c.lineTo(b.x+sa*hw,b.y-ca*hw);c.closePath();c.fill();c.strokeStyle=foe?'#600':'#0006';c.lineWidth=1;c.stroke();
    c.strokeStyle=foe?'#c0201a':spell?'#ffd24a':'#ec8f3a';c.lineWidth=big?3:2;c.beginPath();const fw=big?6:4;c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x-ca*(L-7)-sa*fw,b.y-sa*(L-7)+ca*fw);c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x-ca*(L-7)+sa*fw,b.y-sa*(L-7)-ca*fw);c.stroke();
    c.restore();return}
  if(b.boomer){const a=t*14;c.strokeStyle=b.col;c.lineWidth=5;c.beginPath();c.arc(b.x,b.y,b.r,a,a+3.6);c.stroke();c.strokeStyle='#2a0a3a';c.lineWidth=1.5;c.stroke();c.restore();return}
  if(spell&&b.fire){// boule de feu : goutte de flammes orientée
    c.translate(b.x,b.y);c.rotate(an);const R=b.r*1.45,fl=Math.sin(t*30)*R*0.15;
    c.beginPath();c.moveTo(R,0);c.quadraticCurveTo(R*0.6,-R*1.1,-R*1.4,-R*0.35+fl);c.quadraticCurveTo(-R*2.6,0,-R*1.4,R*0.35-fl);c.quadraticCurveTo(R*0.6,R*1.1,R,0);c.fillStyle='#ff5a1a';c.fill();
    c.beginPath();c.moveTo(R*0.8,0);c.quadraticCurveTo(R*0.4,-R*0.75,-R*0.9,-R*0.2);c.quadraticCurveTo(-R*1.6,0,-R*0.9,R*0.2);c.quadraticCurveTo(R*0.4,R*0.75,R*0.8,0);c.fillStyle='#ffb347';c.fill();
    c.beginPath();c.arc(R*0.2,0,R*0.45,0,7);c.fillStyle='#fff6d0';c.fill();c.restore();return}
  if(spell){c.beginPath();c.arc(b.x,b.y,b.r*1.15,0,7);c.fillStyle=b.col;c.fill();c.lineWidth=2;c.strokeStyle='#ffffffdd';c.stroke();c.beginPath();c.arc(b.x-b.r*0.3,b.y-b.r*0.3,b.r*0.4,0,7);c.fillStyle='#ffffffcc';c.fill();c.restore();return}
  if(foe){// orbe ennemi : cœur sombre, bord rouge
    c.beginPath();c.arc(b.x,b.y,b.r,0,7);c.fillStyle=b.col;c.fill();c.lineWidth=2.2;c.strokeStyle='#3a0000';c.stroke();c.beginPath();c.arc(b.x,b.y,b.r*0.45,0,7);c.fillStyle='#1a0505';c.fill();c.restore();return}
  // attaque de base alliée : petite bille claire, sans halo
  c.beginPath();c.arc(b.x,b.y,b.r*0.8,0,7);c.fillStyle=b.col;c.fill();c.lineWidth=1.5;c.strokeStyle=b.from==='a'?'#57b36a':'#fff8';c.stroke();if(b.fire){c.beginPath();c.arc(b.x,b.y,b.r*0.35,0,7);c.fillStyle='#fff3c0';c.fill()}
  c.restore()}
function drawHero(c,p){ART.t=G.t;
  const t=G.t,f=p.face,x=p.x,y=p.y,pf=G.prof;
  c.beginPath();c.arc(p.x,p.y,30+Math.sin(t*4)*2,0,7);c.strokeStyle='#f2c14e99';c.lineWidth=3;c.stroke();
  c.save();c.globalAlpha=(p.buffs.shadow||p.buffs.invis)?0.4:p.sneak?0.7:1;
  shadow(c,x,y,19);
  const g={...heroLook(pf)};
  const impact=p.impact && t-p.impact.time<.13;
  const world=c,layer=impact?impactSurface(c,x,y,19):null;
  if(impact)g.col=p.impact.col;
  if(layer){c=layer.ink;c.save()}
  const sw=p.swingT>0?1-p.swingT/0.18:0;
  const per=1/(1.3*(1+G.st.atk/100));const pull=g.main==='bow'?Math.max(0,Math.min(1,1-p.atkT/per)):0;
  if(g.main==='bow' && window.aldoriaHost.archerReady){c.save();c.translate(x,y);c.rotate(f);c.drawImage(window.aldoriaHost.archer,-48,-48,96,96);c.restore()}else ART.humanoid(c,x,y,19,f,{...g,paintBody:window.aldoriaHost.archerReady?(ink)=>ink.drawImage(window.aldoriaHost.archer,-48,-48,96,96):null,swing:sw,pull,walk:(p.x+p.y)*0.09,flut:Math.sin(t*8)*3,glow:p.chan?1:0.5+0.3*Math.sin(t*5),edge:p.inv>0||p.buffs.inv?GOLD:'#2b2433',lw:2.4});
  if(layer){c.restore();c=world;blitImpact(c,layer,p.impact.col,9)}
  c.restore();
  if(p.chan){const k=1-p.chan.t/p.chan.dur,col=p.chan.col||'#9db8ff';c.beginPath();c.arc(x,y,36,-Math.PI/2,-Math.PI/2+k*Math.PI*2);c.strokeStyle=col;c.lineWidth=5;c.lineCap='round';c.stroke();c.beginPath();c.arc(x,y,36,0,7);c.strokeStyle=col+'33';c.lineWidth=5;c.stroke();for(let q=0;q<6;q++){const aa=G.t*3+q*1.047,rr=44-k*20;c.beginPath();c.arc(x+Math.cos(aa)*rr,y+Math.sin(aa)*rr,2.5,0,7);c.fillStyle=col;c.fill()}const ap=p.chan.ap;c.setLineDash([6,8]);c.beginPath();c.moveTo(x,y);c.lineTo(ap.x,ap.y);c.strokeStyle=col+'66';c.lineWidth=2;c.stroke();c.setLineDash([])}

}
function drawAlly(c,a){const r=a.c.r,x=a.x,y=a.y,f=a.face||0;shadow(c,x,y,r);
  const k=ALLYLOOK[a.id]||'wolf';
  c.beginPath();c.arc(x,y,r+5,0,7);c.strokeStyle='#57b36a66';c.lineWidth=2;c.stroke();
  const skin=a.id==='Y1'&&a.c.n==='Fenrir'?'loup_neige':BRUNE.allies[a.id];
  if(!BRUNE.beast(c,skin,x,y,r,f,0,a,G.t))ART.beast(c,k,x,y,k==='bird'||k==='eagle'||k==='griffon'||k==='wyvern'||k==='dragon'?r*0.85:r,f,{walk:(x+y)*0.1,col:a.id==='Y1'&&a.c.n==='Fenrir'?'#d8dce6':undefined,spark:k==='bird'});
  hpBar(c,x,y-r-12,r*2,a.hp/a.hpMax,'#57b36a')}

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
  if(!first){G.duel=null;zoneState();for(const F of G.fires||[])if(F.kind==='forest')charForest(G.l,F.ref)}
  const z=ZD[zid];G.zid=zid;G.l=z;S.zone=zid;G.msgT=0;
  const newZone=!S.visited[zid];S.visited[zid]=1;
  G.E=[];G.P=[];G.Z=[];G.TG=[];G.W=[];G.fires=[];G.fireCd=new Map();G.burnt=new Set();G.tmp=[];G.fogT=0;G.totalFog=0;G.illusion=null;G.portal=null;G.castEffects=[];G.bub=[];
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
  if(z.honor&&(S.rep??50)<z.honor.lt&&!st.dead.includes(900)){for(const [t,x,y] of z.honor.foes){const e=spawnE(t,x,y,{idx:900,idle:'post'});if(st.hp[900])e.hp=e.hpMax*st.hp[900]}queueSay([['Katniss : « Un homme sans honneur ose entrer ici ? »',3.5]])}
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
function gainXp(v){if(!v)return;S.xp+=v;fx('txt',G.p.x,G.p.y-46,`+${v} XP`,'#9fd0ff',1.1);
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
function useWorldMapPoint(e){
  if(!S.test){setWorldMap(false);return}
  const rect=cv.getBoundingClientRect();
  const x=(e.clientX-rect.left)*G.vw/rect.width,y=(e.clientY-rect.top)*G.vh/rect.height;
  const cell=G.mapCells?.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
  if(!cell)return;
  const zone=ZD[cell.id],radius=G.p.r||16;
  const target={x:(x-cell.x)*WW/cell.w,y:(y-cell.y)*WH/cell.h,r:radius};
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
  if(cell.id!==G.zid)enterZone(cell.id,pos);
  else {G.p.x=pos.x;G.p.y=pos.y;for(const ally of G.A){ally.x=pos.x;ally.y=pos.y}}
  G.p.roll=null;G.p.recoil=null;G.p.hist=[];G.p.histT=0;
  setWorldMap(false);camera(true);saveNow();
}
function setWorldMap(open){
  G.mapOpen=open;$('#scr-game').classList.toggle('map-open',open);
  for(const code of keys)if(!travelKeys.has(code))keys.delete(code);
  joy=null;G.skillAim=null;G.chg=null;G.mdown=false;
}
addEventListener('keydown',e=>{
  if(e.target.closest?.('.graphics, #showFrameRate')&&e.code!=='Escape')return;
  if(workshop&&e.target.closest?.('#balance-form'))return;
  if(G&&G.invOpen){if(G.journal&&isMapKey(e)&&!e.repeat){closeInv();setWorldMap(true);return}if((e.code==='KeyE'||e.code==='Escape'||(G.armOpen&&e.code==='KeyF'))&&!e.repeat)closeInv();return}
  if(!G||!$('#scr-game').classList.contains('on')){if(e.code==='Escape'&&$('#scr-tree').classList.contains('on')&&G)closeTree();return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(G.dlg){if(!e.repeat&&['KeyF','Space','Enter','NumpadEnter'].includes(e.code))nextDlg();if(e.code==='Escape')nextDlg(true);return}
  if(G.mapOpen){if(!e.repeat&&(isMapKey(e)||e.code==='Escape'))setWorldMap(false);else if(travelKeys.has(e.code))keys.add(e.code);return}
  keys.add(e.code);
  if(G.paused||G.over){if(e.code==='Escape'&&G.paused&&!$('#modal').hidden&&G.pauseMenu)togglePause();return}
  const d=e.code.match(/^(?:Digit|Numpad)([1-4])$/);if(d&&!e.repeat){touchMode=false;beginAim(+d[1]-1,e.code)}
  if(['Escape','KeyE','KeyF','KeyT'].includes(e.code))G.skillAim=null;
  if(e.code==='KeyE'&&!e.repeat)openInv();
  if(e.code==='KeyR'&&!e.repeat&&!(G.p.parryReady>G.t)&&!G.p.stun&&!G.p.roll){G.p.parryUntil=G.t+0.19;G.p.parryReady=G.t+1.15;fx('ring',G.p.x,G.p.y,34,'#9fd9ff',0.2)}
  if(e.code==='Space'&&!e.repeat)roll();
  if(e.code==='KeyF'&&!e.repeat)interact();
  if(isMapKey(e)&&!e.repeat){setWorldMap(true);playCue('menu')}
  if(e.code==='KeyT'&&!e.repeat)openTree();
  if(e.code==='Escape')togglePause()});
addEventListener('keyup',e=>{keys.delete(e.code);finishAim(e.code)});
addEventListener('blur',()=>{keys.clear();if(G){G.skillAim=null;G.mdown=false;G.chg=null}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse.x=e.offsetX;mouse.y=e.offsetY;mouse.on=true;touchMode=false}if(joy&&e.pointerId===joy.id){joy.dx=e.clientX-joy.x;joy.dy=e.clientY-joy.y}});
cv.addEventListener('pointerdown',e=>{if(G&&G.mapOpen&&e.pointerType==='mouse'){if(!S.test||e.button===0)useWorldMapPoint(e);return}if(e.pointerType!=='mouse'){touchMode=true;if(!joy){joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};cv.setPointerCapture(e.pointerId)}}else{mouse.x=e.offsetX;mouse.y=e.offsetY;mouse.on=true;touchMode=false;if(e.button===0&&G&&!G.dlg&&!G.paused){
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
addEventListener('pointerdown',e=>{if(e.button===2&&G?.skillAim){G.skillAim=null;e.preventDefault()}},true);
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
  let mx=0,my=0;if(keys.has('KeyW')||keys.has('KeyZ')||keys.has('ArrowUp'))my--;if(keys.has('KeyS')||keys.has('ArrowDown'))my++;if(keys.has('KeyA')||keys.has('KeyQ')||keys.has('ArrowLeft'))mx--;if(keys.has('KeyD')||keys.has('ArrowRight'))mx++;
  if(joy){mx=joy.dx;my=joy.dy}let a=Math.hypot(mx,my)>0.1?Math.atan2(my,mx):p.face;
  perceiveCombat('retreat',a);
  p.perfectRoll=false;p.roll={a,t:0.22};p.rollT=0.3;p.inv=Math.max(p.inv,0.3);p.rollCd=DODGE_RECHARGE;updateDodgeMeter(p.rollCd);for(let q=0;q<6;q++)G.F.push({type:'smk',x:p.x,y:p.y+10,vx:(Math.random()-0.5)*60,vy:(Math.random()-0.5)*30,col:'#b9b0a0',s:5,t:0,dur:0.45})}

/* inventaire (touche A) : torche et potions */
function isMapKey(e){return !e.metaKey&&!e.ctrlKey&&!e.altKey&&e.key?.toLowerCase()==='m'}
function openInv(){if(!G||G.dlg||G.over)return;G.mapOpen=false;G.skillAim=null;G.paused=true;G.invOpen=true;keys.clear();G.mdown=false;G.chg=null;
  openJournal('Profil')}
function packContents(){
  const pots=G.bag.map((id,i)=>`<li><b>⚗</b><span style="flex:1">${potName(id)}${XPOT[id]?' <span class="help">('+XPOT[id].d+')</span>':''}</span><button data-m="inv-pot-${i}" ${G.bagUsed[i]?'disabled':''}>${G.bagUsed[i]?'Utilisée':'Utiliser'}</button></li>`).join('');
  const torch=S.items.torch?`<li><b>🔥</b><span style="flex:1">Torche${S.items.torchOn===false?' (éteinte)':' (allumée)'}</span><button data-m="inv-torch">${S.items.torchOn===false?'Allumer':'Éteindre'}</button></li>`:'';
  return `<div class="pack"><section><h3>Équipement</h3><p>${WNAME[weaponClass()]}</p><h3>Capacités équipées</h3>${G.slots.filter(Boolean).map(id=>`<button data-skill="${id}">${B[id].name}</button>`).join(' ')||'<p>Aucune capacité équipée.</p>'}</section><canvas id="heroPortrait" width="280" height="280" aria-label="Personnage équipé"></canvas><section><h3>Sacoche</h3>${torch||pots?`<ul>${torch}${pots}</ul>`:'<p>Ta sacoche est vide.</p>'}</section></div>`;}
function profileContents(){
  const s=G.st,p=G.p,weapon=WPN[meleeMain()]||WPN.sword,kind=rangedKind(),heavy=p.buffs.heavy?2:1;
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
  const canvas=$('#studyPortrait'),ctx=canvas.getContext('2d'),look=lookOf(type);
  function frame(now){if(!canvas.isConnected||G?.journal!=='Bestiaire')return;
    ctx.clearRect(0,0,240,160);const phase=now/350,pose={...look,walk:phase,swing:Math.max(0,Math.sin(phase)),glow:0.6,flut:Math.sin(phase)*3,edge:'#18212a'};
    if(!(BRUNE.animal(type)&&BRUNE.beast(ctx,type,120,85,36,.45,pose.swing,null,now/1000))){if(look.beast)ART.beast(ctx,look.beast,120,85,36,.45,pose);else ART.humanoid(ctx,120,85,36,.45,{...pose,paintBody:paintedCostume(type,pose.swing)})}
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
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
  if(portrait)heroPortrait(portrait.getContext('2d'),140,155,54,0.5,{...heroLook(G.prof),walk:0,swing:0,pull:0,flut:0,glow:0.4,edge:'#392d33',lw:2});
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
function closeInv(){if(!G||!G.invOpen)return;if(G.journal){G.journal=null;$('#readNav')?.remove();$('#scr-tree').classList.remove('reading');show('scr-game');resize()}G.invOpen=false;G.armOpen=false;closeModal();G.paused=false;last=performance.now();window.aldoriaHost.clockActive = true}

/* armurier (un par village) : le seul endroit où l'on change d'arme */
const WFROM={C:'Combattant',R:'Archer',S:'Magicien ou Druide',V:'Voleur',L:'Lancier'};
function openArmory(v){if(!G||G.dlg||G.over)return;v.face=Math.atan2(G.p.y-v.y,G.p.x-v.x);G.paused=true;G.invOpen=true;G.armOpen=true;keys.clear();G.mdown=false;G.chg=null;
  const av=weaponsAvail(),cur=weaponClass();
  const rows=WLIST.map(w=>{const ok=av.includes(w),eq=cur===w;return `<li><b>⚔</b><span style="flex:1">${WNAME[w]} <span class="help">(${WFROM[w]})</span></span><button data-m="arm-${w}" ${eq||!ok?'disabled':''}>${eq?'Équipée':ok?'Prendre':'Pas apprise'}</button></li>`}).join('');
  modal(`<h2>${v.n}</h2><p>« ${av.length>1?'Laquelle tu veux aujourd\'hui ?':'Apprends une autre voie dans l\'Arbre aux Étoiles, et je t\'aurai l\'arme qui va avec.'} »</p><p class="help">Arme actuelle : <b>${WNAME[cur]}</b>. On ne change d'arme que chez l'armurier d'un village.</p><ul>${rows}</ul><div class="row"><button class="primary" data-m="inv-close">Fermer (F)</button></div>`)}

/* interactions : villageois, source, coffres */
function interactables(){
  const z=G.l,p=G.p,out=[];
  for(const v of G.V||[])if(v.hp>0&&!(G.l.raid&&S.raid.st==='on'))out.push({x:v.x,y:v.y,r:72,label:v.smith?`Changer d'arme avec ${v.n}`:`Parler à ${v.n}`,go:()=>v.smith?openArmory(v):talkTo(v)});
  for(const pt of z.portals||[])out.push({x:pt.x,y:pt.y,r:90,label:pt.label,go:()=>usePortal(pt)});
  for(const c1 of z.caves||[])out.push({x:c1.x,y:c1.y,r:90,label:'Entrer dans la grotte',go:()=>usePortal({to:c1.to,at:c1.at||{x:200,y:930}})});
  if(z.witch&&S.witch!=='hostile'&&z.houses&&z.houses[0])out.push({x:z.houses[0].x,y:z.houses[0].y+60,r:200,label:'Crier devant la cabane',go:callWitch});
  if(z.fountain)out.push({x:z.fountain.x,y:z.fountain.y,r:80,label:'Se reposer à la source · <kbd>T</kbd>Arbre aux Étoiles',go:rest});
  if(z.chest&&!S.opened[z.chest.id]&&dist(p,z.chest)<105&&los(p,z.chest))out.push({x:z.chest.x,y:z.chest.y,r:70,label:'Ouvrir le coffre',go:()=>openChest(z.chest)});
  return out.filter(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.r)}
function interact(){const o=interactables()[0];if(o)o.go()}
function rest(){const p=G.p,s=G.st;p.hp=s.hpMax;p.arm=s.arm;p.marm=s.marm;p.dot=[];G.bagUsed=G.bag.map(()=>false);S.spawn={z:G.zid,x:G.l.fountain.x,y:G.l.fountain.y};
  fx('ring',p.x,p.y,60,'#9fe3a6');fx('ring',p.x,p.y,100,GOLD);say('Tu te reposes à la source : PV, défenses et potions rechargés. Tu reviendras ici si tu tombes.',3.2);saveNow()}
function usePortal(pt){if(!G||G.over)return;enterZone(pt.to,{x:pt.at.x,y:pt.at.y})}
function witchResume(){closeModal();if(G){G.paused=false;last=performance.now();window.aldoriaHost.clockActive = true}}
function callWitch(){keys.clear();G.mdown=false;G.chg=null;G.paused=true;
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
function openChest(ch){S.opened[ch.id]=1;const g=ch.gift;let t='';
  if(g.star){S.pts+=g.star;t=`Coffre caché : +${g.star} étoile${g.star>1?'s':''} !`}
  if(g.item==='celeste'){S.items.celeste=1;t='Coffre caché : l\'épée céleste ! Elle portera plus loin et lancera une onde (effet à venir).'}
  if(g.item==='torch'){S.items.torch=1;t='Coffre caché : une torche ! Les grottes seront moins noires.'}
  if(g.plan){S.plans.push(g.plan);t=`Coffre caché : le plan de l'${XPOT[g.plan].name.replace(/^Élixir/,'Élixir').toLowerCase()}. `+(has('AL1')?'Tu pourras le mettre dans ta sacoche à une source (arbre, touche T).':'Il te faudra la sacoche d\'alchimiste (Druide) pour le préparer.')}
  for(let q=0;q<22;q++){const a=Math.random()*6.28,v=60+Math.random()*160;G.F.push({type:'fl',x:ch.x,y:ch.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,col:q%2?'#ffe9a0':'#f2c14e',s:4,t:0,dur:0.9})}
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

function togglePause(){if(!G||G.over)return;G.paused=!G.paused;G.pauseMenu=G.paused;
  if(G.paused){saveNow();modal(`<h2>Pause</h2><details><summary>Graphismes</summary><div class="graphics"></div>${S.test?'<label><input id="showFrameRate" type="checkbox" '+(showFrameRate?'checked':'')+'> Afficher les FPS</label>':''}</details>${S.test&&window.aldoriaSettings.webSlot?'<a href="../sortileges.html" target="_blank" rel="noopener">Atelier des sorts</a> · <a href="../godot-brune/?equilibrage=1" target="_blank" rel="noopener">Équilibrage à Brune</a> · <a href="../" target="_blank" rel="noopener">Versions de test</a>':''}<button data-m="hud-opacity">HUD · ${Math.round((S.hudOpacity||1)*100)} %</button><details><summary>Historique du combat</summary><p>${(G.combatHistory||[]).join(" · ")||"Aucun événement"}</p></details><button data-m="fullscreen" ${(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?'':'disabled'}>${fullscreenLabel()}</button> <span data-fullscreen-status role="status"></span><button data-m="sound" aria-pressed="${!muted}">Son : ${muted?'coupé':'activé'}</button><p class="help">${G.l.n} · niveau ${S.lvl} · ${S.pts} étoiles · Sceaux ${S.seals}/3</p><ul><li><b>⌨</b><span><kbd>ZQSD</kbd> se déplacer · <kbd>Espace</kbd> esquiver · <kbd>R</kbd> parade précise · souris viser</span></li><li><b>⚔</b><span><kbd>Clic gauche</kbd> attaquer. Arc et magie : maintiens pour viser (le cône se resserre), puis encore pour un tir puissant. Un tir puissant sur un ennemi ordinaire qui ne t'a pas vu le tue net.</span></li><li><b>◐</b><span><kbd>Maj</kbd> discrétion : tu avances lentement et on te repère de moins loin. En mêlée, un coup discret sur un ennemi ordinaire qui ne t'a pas vu le tue net.</span></li><li><b>✦</b><span><kbd>1 2 3 4</kbd> capacités · armurier d'un village (⚒) pour changer d'arme · <kbd>E</kbd> inventaire (torche, potions)</span></li><li><b>⌂</b><span><kbd>F</kbd> parler, ouvrir, se reposer · <kbd>M</kbd> carte · <kbd>T</kbd> arbre (seulement à une source)</span></li></ul>${S.test?`<p class="help"><b>Mode test</b> : étoiles illimitées, tout débloquer dans l'arbre (T), toutes les zones visibles sur la carte (M).</p><div class="row"><button data-m="t-god">${G.god?'Invincible : oui':'Invincible : non'}</button><button data-m="t-lvl">+5 niveaux</button><button data-m="t-dummy">Mannequin · DPS</button><button data-m="t-heal">Soigner</button><button data-m="t-reset">Remettre les zones à zéro</button></div>`:''}<div class="row">${workshop?`<button data-m="workshop">${monsterLab?'Atelier des monstres':'Atelier d’équilibrage'}</button>`:''}<button class="primary" data-m="resume">Reprendre</button><button data-m="home">${workshop?'Quitter':'Sauvegarder et quitter'}</button></div>`)}
  else{closeModal();last=performance.now();window.aldoriaHost.clockActive = true}}
function modal(h){$('#mbox').innerHTML=h;$('#modal').hidden=false;refreshGraphics()}
function closeModal(){$('#modal').hidden=true}
$('#modal').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
  if(m==='workshop'&&workshop){openWorkshop();return}
  if(m==='close'){closeModal();return}
  if(m.startsWith('wch-')){witchTalk(m.slice(4));return}
  if(m==='fullscreen'){toggleGameFullscreen();return}
  if(m==='hud-opacity'){S.hudOpacity=S.hudOpacity===0.75?1:0.75;$('#scr-game .hud').style.opacity=S.hudOpacity;b.textContent='HUD · '+Math.round(S.hudOpacity*100)+' %';persist();return}
  if(m==='sound'){
    muted=!muted;
    try{window.aldoriaHost.storage.setItem('aldoria-audio-muted',String(muted))}catch{}
    b.textContent='Son : '+(muted?'coupé':'activé');b.setAttribute('aria-pressed',String(!muted));
    if(!muted){unlockAudio();playCue('menu')}return;
  }
  if(m==='resume'){closeModal();if(G){G.paused=false;G.pauseMenu=false;last=performance.now();window.aldoriaHost.clockActive = true}}
  if(m==='home'){closeModal();if(G)saveNow();G=null;goHome()}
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
  if(m.startsWith('arm-')){const w=m.slice(4);closeInv();setWeapon(w);return}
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
  if(S.test)loadSave('aldoria-v2');
  show('scr-home');const ok=SAVED;$('#hContinue').disabled=!ok;
  $('#hSave').textContent=ok?`${ZD[S.zone]?ZD[S.zone].n:''} · niveau ${S.lvl} · ${S.pts} étoile${S.pts>1?'s':''} · ${S.mode}`:'Aucune partie en cours';
  $(ok?'#hContinue':'#hNew').focus()}
$('#hContinue').onclick=()=>{if(SAVED)startWorld()};
$('#hTest').onclick=()=>{if(workshop){openWorkshop();return}loadSave('aldoria-test');if(!SAVED){const f=fresh('facile');for(const k of Object.keys(S))delete S[k];Object.assign(S,f);S.test=true;essai?.nouvellePartie(S,selectedRoute);for(const k in ZD)S.visited[k]=1;for(const k in ZD){delete ZD[k]._ter;delete ZD[k]._foes}persist()}S.test=true;startWorld();G.god=false;say('Mode test : ta vraie partie n\'est pas touchée.',3)};
$('#allOn').onclick=()=>{if(!S.test)return;const was=reveal;reveal=true;let ch=true;while(ch){ch=false;for(const n of N)if(canBuy(n)){S.owned.add(n.id);ch=true}}reveal=was;renderTree()};
$('#hNew').onclick=()=>modal(SAVED?`<h2>Nouvelle partie</h2><p>Êtes-vous sûr ? Les données de votre partie précédente seront perdues.</p><p class="help">Choisis la difficulté. Facile : ennemis un peu moins forts et arbre réinitialisable. Difficile : choix de l'arbre définitifs.</p><div class="row"><button class="primary" data-m="new-facile">Oui, en facile</button><button class="primary" data-m="new-difficile">Oui, en difficile</button><button data-m="close">Annuler</button></div>`:`<h2>Nouvelle partie</h2><p class="help">Facile : ennemis un peu moins forts et arbre réinitialisable. Difficile : choix de l'arbre définitifs.</p><div class="row"><button class="primary" data-m="new-facile">Facile</button><button class="primary" data-m="new-difficile">Difficile</button><button data-m="close">Annuler</button></div>`);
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
  camera();
  if(graphics.fps){
    const period=1000/graphics.fps;
    // Une échéance manquée de 1 ms à 30 Hz ne doit pas coûter une image entière.
    const early=nextPaint-now;
    if(early>2 && early<=period)return;
    if(!nextPaint || early>period || early<=-period)nextPaint=now;
    nextPaint+=period;
  }else nextPaint=0;
  draw();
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
  if(G.dlg){last=now;present();window.aldoriaHost.clockActive = true;return}
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(G.mapOpen)updateMapWalk(dt);
  else if(G.finishSlow>0){G.finishSlow-=dt;update(dt*0.45)}
  else update(dt);
  present();window.aldoriaHost.clockActive = true}
function walkingInput(p,s){
  // déplacement
  let mx=0,my=0;
  if(keys.has('KeyW')||keys.has('ArrowUp'))my--;if(keys.has('KeyS')||keys.has('ArrowDown'))my++;if(keys.has('KeyA')||keys.has('ArrowLeft'))mx--;if(keys.has('KeyD')||keys.has('ArrowRight'))mx++;
  if(joy){const l=Math.hypot(joy.dx,joy.dy);if(l>8){joy.dragged=true;mx=joy.dx/Math.max(l,50);my=joy.dy/Math.max(l,50)}}
  const ml=Math.hypot(mx,my);
  const current=riverCurrent(G.l,p);p.inWater=!!current;
  const inF=inForest(G.l,p);p.inForest=inF;p.inMarsh=inMarsh(G.l,p);p.inSand=!p.inMarsh&&inSand(G.l,p);p.sneak=keys.has('ShiftLeft')||keys.has('ShiftRight');
  let spd=200*(!p.inMarsh&&G.l.rk!=='dirt'&&followsPath(p,G.l.roads,G.l.rw||96)?1.15:1)*(1+s.mv/100)*(p.buffs.shadow?1.5:1)*(G.l.cold?0.8:1)*(p.slow.t>0?1-p.slow.v:1)*(inF&&!has('D14')?(has('D1')?0.95:0.8):1)*(inF&&has('V11')?1.15:1)*(p.inMarsh?0.45:1)*(p.inSand?0.72:1)*(p.inWater?0.75:1)*(p.sneak?0.55:1)*(G.chg?.moveSpeedFactor ?? 1);
  return {mx,my,ml,spd,current};
}
function walkHero(p,{mx,my,ml,spd,current},dt){
  if(current){p.x+=current.x*dt;p.y+=current.y*dt;clampW(p);pushOut(G.l,p);
    if(Math.random()<dt*8)G.F.push({type:'smk',x:p.x,y:p.y+8,vx:current.x*.25,vy:current.y*.25,col:'#d8eef8',s:5,t:0,dur:.5})}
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
    for(let q=0;q<graphics.dust;q++){const bx=p.x-Math.cos(p.roll.a)*(10+Math.random()*14),by=p.y-Math.sin(p.roll.a)*(10+Math.random()*14)+6;G.F.push({type:'smk',x:bx+(Math.random()-0.5)*14,y:by+(Math.random()-0.5)*14,vx:-Math.cos(p.roll.a)*40+(Math.random()-0.5)*30,vy:-Math.sin(p.roll.a)*40-10,col:Math.random()<0.5?'#cfc6b4':'#9a9284',s:7+Math.random()*6,t:0,dur:0.55+Math.random()*0.35})}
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
  if(p.chan){p.chan.t-=dt;p.face=Math.atan2(p.chan.ap.y-p.y,p.chan.ap.x-p.x);if(p.stun>0){p.chan=null;say('Canalisation interrompue !',1)}else if(p.chan.t<=0){const ch=p.chan;p.chan=null;cast(ch.i,ch.ap,ch.target)}}
  advanceRecoil(p,dt);
  if(p.roll)advanceRoll(p,dt);
  else walkHero(p,motion,dt);
  if(mouse.on&&!touchMode&&!p.chan){const ap=aimPoint();p.face=Math.atan2(ap.y-p.y,ap.x-p.x)}
  if(!p.roll)pushOut(G.l,p);clampW(p);
  // cactus : ils piquent au contact
  if(!p.roll&&(G.cactT||0)<G.t)for(const k of terrain(G.l).rocks)if(k.kind==='cactus'&&Math.hypot(k.x-p.x,k.y-p.y)<k.r+p.r+5){G.cactT=G.t+0.7;absorb(6*G.dk,'proj');fx('txt',p.x,p.y-30,'Aïe !','#c8f08a',0.7);break}
  // passages vers la zone voisine
  if(crossMapEdge(p,mx,my,ml))return;
  // régénération (aucune de base) ; les barres de défense se rechargent hors combat
  let rg=s.regen;if(p.inForest&&has('D14'))rg+=2;if(has('D11')&&p.still>0.5)rg+=3;if(p.buffs.hot)rg+=5;if(has('SA4')&&!G.E.some(e=>e.hp>0&&e.state==='hunt'))rg+=1;heal(s.hpMax*rg/100*dt);if(p.buffs.flower)heal(6*dt);
  const hunted=G.E.some(e=>e.hp>0&&e.state==='hunt');
  if(!hunted&&G.t-G.lastHit>5){p.arm=Math.min(s.arm,p.arm+s.arm*0.3*dt);p.marm=Math.min(s.marm,p.marm+s.marm*0.3*dt)}
  for(const d of p.dot){d.t-=dt;absorb(d.dps*dt*G.dk,'proj')}p.dot=p.dot.filter(d=>d.t>0);checkDeath();if(G.over)return;
  // invisibilité : les chasseurs perdent ta trace
  // attaque de base au clic gauche : arc et magie se chargent, les armes de mêlée frappent en zone
  basicAttack(dt);
  if(p.buffs.spin){const b=p.buffs.spin;b.t-=dt;b.tick-=dt;if(b.tick<=0){b.tick=0.3;for(const e of G.E)if(dist(e,p)<b.a.r+e.r)hitE(e,b.a.dmg,b.a.el);fx('ring',p.x,p.y,b.a.r,'#efe7d8',0.25)}if(b.t<=0)delete p.buffs.spin}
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
  if(worldDt>0){updVillagers(worldDt);updRaid(worldDt)}if(G.dlg)return;
  // ennemis
  for(const e of G.E){if(e.hp<=0||e.dummy)continue;
    if(e.grab){advanceGrab(e,dt);continue}
    if(gf)continue;
    const edt=worldDt;
    if(e.state==='hunt'){
      if(e.stages?.length)e.combatTime=(e.combatTime||0)+edt;
      const target=enemyTarget(e);
      const visible=sees(e,target);
      if(visible){e.lostSight=0;e.lastSeen={x:target.x,y:target.y}}
      else if((e.lostSight=(e.lostSight||0)+edt)>0.35)lose(e);
    }
    for(const d of e.dot){d.t-=edt;e.hp-=d.dps*edt}e.dot=e.dot.filter(d=>d.t>0);if(e.dot.some(d=>d.el==='feu')&&Math.random()<0.35)G.F.push({type:'fl',x:e.x+(Math.random()-0.5)*e.r*1.4,y:e.y+(Math.random()-0.5)*e.r,vx:(Math.random()-0.5)*15,vy:-50-Math.random()*40,col:Math.random()<0.5?'#ffb347':'#ff5a1a',s:3+Math.random()*3,t:0,dur:0.45});if(e.hp<=0){killE(e);continue}
    if(e.d.regen)e.hp=Math.min(e.hpMax,e.hp+e.hpMax*e.d.regen*edt);
    e.stun-=edt;e.freeze-=edt;e.root-=edt;e.blind-=edt;e.slow.t-=edt;e.shield-=edt;
    for(const k in e.cd)e.cd[k]-=edt;
    const recoiling=advanceRecoil(e,edt);
    if(e.stun>0||e.freeze>0){if(e.act&&e.act.ph!=='rec'){e.act=null;e.guard=0;e.alpha=1}continue}
    if(e.d.boss&&!e.rage&&e.hp<e.hpMax*(e.t==='maitre'?0.65:0.5)&&e.state==='hunt'){e.rage=1;e.shield=1;say(`${e.d.n.split(',')[0]} entre en furie !`,2.4);fx('ring',e.x,e.y,90,'#ff3a3a');if(BOSSTALK[e.t])bubble(e,BOSSTALK[e.t].rage)}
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
    if(a.hp<=0){a.dead=10;fx('die',a.x,a.y,a.c.r,a.c.col);continue}
    if(a.c.regen)a.hp=Math.min(a.hpMax,a.hp+a.hpMax*a.c.regen*worldDt);
    const e=nearestE(a.x,a.y,320,null,o=>o.state==='hunt');a.atkT-=worldDt;
    const goal=e&&dist(e,p)<450?e:p,gd=dist(goal,a),stop=goal===p?60:(a.c.rng?a.c.rng*0.8:a.c.r+goal.r+4);
    if(gd>stop){steer(G.l,a,(goal.x-a.x)/gd,(goal.y-a.y)/gd,a.c.spd*worldDt*(inForest(G.l,a)?(has('Y10')?1.1:0.8):1)*(inMarsh(G.l,a)?0.4:1));pushOut(G.l,a);clampW(a);a.face=Math.atan2(goal.y-a.y,goal.x-a.x)}
    if(e&&a.atkT<=0&&dist(e,a)<(a.c.rng||a.c.r+e.r+12)){a.atkT=1.1;const mk=has('Y5')?1+0.05*G.A.filter(x=>x.dead<=0).length:1;const ok=(has('Y6')?mult('mel'):1)*(has('Y10')&&inForest(G.l,a)?1.25:1);
      if(a.c.rng){const an=Math.atan2(e.y-a.y,e.x-a.x);G.P.push({x:a.x,y:a.y,vx:Math.cos(an)*600,vy:Math.sin(an)*600,r:6,dmg:a.c.dmg/10*mk*ok,el:null,from:'a',life:0.8,hit:new Set(),col:a.c.col,boom:a.c.boom||0})}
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
    if(b.fire&&!b.basic&&Math.random()<0.7)G.F.push({type:'pt',x:b.x,y:b.y,vx:(Math.random()-0.5)*40,vy:(Math.random()-0.5)*40,col:Math.random()<0.5?'#ffb347':'#ff5a1a',t:0,dur:0.3});
    if(b.from==='p'&&b.fire&&!b.basic)igniteAt(b.x,b.y,0,true);
    {const rk=rockAt(G.l,b.x,b.y,0);if(rk&&rk.kind!=='water'&&!b.boomer){if(b.from==='p'&&b.fire&&!b.basic&&(rk.kind==='house'||rk.kind==='thouse')){igniteHouse(rk);if(b.boom)fx('boom',b.x,b.y,b.boom,b.col,0.35)}b.life=0;continue}}
    if(b.from==='e'){if(!b.hitP&&dist(b,p)<p.r+b.r){if(!b.boomer)b.life=0;else b.hitP=1;if(!(p.inForest&&has('R8')&&Math.random()<0.33)){hurtP(b.dmg,b.mag?'mag':'proj',b.owner||{t:b.src||'proj',hp:0});if(b.slow&&p.inv<=0&&p.counteredAt!==G.t)p.slow={v:b.slow,t:1.6}}}
      for(const a of G.A)if(a.dead<=0&&dist(a,b)<a.c.r+b.r){b.life=0;a.hp-=b.dmg}
      if(b.vill)for(const v of G.V)if(v.hp>0&&!v.smith&&dist(v,b)<v.r+b.r){b.life=0;hurtV(v,b.dmg)}}
    else for(const e of G.E){if(e.hp<=0||b.hit.has(e)||b.reflected&&e!==b.owner||b.windTarget&&e!==b.windTarget)continue;if(segDist(e,bx,by,b.x,b.y)<e.r+b.r){b.hit.add(e);
      if(b.boom){for(const o of G.E)if(dist(o,b)<b.boom+o.r)hitE(o,b.dmg,b.el==='mag'?'feu':b.el);fx('boom',b.x,b.y,b.boom,b.col,0.35);for(let q=0;q<10;q++){const aa=Math.random()*6.28,v=80+Math.random()*160;G.F.push({type:'pt',x:b.x,y:b.y,vx:Math.cos(aa)*v,vy:Math.sin(aa)*v,col:b.col,t:0,dur:0.4})}}else {const landed=hitE(e,b.dmg,b.el==='mag'?'feu':b.el,{slow:b.slow,from:b,exec:b.exec});if(landed&&b.mag2&&e.hp>0)hitE(e,b.dmg*0.45,b.mag2,{extra:true})}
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
    if(z.prison){IceWake.advance(z,dt,G.t,G.E,inZ,step,hitE);continue}
    if(z.from==='p'){
      if(!z.done){if(z.el==='feu'&&z.from==='p'){if(z.cone){for(const q of [0.35,0.7])igniteAt(z.x+Math.cos(z.cone.a)*z.r*q,z.y+Math.sin(z.cone.a)*z.r*q,z.r*0.2)}else igniteAt(z.x,z.y,z.r)}z.done=true;if(z.inst||z.freeze||z.root)for(const e of G.E)if(inZ(z,e))hitE(e,z.inst||0.01,z.el,{freeze:z.freeze,root:z.root});if(!z.cone)fx('ring',z.x,z.y,z.r,elCol(z.el))}
      z.tick-=dt;if(z.tick<=0){z.tick=0.5;for(const e of G.E)if(inZ(z,e)){if(z.dps)hitE(e,z.dps,z.el,{dot:true});if(z.burn){const cur=e.dot.find(x=>x.burn);const bd=BASE*mult('feu')*z.burn;if(cur){cur.t=Math.max(cur.t,2);cur.dps=Math.max(cur.dps,bd)}else e.dot.push({dps:bd,t:2,el:'feu',burn:1})}if(z.slow)e.slow={v:z.slow,t:0.6};if(z.blind)e.blind=0.6}}}
    else{
      if(!z.done){z.done=true;if(z.inst&&Math.hypot(p.x-z.x,p.y-z.y)<z.r+p.r)hurtP(z.inst,'mag');fx('ring',z.x,z.y,z.r,z.col||'#ff7a3a')}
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
const WPN={spear:{cd:0.74,dmg:2.25,r:149,half:0.36,kb:55},sword:{cd:0.9,dmg:2.4,r:96,half:1.05,kb:90},dagger:{cd:0.25,dmg:1.6,r:76,half:0.85}};
const SPREAD=0.55;
/* 4 armes seulement : épée (Combattant), arc (Archer), bâton (Magicien ou Druide), dagues (Voleur).
   L'épée, l'arc et les dagues sont les armes principales ; la magie s'y ajoute en dégâts magiques. */
const WLIST=['C','R','S','V','L'],WNAME={C:'Épée',R:'Arc',S:'Bâton',V:'Dagues',L:'Lance',N:'Épée'},WMAIN={C:'sword',R:'bow',S:'staff',V:'dagger',L:'spear',N:'sword'};
function classCounts(){const cnt={C:0,M:0,R:0,V:0,D:0};for(const id of S.owned){const n=B[id];if(n&&cnt[n.c]!==undefined)cnt[n.c]++}return cnt}
function weaponsAvail(){const c=classCounts(),out=[];if(c.C)out.push('C');if(c.R)out.push('R');if(has('M1')||c.D)out.push('S');if(c.V)out.push('V');if(has('VL1'))out.push('L');if(!out.length)out.push('N');return out}
function weaponClass(){const av=weaponsAvail();if(S.weapon&&av.includes(S.weapon))return S.weapon;const c=classCounts(),prim=av.filter(k=>k==='C'||k==='R'||k==='V').sort((a,b)=>c[b]-c[a]);return prim[0]||av[0]}
function rangedKind(){const w=weaponClass();return w==='R'?'rng':w==='S'?'mag':null}
function meleeMain(){return WMAIN[weaponClass()]}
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
    const W=WPN[meleeMain()]||WPN.sword,ap=aimPoint(),an=Math.atan2(ap.y-p.y,ap.x-p.x),me=magEl();p.face=an;
    perceiveCombat('melee');playCue('swing');G.atkCd=basicAttackInterval(k,W);p.swingT=0.18;p.swing=(p.swing||0)+1;
    for(const e of G.E.slice())if(e.hp>0&&dist(e,p)<W.r+e.r&&Math.abs(angD(Math.atan2(e.y-p.y,e.x-p.x),an))<W.half+0.15){const landed=hitE(e,W.dmg*(hv?2:1),'mel',{basicMelee:!hv,exec:p.sneak,push:W.kb,px:p.x,py:p.y});if(landed&&me&&e.hp>0)hitE(e,W.dmg*0.45,me,{extra:true})}
    hitVillagersArc(p.x,p.y,W.r,an,W.half+0.15,BASE*W.dmg*0.8);
    if(has('W3')&&p.swing%3===0)for(const e of G.E)if(dist(e,p)<120)hitE(e,0.6,'mel');
    fx('slash',p.x,p.y,W.r,me?elCol(me):'#efe7d8',0.25);G.F.at(-1).ang=an}}
function fireShot(k,hv){
  emitNoise(G.p.x,G.p.y,310);
  const p=G.p,s=G.st,ci=chargeInfo();G.chg=null;if(!ci)return;perceiveCombat('shot');playCue(k==='mag'?'spell':'bow');
  const ap=aimPoint(),base=Math.atan2(ap.y-p.y,ap.x-p.x),an=base+(Math.random()*2-1)*ci.h;p.face=base;
  const me=magEl(),el=k==='mag'?staffEl():k==='rng'?'rng':'feu',col=k==='mag'?(mageElement().k?G.prof.pcol:'#7bd66b'):me?elCol(me):k==='rng'?'#ec8f3a':'#7bd66b';
  const power=(0.85+0.5*ci.fo)*(1+0.8*ci.o)*(hv?2:1)*(k==='mag'?1.3:1),full=ci.o>=1,spd=820+ci.o*380,range=shotRange(k,ci.o);
  const n=has('G2')&&k==='rng'?2:1;
  for(let q=0;q<n;q++){const a2=an+(q?0.12:0);G.P.push({x:p.x,y:p.y,vx:Math.cos(a2)*spd,vy:Math.sin(a2)*spd,r:full?10:ci.o>0.3?8:6,dmg:power,el,from:'p',life:range/spd,hit:new Set(),col,fire:el==='feu'||me==='feu',mag2:k!=='mag'?me:null,arrow:k==='rng',boom:k==='fiole'?45:0,bounce:has('G4')&&k==='rng'?1:0,basic:1,pierce:full,spell:ci.o>0.3,exec:full})}
  if(full){G.shake=Math.max(G.shake||0,4);fx('ring',p.x,p.y,34,'#fff3c0')}}
function drawCharge(c){
  const ci=chargeInfo();if(!ci)return;const p=G.p,ap=aimPoint(),a=Math.atan2(ap.y-p.y,ap.x-p.x);
  c.save();
  const R=shotRange(ci.k,ci.o);
  if(ci.h>0.01){const L=R;c.beginPath();c.moveTo(p.x,p.y);c.arc(p.x,p.y,L,a-ci.h,a+ci.h);c.closePath();const g=c.createRadialGradient(p.x,p.y,20,p.x,p.y,L);g.addColorStop(0,'rgba(242,193,78,0.35)');g.addColorStop(1,'rgba(242,193,78,0)');c.fillStyle=g;c.fill();c.strokeStyle='rgba(242,193,78,0.6)';c.lineWidth=1.5;c.stroke()}
  const L=R,w=1.5+ci.o*5,pu=ci.o>=1?0.6+0.4*Math.sin(G.t*20):1;
  c.strokeStyle=ci.o>=1?`rgba(255,243,192,${pu})`:ci.o>0?'#ffb347':'rgba(255,243,192,0.8)';c.lineWidth=w;c.setLineDash(ci.fo<1?[6,8]:[]);c.beginPath();c.moveTo(p.x+Math.cos(a)*22,p.y+Math.sin(a)*22);c.lineTo(p.x+Math.cos(a)*L,p.y+Math.sin(a)*L);c.stroke();c.setLineDash([]);
  if(ci.o>0){c.beginPath();c.arc(p.x,p.y,30,-Math.PI/2,-Math.PI/2+ci.o*TAU);c.strokeStyle='#ffb347';c.lineWidth=4;c.stroke()}
  c.restore()}
/* petit œil barré au-dessus du héros : tu es caché (forêt, discrétion ou invisibilité) */
function eyeOff(c,x,y){c.save();c.translate(x,y);c.fillStyle='#15131bcc';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.strokeStyle='#d8c8ff';c.lineWidth=1.8;
  c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(0,-7,8,0);c.quadraticCurveTo(0,7,-8,0);c.stroke();c.beginPath();c.arc(0,0,2.6,0,TAU);c.fillStyle='#d8c8ff';c.fill();
  c.strokeStyle='#15131b';c.lineWidth=4;c.beginPath();c.moveTo(-8,-7);c.lineTo(8,7);c.stroke();c.strokeStyle='#d8c8ff';c.lineWidth=1.8;c.beginPath();c.moveTo(-8,-7);c.lineTo(8,7);c.stroke();c.restore()}
function trailWidth(z){return z.id==='2,6'?32:z.k==='swamp'?76:44}
function marshPaths(c,z){
  if(!z.trails?.length)return;
  if(!z._marshPaths){
    const layer=document.createElement('canvas');layer.width=WW;layer.height=WH;
    paintPaths(layer.getContext('2d'),z,z.trails,trailWidth(z),'marais');z._marshPaths=layer;
  }
  c.drawImage(z._marshPaths,0,0);
}
function drawMarsh(c){const T=terrain(G.l);for(const m of T.marsh){const g=c.createRadialGradient(m.x,m.y,m.r*0.2,m.x,m.y,m.r);g.addColorStop(0,'#2a3a247a');g.addColorStop(0.8,'#33422a70');g.addColorStop(1,'#33422a00');c.fillStyle=g;c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*0.82,0,0,7);c.fill();
  const rnd=seeded(Math.round(m.x*7+m.y));for(let i=0;i<Math.round(m.r/12);i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*m.r*0.85,x=m.x+Math.cos(a)*d,y=m.y+Math.sin(a)*d*0.82;if(rnd()<0.55){c.strokeStyle='#6a7a3a';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y-11);c.moveTo(x+3,y);c.lineTo(x+4,y-9);c.stroke()}else{c.beginPath();c.ellipse(x,y,5+rnd()*5,2.5,0,0,7);c.fillStyle='#5a6a4a88';c.fill()}}
  const b=(G.t*0.7+m.x)%1;c.beginPath();c.arc(m.x+Math.sin(m.y)*m.r*0.4,m.y+Math.cos(m.x)*m.r*0.3,2+b*4,0,7);c.strokeStyle=`rgba(180,200,150,${1-b})`;c.lineWidth=1.2;c.stroke()}}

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
  const sh=G.shake||0;G.ox=G.vw/2-G.cam.x*sc+(Math.random()-0.5)*sh;G.oy=G.vh/2-G.cam.y*G.sc+(Math.random()-0.5)*sh}
function drawCone(c,e){
  const D=e.d,R=(D.vis||300)*(G.p.inForest?0.6:1)*(e.state==='search'?1.2:1),h=(D.fov||0.8)*(e.state==='search'?1.3:1);
  const k=Math.min(1,e.sus/0.55),col=e.state==='search'?'255,190,80':k>0?`255,${Math.round(220-150*k)},${Math.round(120-90*k)}`:'255,236,170';
  c.beginPath();c.moveTo(e.x,e.y);c.arc(e.x,e.y,R,e.face-h,e.face+h);c.closePath();
  const g=c.createRadialGradient(e.x,e.y,10,e.x,e.y,R);g.addColorStop(0,`rgba(${col},${0.16+0.18*k})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fill();
  c.strokeStyle=`rgba(${col},${0.22+0.3*k})`;c.lineWidth=1.5;c.setLineDash([6,6]);c.stroke();c.setLineDash([])}
function drawWorldExtras(c){
  const z=G.l,t=G.t;
  // passages : dalles claires ; porte scellée : barrière violette
  for(const pa of passages(z)){const v=pa.dir==='w'||pa.dir==='e',x=pa.dir==='w'?0:pa.dir==='e'?WW:pa.pos,y=pa.dir==='n'?0:pa.dir==='s'?WH:pa.pos;
    if(pa.gate&&!pa.open){c.save();c.globalAlpha=0.6+0.3*Math.sin(t*3);c.strokeStyle='#c99bff';c.lineWidth=6;c.beginPath();if(v){c.moveTo(x,y-GAP);c.lineTo(x,y+GAP)}else{c.moveTo(x-GAP,y);c.lineTo(x+GAP,y)}c.stroke();c.restore()}}
  // source
  if(z.fountain){const f=z.fountain;if(!BRUNE.draw(c,'architecture',12,f.x,f.y-10,111)){c.beginPath();c.ellipse(f.x,f.y+6,58,26,0,0,7);c.fillStyle='#0005';c.fill();c.beginPath();c.ellipse(f.x,f.y,52,24,0,0,7);c.fillStyle='#7d7466';c.fill();c.beginPath();c.ellipse(f.x,f.y-2,42,18,0,0,7);c.fillStyle='#2b7aa3';c.fill()}
    for(let i=0;i<5;i++){const a=t*1.5+i*1.26;c.beginPath();c.arc(f.x+Math.cos(a)*24,f.y-2+Math.sin(a)*9,2.5,0,7);c.fillStyle='#fff3c0';c.fill()}
    c.beginPath();c.arc(f.x,f.y-26-Math.sin(t*2)*4,7,0,7);c.fillStyle='#f2c14e';c.shadowColor='#f2c14e';c.shadowBlur=18;c.fill();c.shadowBlur=0}
  // coffre caché : on ne le voit que de près
  if(z.chest&&!S.opened[z.chest.id]){const ch=z.chest,d=dist(G.p,ch),vis=los(G.p,ch);
    if(vis&&d<260&&Math.sin(t*2.3)>0.92){c.beginPath();c.arc(ch.x+Math.sin(t*7)*8,ch.y-10,2.5,0,7);c.fillStyle='#fff3c0';c.fill()}
    const a=vis?Math.max(0,Math.min(1,(150-d)/60)):0;if(a>0){c.save();c.globalAlpha=a;if(!BRUNE.draw(c,'architecture',13,ch.x,ch.y-3,40)){c.fillStyle='#5a3a1a';c.fillRect(ch.x-16,ch.y-10,32,22);c.fillStyle='#7a5228';c.fillRect(ch.x-16,ch.y-16,32,8);c.fillStyle=GOLD;c.fillRect(ch.x-3,ch.y-8,6,7);c.strokeStyle='#2a1a0a';c.lineWidth=2;c.strokeRect(ch.x-16,ch.y-16,32,28)}c.restore()}}
}
function drawTotalFog(c){
  const x=G.ox+G.p.x*G.sc,y=G.oy+G.p.y*G.sc,r=64*G.sc;
  const haze=c.createRadialGradient(x,y,7,x,y,Math.max(8,r));
  haze.addColorStop(0,'rgba(114,138,145,0.35)');
  haze.addColorStop(1,'rgb(100,123,132)');
  c.fillStyle=haze;c.fillRect(0,0,G.vw,G.vh);
}
function drawSpellActors(c){
  const clone=G.illusion,portal=G.portal;
  if(clone){
    c.save();c.globalAlpha=0.68;
    ART.humanoid(c,clone.x,clone.y,19,clone.face,heroLook(G.prof,{glow:0.8,edge:'#9ee9e3'}));
    c.restore();
  }
  if(portal&&portal.until>G.t){
    c.save();c.translate(portal.x,portal.y);c.rotate(portal.angle);
    c.beginPath();c.ellipse(0,0,12,portal.r,0,0,TAU);c.fillStyle='#35265b';c.fill();
    c.strokeStyle='#c3a4ff';c.lineWidth=3;c.stroke();c.restore();
  }
}
function drawDark(){
  const off=G.darkCv||(G.darkCv=document.createElement('canvas'));if(off.width!==cv.width||off.height!==cv.height){off.width=cv.width;off.height=cv.height}
  const o=off.getContext('2d'),dpr=cv.width/G.vw;o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-over';o.fillStyle=G.l.dark?'rgba(3,2,8,0.965)':`rgba(196,212,208,${Math.min(1,G.fogT)*0.9})`;o.fillRect(0,0,off.width,off.height);
  o.globalCompositeOperation='destination-out';o.setTransform(dpr*G.sc,0,0,dpr*G.sc,dpr*G.ox,dpr*G.oy);
  const hole=(x,y,r,a=1)=>{const g=o.createRadialGradient(x,y,r*0.2,x,y,r);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(0.65,`rgba(0,0,0,${a*0.7})`);g.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=g;o.beginPath();o.arc(x,y,r,0,7);o.fill()};
  hole(G.p.x,G.p.y,lightR());
  for(const k of terrain(G.l).rocks)if(k.kind==='crystal')hole(k.x,k.y,k.r*2.2,0.45);
  for(const b of G.P)if(b.fire||b.mag||b.spell)hole(b.x,b.y,60,0.8);
  for(const f of G.fires)hole(f.x,f.y,f.kind==='forest'?Math.min(f.r*1.3,90+f.t*WALK):f.r*1.3,0.9);
  for(const g of G.TG)if(g.col==='#ff7a2a'&&g.t>g.delay*0.5)hole(g.x,g.y,50,0.7);
  cx.drawImage(off,0,0,G.vw,G.vh);
  // des yeux brillent juste au-delà de la lumière
  const R=lightR();cx.save();cx.translate(G.ox,G.oy);cx.scale(G.sc,G.sc);
  for(const e of G.E){const d=dist(e,G.p);if(!G.l.dark||d<R*0.8||d>R*2.2||e.d.ghost)continue;const a=e.face,ex=e.x+Math.cos(a)*e.r*0.5,ey=e.y+Math.sin(a)*e.r*0.5,px=-Math.sin(a)*4,py=Math.cos(a)*4;cx.fillStyle=e.state==='hunt'?'#ff5a3a':'#ffe9a0';for(const s of [1,-1]){cx.beginPath();cx.arc(ex+px*s,ey+py*s,2.2,0,7);cx.fill()}}
  cx.restore();
  if(G.l.dark&&(S.items.torch||fireMage())){const g=cx.createRadialGradient(G.ox+G.p.x*G.sc,G.oy+G.p.y*G.sc,10,G.ox+G.p.x*G.sc,G.oy+G.p.y*G.sc,R*G.sc);g.addColorStop(0,'rgba(255,170,80,0.12)');g.addColorStop(1,'rgba(255,120,40,0)');cx.fillStyle=g;cx.fillRect(0,0,G.vw,G.vh)}}
function observedEnemy(e){
  if(G.totalFog>0&&dist(e,G.p)>42)return false;
  if(e.ambush&&e.state!=='hunt'&&dist(G.p,e)>145)return false;
  if(G.mapOpen||G.over||e.hp<=0||e.alpha===0||forestMasked(e))return false;
  const x=e.x*G.sc+G.ox,y=e.y*G.sc+G.oy;
  if(!(x>=0&&y>=0&&x<G.vw&&y<G.vh))return false;
  if(!G.l.dark&&!(G.fogT>0))return true;
  return dist(e,G.p)<lightR() || terrain(G.l).rocks.some(k=>k.kind==='crystal'&&dist(e,k)<k.r*2.2)
    || G.fires.some(f=>dist(e,f)<f.r*1.3) || G.P.some(b=>(b.fire||b.mag||b.spell)&&dist(e,b)<60)
    || G.TG.some(g=>g.col==='#ff7a2a'&&g.t>g.delay*0.5&&dist(e,g)<50);
}
// Les fissures restent fixées au point d'impact pendant que le joueur se déplace.
function dessinerSeisme(c,f){
  const age=f.t/f.dur, propagation=Math.min(1,age/.32), fade=Math.min(1,(1-age)/.48);
  c.save();c.translate(f.x,f.y);c.globalAlpha=fade;c.lineJoin='round';c.lineCap='round';
  const tau=2*Math.PI;
  for(let i=0;i<11;i++){
    const angle=i*tau/11+.16*Math.sin(i*2.9),extent=f.a*(.76+.22*Math.cos(i*2.1));
    const section=extent/6;
    c.save();c.rotate(angle);
    for(let j=0;j<6;j++){
      const fraction=Math.max(0,Math.min(1,propagation*6-j));if(!fraction)continue;
      const x=section*j+6,y=j?Math.sin(i*1.8+j*2.7)*section*.23:0;
      const dy=Math.sin(i*1.8+(j+1)*2.7)*section*.23-y;
      const ex=x+section*fraction,ey=y+dy*fraction;
      c.beginPath();c.moveTo(x,y+1.6);c.lineTo(ex,ey+1.6);c.strokeStyle='#d4b48a';c.lineWidth=3.8;c.stroke();
      c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.strokeStyle='#403329';c.lineWidth=4.6-.49*j;c.stroke();
      if(j===2||j===4){
        const side=(i+j)%2?1:-1;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex+section*.27,ey+side*fraction*section*.43);c.stroke();
        const loft=Math.max(0,1-Math.abs(age-.29-j*.038)/.23)*fraction;
        if(loft>0){c.fillStyle='#ac9679';c.beginPath();c.moveTo(ex-3,ey-6*loft);c.lineTo(ex,ey-10*loft);c.lineTo(ex+4,ey-7*loft);c.lineTo(ex+1,ey-4*loft);c.closePath();c.fill();}
      }
    }
    c.restore();
  }
  c.restore();
}
// Rubans interrompus et poussière suivent la zone de dégâts pendant toute sa traversée.
function dessinerTornade(c,z){
  const tau=2*Math.PI,t=z.t,fade=Math.min(1,t/.12,(z.dur-t)/.4);
  const lean=z.vx/110*9;
  c.save();c.translate(z.x,z.y);c.globalAlpha=Math.max(0,fade);
  c.fillStyle='rgba(50,70,64,.25)';c.beginPath();c.ellipse(2,3,z.r*.7,z.r*.22,0,0,tau);c.fill();
  c.lineCap='round';
  for(let j=0;j<7;j++){
    const h=j/6,rx=z.r*(.12+.73*h),ry=3+rx*.24;
    const cx=lean*h+Math.sin(t*3+h*5)*4*h,cy=1-58*h;
    const phase=t*(7-h)+j*1.33;
    c.beginPath();c.ellipse(cx,cy,rx,ry,-.11,phase,phase+4.75);
    c.lineWidth=3+h*3;c.strokeStyle='rgba(71,107,111,.74)';c.stroke();
    c.beginPath();c.ellipse(cx,cy-2,rx,ry,-.11,phase+.12,phase+4.12);
    c.lineWidth=1.7+h*1.85;c.strokeStyle=j%2?'#e6eece':'#c8e6e0';c.stroke();
  }
  for(let j=0;j<10;j++){
    const u=(t*.48+j*.107)%1,a=t*5+j*2.4;
    const x=Math.cos(a)*z.r*(.25+.58*u),y=Math.sin(a)*z.r*.22-52*u;
    c.fillStyle=j%3?'#867656':'#a2a77b';c.beginPath();c.ellipse(x,y,2.8,1.4,a,0,tau);c.fill();
  }
  c.restore();
}
function draw(){
  const l=G.l,p=G.p;
  const c=cx;
  c.clearRect(0,0,G.vw,G.vh);
  c.save();c.translate(G.ox,G.oy);c.scale(G.sc,G.sc);
  const courDessinee=essai?.dessinerCour(c,l,G.t);
  if(!courDessinee){
    c.fillStyle=l.theme[0];c.fillRect(0,0,WW,WH);
    // Le fond de région est déjà composé dans la scène. Le premier tick doit
    // rendre la main à Godot pour qu'il puisse livrer cette texture.
    window.aldoriaHost.dessinerSol(c,l);
    drawMarsh(c);if(l.k==='swamp')marshPaths(c,l);drawTerrain(c,l);
  }
  drawFires(c);if(!courDessinee)drawWorldExtras(c);essai?.panneauRetour(c,l);drawSkillAim(c);
  for(const f of G.F)if(f.type==='seisme')dessinerSeisme(c,f);
  for(const z of G.Z)if(z.tornado)dessinerTornade(c,z);
  for(const z of G.Z)if(z.rain&&z.t<z.dur){for(let q=0;q<6;q++){const aa=Math.random()*6.28,rr2=Math.sqrt(Math.random())*z.r,lx=z.x+Math.cos(aa)*rr2,ly=z.y+Math.sin(aa)*rr2;c.strokeStyle=z.rainCol||'#d6f5ff';c.lineWidth=2;c.beginPath();c.moveTo(lx-6,ly-18);c.lineTo(lx,ly);c.stroke()}}
  for(const z of G.Z)if(z.lava){const k=z.t/z.dur,al=k>0.75?(1-k)/0.25:1,a0=z.cone.a-z.cone.half,a1=z.cone.a+z.cone.half;c.save();c.globalAlpha=al;c.beginPath();c.moveTo(z.x,z.y);c.arc(z.x,z.y,z.r,a0,a1);c.closePath();const g=c.createRadialGradient(z.x,z.y,10,z.x,z.y,z.r);g.addColorStop(0,'#ffd27acc');g.addColorStop(0.45,'#ff6a1acc');g.addColorStop(1,'#7a1a0a99');c.fillStyle=g;c.fill();c.restore()}
  for(const z of G.Z){if(z.prison){IceWake.draw(c,z,false);continue}if(z.lava||z.tornado)continue;const pend=z.t<z.delay;c.beginPath();c.arc(z.x,z.y,z.r,0,7);c.fillStyle=(z.col||elCol(z.el))+(pend?'22':'44');c.fill();c.lineWidth=2;c.strokeStyle=(z.col||elCol(z.el))+(pend?'cc':'88');c.setLineDash(pend?[8,6]:[]);c.stroke();c.setLineDash([])}
  drawTmp(c);
  for(const v of G.V)drawVillager(c,v);
  drawTele(c);
  for(const w of G.W){c.beginPath();c.arc(w.x,w.y,w.r,0,7);c.strokeStyle=w.col;c.globalAlpha=Math.max(0,1-w.r/w.max)*0.8+0.2;c.lineWidth=w.w*0.6;c.stroke();c.globalAlpha=1}
  if(has('FE5')){c.beginPath();c.arc(p.x,p.y,has('FE7')?95:75,0,7);c.fillStyle='#ff7a3a1c';c.fill()}
  if(has('AI7')){c.beginPath();c.arc(p.x,p.y,130,0,7);c.strokeStyle='#d6f5ff55';c.lineWidth=2;c.stroke()}
  let discovered=false;
  for(const e of G.E){
    if(!forestMasked(e))drawEnemy(c,e);
    if(!e.dummy&&!e.noted&&observedEnemy(e)){e.noted=true;S.seen[e.t]=true;const notes=fieldNotes(e.t);
      if(!notes.habitats.includes(G.l.n))notes.habitats.push(G.l.n);discovered=true}
  }
  if(discovered)persist();
  for(const a of G.A){if(a.dead>0)continue;drawAlly(c,a)}
  drawCharge(c);drawHero(c,p);
  for(const z of G.Z)if(z.prison)IceWake.draw(c,z,true);
  if(p.inForest||p.sneak||p.buffs.shadow||p.buffs.invis)eyeOff(c,p.x,p.y-44);
  drawSpellActors(c);
  for(const b of G.P)drawShot(c,b);
  for(const f of G.F){const k=f.t/f.dur;c.globalAlpha=Math.max(0,1-k);
    if(f.type==='skillMotion')drawSkillMotion(c,f,k);
    else if(f.type==='impact'&&f.element)elementalBurst(c,f,k);
    else if(f.type==='impact'){
      c.save();c.globalAlpha=1-k;c.strokeStyle=f.col;c.lineWidth=2.8*(1-k)+0.6;
      for(let ray=0;ray<6;ray++){
        const angle=ray*Math.PI/3+0.22,inner=f.a*(0.45+k),outer=inner+f.a*(0.55-0.32*k);
        c.beginPath();c.moveTo(f.x+Math.cos(angle)*inner,f.y+Math.sin(angle)*inner);
        c.lineTo(f.x+Math.cos(angle)*outer,f.y+Math.sin(angle)*outer);c.stroke();
      }
      c.restore();
    }else if(f.type==='txt'){c.fillStyle=f.col;c.font='700 15px Alegreya Sans';c.textAlign='center';c.fillText(String(f.a),f.x,f.y-k*24)}
    else if(f.type==='ring'){c.beginPath();c.arc(f.x,f.y,f.a*(0.6+0.4*k),0,7);c.strokeStyle=f.col;c.lineWidth=4;c.stroke()}
    else if(f.type==='arc'||f.type==='slash')combatSweep(c,f,k);
    else if(f.type==='bolt')stormBolt(c,f,k);
    else if(f.type==='spellLine'||f.type==='rootLine'){
      c.strokeStyle=f.col;c.lineWidth=f.type==='rootLine'?Math.sin(k*Math.PI)*13+2:6*(1-k)+2;
      c.beginPath();c.moveTo(f.x,f.y);
      if(f.type==='rootLine')c.quadraticCurveTo((f.x+f.x2)/2,(f.y+f.y2)/2-28,f.x2,f.y2);
      else c.lineTo(f.x2,f.y2);
      c.stroke();
    }
    else if(f.type==='boom'){c.beginPath();c.arc(f.x,f.y,f.a*(0.5+0.5*k),0,7);c.fillStyle=f.col+'66';c.fill();c.lineWidth=4;c.strokeStyle=f.col;c.stroke()}
    else if(f.type==='pt'){c.fillStyle=f.col;c.fillRect(f.x-3,f.y-3,6,6)}
    else if(f.type==='fl'){c.beginPath();c.arc(f.x,f.y,f.s*(1-k*0.6),0,7);c.fillStyle=f.col;c.fill()}
    else if(f.type==='smk'){c.globalAlpha=Math.max(0,0.45*(1-k));c.beginPath();c.arc(f.x,f.y,f.s*(0.6+k),0,7);c.fillStyle=f.col;c.fill()}
    else if(f.type==='die'){c.beginPath();c.arc(f.x,f.y,f.a*(1+k),0,7);c.fillStyle=f.col+'55';c.fill()}
    c.globalAlpha=1}
  for(const b of G.bub){const a=b.t<0.2?b.t/0.2:b.t>2.7?(3.2-b.t)/0.5:1;c.save();c.globalAlpha=a;c.font='700 14px Alegreya Sans';const w=c.measureText(b.txt).width+18,x=b.e.x,y=b.e.y-b.e.r-(b.e.d&&b.e.d.boss?64:44);c.fillStyle='#efe7d8';c.beginPath();c.roundRect(x-w/2,y-16,w,26,8);c.fill();c.beginPath();c.moveTo(x-6,y+10);c.lineTo(x,y+18);c.lineTo(x+6,y+10);c.fill();c.fillStyle='#1e1b26';c.textAlign='center';c.fillText(b.txt,x,y+2);c.restore()}
  c.restore();
  if(G.totalFog>0)drawTotalFog(c);else if(l.dark||G.fogT>0)drawDark();
  if(G.global.slowT>0||G.global.freeze>0){c.fillStyle=G.global.freeze>0?'#9fe8ff22':'#a371f71a';c.fillRect(0,0,G.vw,G.vh)}
  if(l.cold){c.fillStyle='#ffffff10';c.fillRect(0,0,G.vw,G.vh)}
  if(p.buffs.shadow||p.buffs.invis){c.fillStyle='#2a1f3a33';c.fillRect(0,0,G.vw,G.vh)}
  edgeArrows(c);
  if(G.banner&&G.banner.t<4&&!G.mapOpen){const b=G.banner,a=b.t<0.4?b.t/0.4:b.t>3.2?(4-b.t)/0.8:1;c.save();c.globalAlpha=a;c.textAlign='center';c.fillStyle='#000a';c.fillRect(G.vw/2-260,G.vh*0.2-40,520,b.tag?84:56);c.fillStyle=GOLD;c.font='700 30px Cinzel';c.fillText(b.n,G.vw/2,G.vh*0.2);if(b.tag){c.fillStyle='#efe7d8';c.font='17px Alegreya Sans';c.fillText(b.tag,G.vw/2,G.vh*0.2+30)}c.restore()}
  if(joy){c.beginPath();c.arc(joy.x-cv.getBoundingClientRect().left,joy.y-cv.getBoundingClientRect().top,50,0,7);c.strokeStyle='#ffffff55';c.lineWidth=3;c.stroke()}
  if(G.mapOpen)drawMap(c);
}
function edgeArrows(c){
  for(const e of G.E){if(e.state!=='hunt')continue;const sx=G.ox+e.x*G.sc,sy=G.oy+e.y*G.sc;if(sx>0&&sy>0&&sx<G.vw&&sy<G.vh)continue;
    const cxs=G.vw/2,cys=G.vh/2,a=Math.atan2(sy-cys,sx-cxs),m=34,kx=Math.cos(a),ky=Math.sin(a);const t=Math.min((G.vw/2-m)/Math.abs(kx||1e-6),(G.vh/2-m)/Math.abs(ky||1e-6));
    const x=cxs+kx*t,y=cys+ky*t,s=e.d.boss?16:10;c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(s,0);c.lineTo(-s,-s*0.7);c.lineTo(-s*0.5,0);c.lineTo(-s,s*0.7);c.closePath();c.fillStyle=e.d.boss?'#ff3a3a':'#ff8a3a';c.fill();c.restore()}}
/* carte du monde (M) : une carte sur parchemin, dessinée à la main ; ta position en temps réel */
function mapIcons(z){if(z._mi)return z._mi;const T=terrain(z),rnd=seeded(hashS(z.id)+41),out=[],E=z.edges||{},MT=['mountain','snowcliff','volcanic'];
  for(const dir of ['n','s','w','e']){let ks=E[dir];if(!ks)continue;if(!Array.isArray(ks))ks=[ks];const m=ks.some(k=>MT.includes(k)),wd=ks.some(k=>/woods/.test(k));
    for(let i=0;i<3;i++){const t=0.2+i*0.3+(rnd()-0.5)*0.08,d=0.1+rnd()*0.05,x=dir==='w'?d:dir==='e'?1-d:t,y=dir==='n'?d:dir==='s'?1-d:t;
      if(m)out.push({t:ks.includes('snowcliff')?'smount':'mount',x,y,s:0.7+rnd()*0.35});else if(wd)out.push({t:ks.includes('deadwoods')?'dtree':ks.includes('snowwoods')?'stree':'tree',x,y,s:0.8+rnd()*0.4})}}
  for(const f of T.forests){if(f.hide)continue;const n=Math.max(2,Math.round(f.r/38));for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*f.r*0.8;out.push({t:f.style==='snow'?'stree':f.style==='dead'?'dtree':'tree',x:(f.x+Math.cos(a)*d)/WW,y:(f.y+Math.sin(a)*d)/WH,s:0.8+rnd()*0.4})}}
  for(const h of z.houses||[])out.push({t:h.v==='hut'?'hut':'house',x:h.x/WW,y:h.y/WH,s:1});
  if(z.k==='castle')out.push({t:'castle',x:0.5,y:0.45,s:2.4});
  if(z.k==='desert'||z.k==='coast')for(let i=0;i<5;i++)out.push({t:'dune',x:0.15+rnd()*0.7,y:0.15+rnd()*0.7,s:1});
  if(z.k==='mont'||z.k==='volcano')for(let i=0;i<3;i++)out.push({t:z.cold?'smount':'mount',x:0.25+rnd()*0.5,y:0.3+rnd()*0.4,s:1+rnd()*0.4});
  if(z.camp)out.push({t:'tent',x:z.camp.x/WW,y:z.camp.y/WH,s:1.2});
  return z._mi=out}
function mapIcon(c,it,x,y,u){const s=it.s*u;
  switch(it.t){
   case 'mount':c.beginPath();c.moveTo(x-13*s,y+9*s);c.lineTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.closePath();c.fillStyle='#7a5232';c.fill();c.beginPath();c.moveTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.lineTo(x+2*s,y+9*s);c.closePath();c.fillStyle='#5a3a22';c.fill();c.strokeStyle='#3a2414';c.lineWidth=1;c.stroke();break;
   case 'smount':c.beginPath();c.moveTo(x-13*s,y+9*s);c.lineTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.closePath();c.fillStyle='#8a6a52';c.fill();c.beginPath();c.moveTo(x,y-12*s);c.lineTo(x-5*s,y-3*s);c.lineTo(x,y-5*s);c.lineTo(x+5*s,y-3*s);c.closePath();c.fillStyle='#f4f8fb';c.fill();c.strokeStyle='#3a2414';c.lineWidth=1;c.beginPath();c.moveTo(x-13*s,y+9*s);c.lineTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.stroke();break;
   case 'tree':c.fillStyle='#4a3420';c.fillRect(x-1*s,y+3*s,2*s,4*s);c.beginPath();c.moveTo(x-6*s,y+4*s);c.lineTo(x,y-9*s);c.lineTo(x+6*s,y+4*s);c.closePath();c.fillStyle='#2f7a6a';c.fill();c.strokeStyle='#1a4a3e';c.lineWidth=0.8;c.stroke();break;
   case 'stree':c.beginPath();c.moveTo(x-6*s,y+4*s);c.lineTo(x,y-9*s);c.lineTo(x+6*s,y+4*s);c.closePath();c.fillStyle='#3a6a5a';c.fill();c.beginPath();c.moveTo(x-3*s,y-2*s);c.lineTo(x,y-9*s);c.lineTo(x+3*s,y-2*s);c.closePath();c.fillStyle='#f4f8fb';c.fill();break;
   case 'dtree':c.strokeStyle='#4a3a28';c.lineWidth=1.3;c.beginPath();c.moveTo(x,y+5*s);c.lineTo(x,y-7*s);c.moveTo(x,y-1*s);c.lineTo(x-5*s,y-6*s);c.moveTo(x,y-3*s);c.lineTo(x+5*s,y-8*s);c.stroke();break;
   case 'house':c.fillStyle='#8a8478';c.fillRect(x-6*s,y-3*s,12*s,8*s);c.beginPath();c.moveTo(x-8*s,y-3*s);c.lineTo(x,y-10*s);c.lineTo(x+8*s,y-3*s);c.closePath();c.fillStyle='#5a4a40';c.fill();c.strokeStyle='#2a2018';c.lineWidth=0.8;c.strokeRect(x-6*s,y-3*s,12*s,8*s);break;
   case 'hut':c.fillStyle='#5a4630';c.fillRect(x-6*s,y-2*s,12*s,7*s);c.beginPath();c.moveTo(x-9*s,y-2*s);c.lineTo(x,y-11*s);c.lineTo(x+9*s,y-2*s);c.closePath();c.fillStyle='#6a5a2a';c.fill();c.fillStyle='#9fe8a0';c.fillRect(x+2*s,y,2*s,2*s);break;
   case 'tent':c.beginPath();c.moveTo(x-8*s,y+5*s);c.lineTo(x,y-8*s);c.lineTo(x+8*s,y+5*s);c.closePath();c.fillStyle='#a8432f';c.fill();c.strokeStyle='#3a1a10';c.lineWidth=0.8;c.stroke();break;
   case 'dune':c.strokeStyle='#a8854a';c.lineWidth=1.2;c.beginPath();c.arc(x,y+6*s,10*s,Math.PI*1.1,Math.PI*1.9);c.stroke();break;
   case 'castle':c.fillStyle='#9a9488';c.fillRect(x-9*s,y-2*s,18*s,10*s);for(const dx of[-9,-3,3]){c.fillRect(x+dx*s,y-6*s,5*s,5*s)}c.fillRect(x-12*s,y-8*s,5*s,16*s);c.fillRect(x+7*s,y-8*s,5*s,16*s);c.fillStyle='#4a2a2a';c.beginPath();c.moveTo(x-13*s,y-8*s);c.lineTo(x-9.5*s,y-14*s);c.lineTo(x-6*s,y-8*s);c.fill();c.beginPath();c.moveTo(x+6*s,y-8*s);c.lineTo(x+9.5*s,y-14*s);c.lineTo(x+13*s,y-8*s);c.fill();c.fillStyle='#2a2018';c.fillRect(x-2*s,y+2*s,4*s,6*s);c.strokeStyle='#2a2018';c.lineWidth=1;c.strokeRect(x-9*s,y-2*s,18*s,10*s);break;
  }}
function drawMap(c){
  const vw=G.vw,vh=G.vh;c.fillStyle='#07060bdd';c.fillRect(0,0,vw,vh);
  const ar=WW/WH,cw=Math.min(vw*0.9/COLS,(vh*0.8/ROWS)*ar),ch=cw/ar,ox=(vw-cw*COLS)/2,oy=(vh-ch*ROWS)/2+6,u=cw/150;
  // parchemin aux bords déchirés
  {const rnd=seeded(77),x0=ox-30,y0=oy-34,x1=ox+cw*COLS+30,y1=oy+ch*ROWS+38,pts=[];
    for(let t=0;t<=1;t+=0.02)pts.push([x0+(x1-x0)*t,y0+(rnd()-0.5)*12]);for(let t=0;t<=1;t+=0.03)pts.push([x1+(rnd()-0.5)*12,y0+(y1-y0)*t]);
    for(let t=1;t>=0;t-=0.02)pts.push([x0+(x1-x0)*t,y1+(rnd()-0.5)*12]);for(let t=1;t>=0;t-=0.03)pts.push([x0+(rnd()-0.5)*12,y0+(y1-y0)*t]);
    c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();
    const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#d8b57c');g.addColorStop(0.5,'#c9a266');g.addColorStop(1,'#b88b50');c.fillStyle=g;c.fill();
    c.save();c.clip();const vg=c.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*0.25,vw/2,vh/2,Math.max(x1-x0,y1-y0)*0.62);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#3a1f0a66');c.fillStyle=vg;c.fillRect(x0-20,y0-20,x1-x0+40,y1-y0+40);c.restore();
    c.strokeStyle='#4a3320';c.lineWidth=3;c.stroke()}
  c.textAlign='center';c.fillStyle='#2a1a0a';c.font=`700 ${Math.max(16,Math.round(cw*0.17))}px Cinzel`;c.fillText('Aldoria',vw/2,oy-8);
  G.mapCells=[];const cx={},cy={},nm={};
  for(const k in ZD){const z=ZD[k];if(z.hidden)continue;const x=ox+z.c*cw,y=oy+z.r*ch,seen=S.visited[k]||S.test;G.mapCells.push({id:k,x,y,w:cw,h:ch});
    c.save();c.beginPath();c.rect(x+1,y+1,cw-2,ch-2);c.clip();
    if(seen){const T=terrain(z),sc=cw/WW;
      c.globalAlpha=0.34;c.fillStyle=z.theme[0];c.fillRect(x,y,cw,ch);c.globalAlpha=1;
      for(const m of T.marsh){c.beginPath();c.arc(x+m.x*sc,y+m.y*sc,Math.min(m.r,500)*sc,0,7);c.fillStyle='#6a7a3a30';c.fill()}
      for(const sd of T.sand){c.beginPath();c.arc(x+sd.x*sc,y+sd.y*sc,Math.min(sd.r,700)*sc,0,7);c.fillStyle='#e8d09a40';c.fill()}
      if(z.lake){const L=z.lake;c.fillStyle='#b8341866';c.fillRect(x+L.x0*sc,y+L.y0*sc,(L.x1-L.x0)*sc,(L.y1-L.y0)*sc)}
      for(const b of z.border||[]){if(b.kind!=='sea')continue;c.fillStyle='#5a9ec0aa';const d=Math.max(5,cw*0.09);if(b.dir==='s')c.fillRect(x,y+ch-d,cw,d);else if(b.dir==='e')c.fillRect(x+cw-d,y,d,ch);else if(b.dir==='w')c.fillRect(x,y,d,ch);else c.fillRect(x,y,cw,d)}
      for(const R of T.rivers){c.beginPath();R.pts.forEach((q,i)=>i?c.lineTo(x+q.x*sc,y+q.y*sc):c.moveTo(x+q.x*sc,y+q.y*sc));c.lineJoin='round';c.strokeStyle='#3a7a9a';c.lineWidth=Math.max(2.5,R.w*sc*0.7);c.stroke();c.strokeStyle='#7fc0dc';c.lineWidth=Math.max(1,R.w*sc*0.3);c.stroke()}
      if(z.roads&&!z.fade){c.setLineDash([3,3]);c.strokeStyle='#6a4a2a';c.lineWidth=1.2;for(const R of z.roads){c.beginPath();R.forEach((q,i)=>i?c.lineTo(x+q[0]*sc,y+q[1]*sc):c.moveTo(x+q[0]*sc,y+q[1]*sc));c.stroke()}c.setLineDash([])}
      else if(z.roads){c.setLineDash([3,4]);c.strokeStyle='#6a4a2a';c.lineWidth=1.2;for(const R of z.roads){c.beginPath();R.forEach((q,i)=>i?c.lineTo(x+q[0]*sc,y+q[1]*sc):c.moveTo(x+q[0]*sc,y+q[1]*sc));c.stroke()}c.setLineDash([])}
      for(const it of mapIcons(z))mapIcon(c,it,x+it.x*cw,y+it.y*ch,u);
      if(z.dark){c.fillStyle='#0006';c.fillRect(x,y,cw,ch)}
      if(z.fountain){c.beginPath();c.arc(x+z.fountain.x*sc,y+z.fountain.y*sc,Math.max(3,cw*0.03),0,7);c.fillStyle='#4fa3c9';c.fill();c.strokeStyle='#2a1a0a';c.lineWidth=1;c.stroke()}
    }else{c.fillStyle='#7a5c3488';c.fillRect(x,y,cw,ch);c.fillStyle='#4a331e99';c.font=`700 ${Math.round(ch*0.34)}px Cinzel`;c.fillText('?',x+cw/2,y+ch*0.62)}
    c.restore();
    c.strokeStyle=k===G.zid?'#8a1a22':'#4a332033';c.lineWidth=k===G.zid?3:1;c.setLineDash(k===G.zid?[]:[2,5]);c.strokeRect(x+1,y+1,cw-2,ch-2);c.setLineDash([]);
    if(seen){const nn=z.n;cx[nn]=(cx[nn]||0)+x+cw/2;cy[nn]=(cy[nn]||0)+y+ch/2;nm[nn]=(nm[nn]||0)+1;
      const gap=(z.lvl||1)-S.lvl,lc=gap<=0?'#1f6b1a':gap<=2?'#8a5a00':'#9a1a10',fs=Math.max(9,Math.round(cw*0.08));c.font=`700 ${fs}px Alegreya Sans`;c.lineWidth=3;c.strokeStyle='#f3e6c8';c.textAlign='right';const t2=`Niv. ${z.lvl}`;c.strokeText(t2,x+cw-5,y+ch-5);c.fillStyle=lc;c.fillText(t2,x+cw-5,y+ch-5);c.textAlign='center';
      const ic=[];if(z.boss&&!S.cleared[k])ic.push(['☠','#9a1a10']);if(S.cleared[k])ic.push(['✓','#1f6b1a']);
      ic.forEach(([t,col],i)=>{c.fillStyle=col;c.font=`700 ${Math.max(12,Math.round(cw*0.11))}px Alegreya Sans`;c.textAlign='left';c.fillText(t,x+6+i*18,y+ch*0.2);c.textAlign='center'})}}
  // noms des lieux (un seul nom par lieu, même s'il couvre plusieurs zones)
  for(const nn in nm){const fs=Math.max(8,Math.round(cw*0.085));c.font=`700 ${fs}px Cinzel`;c.lineWidth=3.5;c.strokeStyle='#f3e6c8';c.lineJoin='round';const X=cx[nn]/nm[nn],Y=cy[nn]/nm[nn]+ch*0.12;
    let lines=[nn];if(c.measureText(nn).width>cw*0.92&&nn.includes(' ')){const w=nn.split(' ');let best=1,bd=1e9;for(let i=1;i<w.length;i++){const d=Math.abs(w.slice(0,i).join(' ').length-w.slice(i).join(' ').length);if(d<bd){bd=d;best=i}}lines=[w.slice(0,best).join(' '),w.slice(best).join(' ')]}
    lines.forEach((t,i)=>{const yy=Y+(i-(lines.length-1)/2)*(fs+1);c.strokeText(t,X,yy);c.fillStyle='#1a0e04';c.fillText(t,X,yy)})}
  // le héros : un écu, comme sur la carte d'origine
  {const zz=G.l.hidden?ZD[(G.l.portals&&G.l.portals[0]&&G.l.portals[0].to)||G.zid]:G.l,hx=ox+(zz.c+(G.l.hidden?0.5:G.p.x/WW))*cw,hy=oy+(zz.r+(G.l.hidden?0.5:G.p.y/WH))*ch,pu=1+0.12*Math.sin(G.t*6);
    c.save();c.translate(hx,hy);c.scale(pu,pu);c.beginPath();c.moveTo(-9,-11);c.lineTo(9,-11);c.lineTo(9,2);c.quadraticCurveTo(9,10,0,14);c.quadraticCurveTo(-9,10,-9,2);c.closePath();c.fillStyle='#14141c';c.fill();c.strokeStyle='#f3e6c8';c.lineWidth=2;c.stroke();
    c.beginPath();c.moveTo(-5,-7);c.lineTo(5,-7);c.lineTo(5,1);c.quadraticCurveTo(5,6,0,9);c.quadraticCurveTo(-5,6,-5,1);c.closePath();c.strokeStyle='#f2c14e';c.lineWidth=1.5;c.stroke();c.restore()}
  c.fillStyle='#2a1a0a';c.font=`${Math.max(12,Math.round(cw*0.09))}px Alegreya Sans`;c.textAlign='center';
  c.fillText(`${S.test?'Clic : se téléporter · M : fermer':'● M ou clic pour fermer'} · Niveau ${S.lvl} · ${S.pts} étoiles gagnées · ${Object.keys(S.visited).filter(k=>!ZD[k]?.hidden).length}/${COLS*ROWS} zones découvertes`,vw/2,oy+ch*ROWS+26)}

/* =====================================================================
   ENNEMIS : dessin
   ===================================================================== */
const LOOK={
 orc_arc:{col:'#718b50',head:'helm',main:'bow'},orc_lame:{col:'#627f44',head:'helm',main:'sword'},orc_garde:{col:'#536b3d',head:'helm',main:'axe'},orc_chaman:{col:'#526f44',head:'hood',main:'staff',cry:'#9de89c'},
 eteint:{col:'#4e4a5a',head:'helm',main:'sword',rust:1,plume:'#7fd0ff'},
 lancier:{col:'#5a554c',head:'helm',main:'spear'},
 archere:{col:'#3e5050',head:'hood',main:'bow',eyes:'#bff4ff'},
 loup:{beast:'wolf',col:'#5a5560'},chauve:{beast:'bird',col:'#4a3a5a'},griffon:{beast:'griffon'},
 brute:{beast:'troll',col:'#6f7a66'},golem:{beast:'troll',col:'#6fb8c8'},
 sorcier:{col:'#7a2a1a',head:'hood',main:'staff',cry:'#ff7a2a',eyes:'#ffb347'},
 ombre:{col:'#2a1f3a',head:'hood',main:'dagger',off:'dagger',eyes:'#c9a2ff'},
 pillard:{col:'#6a4a2a',head:'hood',main:'club',off:'dagger',eyes:'#ffb347'},
 pillard_arc:{col:'#5a4a30',head:'hood',main:'bow',eyes:'#ffb347'},
 brak:{col:'#7a3a1a',head:'helm',main:'greatsword',plume:'#c8862a',armor:1},
 vesna:{col:'#5a8aaa',head:'hair',hair:'#e8f4ff',main:'staff',cry:'#bff4ff',crown:1,crownCol:'#bff4ff',cape:'#2a4a6a'},
 morwen:{col:'#34504a',head:'hair',hair:'#c8d8d4',main:'staff',cry:'#9fe8e0',crown:1,cape:'#1e2a28'},
 clone:{col:'#34504a',head:'hair',hair:'#c8d8d4',main:'staff',cry:'#9fe8e0',crown:1,cape:'#1e2a28'},
 varek:{col:'#8a1a22',head:'helm',main:'sword',off:'dagger',plume:'#e5534b',crown:1},
 ignar:{col:'#4a3020',head:'helm',main:'hammer',armor:1,crown:1,plume:'#ff7a2a'},
 orvain:{col:'#3a2a30',head:'cape',hair:'#2a2024',main:'greatsword',crown:1,crownCol:'#8a8a8a',cape:'#1a1216'}
};
Object.assign(LOOK,{
 ours:{beast:'bear',col:'#6b4a30'},chien:{beast:'dog',col:'#8a5a36'},crapaud:{beast:'boar',col:'#5a7a3a'},ver:{beast:'troll',col:'#8a6a58'},noye:{col:'#4a6a62',head:'hood',main:'club',eyes:'#9fe8d0'},
 libellule:{beast:'bird',col:'#3a8a8a'},anguille:{col:'#4a6a8a',head:'hood',main:'bow',eyes:'#bff4ff'},sanglier:{beast:'boar',col:'#6a4a3a'},
 scorpion:{beast:'dog',col:'#7a4a22'},momie:{col:'#c8b88a',head:'hood',main:'club'},guerrier:{col:'#a8793a',head:'helm',main:'sword',plume:'#e5534b'},
 esprit:{col:'#c9a86a',head:'hood',main:'dagger',off:'dagger',eyes:'#fff3c0'},
 pirate:{col:'#3a5a7a',head:'hood',main:'sword',off:'dagger',eyes:'#ffb347'},pirate_arc:{col:'#3a4a6a',head:'hood',main:'bow',eyes:'#ffb347'},
 capitaine:{col:'#2a3a5a',head:'helm',main:'greatsword',plume:'#e5534b',armor:1},
 loup_neige:{beast:'wolf',col:'#dfe8ee'},yeti:{beast:'troll',col:'#e8eef2'},
 garde:{col:'#7a2a3a',head:'helm',main:'sword',plume:'#e5534b',armor:1},garde_lance:{col:'#7a2a3a',head:'helm',main:'spear',plume:'#e5534b'},garde_arc:{col:'#6a2a3a',head:'hood',main:'bow',eyes:'#ffb347'},
 sorciere:{col:'#3a5a3a',head:'hair',hair:'#c8d8c0',main:'staff',cry:'#9fe8a0',cape:'#1e2a1e'},
 titan:{beast:'troll',col:'#7a7a86'},maitre:{col:'#6a1a28',head:'helm',main:'greatsword',off:'dagger',plume:'#ffd27a',armor:1,crown:1},
 roi:{col:'#6a2a3a',head:'cape',hair:'#2a2024',main:'sword',crown:1,crownCol:'#f2c14e',cape:'#3a1218'},
 katniss:{col:'#6a5a4a',head:'hood',main:'bow',eyes:'#bff4ff'},abime:{beast:'troll',col:'#2a1030'}
});
LOOK.bastion={col:'#38515a',head:'helm',armor:1,cape:'#563d36',main:'hammer',plume:'#c89953'};
function lookOf(t){return LOOK[t]||{col:ET[t].col,head:'helm',main:'sword'}}
function paintedCostume(t,swing=0,actor=null,clock=0){
  const source=BRUNE.creatures[t];
  if(!source||!BRUNE.sheets.has(source[0]))return null;
  return (ctx,radius)=>BRUNE.costume(ctx,t,radius,swing,actor,clock);
}
function enemyIcon(c,t,x,y,r){const L=lookOf(t);if(BRUNE.animal(t)&&BRUNE.beast(c,t,x,y,r,0))return;if(L.beast)ART.beast(c,L.beast,x,y,r,-Math.PI/2,{col:L.col});else ART.humanoid(c,x,y,r,0,{...L,paintBody:paintedCostume(t),glow:.5,edge:'#000'})}
// Isoler le flash et son halo sur la surface couverte par la cible.
// Sur le canevas du monde, les filtres cumulés peuvent bloquer une image entière.
let impactInk;
function impactSurface(world,x,y,r){
  if(!impactInk)impactInk=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  if(!impactInk)return null;
  const ink=impactInk,m=world.getTransform();
  // Cinq rayons couvrent les armes en extension. Les 16 pixels bordent le flou.
  const reach=Math.ceil(Math.max(52,5*r)*m.a)+16;
  const side=2*reach,left=Math.floor(m.a*x+m.e)-reach,top=Math.floor(m.d*y+m.f)-reach;
  if(ink.canvas.width<side||ink.canvas.height<side){
    ink.canvas.width=side;
    ink.canvas.height=side;
  }
  ink.resetTransform();ink.clearRect(0,0,side,side);
  ink.setTransform(m.a,m.b,m.c,m.d,m.e-left,m.f-top);
  ink.globalAlpha=world.globalAlpha;ink.lineWidth=world.lineWidth;
  ink.lineCap=world.lineCap;ink.lineJoin=world.lineJoin;
  ink.imageSmoothingEnabled=world.imageSmoothingEnabled;
  return {ink,left,top,side};
}
let haloInk;
function blitImpact(world,layer,color,blur,filter='none'){
  const {ink,side,left,top}=layer;
  let sprite=ink.canvas;
  if(color){
    // Calculer le halo une fois sur la silhouette entière, armes et bouclier compris.
    if(!haloInk)haloInk=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    if(haloInk){
      const halo=haloInk;
      if(halo.canvas.width<side||halo.canvas.height<side){halo.canvas.width=side;halo.canvas.height=side}
      halo.clearRect(0,0,side,side);
      halo.save();halo.shadowColor=color;halo.shadowBlur=blur;halo.filter=filter;
      halo.drawImage(sprite,0,0,side,side,0,0,side,side);
      halo.restore();sprite=halo.canvas;
    }
  }
  world.save();world.resetTransform();world.globalAlpha=1;
  if(color&&!haloInk){world.shadowColor=color;world.shadowBlur=blur;world.filter=filter}
  world.drawImage(sprite,0,0,side,side,left,top,side,side);
  world.restore();
}
function drawEnemy(c,e){
  const d=e.d,r=e.r,a=e.act;let x=e.x,y=e.y,f=e.face||0;
  let alpha=e.alpha??1;if(d.ghost&&!(a&&(a.ph==='go'||a.m==='slash'||a.m==='combo')))alpha=Math.min(alpha,e.state==='hunt'?0.45:0.3);
  c.save();c.globalAlpha=alpha;
  if(monsterLab&&workshop.config.debug&&e.profile){
    c.save();c.font='12px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='#171521';c.lineWidth=3;
    const label=e.profile.name+' · '+(e.tacticalReason||e.state);
    c.strokeText(label,x,y-r-38);c.fillText(label,x,y-r-38);
    if(e.detour?.path.length){
      c.beginPath();c.moveTo(x,y);
      for(const point of e.detour.path)c.lineTo(point.x,point.y);
      c.strokeStyle='#8bd8cf';c.lineWidth=1.5;c.stroke();
    }
    c.restore();
  }
  if(e.leader){
    c.save();c.translate(x,y-r-39);c.lineWidth=1.6;c.strokeStyle='#f5d894';c.fillStyle=factions[e.t]==='équipage'?'#924a38':factions[e.t]==='couronne'?'#354d88':'#386b54';
    c.beginPath();c.moveTo(-8,-4);c.lineTo(8,-4);c.lineTo(8,7);c.lineTo(0,12);c.lineTo(-8,7);c.closePath();c.fill();c.stroke();
    c.fillStyle='#ffe1a2';c.beginPath();c.moveTo(0,-2);c.lineTo(3,2);c.lineTo(0,6);c.lineTo(-3,2);c.closePath();c.fill();c.restore();
  }else if(e.sleeping){c.textAlign='center';c.fillStyle='#dbe8ec';c.font='12px sans-serif';c.fillText('Zzz',x,y-r-23)}
  if(e.dummy){c.textAlign='center';c.fillStyle=GOLD;c.font='bold 13px sans-serif';c.fillText('Mannequin · '+Math.round((e.dummyTotal||0)/Math.max(1,G.t-(e.firstStrike??G.t)))+' DPS',x,y-r-24)}
  const tell=a&&a.ph==='tell',k=tell?Math.min(1,a.t/a.T):0;
  const preview=tell&&MonsterAI.attacks[a.m];
  if(preview){
    const reach=(preview.reach||preview.rng[1])*(e.attackRules?.[a.m]?.reach??1);
    c.save();c.translate(a.origin?.x??x,a.origin?.y??y);c.rotate(a.ang);
    c.strokeStyle=preview.shape==='arrow'?'#f6d18a':'#e9a47f';
    c.globalAlpha*=.35+.55*k;c.lineWidth=2;c.beginPath();c.moveTo(0,0);
    if(preview.shape==='cone'){
      c.arc(0,0,reach,-preview.half,preview.half);c.closePath();
    }else if(preview.shape==='line'){
      c.beginPath();c.roundRect(-preview.width/2,-preview.width/2,reach+preview.width,preview.width,preview.width/2);
    }else c.lineTo(reach,0);
    c.stroke();c.restore();
  }
  if(tell&&(a.m==='heavy'||a.m==='charge'||a.m==='lunge'||a.m==='leap'||a.m==='dive'||a.m==='dashchain'||a.m==='slam')){x-=Math.cos(f)*7*k+(Math.random()-0.5)*2.5*k;y-=Math.sin(f)*7*k+(Math.random()-0.5)*2.5*k}
  if(a&&a.ph==='go'&&a.vx){c.strokeStyle=d.col+'66';c.lineWidth=r*1.3;c.lineCap='round';c.beginPath();c.moveTo(x-a.vx*0.05,y-a.vy*0.05);c.lineTo(x,y);c.stroke()}
  if(a&&a.m==='charge'&&a.ph==='go')for(let q=0;q<2;q++)G.F.push({type:'smk',x:x-Math.cos(f)*r,y:y-Math.sin(f)*r,vx:(Math.random()-0.5)*40,vy:(Math.random()-0.5)*40,col:'#b9b0a0',s:5,t:0,dur:0.4});
  if(e.recoil){
    const motion=e.recoil,trail=r*1.6*(1-motion.time/motion.duration);
    c.save();c.strokeStyle='#d9c9a682';c.lineWidth=2;
    c.translate(x,y);c.rotate(motion.angle);
    for(const side of [-1,1]){c.beginPath();c.moveTo(-r*0.6,side*r*0.55);c.lineTo(-r-trail,side*r*0.7);c.stroke()}
    c.restore();
  }
  if(!d.noShadow)shadow(c,x,y,r);
  const airborne=e.grab||(e.recoil?.launch&&e.recoil);
  if(airborne)y-=Math.sin(Math.PI*airborne.time/(airborne.dur||airborne.duration))*(e.grab?55:30);
  if(d.boss){c.beginPath();c.arc(x,y,r+10+Math.sin(G.t*4)*3,0,7);c.strokeStyle=(e.rage?'#ff3a3a':d.col)+'88';c.lineWidth=4;c.stroke()}
  if(e.guard){c.beginPath();c.arc(x,y,r+9,f-0.9,f+0.9);c.strokeStyle='#e8f2ffcc';c.lineWidth=4;c.stroke()}
  if(a&&a.m==='beam'&&a.ph==='go'){for(const b of e.rage?[a.ba,a.ba+Math.PI]:[a.ba]){c.save();c.strokeStyle='#fff3c0';c.globalAlpha=alpha*0.85;c.lineWidth=22;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(b)*720,y+Math.sin(b)*720);c.stroke();c.strokeStyle='#ffffff';c.lineWidth=7;c.stroke();c.restore()}}
  if(tell&&(a.m==='beam'||a.m==='starfall'||a.m==='summon'||a.m==='clones'||a.m==='mist')){for(let q=0;q<5;q++){const aa=G.t*7+q*1.256;c.beginPath();c.arc(x+Math.cos(aa)*(r+14),y-r*0.5+Math.sin(aa)*r*0.5,4,0,7);c.fillStyle=e.t==='morwen'?'#9fe8e0':'#fff3c0';c.fill()}}
  if(tell&&(a.m==='curve'||a.m==='mine'||a.m==='fan')&&d.mag){c.beginPath();c.arc(x+Math.cos(f)*(r+8),y+Math.sin(f)*(r+8),3+6*k,0,7);c.fillStyle=e.t==='sorcier'?'#ffb347':'#c59bff';c.fill()}
  let sw=0;
  if(e.rt>0)sw=-0.55;
  if(tell){if(a.m==='heavy'||a.m==='slam')sw=-0.75*k;else if(a.m==='slash'||a.m==='combo'||a.m==='rake'||a.m==='bite')sw=-0.45*k;else if(a.m==='thrust'||a.m==='doubleThrust'||a.m==='lunge'||a.m==='leap')sw=-0.4*k;else if(a.m==='sweep')sw=-0.6*k}
  else if(a&&a.ph==='go')sw=1;else if(a&&a.ph==='rec'&&a.t<0.15)sw=1-a.t/0.15;
  const skin=e.profile?.skin||e.t;
  const L={...lookOf(skin)};if(e.freeze>0)L.col='#bfefff';
  const impact=e.impact&&G.t-e.impact.time<.13;
  if(impact)L.col='#ff373a';
  if(e.weaponMode==='melee'&&!L.beast)L.main='dagger';
  else if(e.weaponMode==='ranged'&&!L.beast)L.main='bow';
  const pull=L.main==='bow'&&tell?k:0;
  const glow=tell?1:0.35+0.2*Math.sin(G.t*4+x),walk=(e.x+e.y)*0.09;
  const world=c,layer=impact?impactSurface(world,x,y,r):null;
  if(layer)c=layer.ink;
  c.save();
  // Une seule passe pour la silhouette opaque. Le gel et les fantômes ont
  // une teinte ou une transparence propre à certaines pièces.
  const grouped=layer&&(e.bulwark||(!(e.freeze>0)&&alpha===1));
  const filter=e.freeze>0?'saturate(.4) brightness(1.3)':impact&&G.t-e.impact.time<.10?'brightness(1.4) saturate(1.3)':'none';
  if(!grouped){
    if(impact){c.shadowColor=e.impact.col;c.shadowBlur=8}
    if(filter!=='none')c.filter=filter;
  }
  const illustrated=BRUNE.animal(skin)&&BRUNE.beast(c,skin,x,y,r,f,sw,e,G.t);
  if(!illustrated&&L.beast)ART.beast(c,L.beast,x,y,L.beast==='bird'||L.beast==='griffon'?r*0.85:r,f,{walk,col:L.col,swing:sw,open:tell||a&&a.ph==='go'});
  else if(!illustrated&&!essai?.dessinerGarde(c,e,x,y,f,sw,G.t))ART.humanoid(c,x,y,r,f,{...L,main:skin==='bastion'&&e.bulwark?null:L.main,paintBody:paintedCostume(skin,sw,e,G.t),swing:sw,pull,glow,walk,flut:Math.sin(G.t*7+x)*2,lw:d.boss?2.6:1.4,edge:d.boss?'#000':'#0b0a0dcc'});
  if(e.bulwark){
    const open=tell&&a.shieldCounter;
    const broken=e.stun>0||e.freeze>0||e.exposedUntil>G.t;
    ART.bulwarkGear(c,x,y,r,f,open?k:0,open||broken,a?.shieldCounter&&a.ph==='rec'?a.t:null);
  }
  c.restore();
  if(layer){
    c=world;
    blitImpact(c,layer,grouped?e.impact.col:null,8,filter);
  }
  if(tell&&a.t<0.12&&!d.ghost){c.beginPath();c.arc(x+Math.cos(f)*r*0.6,y+Math.sin(f)*r*0.6-2,3,0,7);c.fillStyle='#ffffff';c.fill()}
  if(e.shield>0){c.beginPath();c.arc(x,y,r+7,0,7);c.strokeStyle=GOLD;c.lineWidth=3;c.stroke()}
  if(e.dot.some(q=>q.el==='poison')){c.beginPath();c.arc(x,y,r+3,0,7);c.strokeStyle='#7bd66b88';c.lineWidth=2;c.stroke()}
  c.globalAlpha=1;
  if(e.hp<e.hpMax||d.boss)hpBar(c,x,y-r-(d.boss?26:13),d.boss?96:Math.max(30,r*2),e.hp/e.hpMax,'#e5534b',(e.trailHp??0)/e.hpMax-Math.max(0,G.t-(e.trailTime??G.t)-0.3));
  c.strokeStyle='#302b26';c.lineJoin='round';c.lineWidth=2.6;
  if(d.boss&&e.state==='hunt'){c.fillStyle='#efe7d8';c.font='700 13px Alegreya Sans';c.textAlign='center';c.strokeText(d.n,x,y-r-32);c.fillText(d.n,x,y-r-32)}
  if(e.state==='sus'||e.state==='search'){c.fillStyle=e.state==='search'?'#ffbe50':'#ffe9a0';c.font='700 18px Cinzel';c.textAlign='center';c.strokeText('?',x,y-r-16);c.fillText('?',x,y-r-16)}
  if(e.stun>0||e.root>0||e.freeze>0){c.fillStyle='#ffe066';c.font='700 12px Alegreya Sans';c.textAlign='center';const etat=e.freeze>0?'gelé':e.root>0?'immobile':'sonné';c.strokeText(etat,x,y-r-17);c.fillText(etat,x,y-r-17)}
  c.restore()}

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
  $('#repTxt').textContent=`Réputation ${Math.round(S.rep)}`+(S.test?' · MODE TEST':'')+(G.god?' · invincible':'');
  G.slots.forEach((id,i)=>{if(!id)return;const slot=$('#cd'+i).parentElement;if(slot){const was=slot.dataset.cooling==='1';slot.dataset.cooling=G.cds[i]>0?'1':'0';if(was&&!G.cds[i])slot.dataset.readyUntil=G.t+0.6;slot.classList.toggle('ready-flash',Number(slot.dataset.readyUntil)>G.t)}const a=abil(id),max=a.cd*(1-s.cdr/100),cd=G.cds[i];$('#cd'+i).style.setProperty('--angle',Math.min(1,cd/Math.max(0.001,max))*360+'deg');$('#cdt'+i).textContent=cd>0?Math.ceil(cd):''});
  const m=$('#msg');m.hidden=G.msgT<=0;if(G.msgT>0)m.textContent=G.msg;
  const it=interactables()[0],h=$('#hint');h.hidden=!it||G.mapOpen;if(it)h.innerHTML=`<kbd>F</kbd>${it.label}`}

/* accès pour les tests */
window.__aldoria={get G(){return G},S,ET,ZD,MV,has,heroStats,cast,elMult,heroProfile,inMarsh,update:dt=>update(dt),startWorld,newGame,enterZone,keys,passage,terrain,zoneFoes};


const COMP={Y1:{n:'Loup',hp:80,dmg:6,spd:170,r:12,col:'#9aa0aa'},YO1:{n:'Ours',hp:260,dmg:9,spd:120,r:18,col:'#8a5a3a',taunt:1},YO2:{n:'Sanglier',hp:160,dmg:10,spd:150,r:15,col:'#6b4a35'},YO4:{n:'Troll',hp:400,dmg:14,spd:100,r:20,col:'#5f7a5a',regen:0.02},YB1:{n:'Oiseau tonnerre',hp:120,dmg:7,spd:200,r:13,col:'#ffe066',rng:260,mag:1,fly:1},YB2:{n:'Griffon',hp:180,dmg:11,spd:210,r:16,col:'#d8b26a',fly:1},YB3:{n:'Wyverne',hp:220,dmg:8,spd:170,r:18,col:'#7bd66b',rng:240,fly:1},YD:{n:'Dragon',hp:600,dmg:22,spd:170,r:26,col:'#e5534b',rng:300,mag:1,fly:1,boom:70},YH:{n:'Hræsvelg',hp:500,dmg:14,spd:190,r:26,col:'#cfe8ff',rng:280,mag:1,fly:1,boom:90}};
function makeAllies(){for(const id of Object.keys(COMP))if(has(id)){const c={...COMP[id]};if(id==='Y1'){if(has('Y9'))c.dmg*=1.25;if(has('YF')){c.n='Fenrir';c.hp=700;c.dmg=26;c.r=24;c.col='#c8ccd6'}}if(has('Y3'))c.hp*=1.3;if(has('Y7'))c.hp*=1.15;G.A.push({id,c,x:G.p.x+(Math.random()-0.5)*60,y:G.p.y+(Math.random()-0.5)*60,hp:c.hp,hpMax:c.hp,atkT:0,dead:0})}}
function buildHud(){
  const sk=G.slots.map((id,i)=>`<button class="sk" title="${id?B[id].d:'Emplacement libre'}" style="--skill-rim:${id?COL[B[id].c]:'#738189'}" data-sk="${i}" ${id?'':'disabled'}><kbd>${i+1}</kbd><span>${id?B[id].name:'Vide'}</span><span class="cd" id="cd${i}"></span><span class="cdt" id="cdt${i}"></span></button>`).join('');
  const pt='';
  $('#hudSk').innerHTML=sk+pt;
}
$('#hudSk').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-sk]'),p=e.target.closest('[data-pot]');if(e.pointerType!=='mouse')touchMode=true;if(b&&e.button===0){beginAim(+b.dataset.sk,e.pointerId);if(G?.skillAim?.owner===e.pointerId){e.currentTarget.setPointerCapture(e.pointerId);updateAimPointer(e)}}if(p)usePotion(+p.dataset.pot);e.preventDefault()});
function resize(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1)*graphics.scale;cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);cx.setTransform(dpr,0,0,dpr,0,0);if(G&&r.width>0&&r.height>0){G.vw=r.width;G.vh=r.height;camera(true)}}
const gro=new ResizeObserver(()=>G&&resize());gro.observe(cv);
goHome();
// Godot cadence la simulation. La carte et les menus conservent leurs commandes V1.
window.aldoriaHost.advance = function(dt) {
  if(G && !G.paused && !G.over && window.aldoriaHost.clockActive) loop(last + 1000 * dt * (monsterLab&&workshop.config.slow?0.25:1));
  else if(meterStart)resetFrameMeter();
  const active = !!G && $('#scr-game').classList.contains('on');
  if(!active) return {active:false};
  const p=G.p, look=heroLook(G.prof), bow=look.main==='bow';
  return {active:true, zone:G.zid, x:G.ox, y:G.oy, zoom:G.sc, w:G.vw, h:G.vh,
    px:p.x, py:p.y, face:p.face, bow, lowPresentation:graphics.fps===30, swing:p.swingT>0?1-p.swingT/.18:0, heavy:look.main==='greatsword'||look.main==='hammer', aiming:!!G.chg, pull:G.chg?(chargeInfo()?.fo||0):0,
    roll:p.roll?Math.min(1,p.roll.t/0.22):0, paused:G.paused||G.over||!!G.dlg};
};
window.addEventListener('blur',()=>{keys.clear();if(G){G.mdown=false;G.skillAim=null}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetFrameMeter();if(G)saveNow()}});
window.addEventListener('pagehide',()=>{if(G)saveNow()});
if(workshop)openWorkshop();
else if(window.aldoriaHost.moderator) $('#hTest').click();
}

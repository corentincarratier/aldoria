// Costumes et poses, portraits Godot et dessins vectoriels de secours.
const oswinPortrait={col:'#6a5a7a',hair:'#d8d0c8'};
function portrait(cv2,who){const c=cv2.getContext('2d');c.clearRect(0,0,72,72);c.save();c.translate(36,40);c.scale(1.6,1.6);
  if(who==='hero')heroIcon(c,0,0,14);else if(who&&ET[who])enemyIcon(c,who,0,0,14);else if(who&&who.col&&!dessinerApparence(c,who,0,0))ART.humanoid(c,0,0,who.small?11:14,0,{paintBody:paintedCostume(BRUNE.villager(who),0,who),col:who.col,head:'hair',hair:who.hair,glow:0});c.restore()}
function drawVillager(c,v){if(v.hp<=0)return;shadow(c,v.x,v.y,v.r);
  if(!dessinerApparence(c,v,v.x,v.y))ART.humanoid(c,v.x,v.y,v.r,v.face,{paintBody:paintedCostume(BRUNE.villager(v),0,v,G.t),col:v.col??'#655444',head:'hair',hair:v.hair??'#524334',walk:v.walk||0,glow:0,lw:1.2,main:v.smith?'hammer':undefined});
  if(v.smith){c.fillStyle=GOLD;c.font='700 16px Alegreya Sans';c.textAlign='center';c.fillText('⚒',v.x,v.y-v.r-12)}
  if(v.hp<v.hpMax)hpBar(c,v.x,v.y-v.r-12,30,v.hp/v.hpMax,'#7bd66b');
  const near=dist(v,G.p)<160;if(near||v.scared){c.fillStyle=v.scared?'#ffd27a':'#efe7d8';c.font='700 12px Alegreya Sans';c.textAlign='center';c.fillText(v.scared?v.n+' !':v.n,v.x,v.y+v.r+16)}
  if(v.elder&&G.l.raid&&S.raid.st==='todo'){c.fillStyle=GOLD;c.font='700 20px Cinzel';c.textAlign='center';c.fillText('!',v.x,v.y-v.r-14-Math.abs(Math.sin(G.t*3))*5)}}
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
const mageProjectileColors={...ELC,FE:'#ff8a2a',MA:'#ff8a2a'};
function mageLook(){const {k,el}=mageElement();return {k,el,col:k?ELC[k]:'#8fa6ff',pcol:k?mageProjectileColors[k]:'#9db8ff'}}
function classLook(c){
  if(c==='C'){const p=[...S.owned].filter(i=>/^P/.test(i)).length,w=[...S.owned].filter(i=>/^W/.test(i)).length;return p>w?{shape:'hex',col:'#e8d48a',name:'Paladin'}:{shape:'sq',col:'#e5534b',name:w?'Guerrier':'Combattant'}}
  if(c==='M')return{shape:'star',col:mageLook().col,name:'Mage'};
  if(c==='R')return{shape:'tri',col:'#ec8f3a',name:'Archer'};
  if(c==='V')return{shape:'dia',col:'#a371f7',name:[...S.owned].some(i=>/^Y/.test(i))?'Dresseur':'Voleur'};
  return{shape:'leaf',col:'#57b36a',name:'Druide'};
}
function heroProfile(){
  const cnt={C:0,M:0,R:0,V:0,D:0};for(const id of S.owned){const n=B[id];if(n&&cnt[n.c]!==undefined)cnt[n.c]++}
  const order=Object.keys(cnt).filter(k=>cnt[k]>0).sort((a,b)=>cnt[b]-cnt[a]);
  const me=mageLook();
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
function heroLook(pf,extra={}){const gr=heroGear(pf),skins=AldoriaVisual.profile.weaponSkins;return Object.assign({col:pf.col==='#f3ead9'?'#3d5a9a':pf.col,head:'cape',hair:'#5a3a22',cape:'#8e2a3a',crown:0,main:skins[gr.main]||gr.main,off:skins[gr.off]||gr.off,back:skins[gr.back]||gr.back,cry:pf.pcol,cry2:gr.cry2,shieldCol:'#2d4a8a'},extra)}
function heroPortrait(c,x,y,r,f,g){
  const h=window.aldoriaHost,side=96*r/19;
  if(!h.archerReady){ART.humanoid(c,x,y,r,f,g);return}
  if(g.main==='bow'){c.save();c.translate(x,y);c.rotate(f);c.drawImage(h.archer,-side/2,-side/2,side,side);c.restore();return}
  ART.humanoid(c,x,y,r,f,{...g,paintBody:ink=>ink.drawImage(h.archer,-side/2,-side/2,side,side)});
}
function heroIcon(c,x,y,r){heroPortrait(c,x,y,r,-Math.PI/2,heroLook(heroProfile(),{glow:.5}))}
function drawHero(c,p){if(settings.dialogues&&drawDialogueCarmine(c,p,weaponClass())){
  if(settings.alchemy&&S.alchemy?.armor)drawForgedArmor(c,p.x,p.y,p.face,1,S.alchemy.armor.type);
  return;
}ART.t=G.t;
  const t=G.t,f=p.face,x=p.x,y=p.y,pf=G.prof;
  c.beginPath();c.arc(p.x,p.y,30+Math.sin(t*4)*2,0,7);c.strokeStyle='#f2c14e99';c.lineWidth=3;c.stroke();
  c.save();c.globalAlpha=(p.buffs.shadow||p.buffs.invis)?0.4:p.sneak?0.7:1;
  shadow(c,x,y,19);
  const g={...heroLook(pf)};
  const impact=p.impact && t-p.impact.time<.13;
  const world=c,layer=impact?impactSurface(c,x,y,19):null;
  if(impact)g.col=p.impact.col;
  if(layer){c=layer.ink;c.save()}
  const sw=swingPhase(p);
  const per=1/(1.3*(1+G.st.atk/100));const pull=g.main==='bow'?Math.max(0,Math.min(1,1-p.atkT/per)):0;
  if(g.main==='bow' && window.aldoriaHost.archerReady){c.save();c.translate(x,y);c.rotate(f);c.drawImage(window.aldoriaHost.archer,-48,-48,96,96);c.restore()}else ART.humanoid(c,x,y,19,f,{...g,paintBody:window.aldoriaHost.archerReady?(ink)=>ink.drawImage(window.aldoriaHost.archer,-48,-48,96,96):null,swing:sw,pull,walk:(p.x+p.y)*0.09,flut:Math.sin(t*8)*3,glow:p.chan?1:0.5+0.3*Math.sin(t*5),edge:p.inv>0||p.buffs.inv?GOLD:'#2b2433',lw:2.4});
  if(layer){c.restore();c=world;blitImpact(c,layer,p.impact.col,9)}
  c.restore();
  if(p.chan){const k=1-p.chan.t/p.chan.dur,col=elCol(p.chan.el);c.beginPath();c.arc(x,y,36,-Math.PI/2,-Math.PI/2+k*Math.PI*2);c.strokeStyle=col;c.lineWidth=5;c.lineCap='round';c.stroke();c.beginPath();c.arc(x,y,36,0,7);c.strokeStyle=col+'33';c.lineWidth=5;c.stroke();for(let q=0;q<6;q++){const aa=G.t*3+q*1.047,rr=44-k*20;c.beginPath();c.arc(x+Math.cos(aa)*rr,y+Math.sin(aa)*rr,2.5,0,7);c.fillStyle=col;c.fill()}const ap=p.chan.ap;c.setLineDash([6,8]);c.beginPath();c.moveTo(x,y);c.lineTo(ap.x,ap.y);c.strokeStyle=col+'66';c.lineWidth=2;c.stroke();c.setLineDash([])}

}
function drawAlly(c,a){if(a.narrative){drawVillager(c,a);return}const r=a.c.r,x=a.x,y=a.y,f=a.face||0;shadow(c,x,y,r);
  const k=ALLYLOOK[a.id]||'wolf';
  c.beginPath();c.arc(x,y,r+5,0,7);c.strokeStyle='#57b36a66';c.lineWidth=2;c.stroke();
  const skin=a.id==='Y1'&&a.c.n==='Fenrir'?'loup_neige':BRUNE.allies[a.id];
  if(!BRUNE.beast(c,skin,x,y,r,f,0,a,G.t))ART.beast(c,k,x,y,k==='bird'||k==='eagle'||k==='griffon'||k==='wyvern'||k==='dragon'?r*0.85:r,f,{walk:(x+y)*0.1,col:a.id==='Y1'&&a.c.n==='Fenrir'?'#d8dce6':undefined,spark:k==='bird'});
  hpBar(c,x,y-r-12,r*2,a.hp/a.hpMax,'#57b36a')}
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
function lookOf(t){return LOOK[t]||{col:enemyColors[t],head:'helm',main:'sword'}}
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
  if(e.hp>0&&e.alchemyMorph>G.t){
    shadow(c,e.x,e.y,8);
    ART.beast(c,'dog',e.x,e.y,8,e.face,{col:'#d0b58b'});
    return;
  }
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
  const preview=tell&&MonsterAI.attackGeometry(e,a);
  if(preview){
    c.save();c.translate(preview.x,preview.y);c.rotate(preview.a);
    c.strokeStyle=preview.k==='arrow'?'#f6d18a':'#e9a47f';
    c.globalAlpha*=.35+.55*k;c.lineWidth=2;c.beginPath();c.moveTo(0,0);
    if(preview.k==='cone'){
      c.arc(0,0,preview.r,-preview.half,preview.half);c.closePath();
    }else if(preview.k==='line'){
      c.beginPath();c.roundRect(-preview.w/2,-preview.w/2,preview.len+preview.w,preview.w,preview.w/2);
    }else c.lineTo(preview.len,0);
    c.stroke();c.restore();
  }
  if(tell&&(a.m==='heavy'||a.m==='charge'||a.m==='lunge'||a.m==='leap'||a.m==='dive'||a.m==='dashchain'||a.m==='slam')){x-=Math.cos(f)*7*k+(AldoriaVisual.random()-0.5)*2.5*k;y-=Math.sin(f)*7*k+(AldoriaVisual.random()-0.5)*2.5*k}
  if(a&&a.ph==='go'&&a.vx){c.strokeStyle=enemyColors[e.t]+'66';c.lineWidth=r*1.3;c.lineCap='round';c.beginPath();c.moveTo(x-a.vx*0.05,y-a.vy*0.05);c.lineTo(x,y);c.stroke()}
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
  if(d.boss){c.beginPath();c.arc(x,y,r+10+Math.sin(G.t*4)*3,0,7);c.strokeStyle=(e.rage?'#ff3a3a':enemyColors[e.t])+'88';c.lineWidth=4;c.stroke()}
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

function drawStudy(canvas,type){
  const ctx=canvas.getContext('2d'),look=lookOf(type);
  function frame(now){if(!canvas.isConnected||G?.journal!=='Bestiaire'&&G?.alchemyMenu?.tab!=='bestiary')return;
    ctx.clearRect(0,0,240,160);const phase=now/350,pose={...look,walk:phase,swing:Math.max(0,Math.sin(phase)),glow:0.6,flut:Math.sin(phase)*3,edge:'#18212a'};
    if(!(BRUNE.animal(type)&&BRUNE.beast(ctx,type,120,85,36,.45,pose.swing,null,now/1000))){if(look.beast)ART.beast(ctx,look.beast,120,85,36,.45,pose);else ART.humanoid(ctx,120,85,36,.45,{...pose,paintBody:paintedCostume(type,pose.swing)})}
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
}

function godotFrame(){
  const active = !!G && $('#scr-game').classList.contains('on');
  if(!active) return {active:false};
  const p=G.p, look=heroLook(G.prof), bow=look.main==='bow';
  return {active:true, zone:G.zid, x:G.ox, y:G.oy, zoom:G.sc, w:G.vw, h:G.vh,
    px:p.x, py:p.y, face:p.face, heroTint:AldoriaVisual.profile.heroTint, bow, lowPresentation:graphics.fps===30, swing:swingPhase(p), heavy:look.main==='greatsword'||look.main==='hammer', aiming:!!G.chg, pull:G.chg?(chargeInfo()?.fo||0):0,
    roll:p.roll?Math.min(1,p.roll.t/0.22):0, paused:G.paused||G.over||!!G.dlg};
}

function swingPhase(p){return p.swingT>0?1-p.swingT/MELEE_SWING_TIME:0}

function drawForgedArmor(c,x,y,face,scale,type){
  const colors={rodeur:'#59633d',magicien:'#4d596d',assassin:'#494052',druide:'#656841',metal:'#69777d',draconique:'#322d33'};
  c.save();c.translate(x,y);c.rotate(face);c.scale(scale,scale);
  c.fillStyle=colors[type];c.strokeStyle=type==='draconique'?'#c17754':'#3d302a';c.lineWidth=1.15;
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(-4,side*5);c.lineTo(5,side*7);c.lineTo(2,side*13);c.lineTo(-6,side*11);c.closePath();c.fill();c.stroke();
    if(type==='draconique')for(const offset of [0,3,6]){
      c.beginPath();c.moveTo(-4+offset,side*8);c.lineTo(-2+offset,side*10);c.lineTo(offset,side*8);c.stroke();
    }
  }
  c.restore();
}
function drawJournalHero(canvas){
  heroPortrait(canvas.getContext('2d'),140,155,54,0.5,{...heroLook(G.prof),walk:0,swing:0,pull:0,flut:0,glow:0.4,edge:'#392d33',lw:2});
}

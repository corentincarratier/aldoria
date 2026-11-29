// Coordonnées V1 en pixels sur le plan XZ. La Camera3D emploie la même base.
const orbite = (() => {
  const hauteur = 920;
  const vitesse = 0.006;
  const angleInitial = /*ANGLE_INITIAL*/70;
  const pavesSeuls = /*PAVES_SEULS*/false;
  let lacet = 0, angle = angleInitial, sensibilite = 1;
  let calqueUtilise = false;
  let centre = null, precedentX = null, images = 0;
  const solPeint=new Image();
  solPeint.src='/*SOL_COUR*/';
  const fractures=new WeakMap();
  const projectileFeu=SpellVersions.resolve('FE2').art.projectile;

  function direction(x,y) {
    const c = Math.cos(lacet), s = Math.sin(lacet);
    return {x:x*c+y*s,y:y*c-x*s};
  }
  function sol(x,y) {
    const delta = direction((x-G.vw/2)*hauteur/G.vh,
      (y-G.vh/2)*hauteur/G.vh/Math.sin(angle*Math.PI/180));
    const cible = centre || G.p;
    return {x:cible.x+delta.x,y:cible.y+delta.y};
  }
  function projection(c) {
    const f = G.vh/hauteur, h = f*Math.sin(angle*Math.PI/180);
    const s = Math.sin(lacet), t = Math.cos(lacet);
    c.translate(G.vw/2,G.vh/2);
    c.transform(f*t,h*s,-f*s,h*t,0,0);
    c.translate(-centre.x,-centre.y);
  }
  function ecran(x,y,h=0) {
    const f = G.vh/hauteur, dx=x-centre.x, dy=y-centre.y;
    const s = Math.sin(lacet), c = Math.cos(lacet), a=angle*Math.PI/180;
    return {x:G.vw/2+f*(dx*c-dy*s),y:G.vh/2+f*((dx*s+dy*c)*Math.sin(a)-h*Math.cos(a))};
  }

  function seisme(c,f) {
    let zone=fractures.get(f);
    if(!zone){
      zone={spell:'TE8',x:f.x,y:f.y,r:f.a,dur:f.dur};
      if(solPeint.complete&&solPeint.naturalWidth){
        const surface=document.createElement('canvas');
        surface.width=surface.height=Math.ceil(f.a*2+4);
        const ink=surface.getContext('2d');
        ink.drawImage(solPeint,surface.width/2-f.x,surface.height/2-f.y,1600,1100);
        zone.surface=surface;
      }
      fractures.set(f,zone);
    }
    zone.t=f.t;
    SpellArt.draw(c,zone);
  }

  function dessiner(c) {
    const calqueNecessaire=G.mapOpen||G.skillAim||G.p.chan||G.TG.length||
      G.Z.length||G.P.length||G.E.length||G.F.length;
    if(pavesSeuls&&!calqueNecessaire&&!calqueUtilise)return;
    calqueUtilise=!!calqueNecessaire;
    c.clearRect(0,0,G.vw,G.vh);
    if(G.mapOpen){drawMap(c);return}
    if(!centre)return;
    c.save();
    projection(c);
    drawSkillAim(c);
    drawTele(c);
    for(const z of G.Z)if(z.tornado){
      c.strokeStyle='#d8d6afaa';c.lineWidth=2;c.setLineDash([8,9]);
      c.beginPath();c.arc(z.x,z.y,z.r,0,Math.PI*2);c.stroke();c.setLineDash([]);
    }
    if(G.p.chan)SpellArt.channel(c,G.slots[G.p.chan.i],G.p,1-G.p.chan.t/G.p.chan.dur);
    for(const f of G.F){
      const k=f.t/f.dur;
      if(f.type==='seisme')seisme(c,f);
      if(f.type==='arc'||f.type==='slash')combatSweep(c,f,k);
      if(f.type==='boom'){
        c.globalAlpha=1-k;c.fillStyle='#ff862469';c.strokeStyle='#ffbd67';c.lineWidth=3;
        c.beginPath();c.arc(f.x,f.y,f.a*(.45+.55*k),0,Math.PI*2);c.fill();c.stroke();
        c.globalAlpha=1;
      }
    }
    c.restore();
    const scale = G.vh/hauteur;
    for(const z of G.Z)if(z.tornado){
      const {x,y}=ecran(z.x,z.y);
      // Le dessin officiel garde son axe vertical à l’écran. Son aire suit le sol 3D.
      c.save();c.translate(x,y);c.scale(scale,scale);
      const art={...z,x:0,y:0};
      SpellArt.draw(c,art);SpellArt.draw(c,art,undefined,true);
      c.restore();
    }
    for(const b of G.P){
      const p=ecran(b.x,b.y,52), avant=ecran(b.x+b.vx,b.y+b.vy,52);
      c.save();
      c.translate(p.x,p.y);c.scale(scale,scale);
      const art=b.spell==='FE2'?projectileFeu:SpellArt.projectile;
      art(c,{...b,x:0,y:0,vx:avant.x-p.x,vy:avant.y-p.y},G.t);
      c.restore();
    }
    for(const e of G.E)if(e.hp>0){
      const p=ecran(e.x,e.y,118);
      c.fillStyle='#282018';c.fillRect(p.x-16,p.y,32,4);
      c.fillStyle=e.dummy?'#dbc28b':'#cf6656';c.fillRect(p.x-15,p.y+1,30*e.hp/e.hpMax,2);
    }
    for(const f of G.F)if(f.type==='txt'){
      const p=ecran(f.x,f.y+24,96),k=f.t/f.dur;
      c.save();c.globalAlpha=1-k;c.font='700 15px system-ui';c.textAlign='center';
      c.strokeStyle='#281b1b';c.lineWidth=3;c.strokeText(f.a,p.x,p.y-22*k);
      c.fillStyle=effectColor(f.col);c.fillText(f.a,p.x,p.y-22*k);c.restore();
    }
  }

  function suivre(dt) {
    if(!G || !$('#scr-game').classList.contains('on') || G.zid!=='cour-brune'){
      centre=null;return null;
    }
    const p=G.p;
    if(G.paused||G.mapOpen||G.over)precedentX=null;
    if(!centre||Math.hypot(p.x-centre.x,p.y-centre.y)>390)centre={x:p.x,y:p.y};
    const k=1-Math.exp(-12*dt);
    centre.x+=(p.x-centre.x)*k;centre.y+=(p.y-centre.y)*k;
  }
  function etat() {
    if(!centre)return null;
    images++;
    const p=G.p;
    return {x:centre.x,y:centre.y,angle,lacet,hauteur,t:G.t,
      hero:{x:p.x,y:p.y,face:p.roll?.a??p.face,roll:p.roll?.t||0,
        swing:p.swing||0,swinging:!!p.swingT,slow:!!p.sneak,paused:!!G.paused},
      cibles:G.E.filter(e=>e.hp>0).map(e=>({id:e.idx??'moderateur',x:e.x,y:e.y,face:e.face}))};
  }
  function enJeu() {
    return G?.zid==='cour-brune'&&!G.paused&&!G.over&&!G.mapOpen&&!G.dlg
      && $('#scr-game').classList.contains('on');
  }
  function surCour(e) {
    return document.elementFromPoint(e.clientX,e.clientY)===cv;
  }
  function commencer(e) {
    if(!enJeu()||!surCour(e))return;
    precedentX=e.clientX;
    cv.focus({preventScroll:true});
    if(e.type==='pointerdown')cv.setPointerCapture(e.pointerId);
  }
  function bouger(e) {
    if(e.pointerType!=='mouse')return;
    // Un changement de bouton pendant un accord arrive comme pointermove.
    if(e.button===2&&(e.buttons&2)){
      commencer(e);
    }else if(!(e.buttons&2)){
      precedentX=null;
    }else if(precedentX!==null){
      lacet=(lacet+(e.clientX-precedentX)*sensibilite*vitesse)%(Math.PI*2);
      precedentX=e.clientX;
    }
    if(e.button===0){
      if(e.buttons&1){
        if(enJeu()&&surCour(e)&&!G.skillAim)G.mdown=true;
      }else if(G){
        G.mdown=false;
        updateAimPointer(e);
        finishAim(e.pointerId);
      }
    }
  }
  function reglages() {
    return `<details id="camera-options"><summary>Caméra orthographique</summary>
      <fieldset><legend>Inclinaison</legend>
      ${(pavesSeuls?[90,80,70,65,60]:[90,80,70,60]).map(a=>`<label><input type="radio" name="inclinaison" value="${a}" ${angle===a?'checked':''}>${a}°</label>`).join('')}
      </fieldset><label>Sensibilité <input aria-label="Sensibilité de rotation" type="range" min=".25" max="2.5" step=".05" value="${sensibilite}"></label>
      <button type="button" id="camera-reset">Réinitialiser la caméra</button>
      <p class="help">Maintiens le clic droit et déplace la souris horizontalement.</p></details>`;
  }
  function lier() {
    addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'&&e.button===2)commencer(e);
    });
    addEventListener('pointermove',bouger);
    addEventListener('pointerup',e=>{if(e.pointerType==='mouse')precedentX=null});
    addEventListener('pointercancel',()=>{precedentX=null});
    addEventListener('blur',()=>{precedentX=null});
    document.addEventListener('contextmenu',e=>e.preventDefault());
    $('#modal').addEventListener('input',e=>{
      if(!e.target.closest('#camera-options'))return;
      if(e.target.type==='radio'){angle=Number(e.target.value);dessiner(cx)}
      if(e.target.type==='range')sensibilite=Number(e.target.value);
    });
    $('#modal').addEventListener('click',e=>{
      if(e.target.id!=='camera-reset')return;
      lacet=0;angle=angleInitial;sensibilite=1;precedentX=null;dessiner(cx);
      $(`#camera-options [value="${angleInitial}"]`).checked=true;
      $('#camera-options input[type="range"]').value=sensibilite;
    });
  }
  return {direction,sol,ecran,dessiner,suivre,etat,lier,reglages,
    inspecter:()=>({lacet,angle,sensibilite,drag:precedentX!==null,centre,images})};
})();

function ajouterMannequins(){
  if(G.zid!=='cour-brune')return;
  for(const e of G.E.filter(e=>e.idx>=501&&e.idx<=503)){
    e.dummy=true;e.summoned=true;
    e.d={...e.d,n:'Mannequin',armor:0,parry:0};
    e.hp=e.hpMax=99999;
  }
}
orbite.lier();
const tickV1=aldoriaHost.advance;
aldoriaHost.advance=dt=>{
  orbite.suivre(dt);
  const frame=tickV1(dt);
  frame.orbite=orbite.etat();
  return frame;
};
if(new URLSearchParams(parent.location.search).has('controle-camera')){
  window.bruneCamera=orbite;
}

(() => {
  const sx = .02, sz = 32/1100, initial = 65*Math.PI/180;
  let angle = initial, lacet = 0, taille = 16, glisse = null, avant = null;
  let marche = 0;
  const jeu = () => window.__aldoria?.G;
  const actif = () => jeu()?.zid==='2,6';
  const saisie = () => actif() && !jeu().paused && !jeu().mapOpen && !jeu().dlg;
  const cv = document.querySelector('#cv');
  const mesure = document.createElement('div');
  mesure.id = 'brune-mesure';
  mesure.hidden = true;
  cv.after(mesure);

  function direction(x,y) {
    const c = Math.cos(lacet), s = Math.sin(lacet);
    return {x:x*c+y*s,y:y*c-x*s};
  }

  window.aldoriaEssai = {
    actif,
    monde() {},
    terrain() {return false;},
    rencontre() {return null;},
    panneauRetour() {},
    dessinerGarde() {return false;},
    dessinerCour() {return actif();},
    nouvellePartie(partie) {
      partie.pos = {x:800,y:760};
      partie.weapon = 'C';
      partie.owned.add('C1');
    },
    contact(p) {
      if (!avant || !actif() || p.x===avant.x && p.y===avant.y) return;
      const resultat = {x:avant.x,y:avant.y};
      parent.bruneDeplacer(avant.x,avant.y,p.x,p.y,resultat);
      const {x,y} = resultat;
      marche += Math.hypot((x-avant.x)*sx,(y-avant.y)*sz);
      p.x=x; p.y=y;
      avant={x,y};
    },
    mouvement(x,y) {
      const d = direction(x,y);
      return {x:d.x,y:d.y*sx/sz};
    },
    viser(x,y) {
      const g=jeu(), f=taille/g.vh;
      const delta=direction((x-g.vw/2)*f,(y-g.vh/2)*f/Math.sin(angle));
      return {x:g.p.x+delta.x/sx,y:g.p.y+delta.y/sz};
    },
    projection(c) {
      const g=jeu(), f=g.vh/taille, v=f*Math.sin(angle), co=Math.cos(lacet), si=Math.sin(lacet);
      c.translate(g.vw/2,g.vh/2);
      c.transform(f*co*sx,v*si*sx,-f*si*sz,v*co*sz,0,0);
      c.translate(-g.p.x,-g.p.y);
    },
    tick(jeuV1,dt) {
      const p=jeu()?.p;
      avant=actif()?{x:p.x,y:p.y}:null;
      const frame=jeuV1(dt);
      const g=jeu(), visible=actif() && frame.active;
      mesure.hidden=!visible || g.mapOpen;
      if (visible) {
        const d=Math.hypot((g.p.x-800)*sx,(g.p.y-760)*sz);
        const texte='32 × 32 m · Parcouru '+marche.toFixed(1)+' m · Départ à '+d.toFixed(1)+' m';
        if (mesure.textContent!==texte) mesure.textContent=texte;
        parent.bruneAfficher(true,g.p.x,g.p.y,g.p.face,angle,lacet,taille);
      } else parent.bruneAfficher(false);
      return frame;
    }
  };

  cv.addEventListener('pointerdown',e=>{
    if (e.button!==2 || !saisie()) return;
    glisse={x:e.clientX,y:e.clientY};
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove',e=>{
    if (!glisse || !(e.buttons&2) || !saisie()) {glisse=null;return;}
    lacet=(lacet+(e.clientX-glisse.x)*.008)%(Math.PI*2);
    angle=Math.max(Math.PI/6,Math.min(Math.PI/2,angle-(e.clientY-glisse.y)*.006));
    glisse={x:e.clientX,y:e.clientY};
  });
  cv.addEventListener('lostpointercapture',()=>{glisse=null;});
  cv.addEventListener('wheel',e=>{
    if (!saisie() || !e.deltaY) return;
    e.preventDefault();
    const unite=e.deltaMode===1?16:e.deltaMode===2?cv.clientHeight:1;
    taille=Math.max(5,Math.min(45,taille*Math.exp(e.deltaY*unite*.0015)));
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if (e.code==='KeyV'&&!e.repeat&&saisie()) angle=angle===Math.PI/2?initial:Math.PI/2;
  });
})();

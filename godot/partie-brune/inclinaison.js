/* La cour possède son propre sol et ses élévations peintes. La simulation utilise les coordonnées V1. */
if (window.aldoriaSettings.inclinee) {
  const cour = window.aldoriaEssai;
  const compression = .80;
  const textures = {};
  for (const [nom, uri] of Object.entries(/*ART_INCLINE*/{})) {
    const image = new Image();
    image.dataset.textureBrune = nom;
    image.src = uri;
    textures[nom] = image;
  }
  const prete = image => image.complete && image.naturalWidth > 0;
  const pieds = {mur:{x:936,y:758}, chene:{x:1164,y:590}};
  const masques = new Map();
  const pas = new WeakMap();
  let horloge, arrivee = true;

  // Les largeurs sont en unités du monde. Les pieds ancrent les sprites dans la cour.
  function decor(nom, x, pied, largeur) {
    return {nom, image:textures[nom], x:x-largeur/2, pied, largeur, opacite:1};
  }
  const plans = [
    decor('puits',176,354,278), decor('mur',pieds.mur.x,pieds.mur.y,184),
    decor('chene',pieds.chene.x,pieds.chene.y,222), decor('maison',1465,1080,478),
    decor('chene',30,1118,320), decor('chene',370,55,215), decor('chene',1590,90,210)
  ];
  function preparer(plan) {
    if (plan.masque) return true;
    const image = plan.image;
    if (!prete(image)) return false;
    if (!masques.has(image)) {
      const toile = document.createElement('canvas');
      toile.width=image.width; toile.height=image.height;
      const ctx=toile.getContext('2d');
      ctx.drawImage(image,0,0);
      masques.set(image,ctx.getImageData(0,0,image.width,image.height).data);
    }
    plan.masque=masques.get(image);
    plan.hauteur=plan.largeur*image.height/image.width/compression;
    plan.y=plan.pied-plan.hauteur;
    return true;
  }
  const sondes = [[0,0],[0,.88],[-.55,.55],[.55,.55],[0,.38]];
  function couvre(plan, acteur) {
    if (acteur.y >= plan.pied) return false;
    const h = acteur.t==='loup' ? 38 : 63;
    for (const [dx,dy] of sondes) {
      const u=(acteur.x+dx*(acteur.r||16)-plan.x)/plan.largeur;
      const v=(acteur.y-dy*h/compression-plan.y)/plan.hauteur;
      if (u<0 || u>=1 || v<0 || v>=1) continue;
      const i=Math.floor(v*plan.image.height)*plan.image.width+Math.floor(u*plan.image.width);
      if (plan.masque[4*i+3]>75) return true;
    }
    return false;
  }

  function dessinerActeur(c,g,a,x,y,face,rang,attaque=0) {
    const image=textures.personnages;
    if (g.zid!=='cour-brune' || !prete(image)) return false;
    const sin=Math.sin(face), cos=Math.cos(face);
    const colonne=sin>.55 ? 0 : sin<-.92 ? 2 : sin<-.38 ? 3 : 1;
    const taille=rang===4 ? 63 : 73;
    const mouvement=pas.get(a)||{x:a.x,y:a.y,phase:0};
    const distance=Math.hypot(a.x-mouvement.x,a.y-mouvement.y);
    const marche=distance>.02 && distance<35 && !(a.freeze>0) && !a.roll;
    if (marche) mouvement.phase+=distance*.13;
    mouvement.x=a.x; mouvement.y=a.y; pas.set(a,mouvement);
    const foulee=marche ? Math.sin(mouvement.phase) : 0;
    // Les jambes alternent autour de la couture du genou, avec les deux bottes ancrées au repos.
    const u=colonne*128, v=rang*128;
    c.save(); c.translate(x,y+2);
    c.scale((cos<0?-1:1)*taille/128,taille/128);
    if (a.roll) {c.rotate(-.46);c.scale(1.12,.65)}
    if (attaque) {c.translate(attaque*4,0);c.rotate(attaque*.08)}
    c.translate(0,-Math.abs(foulee)*2);
    c.drawImage(image,u,v,128,98,-64,-124,128,98);
    for (let jambe=0;jambe<2;jambe++) {
      const appui=foulee*(jambe===0?1:-1);
      c.save(); c.translate(-64+64*jambe,-26);
      c.transform(1,0,appui*.09,1+appui*.09,0,0);
      c.drawImage(image,u+jambe*64,v+98,64,30,0,0,64,30);c.restore();
    }
    c.restore();
    return true;
  }

  Object.assign(cour,{
    cadrerEntree(s) {
      if (arrivee && window.parent.location.pathname.endsWith('/cour-inclinee.html')) {
        s.zone='cour-brune'; s.pos={x:550,y:435};
      }
      arrivee=false;
    },
    sortsImposes:['AI8','GL6','TE8'],
    projectionY(zone) {return zone.id==='cour-brune' ? compression : 1},
    fondIncline(c,original) {
      c.drawImage(prete(textures.paves) ? textures.paves : original,0,0,1600,1100);
    },
    archerIncline(c,g,p) {
      return dessinerActeur(c,g,p,p.x,p.y,p.face,(g.chg||p.chan||g.skillAim)?1:0);
    },
    ennemiIncline(c,g,e,x,y,face,attaque) {
      const rang={garde:2,garde_lance:3,loup:4}[e.t];
      return rang!==undefined && dessinerActeur(c,g,e,x,y,face,rang,attaque);
    },
    plansCour(c,g,acteurs,effets) {
      const dt=Math.max(0,Math.min(.1,g.t-(horloge??g.t)));
      horloge=g.t;
      const couches=acteurs.map(({acteur,dessiner})=>({pied:acteur.y,dessiner() {
        c.save(); c.translate(acteur.x,acteur.y); c.scale(1,1/compression);
        c.translate(-acteur.x,-acteur.y); dessiner(); c.restore();
      }}));
      couches.push(...effets);
      for (const plan of plans) {
        if (!preparer(plan)) continue;
        const masque=acteurs.some(({acteur})=>couvre(plan,acteur));
        plan.opacite+=((masque ? .38 : 1)-plan.opacite)*(1-Math.exp(-dt/(masque ? .075 : .15)));
        couches.push({pied:plan.pied,dessiner() {
          c.save(); c.globalAlpha*=plan.opacite;
          c.drawImage(plan.image,plan.x,plan.y,plan.largeur,plan.hauteur);
          if (plan.nom==='puits') {
            // Deux rides sous la traverse suivent la surface ovale de l'eau.
            c.save();c.translate(plan.x+plan.largeur*.45,plan.y+plan.hauteur*.52);
            for(let i=0;i<2;i++){
              const phase=(g.t*.43+i*.5)%1;
              c.globalAlpha=plan.opacite*.27*Math.sin(Math.PI*phase);
              c.beginPath();c.ellipse(0,0,6+phase*23,2+phase*5,0,.12,2.84);
              c.strokeStyle='#a6f3d7';c.lineWidth=1.5;c.stroke();
            }
            c.restore();
          }
          c.restore();
        }});
      }
      couches.sort((a,b)=>a.pied-b.pied);
      for (const couche of couches) couche.dessiner();
    },
    collisionsInclinees(t) {
      const {mur,chene}=pieds;
      for(let x=mur.x-78;x<=mur.x+78;x+=12) t.rocks.push({x,y:mur.y,r:9,kind:'wall'});
      t.rocks.push({x:chene.x,y:chene.y,r:16,kind:'rock'});
      // Le volume solide commence sous l'avant-toit. Les tuiles restent traversables en profondeur.
      for(let y=984;y<=1100;y+=24)
        for(let x=1273;x<=1610;x+=24) t.rocks.push({x,y,r:18,kind:'wall'});
    }
  });
}

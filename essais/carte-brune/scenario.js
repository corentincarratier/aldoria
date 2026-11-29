// Les fonctions V1 lisent les mêmes emplacements pour le rendu et le déplacement.
(() => {
  const plaine = '1,6';
  const boue = {x:1080,y:716,r:111};
  const palette = {bord:[92,77,50],vase:[55,44,31],eau:[127,125,100],empreinte:'#252219',rebord:'#b29b6a'};
  const pas = 18;
  const cadre = {x:boue.x-boue.r,y:boue.y-boue.r,taille:2*boue.r};
  let sol, traces, dernier, distance = 0, pied = 1;

  function calque() {
    const toile = document.createElement('canvas');
    toile.width = toile.height = boue.r;
    const dessin = toile.getContext('2d');
    dessin.scale(.5,.5);
    dessin.translate(-cadre.x,-cadre.y);
    return dessin;
  }

  function dessinerBoue(zone) {
    const dessin = calque();
    const {r} = boue;
    const matiere = dessin.createImageData(r,r);
    const flaques = [[-25,21,29,13],[24,-24,35,15],[17,47,24,10]];
    for (let j=0; j<r; j++) for (let i=0; i<r; i++) {
      const u = i*2-r, v = j*2-r;
      const grain = ((Math.imul(i+19,73856093)^Math.imul(j+31,19349663))&255)/255-.5;
      const irregulier = Math.sin(u*.09+v*.07)*7 + Math.sin(v*.22-u*.05)*4 + grain*5;
      const rayon = Math.hypot(u,v);
      const rive = Math.max(0,Math.min(1,(r-rayon)/16,(r-rayon+irregulier-6)/25));
      if (!rive) continue;
      const profondeur = Math.max(0,Math.min(1,1-(rayon+irregulier*.5)/r));
      let reflet = 0;
      for (const [x,y,rx,ry] of flaques) {
        const distance = Math.hypot((u-x+(v-y)*.35)/rx,(v-y)/ry);
        reflet = Math.max(reflet,Math.min(.7,(1-distance+irregulier*.024)*2));
      }
      const index = (j*r+i)*4;
      for (let canal=0; canal<3; canal++) {
        const couleur = palette.bord[canal]*(1-profondeur)+palette.vase[canal]*profondeur;
        matiere.data[index+canal] = couleur*(1-reflet)+palette.eau[canal]*reflet+grain*20;
      }
      matiere.data[index+3] = (155+profondeur*82)*rive;
    }
    dessin.putImageData(matiere,0,0);
    // Si le tracé change, les chemins continuent de dégager le sol sec.
    dessin.globalCompositeOperation = 'destination-out';
    dessin.lineCap = 'round';
    dessin.lineJoin = 'round';
    for (const [chemins, largeur] of [[zone.roads,zone.rw||96],[zone.trails,44]]) {
      dessin.lineWidth = largeur;
      for (const chemin of chemins || []) {
        dessin.beginPath();
        dessin.moveTo(...chemin[0]);
        for (const point of chemin.slice(1)) dessin.lineTo(...point);
        dessin.stroke();
      }
    }
    return dessin;
  }

  function marquer(zone,x,y,angle) {
    x -= Math.sin(angle)*pied*4;
    y += Math.cos(angle)*pied*4;
    pied *= -1;
    if (Math.hypot(x-boue.x,y-boue.y)>boue.r-5 || !window.__aldoria.inMarsh(zone,{x,y})) return;
    traces.save();
    traces.translate(x,y);
    traces.rotate(angle);
    traces.fillStyle = palette.rebord+'b8';
    traces.fillRect(-5,-2,10,5);
    traces.fillStyle = palette.empreinte;
    traces.fillRect(0,-2,5,4);
    traces.fillRect(-5,-2,3,4);
    traces.restore();
  }

  function dessinerSolHumide(c,zone) {
    if (zone.id !== plaine) {
      dernier = null;
      distance = 0;
      return;
    }
    sol ||= dessinerBoue(zone);
    traces ||= calque();
    const {p:{x,y},banner} = window.__aldoria.G;
    if (dernier && dernier.entree === banner) {
      const dx = x-dernier.x, dy = y-dernier.y;
      const trajet = Math.hypot(dx,dy);
      if (trajet > 0 && trajet < 65) {
        for (let d = pas-distance; d <= trajet; d += pas) {
          marquer(zone,dernier.x+dx*d/trajet,dernier.y+dy*d/trajet,Math.atan2(dy,dx));
        }
        distance = (distance+trajet)%pas;
      } else if (trajet >= 65) {
        distance = 0;
      }
    } else {
      distance = 0;
    }
    dernier = {x,y,entree:banner};
    c.drawImage(sol.canvas,cadre.x,cadre.y,cadre.taille,cadre.taille);
    c.drawImage(traces.canvas,cadre.x,cadre.y,cadre.taille,cadre.taille);
  }

  window.aldoriaEssai = {
    monde(zones) {
      zones[plaine].marshAt.push(boue);
      const hote = window.aldoriaHost;
      const fond = hote.dessinerSol;
      hote.dessinerSol = function(c,zone) {
        const affiche = fond.call(this,c,zone);
        dessinerSolHumide(c,zone);
        return affiche;
      };
    },
    nouvellePartie(partie) {
      partie.pos = {x:270,y:609};
      partie.owned.add('C1');
      partie.weapon = 'C';
    },
    terrain() { return false; },
    rencontre() { return null; },
    dessinerCour() { return false; },
    panneauRetour() {},
    dessinerGarde() { return false; }
  };
})();

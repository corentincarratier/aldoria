// La scène partage la simulation, les armes et le monde du paquet V1.
const pistesCarmin = window.parent.sentiersCarmin;
const regionSentiers = 'carmin';
const departSentiers = {x:768, y:pistesCarmin[0].y};
const cibleSentiers = 843;
const motifsSentiers = new Map();
const boueActive = window.parent.boueSentiersActive;
const boueSentiers = boueActive ?
  creerBoueSentiers(pistesCarmin,window.parent.placementBoueSentiers,regionSentiers) : null;
if (boueActive) document.getElementById('repere-sentiers').prepend('Boue à gauche · ');

window.aldoriaEssai = {
  monde(zones) {
    const plateau = zones[regionSentiers];
    plateau.n = 'Les deux sentiers';
    plateau.theme = ['#72836a', '#72836a'];
    (zones['2,6'].portals ||= []).push({
      x:630,y:675,to:regionSentiers,at:departSentiers,label:'Retrouver les deux sentiers',stairs:1
    });
  },
  nouvellePartie(s) {
    s.zone = regionSentiers;
    s.pos = {...departSentiers};
    s.spawn = {z:regionSentiers,...departSentiers};
    s.owned.add('C1'); s.owned.add('R1'); s.weapon = 'C';
  },
  terrain(z) { return z.id === regionSentiers; },
  rencontre(z) {
    return z.id === regionSentiers ? pistesCarmin.map(({numero,y}) =>
      ({t:'eteint',x:cibleSentiers,y,idx:numero,face:Math.PI,mannequinSentier:true})) : null;
  },
  appuisBoue(z) { return z.id === regionSentiers ? boueSentiers?.poserPied : undefined; },
  dessinerCour(c,z,temps) {
    if (z.id !== regionSentiers) return false;
    c.save();
    c.fillStyle = z.theme[0]; c.fillRect(0,0,WW,WH);
    for (const [index,{numero,image,y,dimensions:[w,h]}] of pistesCarmin.entries()) {
      const top = y-h/2;
      if (!motifsSentiers.has(image)) {
        const motif = c.createPattern(image,'repeat-x');
        motif.setTransform(new DOMMatrix().translate(0,top).scale(w/image.naturalWidth,h/image.naturalHeight));
        motifsSentiers.set(image,motif);
      }
      c.fillStyle = motifsSentiers.get(image);
      c.fillRect(0,top,WW,h);
      boueSentiers?.dessiner(c,index,temps);
      for (const x of [240,768,1296]) etiquetteSentier(c,x,y-h/2-10,'Sentier V'+numero);
    }
    c.restore();
    return true;
  },
  panneauRetour(c,z) {
    if (z.id !== regionSentiers) return;
    const {x,y} = z.portals[0];
    c.save();
    c.fillStyle = '#454b3e';
    c.fillRect(x-28,y-11,56,22);
    etiquetteSentier(c,x,y-22,'F · Hameau de Brune');
    c.restore();
  },
  dessinerGarde() { return false; }
};

function etiquetteSentier(c,x,y,texte) {
  c.font = '600 15px system-ui';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const width = c.measureText(texte).width + 16;
  c.fillStyle = '#28342ce8';
  c.fillRect(x-width/2,y-11,width,22);
  c.fillStyle = '#f6e9ce';
  c.fillText(texte,x,y);
}

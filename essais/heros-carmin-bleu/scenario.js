// La simulation, les collisions des armes et le changement de région viennent de la V1.
window.aldoriaEssai = {
  monde(zones) {
    (zones['2,6'].portals ||= []).push({x:630,y:675,to:'carmin',at:{x:800,y:185},label:'Retrouver le plateau bleu',stairs:1});
  },
  nouvellePartie(s) {
    s.zone='carmin'; s.pos={x:800,y:550}; s.spawn={z:'carmin',...s.pos};
    s.owned.add('C1'); s.owned.add('R1'); s.weapon='C';
  },
  terrain(z) { return z.id==='carmin'; },
  rencontre(z) { return z.id==='carmin'?[]:null; },
  dessinerCour(c,z) {
    if(z.id!=='carmin')return false;
    c.save(); c.resetTransform(); c.fillStyle='#637c94'; c.fillRect(0,0,c.canvas.width,c.canvas.height); c.restore();
    return true;
  },
  panneauRetour() {},
  dessinerGarde() { return false; }
};

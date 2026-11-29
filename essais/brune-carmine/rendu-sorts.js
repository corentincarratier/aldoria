// Adaptation des événements de combat aux données de dessin de l'atelier.
// Les plaques et leur texture sont conservées le temps d'une fracture.
const fractures = new WeakMap();
function dessinerSeisme(c, f) {
  let zone = fractures.get(f);
  if (!zone) {
    zone = {spell:'TE8', x:f.x, y:f.y, r:f.a, t:0, dur:f.dur};
    if (G.zid === 'cour-brune') {
      const surface = document.createElement('canvas');
      surface.width = surface.height = Math.ceil(f.a*2+4);
      const ink = surface.getContext('2d');
      ink.translate(surface.width/2-f.x, surface.height/2-f.y);
      if (essai.dessinerCour(ink, G.l, G.t)) zone.surface = surface;
    }
    fractures.set(f, zone);
  }
  zone.t = f.t;
  SpellArt.draw(c, zone);
}

function dessinerTornade(c, z, front) {
  SpellArt.draw(c, z, undefined, front);
}

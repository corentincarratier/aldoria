// Catalogue de conception de l’atelier. Les numéros attribués restent réservés.
const workshopSpellCatalogue = {
  AI8: {
    lastNumber: 2, official: null, preferred: 'ellipses',
    versions: [
      {id: 'originale', number: 1, name: 'Entonnoir de poussière'},
      {id: 'ellipses', number: 2, name: 'Cinq ellipses', art: {zone: drawTornadoEllipses}}
    ]
  },
  GL6: {
    lastNumber: 2,
    official: 'sillage',
    versions: [{
      id: 'sillage', number: 2, name: 'Glace qui fend le sol',
      simulation: IcePrison,
      art: {zone: (ctx, zone, front) => IceWake.draw(ctx, zone, front)}
    }]
  }
};

// Dessin de la zone mobile dans l’atelier précédant f7c35c4.
function drawTornadoEllipses(c, z, front) {
  if (front) return;
  c.save();
  c.strokeStyle = '#d5f6ff';
  c.lineWidth = 2;
  for (let j = 0; j < 5; j++) {
    const a = z.t * 7 + j;
    c.beginPath();
    c.ellipse(z.x, z.y - j*6, 12 + j*9, 4 + j*3, -.12, a, a + 4.8);
    c.stroke();
  }
  c.beginPath();
  c.arc(z.x, z.y, z.r, 0, 7);
  c.fillStyle = '#d6f5ff44';
  c.fill();
  c.strokeStyle = '#d6f5ff88';
  c.stroke();
  c.restore();
}

const SpellVersions = (() => {
  const original = {id: 'originale', number: 1, name: 'Originale'};
  const unreviewed = {lastNumber: 1, official: null, versions: [original]};
  function forSpell(id) {
    return Object.hasOwn(workshopSpellCatalogue, id) ? workshopSpellCatalogue[id] : unreviewed;
  }

  function resolve(id, requested) {
    const {versions, official, preferred} = forSpell(id);
    return versions.find(v => v.id === requested)
      || versions.find(v => v.id === official) || versions.find(v => v.id === preferred) || versions[0];
  }

  function status(id) {
    const {versions, official} = forSpell(id);
    if (versions.length > 1) return 'En expérimentation';
    return official ? 'Officiel' : 'Non validé';
  }

  return {forSpell, resolve, status};
})();

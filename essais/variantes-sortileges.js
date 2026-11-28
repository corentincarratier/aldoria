// Catalogue de conception de l’atelier. Les numéros attribués restent réservés.
const workshopSpellCatalogue = {
  AI8: {
    lastNumber: 2, official: 'originale',
    versions: [{id: 'originale', number: 1, name: 'Entonnoir de poussière sombre'}]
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

const SpellVersions = (() => {
  const original = {id: 'originale', number: 1, name: 'Originale'};
  const unreviewed = {lastNumber: 1, official: null, versions: [original]};
  function forSpell(id) {
    return Object.hasOwn(workshopSpellCatalogue, id) ? workshopSpellCatalogue[id] : unreviewed;
  }

  function resolve(id, requested) {
    const {versions, official} = forSpell(id);
    return versions.find(v => v.id === requested)
      || versions.find(v => v.id === official) || versions[0];
  }

  function status(id) {
    const {versions, official} = forSpell(id);
    if (versions.length > 1) return 'En expérimentation';
    return official ? 'Officiel' : 'Non validé';
  }

  return {forSpell, resolve, status};
})();

// Le projectile avance vers la droite dans son repère local.
const carmineFireball = (() => {
  const facets = [
    ['#721c2d', 'M 1 -1.16 L .1 -1.53 -1.58 -1.91 -1.02 -1.19 -2.34 -1.02 -1.51 -.51 -3.26 .17 -1.95 .41 -2.56 1.18 -1.14 .99 -1.61 1.56 .09 1.39 1.02 .87 1.37 .05 Z'],
    ['#c32f3d', 'M 1 -1.16 L .1 -1.53 -1.58 -1.91 -.82 -1.12 -2.34 -1.02 -1.12 -.67 .07 -.79 Z'],
    ['#a72738', 'M .93 .91 L .09 1.39 -1.61 1.56 -.68 .99 -2.56 1.18 -1.38 .52 -.2 .55 Z'],
    ['#e64c38', 'M 1.12 -.93 L .24 -1.23 -.91 -1.37 -.36 -.74 -1.67 -.68 -.95 -.22 -2.76 .17 -1.36 .39 -.57 .29 -.97 .86 .34 1.05 1.02 .66 1.37 .05 Z'],
    ['#ff9a32', 'M 1.04 -.67 L .11 -.88 -.59 -.55 -1.33 -.36 -.84 -.12 -2.1 .18 -.85 .2 -.36 .64 .5 .71 1.19 .36 1.37 .05 Z'],
    ['#ffd368', 'M 1.37 .05 L .96 -.55 .26 -.68 -.48 -.34 -.7 .1 -.15 .47 .6 .43 1.19 .36 Z'],
    ['#fff2af', 'M 1.37 .05 L .96 -.55 .26 -.68 .48 -.24 .97 .15 Z'],
    ['#ffb538', 'M .97 .15 L 1.37 .05 1.19 .36 .6 .43 -.15 .47 .48 .26 Z']
  ].map(([color, path]) => [color, new Path2D(path)]);

  return (ctx, shot, time) => {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(Math.atan2(shot.vy, shot.vx));
    ctx.scale(shot.r, shot.r);
    const glow = ctx.createRadialGradient(0, 0, .4, 0, 0, 2);
    glow.addColorStop(0, '#ffb23866');
    glow.addColorStop(1, '#ff682500');
    ctx.fillStyle = glow;
    ctx.fillRect(-2, -2, 4, 4);

    for (let i = 0; i < 5; i++) {
      const age = (time * 8 + i / 5) % 1;
      const x = -1.7 - 2.2 * age, y = (i - 2) * (.22 + age * .34);
      const size = .27 * (1 - age) + .04;
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = i % 2 ? '#e3543d' : '#ffc45c';
      ctx.fillRect(x, y, size * 1.8, size);
    }
    ctx.globalAlpha = 1;
    ctx.scale(1 + .045 * Math.sin(time * 28), 1 + .06 * Math.cos(time * 26));
    for (const [color, path] of facets) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
    ctx.restore();
  };
})();

// Catalogue de conception de l’atelier. Les numéros attribués restent réservés.
const workshopSpellCatalogue = {
  FE2: {
    lastNumber: 2, official: null,
    versions: [
      {id: 'originale', number: 1, name: 'Originale'},
      {id: 'carmin', number: 2, name: 'Cœur doré et flammes carmin', art: {projectile: carmineFireball}}
    ]
  },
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

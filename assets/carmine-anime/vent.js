// Vent en coordonnées du plateau. Une prise ou un tour de caméra ne remet pas l’air à zéro.
export function souffle(temps, mode) {
  if (mode === 'calme') return [0, 0];
  const sin = Math.sin, cos = Math.cos;
  const pression = .64 + .22 * sin(1.43 * temps - .5) + .13 * cos(2.31 * temps + .3);
  const angle = mode === 'est' ? .23 : mode === 'ouest' ? Math.PI - .23 :
    .5 + 1.92 * sin(.76 * temps + .25) + .64 * sin(.38 * temps - 1.2);
  return [pression * cos(angle), pression * sin(angle)];
}

// Les clés sont sculptées de part et d’autre du même patron. PliA et PliB sont en quadrature.
export function poidsVent(temps, vent, axeX, axeZ, prise) {
  if (prise === 'roll') return [0, 0, 0, 0];
  const force = Math.hypot(...vent);
  const lateral = vent[0] * axeX + vent[1] * axeZ;
  const phase = 3.6 * temps + .49 * Math.sin(1.07 * temps);
  const onde = force * (prise === 'run' || prise === 'cape' ? .93 : .76);
  const ouverture = .13 * force;
  return [Math.min(1, ouverture + Math.max(0, -lateral)), Math.min(1, ouverture + Math.max(0, lateral)),
    onde * Math.sin(phase), onde * Math.cos(phase)];
}

// Le patron éditable est le groupe cape-etude de pieces.svg. Convertir les coordonnées une fois.
// Les points de contrôle suivent la même déformation que les bords et la broderie.
export function readMantle(group) {
  return Array.from(group.querySelectorAll('path'), path => {
    const tokens = path.getAttribute('d').match(/[MLQCZ]|-?(?:\d*\.)?\d+/g);
    const commands = [];
    for (let i = 0; i < tokens.length;) {
      const op = tokens[i++];
      const count = {M:2, L:2, Q:4, C:6, Z:0}[op];
      if (count === undefined) throw new Error('Tracé de cape non pris en charge');
      commands.push([op, ...tokens.slice(i, i+count).map(Number)]);
      i += count;
    }
    return {fill:path.getAttribute('fill'), stroke:path.getAttribute('stroke'),
      width:Number(path.getAttribute('stroke-width')), commands};
  });
}
export function drawMantle(c,p,seam) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  const weight = y => Math.max(0, (y + 2) / 22);
  const x = (a,b) => a + weight(b) * weight(b) * (p.hemX + p.hemWave);
  const y = (a,b) => b + weight(b) * (p.hemY + p.hemWave * a / 15);
  for (const panel of seam) {
    c.beginPath();
    for (const [op,a,b,d,e,f,g] of panel.commands) {
      if (op === 'M') c.moveTo(x(a,b),y(a,b));
      else if (op === 'L') c.lineTo(x(a,b),y(a,b));
      else if (op === 'Q') c.quadraticCurveTo(x(a,b),y(a,b),x(d,e),y(d,e));
      else if (op === 'C') c.bezierCurveTo(x(a,b),y(a,b),x(d,e),y(d,e),x(f,g),y(f,g));
      else c.closePath();
    }
    if (panel.fill && panel.fill !== 'none') { c.fillStyle = panel.fill; c.fill(); }
    if (panel.stroke && panel.stroke !== 'none') { c.strokeStyle = panel.stroke; c.lineWidth = panel.width; c.stroke(); }
  }
}

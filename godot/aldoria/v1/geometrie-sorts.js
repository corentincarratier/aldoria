// Géométrie en unités du monde, commune à la visée et au lancer dans la V1 et sa référence HTML.
function spellEndpoint(p,point,spell){
  const angle=Math.atan2(point.y-p.y,point.x-p.x);
  const range=(spell.range||450)*1.45;
  const distance=Math.min(range,Math.hypot(point.x-p.x,point.y-p.y));
  return {angle,range,x:p.x+Math.cos(angle)*distance,y:p.y+Math.sin(angle)*distance};
}
function projectileShape(spell,rangeBonus){
  const recoil=spell.k==='recoil';
  return {
    r:recoil?12:spell.wide?14:spell.big?9:6,
    life:spell.arrow||recoil?1.3*(1+rangeBonus/100):2.1
  };
}

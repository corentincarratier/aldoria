// Simulation de GL6, en secondes et en unités du monde.
const IcePrison = (() => {
  const travel = 0.76;
  const clamp = t => Math.max(0, Math.min(1, t));
  // Le front dessiné et le rabattement des cibles suivent le même rayon.
  function radius(zone, progress) {
    return zone.r * (1 - 0.83 * clamp(progress));
  }
  function create(x, y, spell) {
    return { spell: 'GL6', prison: true, x, y, r: spell.r, t: 0, delay: 0,
      dur: travel + spell.freeze, from: 'p', inst: spell.dmg, el: spell.el,
      freeze: spell.freeze, caught: new Set(), done: false };
  }
  function advance(zone, dt, time, enemies, inside, step, hit) {
    if (zone.done) return;
    const front = radius(zone, zone.t / travel);
    for (const enemy of enemies) {
      if (enemy.hp <= 0 || enemy.dummy || !inside(zone, enemy)) continue;
      const distance = Math.hypot(enemy.x - zone.x, enemy.y - zone.y);
      if (distance + enemy.r < front && !zone.caught.has(enemy)) continue;
      zone.caught.add(enemy);
      enemy.iceWallUntil = time + dt * 1.5;
      const angle = Math.atan2(zone.y - enemy.y, zone.x - enemy.x);
      // Chaque pas utilise les collisions ordinaires du terrain.
      const move = Math.min(distance - front, dt * zone.r * 3);
      for (let left = move; left > 0.001; left -= 6) step(enemy, angle, Math.min(6, left));
    }
    if (zone.t < travel) return;
    zone.done = true;
    for (const enemy of enemies) {
      if (enemy.hp > 0 && (zone.caught.has(enemy) || inside(zone, enemy))) {
        hit(enemy, zone.inst, zone.el, { freeze: zone.freeze });
      }
    }
    zone.caught.clear();
  }
  return Object.freeze({radius, travel, create, advance});
})();

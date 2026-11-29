// Les entrées, dégâts et temps de recharge restent pilotés par les règles V1.
const carmin = window.parent.herosCarmin;
const drawStandardHero = drawHero;
const nativeFireShot = fireShot;
const nativeFrame = godotFrame;
const carminWeapons = [['arme-epee', 'C'], ['arme-arc', 'R']];
godotFrame = function() {
  const frame = nativeFrame();
  if (frame.active && carminWeapons.some(([,code]) => code === weaponClass())) frame.paused = true;
  return frame;
};
let arrowsReleased = 0, player = null, region = null, selected = null;
fireShot = function(kind, heavy) {
  const release = kind === 'rng' && !!G.chg;
  nativeFireShot(kind, heavy);
  if (release) arrowsReleased++;
};
for (const [id, code] of carminWeapons) {
  document.getElementById(id).onclick = () => {
    if (!G || G.paused || G.mapOpen || G.over) return;
    setWeapon(code);
    persist();
    cv.focus({preventScroll:true});
  };
}

function castPose(p) {
  if (p.chan && G.slots[p.chan.i] === 'TE8') {
    return {id:'spell-quake', age:.46*(1-p.chan.t/p.chan.dur), face:p.face};
  }
  const f = G.F.findLast(f => f.type === 'skillMotion' && (f.id === 'TE8' || f.id === 'AI8'));
  if (!f) return null;
  // Le contact du Séisme clôt la canalisation. La Tornade part instantanément
  // dans la V1 : son geste commence sur l'ouverture, puis revient à la garde.
  return f.id === 'TE8'
    ? {id:'spell-quake', age:.46+f.t*.62/f.dur, face:f.angle}
    : {id:'spell-tornado', age:.54+f.t*.64/f.dur, face:f.angle};
}
drawHero = function(c, p) {
  const w = weaponClass();
  if (w !== selected) {
    for (const [id, code] of carminWeapons) {
      const button = document.getElementById(id);
      button.setAttribute('aria-pressed', String(w === code));
      button.disabled = !weaponsAvail().includes(code);
    }
    selected = w;
  }
  if (p !== player || G.zid !== region) {
    carmin.reset();
    player = p;
    region = G.zid;
  }
  if (w !== 'C' && w !== 'R') {
    drawStandardHero(c, p);
    return;
  }
  c.save();
  c.globalAlpha *= (p.buffs.shadow || p.buffs.invis) ? .4 : p.sneak ? .7 : 1;
  carmin.draw(c, {
    x:p.x, y:p.y, time:G.t, face:p.face, weapon:w === 'R' ? 'bow' : 'sword', sneak:p.sneak,
    aiming:!!G.chg, pull:chargeInfo()?.fo ?? 0, shot:arrowsReleased, strike:p.swing || 0,
    swing:swingPhase(p), heavy:!!p.buffs.heavy, roll:p.roll ? Math.min(1,p.roll.t/.22) : 0,
    paused:G.paused, cast:castPose(p)
  });
  c.restore();
};

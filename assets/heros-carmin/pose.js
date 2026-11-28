// Repère du dessin : nord = -y. Le pont Godot V1 transmet face en radians (est = 0).
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function ease(a, b, value) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// L'appelant garde son horloge, ses appuis et ses événements. Le dessin ne les avance jamais.
export function readV1(state, equipment, observation = {}) {
  const weapon = equipment.main || (state.bow ? 'bow' : 'sword');
  let action = observation.action || 'idle';
  let phase = observation.phase || 0;
  if (state.roll > 0) {
    action = 'roll'; phase = 1 - state.roll;
  } else if (state.aiming) {
    action = weapon === 'bow' ? 'bow' : 'staff';
    phase = mix(.12, .64, clamp(state.pull));
  } else if (observation.released != null) {
    action = weapon === 'bow' ? 'bow' : 'staff';
    phase = mix(.65, 1, clamp(observation.released));
  } else if (state.swing > 0 || observation.meleeContact) {
    action = state.heavy ? 'heavy' : weapon;
    // La mêlée V1 résout ses contacts au clic. Entrer sur la pose de contact.
    phase = mix(.53, 1, clamp(state.swing || 0));
  }
  return {...observation, action, phase, weapon, off: equipment.off || '', face: state.face};
}

const swordKeys = [
  [0, .40, 14, -9, 0], [.24, 1.35, 18, -3, .24], [.39, 1.87, 17, 1, .43],
  [.53, -.08, 8, -19, -.10], [.75, -1.17, -2, -13, -.45], [1, .40, 14, -9, 0],
];
const heavyKeys = [
  [0, .40, 14, -9, 0], [.21, 1.48, 17, -2, .32], [.46, 2.23, 15, 3, .56],
  [.65, -.12, 6, -19, -.18], [.78, -1.45, -4, -10, -.57], [1, .40, 14, -9, 0],
];
const daggerKeys = [
  [0, .32, 14, -9, 0], [.23, .86, 16, -3, .24], [.53, -.22, 9, -21, -.12],
  [.70, -.48, 7, -16, -.25], [1, .32, 14, -9, 0],
];
const spearKeys = [
  [0, .28, 13, -6, 0], [.28, .61, 14, 2, .36], [.53, .03, 6, -17, -.40],
  [.67, -.03, 5, -19, -.38], [1, .28, 13, -6, 0],
];

function sampleKeys(keys, t, pose) {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const a = keys[i - 1], b = keys[i], u = ease(a[0], b[0], t);
  pose.wa = mix(a[1], b[1], u); pose.rx = mix(a[2], b[2], u);
  pose.ry = mix(a[3], b[3], u); pose.twist += mix(a[4], b[4], u);
}

// Relevé des pistes LIGHT/HEAVY de godot/brune/gestes.gd. Dans ce repère,
// la profondeur de main est -y et la droite du héros +x.
const bruneLight = [[0,.22,8,0],[.18,-.94,3,-.27],[.33,-1.52,2,-.42],
  [.49,-.10,15,.13],[.72,.95,10,.38],[1,.42,6,.03]];
const bruneHeavy = [[0,.32,7,0],[.11,-.39,4,-.15],[.23,-1.28,0,-.36],
  [.35,-2.04,-3,-.58],[.46,-2.26,-4,-.70],[.56,-1.55,3,-.53],
  [.65,-.14,16,.18],[.73,1.19,14,.51],[.86,1.63,8,.62],[1,.42,6,.04]];
function bruneStrike(p, t, heavy) {
  const track = heavy ? bruneHeavy : bruneLight;
  let i=1;
  while (i<track.length-1 && t>track[i][0]) i++;
  const a=track[i-1], b=track[i], w=ease(a[0],b[0],t);
  const blade=mix(a[1],b[1],w);
  p.twist=mix(a[3],b[3],w);
  p.rx=5.8+Math.sin(blade)*6; p.ry=-(mix(a[2],b[2],w)+2);
  p.wa=blade-p.twist;
  p.bladeLength=heavy?1:27/31;
}

export function solvePose(frame, p = {}) {
  const t = clamp(frame.phase || 0), time = frame.time || 0;
  const speed = clamp(frame.speed || 0), cycle = (frame.stride || 0) * TAU;
  const breath = Math.sin(time * TAU / 2.65);
  const step = Math.cos(cycle) * speed;
  const body = frame.bodyFace ?? frame.face, travel = (frame.heading ?? body) - body;
  p.face = body; p.headTurn = angleDiff(frame.face, body) * .76;
  p.travel = travel; p.step = step; p.speed = speed; p.cycle = cycle;
  p.hip = clamp(angleDiff(frame.heading ?? body, body), -.54, .54) * speed + step * .12;
  p.twist = -step * .15 + breath * .018;
  p.lx = -18.5 - .7 * breath; p.ly = -4.5 + step * 4.3;
  p.rx = 18.2 + .35 * breath; p.ry = -8 - step * 4.3;
  p.bladeLength = 1; p.wa = .40 + step * .13; p.ba = -.65 - step * .12;
  p.roll = 0; p.reach = 0; p.breath = breath; p.dip = 0; p.pull = 0; p.arrow = false;
  p.off = frame.off || ''; p.weapon = frame.weapon || 'sword';
  p.hemX = clamp((frame.hemSide || 0) - Math.sin(travel) * speed * 6, -13, 13);
  p.hemY = clamp((frame.hemBack || 0) + Math.cos(travel) * speed * 5, -5, 8);
  p.hemWave = .52 * breath + Math.sin(cycle - .82) * speed * 1.3;
  const a = frame.action;
  p.openRight = a === 'bow' && t >= .65 && t < .9;
  p.openLeft = a === 'cast' && t > .31 && t < .85;
  if (a === 'sword' || a === 'heavy' || a === 'dagger' || a === 'spear') {
    const keys = {sword:swordKeys, heavy:heavyKeys, dagger:daggerKeys, spear:spearKeys}[a];
    sampleKeys(keys, t, p);
    if (frame.brune) bruneStrike(p, t, a === 'heavy');
    else if (a === 'spear') p.wa -= p.twist;
    const effort = Math.sin(Math.PI * t);
    p.lx -= effort * 2; p.ly += effort * 2;
    p.hemX += Math.sin(TAU * (t - .10)) * effort * (a === 'heavy' ? 9 : 4.8);
    p.dip = effort * .085;
    if (a === 'heavy' || a === 'spear') {
      const d = a === 'spear' ? 9 : 4.5, join = ease(0, .21, t) * (1 - ease(.78, 1, t));
      p.lx = mix(p.lx, p.rx - d * Math.sin(p.wa), join);
      p.ly = mix(p.ly, p.ry + d * Math.cos(p.wa), join);
    }
    if (a === 'dagger') p.ly -= 8 * Math.sin(Math.PI * ease(.52, 1, t));
  } else if (a === 'bow' || a === 'staff') {
    const aim = ease(0,.44,t) * (1 - ease(.73,1,t));
    const draw = ease(.12,.64,t);
    const recoil = t < .65 ? 0 : 1 - ease(.65,.87,t);
    p.twist += aim * .34; p.dip = aim * .05;
    if (a === 'bow') {
      p.ba = mix(p.ba, -.025 - p.twist, aim);
      p.lx = mix(p.lx, 1.8, aim); p.ly = mix(p.ly, -21, aim);
      p.pull = t < .65 ? draw : 0;
      const nock = 6 + 13 * draw;
      p.rx = mix(p.rx, p.lx - Math.sin(p.ba) * nock + recoil * 5, aim);
      p.ry = mix(p.ry, p.ly + Math.cos(p.ba) * nock + recoil * 3, aim);
      p.arrow = t >= .12 && t < .65;
    } else {
      p.wa = mix(.4, -.25, aim) + recoil * .38;
      p.ry -= 8 * aim - 4 * recoil;
      p.lx += 9 * aim; p.ly -= 10 * aim;
    }
    p.hemX += aim * 2.8 - recoil * 3.2;
  } else if (a === 'parry' || a === 'cast' || a === 'hurt') {
    const guard = ease(0,.24,t) * (1 - ease(.69,1,t));
    if (a === 'parry') {
      p.lx += 9 * guard; p.ly -= 11 * guard; p.twist += .29 * guard;
      p.wa -= 1.38 * guard; p.ry -= 4 * guard; p.dip = .12 * guard;
    } else if (a === 'cast') {
      const send = ease(.39,.54,t) * (1 - ease(.66,1,t));
      p.lx += 7 * guard; p.ly += 3 * guard - 16 * send;
      p.twist += guard * .25 - send * .45; p.wa += guard * .40;
      p.hemX += guard * 3 - send * 6;
    } else {
      const impact = ease(0,.11,t) * (1 - ease(.17,.78,t));
      p.dip = impact * .24; p.twist -= .39 * impact; p.ry += 8 * impact;
      p.ly -= 3 * impact; p.hemY -= impact * 4; p.wa += impact * .55;
    }
  } else if (a === 'roll') {
    p.roll = t;
    const tuck = Math.pow(Math.sin(Math.PI * t), .85);
    p.dip = tuck * .48; p.twist -= tuck * .39;
    p.rx -= tuck * 6; p.ry += tuck * 5; p.lx += tuck * 6;
    p.wa += tuck * 1.16; p.hemY -= tuck * 7;
    p.hemX += 5 * Math.sin(TAU * t) * tuck;
  }
  p.hx = step * .56 + p.twist * 1.55;
  p.hy = -3.5 + p.dip * 11 - breath * .44;
  return p;
}

import {readMantle, drawMantle} from './cape.js';
import {clamp, TAU} from './pose.js';

const XMLNS = 'http://www.w3.org/2000/svg';

// Préparer les pièces à la résolution d'inspection une seule fois, y compris les armes inactives.
export async function preparePieces(source, resolution = 12) {
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  if (svg.localName !== 'svg') throw new Error('La planche de dessin est illisible.');
  const defs = svg.querySelector('defs'), measure = document.createElementNS(XMLNS, 'svg');
  measure.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden';
  document.body.append(measure);
  try {
    const pieces = {mantle:readMantle(defs.querySelector('#cape-etude'))};
    await Promise.all(Array.from(defs.children).filter(g => g.id && g.id !== 'cape-etude' && g.localName === 'g').map(async g => {
      const copy = document.importNode(g, true);
      measure.append(copy);
      const box = copy.getBBox(), x = Math.floor(box.x - 1.5), y = Math.floor(box.y - 1.5);
      const w = Math.ceil(box.x + box.width + 1.5) - x, h = Math.ceil(box.y + box.height + 1.5) - y;
      const sheet = document.createElementNS(XMLNS,'svg');
      sheet.setAttribute('viewBox',[x,y,w,h].join(' '));
      sheet.setAttribute('width',w*resolution); sheet.setAttribute('height',h*resolution);
      sheet.append(copy.cloneNode(true));
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(sheet)], {type:'image/svg+xml'}));
      try {
        const image = new Image(); image.src = url; await image.decode();
        const bitmap = document.createElement('canvas');
        bitmap.width = w*resolution; bitmap.height = h*resolution;
        bitmap.getContext('2d').drawImage(image,0,0);
        pieces[g.id] = {bitmap,x,y,w,h};
      } finally { URL.revokeObjectURL(url); }
    }));
    return pieces;
  } finally { measure.remove(); }
}

function stamp(c, parts, id, x, y, angle = 0, sx = 1, sy = 1) {
  const part = parts[id];
  if (!part) return;
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(sx,sy);
  c.drawImage(part.bitmap,part.x,part.y,part.w,part.h);
  c.restore();
}
function bone(c, parts, id, ax,ay,bx,by, length, side) {
  const dx = bx-ax, dy = by-ay;
  stamp(c,parts,id,ax,ay,Math.atan2(-dx,dy),side,Math.hypot(dx,dy)/length);
}
function arm(c,parts,side,sx,sy,hx,hy) {
  // Plier les coudes vers l'extérieur. Le raccourci apparent varie quand les mains se rapprochent.
  const dx = hx-sx, dy = hy-sy, d = Math.max(.1,Math.hypot(dx,dy));
  const bend = Math.min(5.1, Math.sqrt(Math.max(0,100-d*d*.25))*.70);
  const ex = sx+dx*.45-side*dy/d*bend, ey = sy+dy*.45+side*dx/d*bend;
  bone(c,parts,'upper-arm',sx,sy,ex,ey,10,side);
  bone(c,parts,'forearm',ex,ey,hx,hy,9,side);
}
function foot(c,parts,p,side) {
  const u = ((p.cycle/TAU+(side>0?.5:0))%1+1)%1;
  const swing = clamp((u-.5)*2), lift = Math.sin(Math.PI*swing)*p.speed;
  const reach = (u<.5 ? 1-4*u : -1+2*swing*swing*(3-2*swing)) * p.speed * 11.8;
  const strideX = Math.sin(p.travel)*reach, strideY = -Math.cos(p.travel)*reach;
  const tuck = Math.sin(Math.PI*p.roll);
  const x = side*(6.6+lift*1.8+tuck*2) + strideX*(1-tuck);
  const y = side*2.9 + 1.2 + strideY*(1-tuck) + tuck*Math.cos(p.roll*TAU+side*.7)*9;
  c.lineCap='round'; c.strokeStyle='#3f393a'; c.lineWidth=5.4;
  c.beginPath(); c.moveTo(side*4,2); c.quadraticCurveTo((x+side*5)/2, (y+5)/2,x,y); c.stroke();
  stamp(c,parts,'boot',x,y,clamp(p.travel,-.95,.95)*p.speed+side*.12,side*(1+.08*lift),1+.08*lift);
}
function bow(c,parts,p) {
  c.save(); c.translate(p.lx,p.ly); c.rotate(p.ba);
  const nock = 6 + p.pull*13;
  c.lineCap='round'; c.lineWidth=.57; c.strokeStyle='#5d5044';
  c.beginPath(); c.moveTo(-17,6); c.lineTo(0,nock); c.lineTo(17,6); c.stroke();
  stamp(c,parts,'bow',0,0);
  if (p.arrow) {
    c.strokeStyle='#72533d'; c.lineWidth=1; c.beginPath(); c.moveTo(0,nock+1); c.lineTo(0,nock-29); c.stroke();
    c.fillStyle='#697982'; c.beginPath(); c.moveTo(-1.5,nock-27.5); c.lineTo(0,nock-33); c.lineTo(1.6,nock-27.5); c.closePath(); c.fill();
    c.fillStyle='#af5653'; c.beginPath(); c.moveTo(-1.8,nock+1); c.lineTo(-1.4,nock-3.8); c.lineTo(0,nock-6); c.lineTo(1.6,nock-3); c.lineTo(1.6,nock+1); c.lineTo(0,nock-1); c.fill();
  }
  c.restore();
}

// Un rendu sans horloge et sans référence au jeu. L'appelant place le pivot aux coordonnées souhaitées.
export function drawHero(c,parts,p,shadow = false) {
  c.save(); c.rotate(p.face+Math.PI/2);
  if (shadow) {
    c.fillStyle='rgba(47,36,44,.15)'; c.beginPath(); c.ellipse(1,2,16,9,0,0,TAU); c.fill();
  }
  c.save(); c.rotate(p.hip); foot(c,parts,p,-1); foot(c,parts,p,1); c.restore();
  c.rotate(p.twist);
  c.scale(1+p.dip*.14,1-p.dip*.53);
  stamp(c,parts,'torso',0,.4);
  drawMantle(c,p,parts.mantle);
  const left = -12.6-p.breath*.23, right = 12.6+p.breath*.23;
  arm(c,parts,-1,left,-1,p.lx,p.ly);
  arm(c,parts,1,right,-1,p.rx,p.ry);
  stamp(c,parts,'pauldron',left,-1,-.07);
  // Le col est solidaire de l'épaule, l'agrafe indique l'avant lorsque les mains passent derrière.
  c.fillStyle='#772f41'; c.beginPath(); c.moveTo(-11,-3); c.quadraticCurveTo(-6,-9,7.4,-5.7);
  c.lineTo(8.8,-3.2); c.quadraticCurveTo(-1,-4.6,-9.7,1.9); c.closePath(); c.fill();
  if (p.weapon === 'bow') bow(c,parts,p);
  else stamp(c,parts,p.weapon,p.rx,p.ry,p.wa,1,p.bladeLength);
  if (p.off) stamp(c,parts,p.off,p.lx,p.ly,p.off==='shield' ? -.32 : -.44);
  stamp(c,parts,p.openRight ? 'hand-open' : 'hand',p.rx,p.ry,p.openRight ? 2.8 : p.weapon==='bow' ? -.18 : p.wa);
  if (p.off !== 'shield') stamp(c,parts,p.openLeft ? 'hand-open' : 'hand',p.lx,p.ly,p.openLeft ? -2.8 : p.weapon==='bow' ? p.ba+1.55 : -.45,-1);
  const headAngle = p.headTurn-p.twist*.62+p.step*.05;
  stamp(c,parts,'head',p.hx,p.hy,headAngle);
  stamp(c,parts,'hair',p.hx,p.hy,headAngle);
  // Le dos passe au-dessus de la nuque pendant le passage sur l'épaule.
  if (p.roll>.26 && p.roll<.78) {
    const fold = Math.sin((p.roll-.26)/.52*Math.PI);
    c.save(); c.translate(0,2); c.scale(.88, -fold*.62); drawMantle(c,p,parts.mantle); c.restore();
  }
  c.restore();
}

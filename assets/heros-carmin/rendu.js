import {readMantle, drawMantle} from './cape.js';
import {buildSkeleton} from './squelette.js';
import {TAU} from './pose.js';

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
function limbPiece(c,parts,id,a,b,length,side) {
  bone(c,parts,id,a.x,a.y,b.x,b.y,length,side);
}
function leg(c,parts,leg,side) {
  limbPiece(c,parts,'thigh',leg.base,leg.joint,12,side);
  limbPiece(c,parts,'shin',leg.joint,leg.tip,11,side);
  stamp(c,parts,'boot',leg.tip.x,leg.tip.y,leg.sole,side,.88);
}
function glove(c,parts,arm,side,open) {
  stamp(c,parts,open?'hand-open':'hand',arm.tip.x,arm.tip.y,arm.handAngle,side,arm.handScale);
}
function bow(c,parts,p,grip,drawHand) {
  c.save(); c.translate(grip.x,grip.y); c.rotate(p.ba);
  const nock = 6 + p.pull*13;
  // Tant que les doigts pincent la corde, son encoche est exactement au centre de la prise.
  const dx=drawHand.x-grip.x, dy=drawHand.y-grip.y;
  const nx=p.arrow ? dx*Math.cos(p.ba)+dy*Math.sin(p.ba) : 0;
  const ny=p.arrow ? -dx*Math.sin(p.ba)+dy*Math.cos(p.ba) : nock;
  c.lineCap='round'; c.lineWidth=.57; c.strokeStyle='#5d5044';
  c.beginPath(); c.moveTo(-17,6); c.lineTo(nx,ny); c.lineTo(17,6); c.stroke();
  stamp(c,parts,'bow',0,0);
  if (p.arrow) {
    c.translate(nx,ny-nock);
    c.strokeStyle='#72533d'; c.lineWidth=1; c.beginPath(); c.moveTo(0,nock+1); c.lineTo(0,nock-29); c.stroke();
    c.fillStyle='#697982'; c.beginPath(); c.moveTo(-1.5,nock-27.5); c.lineTo(0,nock-33); c.lineTo(1.6,nock-27.5); c.closePath(); c.fill();
    c.fillStyle='#af5653'; c.beginPath(); c.moveTo(-1.8,nock+1); c.lineTo(-1.4,nock-3.8); c.lineTo(0,nock-6); c.lineTo(1.6,nock-3); c.lineTo(1.6,nock+1); c.lineTo(0,nock-1); c.fill();
  }
  c.restore();
}

// Un rendu sans horloge et sans référence au jeu. L'appelant place le pivot aux coordonnées souhaitées.
export function drawHero(c,parts,p,shadow = false,cape = true) {
  c.save(); c.rotate(p.face+Math.PI/2);
  if (shadow) {
    c.fillStyle='rgba(47,36,44,.15)'; c.beginPath(); c.ellipse(1,2,16,9,0,0,TAU); c.fill();
  }
  const body=p.skeleton||buildSkeleton(p);
  const [left,right]=body.arms;
  leg(c,parts,body.legs[0],-1); leg(c,parts,body.legs[1],1);
  c.translate(body.cx,body.cy);
  c.rotate(p.twist); c.scale(1+p.dip*.14,1-p.dip*.53);
  stamp(c,parts,'torso',0,.4);
  if(cape)drawMantle(c,p,parts.mantle);
  // L’emmanchure passe sous l’épaulette. Le brassard recouvre le coude et s'arrête au poignet.
  limbPiece(c,parts,'upper-arm',left.base,left.joint,10,-1);
  limbPiece(c,parts,'upper-arm',right.base,right.joint,10,1);
  stamp(c,parts,'pauldron',left.base.x,left.base.y,-.07);
  limbPiece(c,parts,'forearm',left.joint,left.wrist,9,-1);
  limbPiece(c,parts,'forearm',right.joint,right.wrist,9,1);
  c.fillStyle='#772f41'; c.beginPath(); c.moveTo(-11,-3); c.quadraticCurveTo(-6,-9,7.4,-5.7);
  c.lineTo(8.8,-3.2); c.quadraticCurveTo(-1,-4.6,-9.7,1.9); c.closePath(); c.fill();
  if (p.weapon==='bow') bow(c,parts,p,left.tip,right.tip);
  else stamp(c,parts,p.weapon,right.tip.x,right.tip.y,p.wa,1,p.bladeLength);
  glove(c,parts,right,1,p.openRight||p.weapon==='none');
  if (p.off) stamp(c,parts,p.off,left.tip.x,left.tip.y,p.off==='shield'?-.32:-.44);
  if (p.off!=='shield') glove(c,parts,left,-1,p.openLeft||(!p.off&&p.weapon!=='bow'&&!p.twoHanded));
  const headAngle = p.headTurn-p.twist*.62+p.step*.05;
  stamp(c,parts,'head',p.hx,p.hy,headAngle);
  stamp(c,parts,'hair',p.hx,p.hy,headAngle);
  c.restore();
}

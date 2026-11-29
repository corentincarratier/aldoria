// Prises et appuis dans la géométrie de l’atelier. Une unité vaut un pixel à ×1.
import assert from 'node:assert/strict';
import {presentationBody,weaponClips,weaponPhaseLabel,weaponWalkTime} from '../../assets/heros-carmin/gestes-armes.js';
import {accessoryFaces,bowBraceHeight} from '../../assets/heros-carmin/accessoires.js';
import {costumeFaces} from '../../assets/heros-carmin/costume-volume.js';

const distance=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,`${a} / ${b}`);
const cases=['sword-walk','strafe','daggers','daggers-walk','staff','staff-walk'];
let frames=0, maxSlip=0, minHeight=Infinity;
for(const id of cases) {
  const clip=weaponClips[id],phases=new Set();
  for(const travel of [0,Math.PI/2,-Math.PI/2,Math.PI])for(const pace of [.75,1,1.25]) {
    const options={refined:true,charge:.35,aim:-travel,pace};
    let previous;
    for(let n=0;n<=Math.round(clip.duration*120);n++) {
      const t=n/120,b=presentationBody(id,t,travel,clip.weapon,options);
      phases.add(weaponPhaseLabel(id,t));
      for(const a of b.arms) {
        near(distance(a.base,a.joint),10.2);near(distance(a.joint,a.wrist),10);
      }
      const held=clip.weapon==='bow'?0:1;
      near(distance(b.arms[held].hold.point(0,0,0),b.prop.grip),0);
      if(b.prop.kind==='daggers')near(distance(b.arms[0].hold.point(0,0,0),b.prop.other.grip),0);
      for(let side=0;side<2;side++) {
        const a=previous?.legs[side],foot=b.legs[side];
        if(!a?.contact||!foot.contact)continue;
        const drift=Math.min(...[2.8,-7.45].map(y=>distance(a.bootPoint(0,y,-2.7),foot.bootPoint(0,y,-2.7))));
        maxSlip=Math.max(maxSlip,drift);
        assert(drift<1e-5,id+' appui mobile à '+t+' s');
      }
      if(b.prop.kind==='staff'||b.prop.kind==='daggers')accessoryFaces(b,(a,c,d)=>{
        minHeight=Math.min(minHeight,a[2],c[2],d[2]);
        assert(Math.min(a[2],c[2],d[2])>0,id+' accessoire sous le sol');
      });
      previous=b;frames++;
    }
  }
  assert(phases.size>=3);
}
for(const t of [0,2.10]) {
  // Deux appuis suffisent au tir latéral pour viser derrière puis retrouver
  // la marche. Les deux chevilles coïncident aux deux raccords.
  const options={refined:true,aim:-Math.PI,pace:1};
  const shot=presentationBody('strafe',t,Math.PI,'bow',options);
  const walk=presentationBody('walk',weaponWalkTime('strafe',t),Math.PI,'bow',options);
  shot.legs.forEach((leg,i)=>near(distance(leg.ankle,walk.legs[i].ankle),0));
}
for(const id of ['bow','strafe'])for(const travel of [0,-Math.PI/2,Math.PI]) {
  const release=id==='bow'?.83:1.20;
  for(const charge of [0,.25,.5,.75,1]) {
    const options={aim:-travel,refined:true,charge};
    const b=presentationBody(id,release,travel,'bow',options),{nock,grip,axis,arrow,draw}=b.prop;
    near(draw,charge);near(distance(nock,b.arms[1].hold.point(0,0,0)),0);
    near(distance(nock,arrow.tail),0);near(Math.atan2(axis[0],-axis[1]),0);
    near(distance(nock,grip),bowBraceHeight+(21.4-bowBraceHeight)*charge,.15);
    const free=presentationBody(id,release+.05,travel,'bow',options).prop.arrow;
    near(distance(free.tail,nock.map((x,i)=>x+17.5*axis[i])),0);
  }
}
// L’arête doit effectivement franchir l’intérieur de la face. La corde
// peut tangenter le brassard ; une pénétration transversale le traverserait.
const sub=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a.reduce((sum,v,k)=>sum+v*b[k],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function surface(points,part) {
  const [a,b,c]=points,ab=sub(b,a),ac=sub(c,a),normal=cross(ab,ac),length=Math.hypot(...normal);
  return {points,part,ab,ac,normal:length?normal.map(v=>v/length):[0,0,0],
    bounds:a.map((_,k)=>[Math.min(a[k],b[k],c[k]),Math.max(a[k],b[k],c[k])])};
}
function crossed(edges,face) {
  const {ab,ac,normal}=face;
  const offsets=edges.points.map(p=>sub(p,face.points[0])),depth=offsets.map(p=>dot(p,normal));
  for(let i=0;i<3;i++) {
    const j=(i+1)%3;
    if(Math.min(depth[i],depth[j])>=-.045||Math.max(depth[i],depth[j])<=.045)continue;
    const t=depth[i]/(depth[i]-depth[j]),hit=offsets[i].map((x,k)=>x+t*(offsets[j][k]-x));
    const d=dot(ab,ab)*dot(ac,ac)-dot(ab,ac)**2;
    const u=(dot(hit,ab)*dot(ac,ac)-dot(hit,ac)*dot(ab,ac))/d;
    const v=(dot(hit,ac)*dot(ab,ab)-dot(hit,ab)*dot(ab,ac))/d;
    if(u>1e-5&&v>1e-5&&u+v<1-1e-5)return true;
  }
  return false;
}
for(const [id,times] of [['strafe',[.4,.60,1.2,1.25,1.63,1.92]],
  ['daggers-walk',[.43,.70,1.11]],['staff-walk',[.25,.35,1.12]]]) {
  for(const travel of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const t of times) {
    const b=presentationBody(id,t,travel,weaponClips[id].weapon,{refined:true,aim:-travel,charge:1});
    const worn=[];
    costumeFaces(b,(a,b,c,color,part)=>worn.push(surface([a,b,c],part)));
    accessoryFaces(b,(a,c,d,color,part)=>{
      const gear=surface([a,c,d],part);
      for(const target of worn) {
        if(target.part==='mainD'&&['dagueD','baton','corde','fleche'].includes(part))continue;
        if(target.part==='mainG'&&['dagueG','arc','corde','fleche'].includes(part))continue;
        if(gear.bounds.some(([lo,hi],k)=>lo>target.bounds[k][1]||hi<target.bounds[k][0]))continue;
        assert(!crossed(gear,target)&&!crossed(target,gear),[id,t,part,target.part].join(' / '));
      }
    });
  }
}
console.log(`${frames} poses armées. Dérive maximale d’appui ${maxSlip.toExponential(2)}, garde minimale des dagues et du bâton ${minHeight.toFixed(2)}.`);

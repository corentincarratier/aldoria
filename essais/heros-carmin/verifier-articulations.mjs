// Depuis la racine du dépôt : node essais/heros-carmin/verifier-articulations.mjs
import assert from 'node:assert/strict';
import {clips} from './sequences.js';
import {createTake,sampleTake} from './prise.js';

const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
let frames=0,maxContact=0,maxGrip=0,maxSlide=0;
for(const [id,clip] of Object.entries(clips)) {
  for(let direction=0;direction<8;direction++) {
    const take=createTake(), previous=[{},{}];
    const gear={main:clip.weapon||'sword',off:clip.off||''};
    for(let n=0;n<=Math.ceil(clip.duration*120)*2;n++) {
      const p=sampleTake(take,id,n/120,-Math.PI/2,(direction-2)*Math.PI/4,gear);
      assert(p.cloth.every(Number.isFinite));
      assert(p.cloth.slice(0,6).every(x=>x===0),'Une attache de cape a glissé');
      for(let i=0;i<2;i++) {
        const arm=p.skeleton.arms[i],leg=p.skeleton.legs[i],foot=take.supports.feet[i];
        for(const [limb,lengthA,lengthB] of [[arm,15.7,15.3],[leg,15,16]]) {
          assert(Math.abs(length(limb.base,limb.joint)-lengthA)<1e-6);
          assert(Math.abs(length(limb.joint,limb.tip)-lengthB)<1e-6);
        }
        assert(Math.abs(length(arm.wrist,arm.tip)-.19*15.3)<1e-6);
        maxGrip=Math.max(maxGrip,Math.hypot(arm.tip.x-(i?p.rx:p.lx),arm.tip.y-(i?p.ry:p.ly)));
        if(foot.support && !p.roll) maxContact=Math.max(maxContact,Math.hypot(leg.tip.x-foot.local.x,leg.tip.y-foot.local.y));
        if(foot.support && previous[i].support) {
          maxSlide=Math.max(maxSlide,Math.hypot(foot.world.x-previous[i].x,foot.world.y-previous[i].y));
        }
        previous[i]={x:foot.world.x,y:foot.world.y,support:foot.support};
      }
      frames++;
    }
  }
}
assert(maxContact<1e-5,'Écart de la cheville avec sa cible au sol : '+maxContact);
assert(maxSlide<1e-7,'Glissement d’un appui : '+maxSlide);
assert(maxGrip<.5,'Prise hors de portée : '+maxGrip);
const gear={main:'sword'},sample=(take,t)=>sampleTake(take,'turn',t,0,0,gear);
const direct=createTake(), live=createTake();
for(let n=0;n<=270;n+=2) sample(live,n/120);
assert.deepEqual([...sample(direct,2.25).cloth],[...live.pose.cloth]);
sample(direct,.25);assert.deepEqual([...sample(direct,2.25).cloth],[...live.pose.cloth]);
const stopped=createTake(),p=sample(stopped,2.36),x=p.rootX,y=p.rootY,startHem=[...p.cloth.slice(-6)];
const later=sample(stopped,2.52);
assert.equal(later.rootX,x);assert.equal(later.rootY,y);
const settling=Math.max(...startHem.map((value,i)=>Math.abs(value-later.cloth[24+i])));
assert(settling>.15,'L’ourlet doit continuer à bouger après le freinage');
console.log({frames,maxContact,maxSlide,maxGrip,settling});

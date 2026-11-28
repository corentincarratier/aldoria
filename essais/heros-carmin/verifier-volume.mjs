import assert from 'node:assert/strict';
import {studyBody, durations} from '../../assets/heros-carmin/locomotion.js';
import {costumeFloor} from '../../assets/heros-carmin/costume-volume.js';

const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const near=(actual,expected,tolerance=1e-6)=>assert(Math.abs(actual-expected)<tolerance,`${actual} ≠ ${expected}`);
let samples=0;
for(const [id,duration] of Object.entries(durations)) {
  for(const travel of [0,Math.PI/2,-Math.PI/2,Math.PI]) {
    for(let n=0;n<=duration*120;n++) {
      const b=studyBody(id,n/120,.53,travel);
      for(const a of b.arms){near(distance(a.base,a.joint),10.2);near(distance(a.joint,a.wrist),10);}
      for(const l of b.legs){near(distance(l.base,l.joint),14);near(distance(l.joint,l.ankle),14);}
      if(b.roll!==null)near(costumeFloor(b),0);
      samples++;
    }
  }
}
const scheduled=t=>studyBody('take',t);
const support=b=>b.legs[0].bootPoint(0,-5.7,-2.7);
const pivot=support(scheduled(4.54));
for(let i=0;i<=50;i++)near(distance(support(scheduled(4.54+i/120)),pivot),0);
const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const orientations=b=>[bearing(b.arms[0].base,b.arms[1].base),bearing(b.legs[0].base,b.legs[1].base)];
const old=orientations(scheduled(4.54)),first=orientations(scheduled(4.54+1/60));
for(let i=0;i<2;i++)assert(first[i]-old[i]>.005);

for(const [t,part] of [[.24,'botteD'],[.48,'epauleD'],[.60,'torse'],[.69,'bassin'],[.78,'botteD']]) {
  const byPart={};
  costumeFloor(studyBody('roll',t),byPart);
  near(byPart[part],0);
}
const inverted=studyBody('roll',.60);
for(const l of inverted.legs)assert(l.ankle[2]>inverted.hipPoint(0,0,0)[2]);
assert(studyBody('run',.25).legs.every(l=>!l.contact));
for(const k of [0,1])assert(distance(scheduled(7.67).legs[k].ankle,scheduled(8.59).legs[k].ankle)<.1);
console.log(samples+' poses, longueurs, pivot, suspension, contacts épaule–dos–hanche–pied et repos final vérifiés.');

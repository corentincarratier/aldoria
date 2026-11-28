import assert from 'node:assert/strict';
import {studyBody, durations} from '../../assets/heros-carmin/locomotion.js';
import {presentationBody,weaponClips,weaponWalkTime} from '../../assets/heros-carmin/gestes-armes.js';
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

let armedSamples=0, maxSlide=0, maxGrip=0;
for(const [id,clip] of Object.entries(weaponClips))for(let direction=0;direction<8;direction++) {
  const travel=direction*Math.PI/4;
  let previous=null;
  for(let n=0;n<=Math.round(clip.duration*120);n++) {
    const t=n/120,body=presentationBody(id,t,travel),prop=body.prop;
    const neutral=studyBody(clip.moving?'walk':'idle',weaponWalkTime(id,t),0,travel);
    const palm=body.arms[clip.weapon==='bow'?0:1].hold.point(0,0,0);
    maxGrip=Math.max(maxGrip,distance(palm,prop.grip));
    if(id==='heavy')near(distance(body.arms[0].socket,prop.grip.map((v,i)=>v-3.35*prop.axis[i])),0);
    if(id==='strafe'&&t>=.60&&t<=1.20) {
      near(distance(body.arms[1].hold.point(0,0,0),prop.nock),0);
      near(distance(prop.arrow.tail,prop.nock),0);
    }
    for(let i=0;i<2;i++) {
      const arm=body.arms[i],foot=body.legs[i],other=neutral.legs[i];
      near(distance(arm.base,arm.joint),10.2);near(distance(arm.joint,arm.wrist),10);
      near(distance(foot.ankle,other.ankle),0);
      const old=previous?.legs[i];
      if(old?.contact&&foot.contact) {
        // Pendant le déroulé, le contact immobile passe du talon à l'avant-pied.
        const drift=[2.8,-7.45].map(y=>distance(foot.bootPoint(0,y,-2.7),old.bootPoint(0,y,-2.7)));
        maxSlide=Math.max(maxSlide,Math.min(...drift));
      }
    }
    previous=body;armedSamples++;
  }
}
near(maxGrip,0);near(maxSlide,0);
const release=presentationBody('strafe',1.20,Math.PI/2).prop;
const after=presentationBody('strafe',1.25,Math.PI/2);
assert(distance(after.arms[1].socket,after.prop.nock)>8);
near(distance(after.prop.arrow.tail,release.nock.map((v,i)=>v+350*.05*release.axis[i])),0);
console.log({armedSamples,maxGrip,maxSlide});

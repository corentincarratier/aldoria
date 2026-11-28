import assert from 'node:assert/strict';
import {studyBody, durations, rollKeys, takeRollStart} from '../../assets/heros-carmin/locomotion.js';
import {presentationBody,weaponClips,weaponWalkTime,restPorts} from '../../assets/heros-carmin/gestes-armes.js';
import {createDrape,stepDrape,drapeFaces} from '../../assets/heros-carmin/drape.js';
import {costumeFloor,pauldronBackPlane,pauldronFaces} from '../../assets/heros-carmin/costume-volume.js';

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

for(const [t,part] of [[rollKeys[2],'botteD'],[rollKeys[4],'epauleD'],[rollKeys[5],'torse'],[.404,'bassin'],[rollKeys[6],'botteD']]) {
  const byPart={};
  costumeFloor(studyBody('roll',t),byPart);
  near(byPart[part],0);
}
const inverted=studyBody('roll',rollKeys[5]);
for(const l of inverted.legs)assert(l.ankle[2]>inverted.hipPoint(0,0,0)[2]);
assert(studyBody('run',.25).legs.every(l=>!l.contact));
for(const k of [0,1])assert(distance(scheduled(takeRollStart+durations.roll+.001).legs[k].ankle,scheduled(8.59).legs[k].ankle)<.1);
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


for(const [id,port] of Object.entries(restPorts)) {
  for(const t of [0,.75,1.5,2.25]) {
    const body=presentationBody(id,t,0),hand=body.arms[port.weapon==='sword'?1:0];
    near(distance(hand.hold.point(0,0,0),body.prop.grip),0);
    near(distance(body.root,[0,0,0]),0);
    if(port.weapon==='bow')assert.equal(body.prop.arrow,null);
  }
}
for(const weapon of ['none','sword','bow']) {
  const poses=Array.from({length:73},(_,i)=>presentationBody('run',i/120,0,weapon));
  for(const side of [0,1])for(const [joint,minSwing] of [['base',2],['joint',6],['wrist',8]]) {
    const forward=poses.map(body=>body.arms[side][joint][1]-body.root[1]);
    assert(Math.max(...forward)-Math.min(...forward)>minSwing,weapon+' '+side+' '+joint);
  }
}
// Le plan tangent inclut la marge de la coque. Les ornements de la cape
// sont émis par drapeFaces et doivent également rester du côté de l'étoffe.
for(const id of ['sword-walk','heavy','strafe','roll','turn']) {
  const cloth=createDrape(),duration=weaponClips[id]?.duration??durations[id];
  for(let tick=0;tick<=Math.round(duration*120);tick++) {
    const body=presentationBody(id,tick/120,id==='strafe'?Math.PI/2:0);
    stepDrape(cloth,body,tick?1/120:0);
    const {normal,offset}=pauldronBackPlane(body);
    const gap=p=>p.reduce((sum,v,i)=>sum+v*normal[i],0)-offset;
    let closestSurface=-Infinity;
    pauldronFaces(body,(a,b,c)=>{closestSurface=Math.max(closestSurface,gap(a),gap(b),gap(c));});
    near(closestSurface,-.30);
    for(const p of cloth.points)assert(gap(p)>-1e-5,id+' tissu/coque');
    drapeFaces(cloth,(a,b,c)=>{
      for(const p of [a,b,c])assert(gap(p)>-.29,id+' broderie/coque');
    });
  }
}
console.log('Six propositions, prises des mains, balancier des deux bras et séparation cape–épaulière vérifiés.');

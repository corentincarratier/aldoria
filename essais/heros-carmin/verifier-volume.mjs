import assert from 'node:assert/strict';
import {studyBody, durations, rollKeys, takeRollStart} from '../../assets/heros-carmin/locomotion.js';
import {presentationBody,weaponClips,weaponWalkTime,restPorts} from '../../assets/heros-carmin/gestes-armes.js';
import {createDrape,stepDrape,drapeFaces,collarAnchorIndices,collarFoldIndices} from '../../assets/heros-carmin/drape.js';
import {costumeFloor,pauldronBackPlane,pauldronCollarPlane,pauldronFaces} from '../../assets/heros-carmin/costume-volume.js';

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
const capeStudy=t=>presentationBody('cape-study',t,0,'sword');
const stopped=capeStudy(6.50);
for(let tick=0;tick<=durations['cape-study']*120;tick++) {
  const t=tick/120,body=capeStudy(t);
  assert.equal(body.roll,null);assert.equal(body.prop.kind,'sword');
  const feet=t<6.5?scheduled(t):stopped;
  for(const side of [0,1])near(distance(body.legs[side].ankle,feet.legs[side].ankle),0);
  if(t>=6.5) {
    near(body.speed,0);near(distance(body.root,stopped.root),0);
    assert(body.legs.every(leg=>leg.contact));
  }
}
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


// Une prise commence et se termine dans la pose portée réellement par le repos équipé.
const slash=t=>presentationBody('sword',t,0);
for(const time of [0,weaponClips.sword.duration]) {
  const atRest=presentationBody('idle',time,0,'sword'),inTake=slash(time);
  near(distance(inTake.prop.grip,atRest.prop.grip),0,.1);
  near(distance(inTake.prop.axis,atRest.prop.axis),0,.01);
}
const low=slash(0), raised=slash(.44), swung=slash(.77), returning=slash(1.16);
assert(raised.prop.grip[2]>returning.prop.grip[2]+2);
assert(returning.prop.grip[2]>low.prop.grip[2]+1);
assert(distance(raised.hipPoint(0,0,0),swung.hipPoint(0,0,0))>1);
assert(distance(raised.legs[0].joint,swung.legs[0].joint)>1);
assert(distance(raised.arms[0].tip,swung.arms[0].tip)>2);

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
// Une face de tissu doit rester entièrement du même côté de l'un des deux
// plans qui séparent la coque de l'empiècement et du grand pan, y compris à la jonction.
assert.equal(collarAnchorIndices.length,10);
for(const id of ['sword','sword-walk','heavy','strafe','roll','take','turn','cape-study']) {
  const cloth=createDrape(),duration=weaponClips[id]?.duration??durations[id];
  let initial,restHem;
  const movement=[0,0];
  for(let tick=0;tick<=Math.round(duration*120);tick++) {
    const body=presentationBody(id,tick/120,id==='strafe'?Math.PI/2:0,id==='cape-study'?'sword':'none');
    stepDrape(cloth,body,tick?1/120:0);
    const center=body.point(0,0,0);
    const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>body.point(...v).map((x,i)=>x-center[i]));
    const local=p=>axes.map(axis=>axis.reduce((s,v,i)=>s+v*(p[i]-center[i]),0));
    const tracked=[...collarAnchorIndices,...collarFoldIndices].map(i=>local(cloth.points[i]));
    if(tick===0)initial=tracked;
    if(id==='cape-study') {
      const hem=local(cloth.points.at(-4));
      if(tick===0)restHem=hem;
      // L'ourlet est encore en l'air quand le bassin s'arrête puis revient sur le dos.
      if(tick===Math.round(6.16*120))assert(distance(hem,restHem)>10);
      if(tick===duration*120)assert(distance(hem,restHem)<2);
    }
    collarAnchorIndices.forEach((_,i)=>near(distance(tracked[i],initial[i]),0));
    collarFoldIndices.forEach((_,i)=>{
      const j=collarAnchorIndices.length+i;
      movement[i]=Math.max(movement[i],distance(tracked[j],initial[j]));
    });
    const planes=[pauldronBackPlane(body),pauldronCollarPlane(body)];
    const gap=(p,plane)=>p.reduce((s,v,i)=>s+v*plane.normal[i],0)-plane.offset;
    for(const plane of planes) {
      let closest=-Infinity;
      pauldronFaces(body,(a,b,c)=>{closest=Math.max(closest,gap(a,plane),gap(b,plane),gap(c,plane));});
      near(closest,-.30);
    }
    drapeFaces(cloth,(a,b,c)=>{
      const separate=planes.some(pl=>Math.min(gap(a,pl),gap(b,pl),gap(c,pl))>-.05);
      assert(separate,id+' col/pan/coque à '+tick);
    });
  }
  if(id==='sword'||id==='take')assert(movement.every(d=>d>.35),id+' plis du col');
}
console.log('Six propositions, prises des mains, balancier des bras, dix coutures et séparation du col et du pan vérifiés.');

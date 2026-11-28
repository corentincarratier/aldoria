import assert from 'node:assert/strict';
import {studyBody, durations, rollKeys, takeRollStart} from '../../assets/heros-carmin/locomotion.js';
import {presentationBody,weaponClips,weaponWalkTime,restPorts} from '../../assets/heros-carmin/gestes-armes.js';
import {createDrape,stepDrape,drapeFaces,collarAnchorIndices,collarFoldIndices,shoulderAnchorIndices} from '../../assets/heros-carmin/drape.js';
import {costumeFaces,costumeFloor,pauldronBackPlane,pauldronCollarPlane,pauldronSeamPlanes,pauldronFaces} from '../../assets/heros-carmin/costume-volume.js';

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
// Une couture matérialise un point précis du même triangle du costume, pendant
// toute la prise. L'appariement vient du dessin au repos, indépendamment du solveur.
const subtract=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a.reduce((sum,v,k)=>sum+v*b[k],0);
function shouldersDrawn(body) {
  const shoulders=[[],[]];
  costumeFaces(body,(a,b,c,color,part)=>{
    if(part==='epauleG')shoulders[0].push([a,b,c]);
    if(part==='epauleD')shoulders[1].push([a,b,c]);
  });
  return shoulders;
}
function materialPoint(triangle,weights) {
  return triangle[0].map((_,k)=>triangle.reduce((sum,p,i)=>sum+p[k]*weights[i],0));
}
function matchClothToCostume(point,faces) {
  // Coordonnées barycentriques de la projection sur chaque face visible du patron.
  for(const [index,[a,b,c]] of faces.entries()) {
    const u=subtract(b,a),v=subtract(c,a),p=subtract(point,a);
    const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),up=dot(u,p),vp=dot(v,p);
    const det=uu*vv-uv*uv;
    if(det<1e-10)continue;
    const beta=(up*vv-vp*uv)/det,gamma=(vp*uu-up*uv)/det;
    const weights=[1-beta-gamma,beta,gamma];
    if(Math.min(...weights)>=-1e-7 && distance(point,materialPoint(faces[index],weights))<1e-6)
      return {index,weights};
  }
  assert.fail('Couture sans contact avec un triangle du costume rendu');
}
const atRest=presentationBody('idle',0,0,'sword'),restCloth=createDrape();
stepDrape(restCloth,atRest,0);
const restShoulders=shouldersDrawn(atRest);
function drawnCollar(cloth) {
  const faces=[];
  drapeFaces(cloth,(a,b,c)=>faces.push([a,b,c]),{yokeOnly:true});
  return faces;
}
const restCollar=drawnCollar(restCloth);
const armor=[];
pauldronFaces(atRest,(a,b,c)=>armor.push([a,b,c]));
assert.deepEqual(shoulderAnchorIndices.map(g=>g.length),[5,5]);
const stitches=shoulderAnchorIndices.flatMap((group,side)=>group.map(index=>{
  const point=restCloth.points[index];
  if(side===0)matchClothToCostume(point,armor);
  const face=restCollar.findIndex(tri=>tri.some(p=>distance(p,point)<1e-7));
  assert(face>=0,'La couture doit appartenir au col rendu');
  const corner=restCollar[face].findIndex(p=>distance(p,point)<1e-7);
  return {index,side,face,corner,material:matchClothToCostume(point,restShoulders[side])};
}));

// Une face de tissu doit rester entièrement du même côté de l'un des deux
// plans qui séparent la coque de l'empiècement et du grand pan, y compris à la jonction.
assert.equal(collarAnchorIndices.length,10);
for(const id of ['run','sword','sword-walk','heavy','strafe','roll','take','turn','cape-study']) {
  const cloth=createDrape(),duration=weaponClips[id]?.duration??durations[id];
  let initial,restHem,previousStitches,previousForward;
  let opposedSteps=0;
  const movement=[0,0];
  for(let tick=0;tick<=Math.round(duration*120);tick++) {
    const body=presentationBody(id,tick/120,id==='strafe'?Math.PI/2:0,id==='cape-study'?'sword':'none');
    stepDrape(cloth,body,tick?1/120:0);
    const supports=shouldersDrawn(body),collar=drawnCollar(cloth);
    const current=stitches.map(({index,side,face,corner,material},j)=>{
      const seam=collar[face][corner],skin=materialPoint(supports[side][material.index],material.weights);
      near(distance(seam,cloth.points[index]),0);
      assert(distance(skin,seam)<1e-6,id+' couture '+index+' hors du costume à '+tick);
      if(previousStitches) {
        const previous=previousStitches[j];
        const motion=subtract(skin,previous.skin);
        near(distance(subtract(seam,previous.seam),motion),0);
      }
      return {skin,seam:seam.slice()};
    });
    previousStitches=current;
    if(id==='run') {
      const forward=shoulderAnchorIndices.map(group=>
        group.reduce((sum,i)=>sum+cloth.points[i][1]-body.root[1],0)/group.length);
      if(previousForward&&(forward[0]-previousForward[0])*(forward[1]-previousForward[1])<-.0004)
        opposedSteps++;
      previousForward=forward;
    }
    const center=body.point(0,0,0);
    const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>body.point(...v).map((x,i)=>x-center[i]));
    const local=p=>axes.map(axis=>axis.reduce((s,v,i)=>s+v*(p[i]-center[i]),0));
    const tracked=[...collarAnchorIndices,...collarFoldIndices].map(i=>local(cloth.points[i]));
    if(tick===0)initial=tracked;
    if(id==='cape-study') {
      const hem=local(cloth.points.at(-4));
      if(tick===0)restHem=hem;
      // L'ourlet est encore en l'air quand le bassin s'arrête puis revient sur le dos.
      if(tick===Math.round(4.8*120)) {
        // Sur la même pose du pivot, l'ourlet lancé à la course conserve son inertie.
        const fresh=createDrape();stepDrape(fresh,body,0);
        assert(distance(cloth.points.at(-4),fresh.points.at(-4))>10);
      }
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
    const seamPlanes=pauldronSeamPlanes(body);
    const allPlanes=[...planes,...seamPlanes],closest=allPlanes.map(()=>-Infinity);
    pauldronFaces(body,(a,b,c)=>allPlanes.forEach((pl,j)=>{
      closest[j]=Math.max(closest[j],gap(a,pl),gap(b,pl),gap(c,pl));
    }));
    closest.forEach((g,j)=>near(g,j<planes.length?-.30:0));
    const sewnToLeather=new Set(shoulderAnchorIndices[0].map(i=>cloth.points[i]));
    drapeFaces(cloth,(a,b,c)=>{
      const triangle=[a,b,c];
      const outside=(pl,tolerance)=>triangle.every(p=>gap(p,pl)>=-tolerance);
      if(planes.some(pl=>outside(pl,.05)))return;
      assert(triangle.some(p=>sewnToLeather.has(p))&&seamPlanes.some(pl=>outside(pl,1e-6)),
        id+' col/pan/coque à '+tick);
    });
  }
  if(id==='run')assert(opposedSteps>duration*120/2,'Balancier opposé des coutures en course');
  if(id==='sword'||id==='take')assert(movement.every(d=>d>.35),id+' plis du col');
}
console.log('Six propositions, prises des mains, balancier des bras, dix attaches de nuque, deux coutures matérielles aux épaules et inertie de l’ourlet vérifiés.');

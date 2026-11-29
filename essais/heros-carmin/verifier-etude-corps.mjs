import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {costumeFaces,costumeFloor} from '../../assets/heros-carmin/costume-volume.js';
import {studyBody,studyDuration,rollPhaseAt,takeRollStart} from '../../assets/heros-carmin/locomotion.js';
import {capeMaterial} from '../../assets/heros-carmin/materiaux.js';

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function near(value,target,tolerance=1e-6){
  assert(Math.abs(value-target)<tolerance,`${value} ≠ ${target}`);
}
const sample=(id,t,options,travel=0)=>studyBody(id,t,0,travel,0,undefined,options);
const refined={refined:true};
function hashPose(id,t,options) {
  const hash=createHash('sha256'),body=studyBody(id,t,.37,.31,0,undefined,options);
  const put=data=>hash.update(JSON.stringify(data,(_,v)=>typeof v==='number'?Number(v.toFixed(5)):v));
  put([body.root,body.arms.map(a=>[a.base,a.joint,a.wrist,a.tip]),body.legs.map(l=>[l.base,l.joint,l.ankle,l.contact])]);
  costumeFaces(body,(a,b,c,color,part,uv)=>put([a,b,c,color,part,uv]));
  return hash.digest('hex');
}

// Empreintes du témoin e6dd5cd, indépendantes des palettes et du nombre de triangles de l'étude.
for(const [id,t,proof] of [
  ['idle',.65,'d31af7126e5ac984a846a295f39ab9045abc0478cd71e6a037802e4855b33113'],
  ['walk',.26,'29efd52318be77aa12117dc95ed5690017eaff733f97c7418c9e445de53290dd'],
  ['run',.41,'f47dbc0d88c95019c4eb0d03b2e05f11973d6db13dc8e55f806c28950849fd63'],
  ['roll',.215,'6265f07ff217618315d3e44dc65feb167def4c4728f9f4abde8e4adda423f0d1'],
  ['roll',.353,'a5258010d8ae44d984165386b43db4cf14ca3694ea781e738580fb1070af43f0'],
  ['take',4.65,'66a658b615db10e0bd29697bc5070be20b714a259e48c562635f1074f5bdce90'],
  ['take',6.38,'71f437c9493adac4d31e2700d323f81bb3f9465dce24481532a752b6c1cedc34']
]){
  assert.equal(hashPose(id,t),proof);
  assert.equal(hashPose(id,t,{refined:false,style:'mage',pace:1.3}),proof);
}

const center=sample('idle',0,refined);
let maxWeight=0,maxBreath=0,maxWrists=0;
for(let tick=0;tick<=318;tick++){
  const body=sample('idle',tick/120,refined);
  const hips=body.hipPoint(0,0,0),chest=body.point(0,0,0);
  maxWeight=Math.max(maxWeight,Math.abs(hips[0]-center.hipPoint(0,0,0)[0]));
  maxBreath=Math.max(maxBreath,Math.abs(chest[2]-hips[2]-(center.point(0,0,0)[2]-center.hipPoint(0,0,0)[2])));
  maxWrists=Math.max(maxWrists,distance(body.arms[0].wrist,center.arms[0].wrist));
  for(const [i,leg] of body.legs.entries()){
    assert(leg.contact);near(distance(leg.bootPoint(0,-2,-2.7),center.legs[i].bootPoint(0,-2,-2.7)),0);
  }
}
assert(maxWeight>.45&&maxWeight<.65&&maxBreath>.20&&maxBreath<.35&&maxWrists>maxWeight);
near(distance(center.point(0,0,0),sample('idle',2.65,refined).point(0,0,0)),0);

for(const [id,stride,velocity] of [['walk',44.16,46],['run',52.8,88]])for(const pace of [.75,1,1.15,1.35]){
  const options={...refined,pace},period=studyDuration(id,options);
  let previous,suspension=false,grounded=0;
  near(distance(sample(id,0,options,.31).root,sample(id,period,options,.31).root),stride);
  for(let tick=0;tick<=Math.ceil(period*120);tick++){
    const t=tick/120,body=sample(id,t,options,.31);
    near(body.speed,velocity*pace);
    near(body.phase,sample(id,t*pace,refined,.31).phase);
    near(distance(body.root,sample(id,t*pace,refined,.31).root),0);
    if(body.legs.every(l=>!l.contact))suspension=true;
    for(const [i,leg] of body.legs.entries()){
      near(distance(leg.base,leg.joint),14);near(distance(leg.joint,leg.ankle),14);
      if(!leg.contact||!previous?.legs[i].contact)continue;
      grounded++;
      const heelOrToe=[2.8,-7.45].map(y=>distance(leg.bootPoint(0,y,-2.7),previous.legs[i].bootPoint(0,y,-2.7)));
      near(Math.min(...heelOrToe),0);
    }
    previous=body;
  }
  assert(grounded>0);
  assert.equal(suspension,id==='run');
}

// La route reste rectiligne quand la visée change. La sole peut pivoter
// uniquement pendant sa phase libre, y compris aux grands angles.
for(const turn of [-2.70,2.70]){
  const stanceYawAt=(t,foot)=>turn*Math.max(0,Math.sin(Math.PI*Math.max(0,Math.min(1,t/2))))*(foot?.94:1);
  const options={...refined,stanceYawAt};let previous;
  for(let i=0;i<=240;i++){
    const t=i/120,body=sample('walk',t,options),forward=sample('walk',t,refined);
    near(distance(body.root,forward.root),0);near(body.yaw,stanceYawAt(t));
    for(const [j,leg] of body.legs.entries()){
      if(previous?.legs[j].contact&&leg.contact){
        near(Math.min(...[2.8,-7.45].map(y=>distance(leg.bootPoint(0,y,-2.7),previous.legs[j].bootPoint(0,y,-2.7)))),0);
      }
      near(distance(leg.base,leg.joint),14);near(distance(leg.joint,leg.ankle),14);
    }
    previous=body;
  }
}

near(studyDuration('roll'),.70);near(studyDuration('roll',refined),.58);
const phases=new Set();
for(const style of ['fighter','druid','archer','mage']){
  const options={refined:true,style};
  for(let n=0;n<=70;n++){
    const t=Math.min(.58,n/120),body=sample('roll',t,options);
    near(costumeFloor(body),0);phases.add(rollPhaseAt(t,options));
  }
  for(const [t,part,label] of [[.209,'epauleD','Appui sur l’épaule'],[.278,'torse','Passage sur le dos'],
    [.322,'bassin','Passage sur la hanche'],[.372,'botteD','Réception']]){
    const byPart={};costumeFloor(sample('roll',t,options),byPart);
    near(byPart[part],0);assert.equal(rollPhaseAt(t,options),label);
  }
  const inverted=sample('roll',.278,options);
  assert(inverted.legs.every(leg=>leg.ankle[2]>inverted.hipPoint(0,0,0)[2]));
  near(distance(sample('roll',0,options).root,sample('roll',.58,options).root),44);
  assert.equal(sample('take',takeRollStart+.59,options).roll,null);
}
assert.equal(phases.size,7);
assert(distance(sample('roll',.08,refined).root,[0,0,0])>5*distance(sample('roll',.08).root,[0,0,0]));
// La réception fournit vraiment le départ des premiers pas du montage.
const landing=takeRollStart+studyDuration('roll',refined);
for(const travel of [0,.68,Math.PI]){
  const landed=sample('take',landing,refined,travel),first=sample('take',landing+.00001,refined,travel);
  for(const [i,leg] of landed.legs.entries())near(distance(leg.ankle,first.legs[i].ankle),0,.00002);
  let previous=first,alternations=0;
  for(let t=landing+1/120;t<studyDuration('take',refined);t+=1/120){
    const body=sample('take',t,refined,travel);assert.equal(body.roll,null);
    assert(body.legs.some(leg=>leg.contact));
    for(const [i,leg] of body.legs.entries()){
      const last=previous.legs[i];
      if(leg.contact&&!last.contact)alternations++;
      if(leg.contact&&last.contact)near(Math.min(...[2.8,-7.45].map(y=>distance(leg.bootPoint(0,y,-2.7),last.bootPoint(0,y,-2.7)))),0);
    }
    previous=body;
  }
  assert(alternations>=3);
  near(distance(sample('take',8.60,refined,travel).root,landed.root),62.56);
}
let sharedHead;
const trims=new Set(),dyes=new Set();
for(const style of ['fighter','druid','archer','mage']){
  const options={refined:true,style},body=sample('idle',.65,options);
  const head=createHash('sha256'),trim=createHash('sha256');
  const defaultTorso=[];
  costumeFaces(body,(a,b,c,color,part)=>{
    if(part==='torse')defaultTorso.push(JSON.stringify([a,b,c]));
  },{refined:false});
  const baseline=new Set(defaultTorso);
  costumeFaces(body,(a,b,c,color,part,uv)=>{
    assert(a.concat(b,c).every(Number.isFinite));assert(/^#[\da-f]{6}$/i.test(color));
    if(part==='tete')head.update(JSON.stringify([a,b,c,color,uv]));
    if(part==='torse'&&!baseline.has(JSON.stringify([a,b,c])))trim.update(JSON.stringify([a,b,c]));
  });
  const headId=head.digest('hex');
  if(!sharedHead)sharedHead=headId;
  assert.equal(headId,sharedHead);
  trims.add(trim.digest('hex'));dyes.add(capeMaterial('#9c4052',options));
  assert.equal(capeMaterial('#d2ad7c',options),'#d2ad7c');
}
assert.equal(trims.size,4);assert.equal(dyes.size,4);
console.log('Témoin inchangé, visage commun et quatre garnitures distinctes. Respiration '+maxBreath.toFixed(2)+
  ', transfert de poids '+maxWeight.toFixed(2)+', plantes fixes à quatre cadences, foulées 44,16 et 52,80, roulade 0,58 s / 44 unités et sept phases vérifiées.');

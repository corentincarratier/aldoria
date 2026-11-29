// Exécuter avec Node. Une unité correspond à un pixel du personnage à ×1.
import assert from 'node:assert/strict';
import {studyBody,studyClips} from '../../assets/heros-carmin/etudes-gestes.js';
import {presentationBody,weaponClips} from '../../assets/heros-carmin/gestes-armes.js';
import {durations} from '../../assets/heros-carmin/locomotion.js';
import {costumeFloor} from '../../assets/heros-carmin/costume-volume.js';
import {accessoryFaces} from '../../assets/heros-carmin/accessoires.js';
import {createDrape,stepDrape,drapeFaces} from '../../assets/heros-carmin/drape.js';

const HZ=120;
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const near=(a,b,msg,epsilon=1e-6)=>assert.ok(distance(a,b)<epsilon,msg);
const options={refined:true,aim:0};
function joints(b){
  return [b.root,b.hipPoint(0,0,0),b.headPoint(0,0,0),...b.arms.flatMap(a=>[a.base,a.joint,a.wrist,a.tip]),
    ...b.legs.flatMap(l=>[l.base,l.joint,l.ankle,l.bootPoint(0,-7,-2.7)]),
    ...(b.prop?[b.prop.grip,b.prop.axis,b.prop.span]:[])];
}
function same(a,b,msg){
  const p=joints(a),q=joints(b);
  assert.equal(p.length,q.length,msg);
  p.forEach((v,i)=>near(v,q[i],msg));
}
function ticks(duration,visit){
  for(let i=0;i<=Math.ceil(duration*HZ);i++)visit(Math.min(i/HZ,duration),i);
}
function bones(body,id){
  const length=(a,b,expected)=>assert.ok(Math.abs(distance(a,b)-expected)<1e-5,id+' longueur articulaire');
  for(const a of body.arms){length(a.base,a.joint,10.2);length(a.joint,a.wrist,10);length(a.wrist,a.tip,3.1);}
  for(const l of body.legs){length(l.base,l.joint,14);length(l.joint,l.ankle,14);}
}
const spells=Object.keys(studyClips).filter(id=>studyClips[id].group==='spell');
assert.equal(spells.length,6);
assert.equal(Object.keys(studyClips).length-spells.length,8);

for(const [id,clip] of Object.entries(studyClips)){
  assert.ok(clip.name&&clip.duration>0);
  let last=-1,previous;
  for(const [time,name] of clip.phases){
    assert.ok(name&&time>last&&time<clip.duration,id+' ordre des phases');last=time;
  }
  ticks(clip.duration,t=>{
    const body=studyBody(id,t,0,'none',options),points=joints(body);
    assert.ok(points.flat().every(Number.isFinite),id+' coordonnées non finies');
    bones(body,id);
    assert.ok(costumeFloor(body)>-.025,id+' contact avec le sol à '+t);
    if(previous)assert.ok(points.every((p,i)=>distance(p,previous[i])<6.2),id+' rupture de pose à '+t);
    previous=points;
  });
}

for(const [id,clip] of Object.entries({...durations,...weaponClips})){
  const duration=clip.duration??clip,weapon=clip.weapon??'none';
  for(const refined of [false,true])for(const u of [0,.27,.62,1]){
    const settings={refined,pace:1.15,charge:.65,aim:-.7},t=duration*u;
    same(studyBody(id,t,.7,weapon,settings),presentationBody(id,t,.7,weapon,settings),id+' pose d’origine');
  }
}

for(const id of [...Object.keys(weaponClips),'walk','run','spell-fire','spell-wave']){
  const clip=studyClips[id]||weaponClips[id]||{duration:durations[id]};
  const onset=clip.duration*.35,weapon=clip.weapon||'none';
  const sample=(t,extra)=>studyBody(id,t,0,weapon,{...options,impactAt:onset,...extra});
  for(const impact of ['light','heavy']){
    same(sample(onset-.01,{}),sample(onset-.01,{impact}),id+' avant impact');
    same(sample(onset+.61,{}),sample(onset+.61,{impact}),id+' après impact');
    const t=onset+(impact==='light'?.068:.13),a=sample(t,{}),b=sample(t,{impact});
    near(a.root,b.root,id+' conservation de trajectoire');
    assert.equal(b.phase,a.phase,id+' phase du pas');
    assert.deepEqual(b.legs.map(l=>l.contact),a.legs.map(l=>l.contact),id+' appuis');
    assert.ok(distance(a.point(0,0,0),b.point(0,0,0))>.4,id+' choc à superposer');
    assert.equal(b.prop?.kind,a.prop?.kind,id+' conservation de l’arme');
    if(a.prop?.draw!==undefined)assert.equal(b.prop.draw,a.prop.draw,id+' progression de la corde');
    if(a.prop?.charge!==undefined)assert.equal(b.prop.charge,a.prop.charge,id+' progression de la charge');
  }
}

for(const [id,release] of [['bow',.83],['strafe',1.20]]){
  const t=release+.055;
  const shot=impactAt=>studyBody(id,t,0,'bow',{...options,impact:'heavy',impactAt}).prop.arrow;
  const clean=studyBody(id,t,0,'bow',options).prop.arrow;
  near(shot(release+.005).tail,clean.tail,id+' trajectoire après séparation de la corde');
  const early={...options,impact:'heavy',impactAt:release-.13};
  const a=studyBody(id,release,0,'bow',early).prop.arrow,b=shot(early.impactAt);
  near(b.tail,a.tail.map((n,i)=>n+.055*350*a.direction[i]),id+' poursuite du vol');
}

for(const id of spells){
  for(const gait of ['walk','run'])for(const travel of [0,Math.PI/2,Math.PI]){
    const settings={...options,gait,aim:-travel,pace:1.15,impact:'heavy',impactAt:.32};
    ticks(studyClips[id].duration,t=>{
      const b=studyBody(id,t,travel,'none',settings),walking=presentationBody(gait,t,travel,'none',settings);
      near(b.root,walking.root,id+' progression de la locomotion');
      assert.ok(costumeFloor(b)>-.025,id+' sol pendant le déplacement');
    });
  }
}
for(const [id,t] of [['spell-wave',.45],['spell-fire',.74]]){
  for(const travel of [0,Math.PI/2,Math.PI])for(const bearing of [-.7,0,.8]){
    const b=studyBody(id,t,travel,'none',{...options,gait:'walk',aim:bearing-travel});
    for(const arm of id==='spell-wave'?b.arms:[b.arms[1]]){
      const a=arm.wrist.map((x,i)=>x-arm.base[i]);
      const phi=Math.atan2(a[0],-a[1])-bearing;
      assert.ok(Math.abs(Math.atan2(Math.sin(phi),Math.cos(phi)))<.008,id+' axe de projection');
    }
  }
}

for(const id of ['stagger','recoil','launch']){
  let previous;
  ticks(studyClips[id].duration,t=>{
    const b=studyBody(id,t,0,'none',options);
    if(previous){
      assert.ok(distance(b.root,previous.root)<.65,id+' déplacement continu');
      if(id!=='launch')for(const [i,l] of b.legs.entries()){
        if(l.contact&&previous.legs[i].contact)near(l.ankle,previous.legs[i].ankle,id+' appui planté');
      }
    }
    previous=b;
  });
  assert.ok(Math.hypot(...previous.root)>({stagger:6,recoil:13,launch:36})[id],id+' distance parcourue');
}
assert.ok(costumeFloor(studyBody('launch',.48,0,'none',options))>15,'décollage');
assert.ok(costumeFloor(studyBody('launch',.75,0,'none',options))<.05,'réception');
same(studyBody('freeze',.38,0,'none',options),studyBody('freeze',1.0,0,'none',options),'maintien du gel');
assert.ok(distance(studyBody('freeze',1.15,0,'none',options).root,studyBody('freeze',1.65,0,'none',options).root)>10,'dégel');

const cloth=createDrape();
let lowest=Infinity;
ticks(studyClips.death.duration,(t,i)=>{
  const b=studyBody('death',t,0,'none',options);
  stepDrape(cloth,b,i?1/HZ:0);
  drapeFaces(cloth,(a,b,c)=>{lowest=Math.min(lowest,a[2],b[2],c[2]);},{foldedCollar:true});
});
assert.ok(lowest>=-.001,'cape du corps au sol');
const dead=studyBody('death',1.45,0,'none',options),contact={};
same(dead,studyBody('death',1.8,0,'none',options),'repos final du corps');
costumeFloor(dead,contact);
assert.ok(contact.tete<3&&contact.torse<3&&contact.bassin<3,'appuis du corps couché');

for(const id of ['idle','walk'])for(const impact of ['light','heavy']){
  ticks(.90,t=>{
    const b=studyBody(id,t,0,'sword',{...options,impact,impactAt:.2});
    accessoryFaces(b,(a,b,c)=>assert.ok(Math.min(a[2],b[2],c[2])>=-.025,id+' pointe sous le sol'));
  });
}
console.log('14 gestes et contrôles · appuis à 120 Hz · superpositions · visée · gel · corps et cape au sol');

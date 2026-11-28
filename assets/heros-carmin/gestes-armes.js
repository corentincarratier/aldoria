// Pistes du studio. Le temps du geste et le temps des pas sont indépendants.
import {studyBody,curve} from './locomotion.js';
import {bend} from './squelette.js';
import {clamp,ease,mix} from './pose.js';

export const weaponClips={
  sword:{name:'Épée · taille rapide',weapon:'sword',duration:.60},
  'sword-walk':{name:'Épée · frappe en marchant',weapon:'sword',duration:1.92,moving:true},
  heavy:{name:'Épée · frappe à deux mains',weapon:'sword',duration:.90},
  bow:{name:'Arc · tir sur place',weapon:'bow',duration:1.26},
  strafe:{name:'Arc · tir en marchant',weapon:'bow',duration:2.10,moving:true},
};
const plus=(a,b)=>a.map((n,i)=>n+b[i]);
const minus=(a,b)=>a.map((n,i)=>n-b[i]);
const times=(a,k)=>a.map(n=>n*k);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const unit=a=>times(a,1/(Math.hypot(...a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const arr=p=>[p.x,p.y,p.z];
const swordTimes=[0,.17,.36,.49,.59,.73,1];
const cut={
  x:[13,14,19,14,6,1,13], y:[-6,-5,-2,-14,-18,-13,-6],
  z:[-11,-9,2,2,-2,-7,-11], heading:[.44,.76,1.93,1.05,-.17,-1.29,.44],
  elevation:[.22,.36,.59,.28,-.12,-.30,.22], chest:[.04,.13,.48,.26,-.32,-.44,.04]
};
const heavyCut={
  x:[3,5,6,3,-2,-4,3],y:[-9,-8,-6,-12,-15,-11,-9],
  z:[-8,-2,10,6,-4,-9,-8],heading:[.30,.58,1.02,.48,-.26,-.74,.30],
  elevation:[.42,.81,1.14,.77,-.12,-.36,.42],chest:[.03,.13,.35,.19,-.23,-.35,.03]
};
function cutPhase(id,t){
  return id==='sword-walk'?clamp((t-.34)/.86):clamp(t/weaponClips[id].duration);
}
const bowTimes=id=>id==='strafe'?{raise:.13,charge:.60,release:1.20,rest:1.94}:
  {raise:0,charge:.23,release:.83,rest:1.26};

// Intégrale de la transition de vitesse, en secondes de marche à l'allure normale.
function smoothRampIntegral(t,start,end) {
  const u=clamp((t-start)/(end-start));
  return (end-start)*(u*u*u-.5*u*u*u*u)+Math.max(0,t-end);
}
export function weaponWalkTime(id,t) {
  if(id!=='strafe')return t;
  return t-.30*(smoothRampIntegral(t,.57,.63)-smoothRampIntegral(t,1.17,1.23));
}
function relativeVector(body,v) {
  return minus(body.point(...v),body.point(0,0,0));
}

// Le centre de prise est un point de la paume. Le poignet reste à 2,6 unités
// de ce point, même si l’avant-bras passe de profil ou pointe vers le sol.
function poseHand(body,i,goal,handle,style,pole) {
  const arm=body.arms[i], local=minus(goal,arm.base);
  let fromWrist=minus(local,times(handle,dot(local,handle)));
  if(Math.hypot(...fromWrist)<.02)fromWrist=cross(handle,[0,0,1]);
  fromWrist=unit(fromWrist);
  const wrist=minus(goal,times(fromWrist,2.6));
  const limb={base:{},joint:{},tip:{}};
  bend(limb,...arm.base,...wrist,10.2,10,...relativeVector(body,pole));
  arm.joint=arr(limb.joint);arm.wrist=arr(limb.tip);
  const socket=plus(arm.wrist,times(fromWrist,2.6));
  arm.tip=plus(arm.wrist,times(fromWrist,3.1));
  arm.socket=socket;
  if(style!=='open') {
    let over=unit(cross(handle,fromWrist)),along=handle;
    if(over[2]<0){over=times(over,-1);along=times(along,-1);}
    arm.hold={style,point:(x,y,z)=>socket.map((n,k)=>n+x*along[k]+y*fromWrist[k]+z*over[k])};
  }
  return socket;
}
function axisAt(body,heading,elevation) {
  const flat=Math.cos(elevation);
  return unit(relativeVector(body,[Math.sin(heading)*flat,-Math.cos(heading)*flat,Math.sin(elevation)]));
}
function swordPose(body,id,t) {
  const striking=weaponClips[id]?.weapon==='sword',heavy=id==='heavy';
  const phase=striking?cutPhase(id,t):0, keys=heavy?heavyCut:cut;
  const get=k=>curve(swordTimes,keys[k],phase);
  const axis=axisAt(body,get('heading'),get('elevation'));
  const span=unit(cross([0,0,1],axis));
  const walkSway=Math.sin(body.phase*Math.PI*2)*(id==='sword-walk'?.6:0);
  const target=body.point(get('x'),get('y')+walkSway,get('z'));
  const grip=poseHand(body,1,target,axis,'wrap',[.88,.47,-.34]);
  if(heavy) {
    const pommel=minus(grip,times(axis,3.35));
    poseHand(body,0,pommel,axis,'wrap',[-1,.53,-.35]);
  } else if(striking) {
    const u=Math.sin(Math.PI*phase);
    const neutral=body.arms[0].tip, balance=body.point(-15,3,-10);
    poseHand(body,0,between(neutral,balance,.78*u),span,'open',[-1,.7,-.3]);
  }
  body.prop={kind:'sword',axis,span,grip};
}
function bowState(id,t) {
  const active=id==='strafe'||id==='bow';
  if(!active)return {raised:0,draw:0,follow:0,since:-1};
  const k=bowTimes(id),since=t-k.release;
  const raised=ease(k.raise,k.charge+.08,t)*(1-ease(k.release+.14,k.rest,t));
  const draw=ease(k.charge,k.release-.06,t);
  const follow=ease(0,.055,since)*(1-ease(.10,k.rest-k.release,since));
  return {raised,draw,follow,since};
}
function chestAngle(id,t) {
  if(weaponClips[id]?.weapon==='sword')
    return curve(swordTimes,(id==='heavy'?heavyCut:cut).chest,cutPhase(id,t));
  const {raised,follow}=bowState(id,t);
  return .68*raised-.07*follow;
}
function baseBody(id,t,travel) {
  const clip=weaponClips[id],gait=clip?(clip.moving?'walk':'idle'):id;
  const body=studyBody(gait,weaponWalkTime(id,t),0,travel,chestAngle(id,t));
  if(id==='strafe')body.speed*=1-.30*(ease(.57,.63,t)-ease(1.17,1.23,t));
  return body;
}
function bowPose(body,id,t,travel) {
  const s=bowState(id,t), raised=s.raised, before=s.since<=0;
  // La visée garde son axe dans le plan du sol pendant le pas latéral.
  const heading=mix(-.17,0,raised),tilt=mix(.13,.04,raised);
  const axis=[Math.sin(heading)*Math.cos(tilt),-Math.cos(heading)*Math.cos(tilt),Math.sin(tilt)];
  const across=[Math.cos(heading),Math.sin(heading),0], bank=mix(.76,.31,raised);
  const span=unit(plus(times(across,Math.cos(bank)),times(cross(axis,across),Math.sin(bank))));
  const grip=poseHand(body,0,body.point(mix(-10,-2.45,raised),mix(-7.6,-19.8,raised),mix(-11.2,2.20,raised)),
    span,'wrap',[-.90,.45,-.30]);
  const relaxed=minus(grip,times(axis,5.67));
  const drawn=minus(grip,times(axis,21.4));
  const rebound=before?0:.11*Math.exp(-s.since*25)*Math.sin(s.since*85);
  const stringDraw=before?s.draw:s.draw*(1-ease(0,.038,s.since))+rebound;
  let nock=between(relaxed,drawn,stringDraw);
  const active=weaponClips[id]?.weapon==='bow';
  const engaged=active&&t>=bowTimes(id).raise&&t<=bowTimes(id).rest;
  if(engaged) {
    const takeup=ease(bowTimes(id).raise,bowTimes(id).charge,t);
    const loose=body.arms[1].tip;
    const followGoal=plus(plus(drawn,times(axis,-3.2*s.follow)),times(across,1.8*s.follow));
    const goal=before?between(loose,nock,takeup):between(loose,followGoal,raised);
    const socket=poseHand(body,1,goal,span,before?'pinch':'open',[1,.95,-.08]);
    if(before&&takeup===1)nock=socket;
  }
  const prop={kind:'bow',grip,axis,span,draw:clamp(stringDraw),nock,arrow:null};
  if(engaged&&before&&t>=bowTimes(id).charge)prop.arrow={tail:nock,direction:axis};
  if(active&&s.since>0&&s.since<.16) {
    // Après la séparation, la flèche conserve le point et l'axe monde du lâcher.
    const release=bowTimes(id).release, start=baseBody(id,release,travel);
    const atRelease=bowPose(start,id,release,travel);
    prop.arrow={tail:plus(atRelease.nock,times(atRelease.axis,350*s.since)),direction:atRelease.axis};
  }
  return prop;
}
export function presentationBody(id,t,travel,weapon='none') {
  const body=baseBody(id,t,travel),kind=weaponClips[id]?.weapon||weapon;
  if(kind==='sword')swordPose(body,id,t);
  if(kind==='bow')body.prop=bowPose(body,id,t,travel);
  return body;
}
export function weaponPhaseLabel(id,t) {
  if(weaponClips[id].weapon==='sword') {
    if(id==='sword-walk'&&t<.34)return 'Approche';
    const u=cutPhase(id,t);
    return u<.36?'Préparation':u<.49?'Engagement':u<.59?'Passage de la lame':u<.73?'Fin du geste':u<1?'Retour de la main':'Reprise du pas';
  }
  const k=bowTimes(id);
  return t<k.charge?'Mise en place':t<k.release-.06?'Tension':t<k.release?'Arc tendu':t<k.release+.10?'Lâcher':t<k.rest?'Retour de la main':'Reprise du pas';
}

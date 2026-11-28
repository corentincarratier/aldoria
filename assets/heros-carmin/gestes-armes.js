// Pistes du studio. Le temps du geste et le temps des pas sont indépendants.
import {studyBody,curve} from './locomotion.js';
import {bend} from './squelette.js';
import {clamp,ease,mix} from './pose.js';
import {bowBraceHeight} from './accessoires.js';

export const weaponClips={
  sword:{name:'Épée · grand slash',weapon:'sword',duration:1.60},
  'sword-walk':{name:'Épée · frappe en marchant',weapon:'sword',duration:1.92,moving:true},
  heavy:{name:'Épée · frappe à deux mains',weapon:'sword',duration:.90},
  bow:{name:'Arc · tir sur place',weapon:'bow',duration:1.26},
  strafe:{name:'Arc · tir en marchant',weapon:'bow',duration:2.10,moving:true},
};
// Comparaison de silhouettes. Chaque proposition a son propre clip au repos.
export const restPorts={
  'sword-low':{name:'Lame basse le long de la jambe',weapon:'sword',duration:2.65,
    grip:[16.0,-3.8,-18.6], heading:2.67, elevation:-.93},
  'sword-diagonal':{name:'Lame en diagonale devant le corps',weapon:'sword',duration:2.65,
    grip:[11.8,-10.8,-13.2], heading:-1.12, elevation:.31},
  'sword-shoulder':{name:'Épée près de l’épaule',weapon:'sword',duration:2.65,
    grip:[12.5,-8.1,-1.5], heading:2.91, elevation:.59},
  'bow-side':{name:'Arc bas sur le côté',weapon:'bow',duration:2.65,
    grip:[-17.1,-4.3,-18.6], span:[.03,-.93,.36], back:[-1,0,.10]},
  'bow-diagonal':{name:'Arc en biais devant les cuisses',weapon:'bow',duration:2.65,
    grip:[-5.7,-11.2,-14.2], span:[.90,-.36,.24], back:[-.39,-.91,.12]},
  'bow-hip':{name:'Arc écarté de la hanche',weapon:'bow',duration:2.65,
    grip:[-21.4,-4.4,-12.5], span:[.54,.61,.58], back:[-.76,.65,.12]},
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
const carriedSword={x:13,y:-6,z:-11,heading:.44,elevation:.22};
// Les clés appartiennent au temps de présentation. La taille traverse le devant
// du corps en .19 s ; le retour décrit un arc plus court, lame déjà abaissée.
const slashTimes=[0,.14,.30,.44,.50,.59,.69,.78,.96,1.16,1.24,1.50,1.60];
const slash={
  x:        [12.8,12.9,13.8,14.0,15.1,16.6, 6.3,-2.6, 4.3,12.5,12.7,12.8,12.8],
  y:        [-6.3,-6.7,-7.2,-6.3,-6.9,-15.3,-20,-14.5,-11,-9.4,-9.1,-6.3,-6.3],
  z:        [-19.5,-17.8,-8.2,1.0,1.65,1.0,-4.4,-7.4,-12.8,-14.9,-15.0,-19.5,-19.5],
  heading:  [-.36,-.25,.78,2.70,2.57,1.30,-.38,-1.45,-1.16,-.37,-.35,-.36,-.36],
  elevation:[-1.10,-.98,.36,.70,.54,.16,-.19,-.37,-1.08,-.89,-.92,-1.10,-1.10],
  chest:    [0,.10,.43,.66,.62,.06,-.71,-.82,-.38,.10,.08,0,0],
  hipTurn:  [0,.05,.23,.32,.23,-.14,-.38,-.35,-.12,.055,.04,0,0],
  shift:    [0,.75,2.2,2.8,2.0,-.22,-2.7,-2.95,-.8,.70,.45,0,0],
  advance:  [0,.22,.74,1.02,.72,-1.1,-2.3,-1.92,-.84,-.20,-.12,0,0],
  sink:     [0,-.48,-1.78,-2.35,-1.68,-.42,-2.38,-3.05,-1.70,-.58,-.40,0,0],
  lean:     [0,-.012,-.05,-.055,-.018,.095,.22,.20,.09,.01,0,0,0],
  bank:     [0,-.035,-.11,-.18,-.17,-.07,.15,.18,.07,-.045,-.03,0,0],
  freeArm:  [0,.03,.31,.65,.76,.47,-.25,-.72,-.36,.12,.08,0,0],
  freeFlex: [0,.08,.36,.68,.76,.62,.45,.25,.22,.12,.08,0,0],
  breath:   [0,.02,.16,.28,.25,.02,-.20,-.29,-.25,-.10,-.06,0,0],
};
function slashTime(id,time) {return clamp(time-(id==='sword-walk'?.16:0),0,1.60);}
function slashBody(id,time) {
  const t=slashTime(id,time), result={};
  for(const name of ['hipTurn','shift','advance','sink','lean','bank','freeArm','freeFlex','breath'])
    result[name]=curve(slashTimes,slash[name],t);
  return result;
}
const isSlash=id=>id==='sword'||id==='sword-walk';
const heavyCut={
  x:[3,5,6,3,-2,-4,3],y:[-9,-8,-6,-12,-15,-11,-9],
  z:[-8,-2,10,6,-4,-9,-8],heading:[.30,.58,1.02,.48,-.26,-.74,.30],
  elevation:[.42,.81,1.14,.77,-.12,-.36,.42],chest:[.03,.13,.35,.19,-.23,-.35,.03]
};
function cutPhase(id,t){
  return clamp(t/weaponClips[id].duration);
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
function poseHand(body,i,goal,handle,style,pole,palm) {
  const arm=body.arms[i], local=palm||minus(goal,arm.base);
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
// Le poignet détendu prolonge l'avant-bras. Résoudre jusqu'à la paume
// permet à une poignée pointant au sol de rester dans les doigts.
function relaxedGrip(body,i,goal,handle,pole,wristToGrip) {
  const arm=body.arms[i], limb={base:{},joint:{},tip:{}};
  // La prise fermée de l'épée replie la paume sur le bord du brassard.
  // Les phalanges de la main d'arc enserrent le bois plus loin du poignet.
  bend(limb,...arm.base,...goal,10.2,10+wristToGrip,...relativeVector(body,pole));
  arm.joint=arr(limb.joint);
  const socket=arm.socket=arr(limb.tip), fore=unit(minus(socket,arm.joint));
  arm.wrist=plus(arm.joint,times(fore,10));
  arm.tip=plus(arm.wrist,times(fore,3.1));
  const side=relativeVector(body,[i===1?1:-1,0,0]);
  const palm=unit(cross(side,handle));
  const over=unit(cross(handle,palm));
  arm.hold={style:'wrap',point:(x,y,z)=>socket.map((v,k)=>v+x*handle[k]+y*palm[k]+z*over[k])};
  return socket;
}
function axisAt(body,heading,elevation) {
  const flat=Math.cos(elevation);
  return unit(relativeVector(body,[Math.sin(heading)*flat,-Math.cos(heading)*flat,Math.sin(elevation)]));
}
function runningArm(body,side) {
  // La charge portée retarde la main par rapport au passage du coude.
  return side*Math.cos(body.phase*Math.PI*2-.31)*body.run*clamp(body.speed/46);
}
function carriedSwordAt(body,stride=runningArm(body,1)) {
  return {x:carriedSword.x+Math.abs(stride)*1.85,y:carriedSword.y-6.1*stride,
    z:carriedSword.z+2.1*stride,heading:carriedSword.heading+.20*stride,
    elevation:carriedSword.elevation+.27*stride};
}
function swordPose(body,id,t,travel) {
  const walking=id==='walk'||id==='sword-walk', study=id==='cape-study';
  if(id==='idle'||id==='walk'||isSlash(id)||study) {
    const elapsed=isSlash(id)?slashTime(id,t):0;
    const v=key=>curve(slashTimes,slash[key],elapsed);
    // Le balancement du pas se fond dans l'armé, puis reprend en fin de trajet.
    const walkingPort=study?body.gait:
      walking?1-ease(.04,.33,elapsed)+ease(1.16,1.50,elapsed):0;
    const sway=walkingPort*Math.cos(2*Math.PI*body.phase-.27);
    // La pointe au port gagne treize degrés. Le raccord s'éteint avant
    // l'armé et ne reprend qu'après le retour haut.
    const port=1-ease(.13,.25,elapsed)+ease(1.25,1.50,elapsed);
    const step=port*walkingPort;
    // Au pas du côté armé, la garde passe devant le genou droit qui se lève.
    const rightStep=clamp(5.5*Math.sin(travel));
    let heading=v('heading')+.075*sway+.20*port;
    let elevation=v('elevation')+.16*walkingPort+.055*sway+13*Math.PI/180*port+.10*rightStep*step;
    let target=body.point(v('x')+2.8*step,v('y')-2.35*sway-7*rightStep*step,
      v('z')+1.35*walkingPort+.38*sway+4.5*rightStep*step);
    const lifted=ease(.08,.42,elapsed)*(1-ease(.88,1.23,elapsed));
    let pole=between([.18,.62,-.95],[.82,.34,-.48],lifted);
    if(study&&body.run>0) {
      // La prise continue franchit le pivot et retrouve le port bas au freinage.
      const load=body.run,runPort=carriedSwordAt(body,Math.cos(2*Math.PI*body.phase-.31)*load*walkingPort);
      heading=mix(heading,runPort.heading,load);
      elevation=mix(elevation,runPort.elevation,load);
      const high=body.point(runPort.x+6*rightStep,runPort.y-9*rightStep,runPort.z+8*rightStep);
      target=between(target,high,load);
      pole=between(pole,[.88,.47,-.34],load);
    }
    const axis=axisAt(body,heading,elevation),span=unit(cross([0,0,1],axis));
    const grip=relaxedGrip(body,1,target,axis,pole,1.45);
    body.prop={kind:'sword',axis,span,grip};
    return;
  }
  const heavy=id==='heavy';
  const phase=heavy?cutPhase(id,t):0, carry=carriedSwordAt(body), port=restPorts[id];
  const get=k=>heavy?curve(swordTimes,heavyCut[k],phase):carry[k];
  const axis=axisAt(body,port?.heading??get('heading'),port?.elevation??get('elevation'));
  const span=unit(cross([0,0,1],axis));
  const target=port?body.point(...port.grip):body.point(get('x'),get('y'),get('z'));
  const pole=id==='sword-low'?[.28,.92,-.45]:[.88,.47,-.34];
  const grip=poseHand(body,1,target,axis,'wrap',pole);
  if(heavy) {
    const pommel=minus(grip,times(axis,3.35));
    // Maintenir le coude devant la lèvre de la coque pendant la remontée.
    poseHand(body,0,pommel,axis,'wrap',[-.45,-1,-.67]);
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
  if(isSlash(id))return curve(slashTimes,slash.chest,slashTime(id,t));
  if(id==='heavy')return curve(swordTimes,heavyCut.chest,cutPhase(id,t));
  const {raised,follow}=bowState(id,t);
  return .68*raised-.07*follow;
}
function baseBody(id,t,travel) {
  const clip=weaponClips[id]||restPorts[id],gait=clip?(clip.moving?'walk':'idle'):id;
  const body=studyBody(gait,weaponWalkTime(id,t),0,travel,chestAngle(id,t),isSlash(id)?slashBody(id,t):undefined);
  if(id==='strafe')body.speed*=1-.30*(ease(.57,.63,t)-ease(1.17,1.23,t));
  return body;
}
function restingBow(body,port) {
  const span=unit(relativeVector(body,port.span)), back=relativeVector(body,port.back);
  const axis=unit(times(minus(back,times(span,dot(back,span))),-1));
  const grip=poseHand(body,0,body.point(...port.grip),span,'wrap',[-.28,.94,-.44]);
  return {kind:'bow',grip,axis,span,draw:0,nock:minus(grip,times(axis,bowBraceHeight)),arrow:null};
}
// L'arc repose au bord du flanc. Le plan du bois s'ouvre vers l'extérieur,
// tandis que les phalanges et le coude gardent la même ligne descendante.
const idleBow={grip:[-12.8,-8.3,-19.8],span:[-.08,.92,-.385],back:[-1,-.07,.07]};
function bowPose(body,id,t,travel) {
  if(restPorts[id])return restingBow(body,restPorts[id]);
  const s=bowState(id,t), raised=s.raised, before=s.since<=0;
  // La visée garde son axe dans le plan du sol pendant le pas latéral.
  const stride=runningArm(body,-1), load=body.run*clamp(body.speed/46);
  const heading=mix(-.17,0,raised)+1.55*load-.18*stride;
  const tilt=mix(.13,.04,raised)+.19*stride;
  let axis=[Math.sin(heading)*Math.cos(tilt),-Math.cos(heading)*Math.cos(tilt),Math.sin(tilt)];
  const across=[Math.cos(heading),Math.sin(heading),0], bank=mix(.76,.31,raised)-.34*load+.17*stride;
  let span=unit(plus(times(across,Math.cos(bank)),times(cross(axis,across),Math.sin(bank))));
  // Le coude passe par le bord extérieur et inférieur de la protection avant
  // que la main ne rejoigne la ligne de visée devant le plastron.
  const detour=Math.sin(Math.PI*raised);
  let target=body.point(mix(-10,-2.45,raised)-2.6*detour-6.6*load-1.2*Math.abs(stride),
    mix(-7.6,-19.8,raised)-2.1*detour-5.6*stride,mix(-11.2,2.20,raised)-1.6*detour+2.0*stride);
  const active=weaponClips[id]?.weapon==='bow', carriage=id==='idle'||id==='walk'||active;
  let grip;
  if(carriage) {
    const u=ease(0,.84,raised);
    const restSpan=unit(relativeVector(body,idleBow.span)), back=relativeVector(body,idleBow.back);
    const restAxis=unit(times(minus(back,times(restSpan,dot(back,restSpan))),-1));
    axis=unit(between(restAxis,axis,u));
    const walkedSpan=between(restSpan,span,u);
    span=unit(minus(walkedSpan,times(axis,dot(walkedSpan,axis))));
    target=between(body.point(...idleBow.grip),target,u);
    grip=relaxedGrip(body,0,target,span,between([-.22,.66,-.93],[-.88,.27,-.55],u),2.6);
  } else grip=poseHand(body,0,target,span,'wrap',[-.88,.27,-.55]);
  const relaxed=minus(grip,times(axis,bowBraceHeight));
  const drawn=minus(grip,times(axis,21.4));
  const rebound=before?0:.11*Math.exp(-s.since*25)*Math.sin(s.since*85);
  const stringDraw=before?s.draw:s.draw*(1-ease(0,.038,s.since))+rebound;
  let nock=between(relaxed,drawn,stringDraw);
  const engaged=active&&t>=bowTimes(id).raise&&t<=bowTimes(id).rest;
  if(engaged&&raised>0) {
    const takeup=ease(bowTimes(id).raise,bowTimes(id).charge,t);
    const loose=body.arms[1].tip;
    const followGoal=plus(plus(drawn,times(axis,-3.2*s.follow)),times(across,1.8*s.follow));
    const goal=before?between(loose,nock,takeup):
      plus(between(loose,followGoal,raised),times(across,4.2*Math.sin(Math.PI*raised)));
    // Les doigts suivent la corde selon la visée. Le poignet garde ce sens
    // pendant le lâcher, même quand la paume passe près de l'articulation.
    const natural=unit(minus(loose,body.arms[1].wrist));
    const palm=between(natural,axis,raised);
    const socket=poseHand(body,1,goal,span,before?'pinch':'open',[1,.95,-.08],palm);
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
  const body=baseBody(id,t,travel),kind=weaponClips[id]?.weapon||restPorts[id]?.weapon||weapon;
  if(kind==='sword')swordPose(body,id,t,travel??0);
  if(kind==='bow')body.prop=bowPose(body,id,t,travel);
  return body;
}
export function weaponPhaseLabel(id,t) {
  if(isSlash(id)) {
    const s=slashTime(id,t);
    if(id==='sword-walk'&&t<.16)return 'Approche';
    if(s<.49)return 'Montée vers l’épaule';
    if(s<.80)return 'Grand slash';
    if(s<1.24)return 'Retour haut';
    return s<1.50?'Relâchement':id==='sword-walk'?'Reprise du pas':'Repos';
  }
  if(weaponClips[id].weapon==='sword') {
    const u=cutPhase(id,t);
    return u<.36?'Préparation':u<.49?'Engagement':u<.59?'Passage de la lame':u<.73?'Fin du geste':u<1?'Retour de la main':'Reprise du pas';
  }
  const k=bowTimes(id);
  return t<k.charge?'Mise en place':t<k.release-.06?'Tension':t<k.release?'Arc tendu':t<k.release+.10?'Lâcher':t<k.rest?'Retour de la main':'Reprise du pas';
}

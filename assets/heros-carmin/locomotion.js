// Le sol est XY, le z augmente du sol vers la caméra. Une unité du costume vaut un pixel à ×1.
import {clamp, ease, mix, TAU} from './pose.js';
import {bend} from './squelette.js';
import {costumeFloor} from './costume-volume.js';

// Préparation, poussée, enroulement, épaule, dos, hanche et réception dans le temps du lecteur.
export const rollKeys = [0,.085,.155,.215,.278,.353,.455,.55,.70];
export const durations = {idle:2.65, walk:.96, run:.60, turn:2.48, roll:rollKeys.at(-1), take:8.60, 'cape-study':8};
export const takeRollStart=6.55;
const takeRollEnd=takeRollStart+durations.roll;
const quickRoll=[0,.038,.092,.147,.209,.278,.372,.461,.58];
const cadence=options=>options?.refined&&Number.isFinite(options.pace)&&options.pace>0?options.pace:1;
export function studyDuration(id,options) {
  if(id==='roll'&&options?.refined)return quickRoll.at(-1);
  return id==='walk'||id==='run'?durations[id]/cadence(options):durations[id];
}
// Bornes d'observation du mouvement, exprimées en secondes du lecteur.
function rollTimeline(keys) {
  return Object.freeze([
    [0,'Impulsion'],[keys[1],'Regroupement'],[(keys[3]+keys[4])*.5,'Appui sur l’épaule'],
    [(keys[4]+keys[5])*.5,'Passage sur le dos'],[mix(keys[5],keys[6],.34),'Passage sur la hanche'],
    [mix(keys[5],keys[6],.81),'Réception'],[keys[7],'Reprise des appuis']
  ].map(Object.freeze));
}
export const rollPhases=Object.freeze({reference:rollTimeline(rollKeys),refined:rollTimeline(quickRoll)});
export function rollPhaseAt(t,options) {
  const phases=options?.refined?rollPhases.refined:rollPhases.reference;
  let i=1;while(i<phases.length&&t>=phases[i][0])i++;
  return phases[i-1][1];
}
// Conserver les poses de contact en faisant arriver l'impulsion plus tôt.
// Les tangentes aux extrémités de l'horloge restent non nulles ; c'est la
// trajectoire de la racine qui démarre et s'arrête, et non l'horloge.
function rollClock(t) {
  if(t<=0)return t;
  if(t>=quickRoll.at(-1))return t-quickRoll.at(-1)+durations.roll;
  let i=0;while(t>quickRoll[i+1])i++;
  const width=quickRoll[i+1]-quickRoll[i],u=(t-quickRoll[i])/width;
  const slope=j=>(rollKeys[j+1]-rollKeys[j])/(quickRoll[j+1]-quickRoll[j]);
  const tangent=j=>j===0?slope(0):j===quickRoll.length-1?1:2/(1/slope(j-1)+1/slope(j));
  return mix(rollKeys[i],rollKeys[i+1],u*u*(3-2*u))+
    width*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
}
function studyClock(clip,time,options) {
  if(clip==='walk'||clip==='run')return time*cadence(options);
  if(clip==='roll')return rollClock(time);
  if(clip==='take'&&time>=takeRollStart)return takeRollStart+rollClock(time-takeRollStart);
  return time;
}
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const scale=(a,k)=>a.map(x=>x*k);
const blend=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
const unit=a=>scale(a,1/(Math.hypot(...a)||1));
const rx=(p,a)=>[p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)];
const ry=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const rz=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];
const fract=x=>x-Math.floor(x);

// Cubique monotone : la vitesse traverse les clés sans rebondir aux extrema.
export function curve(times, values, t) {
  let i=0;
  while(i<times.length-2 && t>times[i+1]) i++;
  const width=times[i+1]-times[i], u=clamp((t-times[i])/width);
  const slope=j=>(values[j+1]-values[j])/(times[j+1]-times[j]);
  const tangent=j=>{
    if(j===0 || j===times.length-1) return 0;
    const a=slope(j-1), b=slope(j);
    return a*b>0 ? 2*a*b/(a+b) : 0;
  };
  return mix(values[i],values[i+1],u*u*(3-2*u)) +
    width*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
}
const approachT=[0,.82,1.13,1.61,2.09,2.57,3.05,3.46,3.78,4.08,4.40,4.54];
const approachD=[0,0,2.2,21,43,65,87,109,133,159,181,184];
const returnT=[4.96,5.13,5.40,5.70,5.86,6.05,6.16];
const returnD=[0,5,25,52,65,74,75];
const rollD=[0,.25,3.0,10,18,26,36,43,44];
const rollAt=t=>curve(rollKeys,rollD,t);
const keyTimes=[1.13,1.61,2.09,2.57,3.05,3.46,3.78,4.08,4.40,4.96,5.30,5.60,5.9,6.12];

// Le premier pas suivant la réception s'accélère depuis les deux semelles
// posées. Son horloge est l'intégrale de la vitesse, comme celle de la marche.
const exitRamp=.22, firstLeftContact=.20;
function exitStepTime(s) {
  if(s<=0)return 0;
  if(s>=exitRamp)return s-exitRamp*.5;
  const u=s/exitRamp;
  return exitRamp*u**3*(1-.5*u);
}
function path(id,t,travel) {
  const straight=d=>rz([0,-d,0],travel);
  if(id==='walk'||id==='run') return {root:straight(t*(id==='walk'?46:88)),yaw:0};
  if(id==='roll') return {root:straight(rollAt(t)),yaw:0};
  if(id==='exit'){
    const landed=path('take',takeRollEnd,travel);
    return {root:add(landed.root,rz(straight(t*46),landed.yaw)),yaw:landed.yaw};
  }
  if(id!=='take') return {root:[0,0,0],yaw:0};
  const end=straight(184), pivot=add(end,[-5.65,-5.7,0]);
  const yaw=Math.PI*ease(4.54,4.96,t);
  if(t<=4.54) return {root:straight(curve(approachT,approachD,t)),yaw};
  // Le point du pied gauche reste fixe, le centre du bassin décrit un arc autour de lui.
  const around=add(pivot,rz(sub(end,pivot),yaw));
  return {root:add(around,rz(straight(curve(returnT,returnD,t)+rollAt(t-takeRollStart)),Math.PI)),yaw};
}
function footTrack(id,t,i,travel,stanceYawAt) {
  const side=i*2-1, home=[side*5.65,0,0];
  const pointAt=time=>{
    const p=path(id,time,travel);
    return add(p.root,rz(home,p.yaw));
  };
  let events;
  if(id==='take') {
    if(t>=takeRollEnd)return {pos:pointAt(takeRollEnd),yaw:Math.PI,pitch:0,contact:true};
    events=[{t:-10,off:i===0?.84:1.22,pos:home,yaw:0}];
    keyTimes.forEach((time,j)=>{
      if(j%2!==i)return;
      const gap=(keyTimes[j+1]??6.40)-time;
      const run=ease(3.05,3.55,time)*(1-ease(5.78,6.16,time));
      let middle=time+gap*mix(.53,.36,run);
      let off=time+gap*mix(1.10,.74,run);
      if(j===8){middle=4.54;off=5.04;}
      if(j===12){middle=6.12;off=6.23;}
      if(j===13){middle=6.16;off=99;}
      events.push({t:time,off,pos:pointAt(middle),yaw:path(id,middle,travel).yaw});
    });
    if(i===0)events.push({t:6.46,off:99,pos:pointAt(6.16),yaw:Math.PI});
  } else if(id==='exit'){
    const period=durations.walk,stance=.55*period,first=firstLeftContact+i*period*.5;
    const step=time=>({t:time,off:time+stance,pos:pointAt(time+stance*.5),yaw:Math.PI});
    if(t<first)events=[{t:-10,off:i===0?0:firstLeftContact+.07,pos:pointAt(0),yaw:Math.PI,flat:true},step(first)];
    else{
      const touch=first+Math.floor((t-first)/period)*period;
      events=[step(touch),step(touch+period)];
    }
  } else if(id==='walk'||id==='run') {
    const period=durations[id], stance=id==='walk'?.55:.365;
    const prev=(Math.floor(t/period-i*.5)+i*.5)*period;
    events=[prev,prev+period].map(time=>{
      const middle=time+stance*period*.5;
      if(!stanceYawAt)return {t:time,off:time+stance*period,pos:pointAt(middle),yaw:0};
      // Le pied choisit son orientation à la prise de contact et la garde
      // en déroulant sur le sol, même si le bassin poursuit son pivot.
      const yaw=stanceYawAt(time,true);
      return {t:time,off:time+stance*period,pos:add(path(id,middle,travel).root,rz(home,yaw)),yaw};
    });
  } else {
    return {pos:home,yaw:0,pitch:0,contact:true};
  }
  let j=0; while(j<events.length-1 && t>=events[j+1].t-1e-9) j++;
  const e=events[j], next=events[j+1], contact=t<=e.off || !next;
  if(contact) {
    const u=clamp((t-e.t)/(e.off-e.t));
    const dynamic=e.t>-1 && e.off<90;
    const pivot=id==='take'&&i===0&&e.t===4.40;
    const plantedYaw=pivot?path(id,t,travel).yaw:e.yaw;
    const toe=[0,-5.7,0];
    const pos=pivot?add(e.pos,sub(toe,rz(toe,plantedYaw))):e.pos;
    return {pos,yaw:plantedYaw,
      pitch:dynamic?-.12*(1-ease(0,.21,u))+(pivot?.21*ease(4.965,5.04,t):.49*ease(.57,1,u)):0,contact:true};
  }
  const u=clamp((t-e.off)/(next.t-e.off)), w=ease(0,1,u);
  const run=id==='run'?1:id==='walk'||id==='exit'?0:ease(3.05,3.55,t)*(1-ease(5.78,6.16,t));
  const last=id==='take'&&i===0&&e.t===4.40?add(e.pos,[0,-11.4,0]):e.pos;
  let pos=blend(last,next.pos,w);
  if(stanceYawAt&&e.yaw!==next.yaw) {
    // La cheville libre contourne la jambe sur l'arc de sa hanche.
    const chord=blend(rz(home,e.yaw),rz(home,next.yaw),w);
    pos=add(pos,sub(rz(home,mix(e.yaw,next.yaw,w)),chord));
  }
  if(id==='take' && i===1 && e.t===4.08) {
    // Le pied libre contourne la jambe d’appui pendant le demi-tour.
    const arc=path(id,t,travel);
    pos=blend(pos,add(arc.root,rz(home,arc.yaw)),Math.sin(Math.PI*u)**2);
  }
  pos[2]=Math.sin(Math.PI*u)**1.3*mix(5.0,11.7,run);
  return {pos,yaw:mix(e.yaw,next.yaw,w),pitch:mix(e.flat?0:.49,-.12,w)+.48*Math.sin(Math.PI*u),contact:false};
}
function solveLeg(base,target,pole) {
  const limb={base:{},joint:{},tip:{}};
  bend(limb,...base,...target,14,14,...pole);
  return [limb.joint,limb.tip].map(({x,y,z})=>[x,y,z]);
}
function phaseAt(id,t) {
  if(id==='walk'||id==='run') return t/durations[id];
  let i=0;while(i<keyTimes.length-2 && t>=keyTimes[i+1])i++;
  return (i+clamp((t-keyTimes[i])/(keyTimes[i+1]-keyTimes[i])))*.5;
}

const still={hipTurn:0,shift:0,advance:0,sink:0,lean:0,bank:0,freeArm:0,freeFlex:0,breath:0};
export function studyBody(clip,elapsed,angle=0,travel=0,chestTurn=0,gesture=still,options) {
  const refined=!!options?.refined;
  const motionTime=refined?studyClock(clip,elapsed,options):elapsed;
  const capeStudy=clip==='cape-study';
  const id=clip==='turn'||capeStudy?'take':clip;
  // Après le dernier appui, les pieds restent posés. La respiration et le tissu gardent leur horloge.
  const t=clip==='turn'?motionTime+4.08:capeStudy?Math.min(motionTime,6.50):motionTime;
  const rolling=id==='roll'||(id==='take'&&t>=takeRollStart&&t<=takeRollEnd);
  const rt=clamp(id==='roll'?t:t-takeRollStart,0,durations.roll), roll=rolling?rt/durations.roll:null;
  const leaving=refined&&clip==='take'&&t>takeRollEnd;
  const exitTime=leaving?t-takeRollEnd:0,stepTime=exitStepTime(exitTime);
  const phase=leaving?(stepTime-firstLeftContact)/durations.walk:phaseAt(id,t),a=phase*TAU;
  const run=id==='run'?1:id==='take'?ease(3.05,3.48,t)*(1-ease(5.78,6.16,t)):0;
  let gait=id==='walk'||id==='run'?1:0;
  if(id==='take')gait=ease(.82,1.26,t)*(1-ease(6.05,6.45,t))*(1-.88*(ease(4.32,4.54,t)-ease(4.96,5.18,t)));
  if(leaving)gait=ease(0,exitRamp,exitTime);
  const brake=id==='take'?Math.sin(Math.PI*ease(5.78,6.38,t)):.0;
  const start=id==='take'?Math.sin(Math.PI*ease(.79,1.35,t)):0;
  const turnLoad=id==='take'?ease(4.3,4.54,t)-ease(4.96,5.2,t):0;
  const stanceYawAt=refined&&(id==='walk'||id==='run')?options.stanceYawAt:null;
  const pathPose=leaving?path('exit',stepTime,travel):path(id,t,travel), yaw=pathPose.yaw+(stanceYawAt?stanceYawAt(t):0);
  const kneeTravel=stanceYawAt?Math.atan2(Math.sin(travel-yaw),Math.cos(travel-yaw)):travel;
  let root=pathPose.root;
  const origin=clip==='turn'?path('take',4.08,travel).root:[0,0,0];
  const yawWorld=angle+yaw;
  const groundWorld=v=>rz(sub(v,origin),angle);
  const worldRoot=groundWorld(root);
  const key=values=>curve(rollKeys,values,rt);
  const spin=rolling?key([0,.06,.34,.94,1.85,3.30,4.93,6.15,TAU]):0;
  const bank=rolling?key([0,.07,.20,.54,.83,.10,-.48,-.16,0]):0;
  const actionAxis=rolling?travel:0;
  // Roulade autour d’un axe transversal à la direction choisie, avec une inclinaison d'épaule.
  const rot=p=>rz(ry(rx(rz(p,-actionAxis),spin),bank),actionAxis);
  const half=fract(phase*2), keys=[0,.24,.5,.76,1];
  const breathing=elapsed*TAU/2.65;
  const quiet=refined&&!rolling&&!leaving?1-gait:0;
  const weight=.54*quiet*Math.sin(breathing);
  const stepDrive=refined?gait:0;
  const bob=mix(curve(keys,[0,-1.25,.2,.95,0],half),curve(keys,[.2,-1.9,-.3,2.0,.2],half),run)*gait;
  const footInfo=[0,1].map(i=>leaving?footTrack('exit',stepTime,i,travel):footTrack(id,t,i,travel,stanceYawAt));
  const stanceShift=(-1.36*Math.sin(a+.15)*gait - 2.25*turnLoad + 1.25*start)+weight-.18*stepDrive*Math.sin(a);
  let hipHeight=28.45+bob-2.7*brake-1.9*turnLoad-1.15*start;
  const hipTwist=Math.cos(a)*.10*gait+gesture.hipTurn+.016*stepDrive*Math.cos(a)+.010*weight;
  const counter=chestTurn-Math.cos(a)*.10*gait*(.85+1.7*run)-.020*stepDrive*Math.cos(a-.16)-.022*weight;
  const shoulderBank=.065*run*gait*Math.sin(a+.3)+gesture.bank+.017*quiet*Math.sin(breathing+.32)+.011*stepDrive*Math.sin(a);
  // La trajectoire des semelles reste celle de la locomotion. Le bassin se
  // déplace au-dessus des appuis, puis les genoux rejoignent les chevilles.
  const hipside=[stanceShift+gesture.shift,gesture.advance,0];
  hipHeight+=gesture.sink;
  const hipBase=side=>add(hipside,rz([side*5.05,0,0],hipTwist));
  const localGround=p=>rz(sub(p,root),-yaw);
  function sole(f) {
    const pivot=f.pitch>0?-7.45:2.8;
    const off=rz(add([0,pivot,0],rx([0,-pivot,2.7],f.pitch)),f.yaw-yaw);
    return add(localGround(f.pos),off);
  }
  if(!rolling)footInfo.forEach((f,i)=>{
    const ankle=sole(f), base=hipBase(i*2-1);
    hipHeight=Math.min(hipHeight,ankle[2]+Math.sqrt(Math.max(1,27.96**2-(base[0]-ankle[0])**2-(base[1]-ankle[1])**2)));
  });
  if(rolling) hipHeight=0; // L’altitude est fixée par la surface d'appui après articulation.
  let lift=hipHeight;
  const actorPoint=p=>add(worldRoot,add([0,0,lift],rz(rot(p),yawWorld)));
  const hipPoint=(x,y,z)=>actorPoint(add(hipside,rz([x,y,z],hipTwist)));
  const breath=.13*Math.sin(elapsed*TAU/2.65)+gesture.breath+.13*quiet*Math.sin(breathing-.16);
  const lean=rolling?key([0,.24,.44,.73,.88,.82,.60,.34,0]):.042+(.10+.50*run)*gait+.18*start-.18*brake+gesture.lean+.010*quiet*Math.sin(breathing-.32)+.035*stepDrive*start-.028*stepDrive*brake;
  const chestOffset=rx([0,0,15.0+breath],lean);
  if(rolling)chestOffset[1]-=2.45*(ease(.353,.41,rt)-ease(.449,.51,rt));
  const chestLean=lean+(rolling?.15*Math.sin(Math.PI*roll):0);
  const chestLocal=(x,y,z)=>add(hipside,add(chestOffset,rz(ry(rx([x,y,z],chestLean),shoulderBank),counter)));
  const point=(x,y,z)=>actorPoint(chestLocal(x,y,z));
  const tuck=rolling?key([0,.10,.30,.91,1,.95,.72,.25,0]):0;
  const chin=rolling?ease(.284,.322,rt)-ease(.381,.444,rt):0;
  const headCentre=chestLocal(-4.70*tuck,-1.35-3.60*tuck-3.25*chin,7.15-4.95*tuck);
  const headPoint=(x,y,z)=>actorPoint(add(headCentre,rz(rx([x,y,z],chestLean*.62+tuck*.85-.009*quiet*Math.sin(breathing-.38)),
    counter-.76*chestTurn+.026*weight)));
  function arm(side) {
    const swing=side*Math.cos(a-.13)*gait;
    const pend=-.07+swing*mix(.48,1.12,run)+(side<0?gesture.freeArm:0)+quiet*(side*.043*Math.sin(breathing-.42)+.012*Math.sin(2*breathing));
    const elbowFlex=.24+gait*(.16+(.95+.18*swing)*run)+(side<0?gesture.freeFlex:0)+quiet*(.033+.019*side*Math.sin(breathing-.38));
    // Le coude part légèrement en arrière au repos et le poignet rejoint le flanc.
    const shoulder=chestLocal(side*10.0,0,-.65);
    const upper=ry(rx([0,0,-10.2],mix(-pend,-.32,tuck)),side*mix(-.16-.13*run*gait,.05,tuck));
    const lower=ry(rx([0,0,-10.0],mix(-pend-elbowFlex,-1.90,tuck)),side*mix(.19,.55,tuck));
    // Les coudes longent les côtes, les avant-bras se croisent devant le col.
    const foldedUpper=rx(unit([-side*.32,-.37,-.88]),chestLean);
    const foldedLower=rx(unit([-side*.71,-.36,.62]),chestLean);
    const down=scale(unit(blend(unit(upper),foldedUpper,tuck)),10.2);
    const fore=scale(unit(blend(unit(lower),foldedLower,tuck)),10.0);
    const elbow=add(shoulder,down), wrist=add(elbow,fore);
    return {base:actorPoint(shoulder),joint:actorPoint(elbow),wrist:actorPoint(wrist),
      tip:actorPoint(add(wrist,scale(unit(fore),3.1)))};
  }
  function leg(i) {
    const side=i*2-1, f=footInfo[i], base=hipBase(side);
    let ankle, bootPitch=f.pitch, soleYaw=f.yaw-yaw;
    if(rolling) {
      const lead=side<0?1:-1;
      const fore=key([0,-.8,-1.5,3.6,6.0,6.0,2.8,-2.6,0])+
        lead*key([0,2.0,5.8,3.9,2.2,-1.4,-6.7,-4.2,0]);
      ankle=[side*key([5.65,6.1,6.5,7.1,6.5,i===0?2.0:6.1,6.3,6.1,5.65]),fore,
        key([-25.75,-20.8,-24,-16,-10.3,-10.5,-16.7,-20.2,-25.75])+lead*key([0,0,1.0,3.6,1.3,-2.2,3.2,1.0,0])];
      bootPitch=key([0,0,.35,.93,1.0,.62,.23,.08,0]);soleYaw=side*.035*(refined?1-ease(.55,.70,rt):1);
    } else ankle=sub(sole(f),[0,0,lift]);
    const [joint,actual]=solveLeg(base,ankle,[Math.sin(kneeTravel)*.68+side*.08,-Math.cos(kneeTravel*.55),0]);
    const bootPoint=(x,y,z)=>actorPoint(add(actual,rz(rx([x,y,z],bootPitch),soleYaw)));
    return {base:actorPoint(base),joint:actorPoint(joint),ankle:actorPoint(actual),bootPoint,contact:!rolling&&f.contact};
  }
  if(rolling) {
    // La hauteur suit exactement la surface porteuse du costume, y compris les crampons.
    lift=-costumeFloor({studyOptions:options,point,hipPoint,headPoint,arms:[arm(-1),arm(1)],legs:[leg(0),leg(1)]});
  }
  const rate=refined?(studyClock(clip,elapsed+.001,options)-studyClock(clip,elapsed-.001,options))/.002:1;
  const speed=leaving?46*gait:rate*Math.hypot(...sub(path(id,t+.001,travel).root,path(id,t-.001,travel).root))/.002;
  return {time:elapsed,studyOptions:options,root:worldRoot,phase,gait,run,roll,yaw:yawWorld,speed,point,hipPoint,headPoint,
    arms:[arm(-1),arm(1)],legs:[leg(0),leg(1)]};
}

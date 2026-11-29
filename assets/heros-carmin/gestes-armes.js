// Pistes du studio. Le temps du geste et le temps des pas sont indépendants.
import {studyBody,curve} from './locomotion.js';
import {bend} from './squelette.js';
import {clamp,ease,mix} from './pose.js';
import {bowBraceHeight} from './accessoires.js';

export const weaponClips={
  sword:{name:'Épée · grand slash',weapon:'sword',duration:1.60},
  'sword-walk':{name:'Épée · frappe en marchant',weapon:'sword',duration:1.92,moving:true},
  heavy:{name:'Épée · frappe à deux mains',weapon:'sword',duration:.90},
  daggers:{name:'Dagues · double passage',weapon:'daggers',duration:.84},
  'daggers-walk':{name:'Dagues · en déplacement',weapon:'daggers',duration:1.12,moving:true},
  staff:{name:'Bâton · canaliser et libérer',weapon:'staff',duration:1.52},
  'staff-walk':{name:'Bâton · canaliser en marchant',weapon:'staff',duration:1.76,moving:true},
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
function poseHand(body,i,goal,handle,style,pole,palm,depth=2.6,worldPole) {
  const arm=body.arms[i], local=palm||minus(goal,arm.base);
  let fromWrist=minus(local,times(handle,dot(local,handle)));
  if(Math.hypot(...fromWrist)<.02)fromWrist=cross(handle,[0,0,1]);
  fromWrist=unit(fromWrist);
  const wrist=minus(goal,times(fromWrist,depth));
  const limb={base:{},joint:{},tip:{}};
  bend(limb,...arm.base,...wrist,10.2,10,...(worldPole??relativeVector(body,pole)));
  arm.joint=arr(limb.joint);arm.wrist=arr(limb.tip);
  const socket=plus(arm.wrist,times(fromWrist,depth));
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
// La paume se prolonge depuis l'avant-bras, en travers du manche. Parmi
// les deux coudes possibles sur le cercle d’IK, garder celui du côté naturel.
function transverseGrip(body,i,goal,handle,pole) {
  const arm=body.arms[i],upper=10.2,lower=13.02,delta=minus(goal,arm.base),reach=unit(delta);
  const length=clamp(Math.hypot(...delta),lower-upper+.025,upper+lower-.025);
  const socket=plus(arm.base,times(reach,length));
  const along=(upper*upper-lower*lower+length*length)/(2*length);
  const radius=Math.sqrt(Math.max(0,upper*upper-along*along));
  const hint=relativeVector(body,pole),normal=minus(handle,times(reach,dot(handle,reach)));
  const chord=Math.hypot(...normal);
  let elbow=unit(minus(hint,times(reach,dot(hint,reach))));
  if(chord>1e-6&&radius>1e-6) {
    const u=times(normal,1/chord),v=cross(reach,u);
    const lateral=(length-along)*dot(reach,handle)/(radius*chord);
    const excess=Math.abs(lateral)-.76;
    const a=excess>0?Math.sign(lateral)*(.76+.23*(1-Math.exp(-excess/.23))):lateral;
    const side=dot(v,hint),turn=Math.abs(a)>.60?clamp(side/.35,-1,1):Math.sign(side||1);
    elbow=unit(plus(times(u,a),times(v,turn*Math.sqrt(1-a*a))));
  }
  arm.joint=plus(plus(arm.base,times(reach,along)),times(elbow,radius));
  const fore=unit(minus(socket,arm.joint));
  arm.wrist=plus(arm.joint,times(fore,10));arm.tip=plus(arm.wrist,times(fore,3.1));
  const normalPalm=unit(minus(fore,times(handle,dot(fore,handle))));
  const over=unit(cross(handle,normalPalm));
  arm.hold={style:'wrap',point:(x,y,z)=>socket.map((v,k)=>v+x*handle[k]+y*normalPalm[k]+z*over[k])};
  arm.socket=socket;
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
    let axis=axisAt(body,heading,elevation);
    let grip=relaxedGrip(body,1,target,axis,pole,1.45);
    // Lorsqu'un choc maintient le port près de la jambe, la pointe garde
    // une petite garde au sol. La prise et la main suivent le même axe.
    if((id==='idle'||id==='walk')&&(body.studyOptions?.gesture||body.studyOptions?.casting)&&grip[2]+24.4*axis[2]<.5) {
      const z=clamp((.5-grip[2])/24.4,-1,1),flat=unit([axis[0],axis[1],0]);
      axis=[flat[0]*Math.sqrt(1-z*z),flat[1]*Math.sqrt(1-z*z),z];
      grip=relaxedGrip(body,1,target,axis,pole,1.45);
    }
    const span=unit(cross([0,0,1],axis));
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
// Phrases d’atelier, en secondes. Les secondes de marche restent indépendantes.
const bladesTime=[0,.13,.24,.32,.41,.52,.60,.73,.84];
const daggerRight={
  x:[14,16.3,14.8,11.0,14.4,17,16,15,14],
  y:[-5,-6.7,-15.2,-21.4,-12,-7.2,-6.2,-5.8,-5],
  z:[-18.2,-10.4,-7,-4.5,-8,-10,-14,-17,-18.2],
  h:[.26,.86,.41,-.17,-.22,.39,.52,.40,.26], v:[-.80,-.05,.04,-.05,-.21,-.30,-.46,-.70,-.80]
};
const daggerLeft={
  x:[-14,-14.2,-16,-16.8,-16.4,-12.1,-8.7,-13.8,-14],
  y:[-5.5,-6.2,-6.3,-7.6,-10.4,-18.1,-20.6,-9.3,-5.5],
  z:[-17.2,-15.6,-13.3,-10,-8,-4.9,-5.8,-12.2,-17.2],
  h:[-.34,-.40,-.65,-.90,-.53,-.18,.34,-.14,-.34], v:[-.68,-.48,-.24,-.12,.04,.17,-.04,-.40,-.68]
};
const staffTime=[0,.24,.52,.78,.94,1.04,1.17,1.38,1.52];
const staffRight={
  x:[16.8,17.4,16.8,15.4,15.8,14.8,14.1,16.2,16.8],
  y:[-5.2,-7.4,-9,-11,-12.8,-17.4,-16,-8.2,-5.2],
  z:[-14,-9.2,-4.4,-3.2,-2.4,-5.8,-7.6,-12.4,-14],
  h:[.04,.08,.34,.53,.47,.02,-.05,.12,.04],v:[.94,1.09,1.17,1.12,.94,.35,.32,.74,.94]
};
const staffLeft={
  x:[-13.2,-13,-10.3,-7.3,-6.2,-7.3,-10.6,-13.5,-13.2],
  y:[-2.2,-5.4,-10,-12.8,-14.4,-20.5,-18.4,-7.3,-2.2],
  z:[-19.8,-11.8,-4.3,-2.4,-.5,-3.4,-8.5,-15.6,-19.8]
};
function phraseTime(id,t) {
  const clip=weaponClips[id];
  if(!clip)return 0;
  const duration=clip.weapon==='daggers'?.84:1.52;
  return clamp(t-(clip.moving?(clip.duration-duration)/2:0),0,duration);
}
function phraseBody(id,t) {
  const daggers=weaponClips[id].weapon==='daggers',time=phraseTime(id,t);
  const key=values=>curve(daggers?bladesTime:staffTime,values,time);
  // Le bassin s’engage après le bras. Le côté libre reprend le poids à chaque passage.
  const turn=key(daggers?[0,.15,-.08,-.34,-.09,.24,.36,.08,0]:[0,.10,.26,.31,.29,-.28,-.34,-.08,0]);
  return {chest:turn,hipTurn:.44*turn,shift:-2.4*turn,
    sink:key(daggers?[0,-.65,-1.1,-1.6,-.9,-1.4,-1.55,-.5,0]:[0,-.4,-.92,-1.24,-1.6,-2.0,-1.25,-.44,0]),
    lean:key(daggers?[0,.01,.07,.11,.04,.07,.12,.035,0]:[0,-.025,-.05,-.06,-.02,.105,.09,.025,0]),
    bank:-.18*turn};
}
function newWeaponPose(body,kind,id,t,travel) {
  const special=weaponClips[id]?.weapon===kind, daggers=kind==='daggers';
  const time=special?phraseTime(id,t):0,keys=daggers?bladesTime:staffTime;
  const port=1-ease(0,keys[2],time)+ease(keys.at(-3),keys.at(-1),time);
  function values(table,side) {
    const get=name=>curve(keys,table[name],time);
    const sway=port*body.gait*side*Math.cos(body.phase*2*Math.PI-.28);
    const run=body.run??0;
    const crossing=body.gait*clamp(1-Math.cos(travel-body.yaw))*(daggers?port:1);
    return {target:body.point(get('x')+side*(1.4*run*port+3.6*crossing)+(daggers?0:1.4*body.gait),
      get('y')-sway*(2.6+4.5*run)-2.8*crossing,get('z')+1.15*run*port+.72*sway+3.8*crossing),
      axis:table.h?axisAt(body,get('h')+.12*sway,get('v')+.10*sway):null};
  }
  function weaponHand(i,table) {
    const side=i*2-1,{target,axis}=values(table,side);
    const span=unit(cross([0,0,1],axis));
    const grip=transverseGrip(body,i,target,axis,[side*.54,.55,-.80]);
    return {grip,axis,span};
  }
  if(daggers)return {kind,...weaponHand(1,daggerRight),other:weaponHand(0,daggerLeft)};
  const prop={kind,...weaponHand(1,staffRight)};
  if(special&&time>0&&time<staffTime.at(-1)) {
    // La main libre quitte son ballant, rassemble le geste puis s’ouvre à l’envoi.
    const influence=ease(0,.22,time)*(1-ease(1.24,1.52,time));
    const arm=body.arms[0],rest=[arm.joint,arm.wrist,arm.tip];
    poseHand(body,0,values(staffLeft,-1).target,prop.span,'open',[-.63,.60,-.70]);
    // Fondre les directions des trois os conserve leurs longueurs et
    // rend au bras le balancier exact des pas en fin de libération.
    const posed=[arm.joint,arm.wrist,arm.tip],keys=['joint','wrist','tip'];
    keys.forEach((key,j)=>{
      const fromRest=minus(rest[j],j?rest[j-1]:arm.base);
      const fromPose=minus(posed[j],j?posed[j-1]:arm.base);
      arm[key]=plus(j?arm[keys[j-1]]:arm.base,times(unit(between(fromRest,fromPose,influence)),Math.hypot(...fromRest)));
    });
    delete arm.socket;
  }
  return prop;
}
const emptyGesture={hipTurn:0,shift:0,advance:0,sink:0,lean:0,bank:0,freeArm:0,freeFlex:0,breath:0};
function layeredGesture(base,extra) {
  return Object.fromEntries(Object.keys(emptyGesture).map(k=>[k,(base?.[k]??0)+(extra?.[k]??0)]));
}
function aimWeight(id,t) {
  if(isSlash(id))return ease(0,.30,slashTime(id,t))*(1-ease(1.18,1.50,slashTime(id,t)));
  const clip=weaponClips[id];
  if(!clip)return 0;
  if(clip.weapon==='bow')return bowState(id,t).raised;
  const u=clamp(t/clip.duration);
  return ease(0,.26,u)*(1-ease(.75,1,u));
}
function baseBody(id,t,travel=0,options={}) {
  const clip=weaponClips[id]||restPorts[id],gait=clip?(clip.moving?'walk':'idle'):id;
  const phrase=clip?.weapon==='daggers'||clip?.weapon==='staff'?phraseBody(id,t):null;
  let gesture=isSlash(id)?slashBody(id,t):phrase?layeredGesture(phrase):undefined;
  const explicitAim=Number.isFinite(options.aim);
  let angle=0,swivel=0,poseOptions=options,localTravel=travel;
  if(explicitAim&&(weaponClips[id]||gait==='walk'||gait==='run'||gait==='idle')) {
    // Les appuis prennent la grande orientation de l’action. Le petit
    // reliquat s’articule entre bassin et épaules pendant la préparation.
    const aiming=weaponClips[id]||options.casting;
    const offset=aiming?Math.atan2(Math.sin(options.aim),Math.cos(options.aim)):0;
    const upper=clamp(offset,-.38,.38),engaged=options.casting?clamp(options.castEngagement??1):aimWeight(id,t);
    const lower=offset-upper;
    angle=travel+lower;
    swivel=upper*engaged;
    localTravel=travel-angle;
    if(options.refined&&clip?.moving&&Math.abs(lower)>.0001) {
      // Un pied déjà posé garde son orientation. Sur une prise courte ou
      // lente, seule la part du demi-tour permise par les appuis est animée.
      const pace=Number.isFinite(options.pace)&&options.pace>0?options.pace:1;
      const gaitTime=s=>weaponWalkTime(id,s)*pace;
      const end=gaitTime(clip.duration),step=.48;
      const available=Math.max(0,Math.floor((end-.96+1e-8)/step));
      const change=clamp(lower,-1.45*available,1.45*available),preTurn=lower-change;
      const ready=gaitTime(clip.duration*(id==='strafe'?.31:.33));
      const recover=gaitTime(clip.duration*(id==='strafe'?.61:.73));
      const stanceYawAt=(s,plant=false)=>{
        if(plant&&(s<0||s+.96>end+1e-8))return 0;
        return change*ease(0,ready,s)*(1-ease(recover,end,s));
      };
      angle=travel+preTurn;
      localTravel=travel-angle;
      poseOptions={...options,stanceYawAt};
    }
  }
  if(swivel||options.gesture) {
    gesture=layeredGesture(gesture,options.gesture);
    gesture.hipTurn+=swivel*.46;
  }
  const archery=options.refined&&clip?.weapon==='bow'&&!restPorts[id]?bowState(id,t).raised:0;
  if(archery) {
    gesture=layeredGesture(gesture);
    gesture.hipTurn+=.30*archery;
  }
  const chest=(phrase?.chest??chestAngle(id,t))+swivel+.43*archery+(options.chestTurn??0);
  const body=studyBody(gait,weaponWalkTime(id,t),angle,localTravel,chest,gesture,poseOptions);
  if(id==='strafe')body.speed*=1-.30*(ease(.57,.63,t)-ease(1.17,1.23,t));
  body.weaponBearing=poseOptions.stanceYawAt?body.yaw+swivel:angle+swivel;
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
function bowPose(body,id,t,travel,options) {
  if(restPorts[id])return restingBow(body,restPorts[id]);
  const s=bowState(id,t),raised=s.raised,before=s.since<=0;
  let releasePose;
  if(s.since>0&&s.since<.16) {
    const release=bowTimes(id).release,pose=options.poseAt?.(release)??options;
    releasePose=bowPose(baseBody(id,release,travel,pose),id,release,travel,pose);
  }
  // La visée garde son axe dans le plan du sol pendant le pas latéral.
  const stride=runningArm(body,-1), load=body.run*clamp(body.speed/46);
  const charge=Number.isFinite(options.charge)?clamp(options.charge):1;
  const heading=body.weaponBearing+mix(-.17,0,raised)+1.55*load-.18*stride;
  const tilt=mix(.13,.04,raised)+.19*stride;
  let axis=[Math.sin(heading)*Math.cos(tilt),-Math.cos(heading)*Math.cos(tilt),Math.sin(tilt)];
  const across=[Math.cos(heading),Math.sin(heading),0], bank=mix(.76,options.refined&&weaponClips[id]?.weapon==='bow'?.90:.31,raised)-.34*load+.17*stride;
  let span=unit(plus(times(across,Math.cos(bank)),times(cross(axis,across),Math.sin(bank))));
  // Le coude passe par le bord extérieur et inférieur de la protection avant
  // que la main ne rejoigne la ligne de visée devant le plastron.
  const detour=Math.sin(Math.PI*raised);
  let target=body.point(mix(-10,-2.45,raised)-2.6*detour-6.6*load-1.2*Math.abs(stride),
    mix(-7.6,-19.8+3.5*(1-charge),raised)-2.1*detour-5.6*stride,mix(-11.2,2.20,raised)-1.6*detour+2.0*stride);
  const active=weaponClips[id]?.weapon==='bow', carriage=id==='idle'||id==='walk'||active;
  let grip;
  if(carriage) {
    const u=ease(0,.84,raised);
    const restSpan=unit(relativeVector(body,idleBow.span)), back=relativeVector(body,idleBow.back);
    const restAxis=unit(times(minus(back,times(restSpan,dot(back,restSpan))),-1));
    axis=unit(between(restAxis,axis,u));
    const openPath=options.refined&&active;
    if(openPath) {
      // Le point haut est défini sur la joue animée et dans l’axe de visée.
      // Au petit tir le bras d’arc conserve un peu de flexion.
      const cheek=plus(plus(body.headPoint(0,0,-4.6),times(across,8.9)),times(axis,3.4));
      const sight=plus(cheek,times(axis,mix(11.2,21.4,charge)));
      target=between(target,sight,ease(.55,.92,raised));
    }
    if(openPath) {
      // La branche intérieure monte à la verticale à l’extérieur de la
      // manche. Elle ne franchit le devant du buste qu'une fois le bras sorti.
      const upright=unit(relativeVector(body,[-.12,.12,-.98]));
      span=between(between(restSpan,upright,ease(0,.48,raised)),times(span,-1),ease(.42,1,raised));
    }
    const walkedSpan=openPath?span:between(restSpan,span,u);
    span=unit(minus(walkedSpan,times(axis,dot(walkedSpan,axis))));
    // En pas croisé, le genou extérieur monte dans le couloir du bois.
    const crossing=options.refined?body.gait*clamp(1-Math.cos(travel-body.yaw)):0;
    const carry=crossing?body.point(idleBow.grip[0]-6.4*crossing,idleBow.grip[1]-2.5*crossing,
      idleBow.grip[2]+5.8*crossing):body.point(...idleBow.grip);
    target=between(carry,target,u);
    if(openPath) target=plus(target,relativeVector(body,[-5.3*detour,-5.4*detour,1.5*detour]));
    if(openPath&&releasePose)target=between(releasePose.grip,target,ease(.065,.115,s.since));
    if(openPath) {
      const shoulder=minus(body.arms[0].base,target);
      const side=unit(minus(shoulder,times(axis,dot(axis,shoulder))));
      let normal=unit(cross(axis,span));
      const clearance=dot(normal,shoulder);
      if(clearance<0)normal=times(normal,-1);
      // Le bois roule doucement dans la paume lorsque le plan de la
      // corde s’approche de l’avant-bras. La même joue reste vers le coude.
      normal=unit(between(side,normal,ease(3.5,10.5,Math.abs(clearance))));
      span=unit(cross(normal,axis));
    }
    const elbow=between([-.22,.66,-.93],[-.88,.27,-.55],u);
    grip=options.refined?transverseGrip(body,0,target,span,elbow):relaxedGrip(body,0,target,span,elbow,2.6);
    if(openPath&&raised>0) {
      const arm=body.arms[0],plane=unit(cross(axis,span));
      const inward=dot(plane,minus(target,arm.base))>0?plane:times(plane,-1);
      const fromWrist=unit(minus(grip,arm.wrist));
      const align=ease(0,.62,raised),palm=between(fromWrist,inward,align);
      const pole=between(unit(minus(arm.joint,arm.base)),unit(relativeVector(body,elbow)),align);
      grip=poseHand(body,0,target,span,'wrap',elbow,palm,mix(3.02,3.15,align),pole);
    }
  } else grip=options.refined?transverseGrip(body,0,target,span,[-.88,.27,-.55]):
    poseHand(body,0,target,span,'wrap',[-.88,.27,-.55]);
  const relaxed=minus(grip,times(axis,bowBraceHeight));
  const drawn=minus(grip,times(axis,mix(bowBraceHeight,21.4,charge)));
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
    const socket=poseHand(body,1,goal,span,before?'pinch':'open',options.refined?[.9,.48,-.87]:[1,.95,-.08],palm);
    if(before&&takeup===1)nock=socket;
  }
  const prop={kind:'bow',grip,axis,span,draw:clamp(stringDraw*charge),nock,arrow:null};
  if(engaged&&before&&t>=bowTimes(id).charge)prop.arrow={tail:nock,direction:axis};
  if(releasePose) {
    // L’encoche quitte les doigts avec son repère monde de lâcher.
    prop.arrow={tail:plus(releasePose.nock,times(releasePose.axis,350*s.since)),direction:releasePose.axis};
  }
  return prop;
}
export function presentationBody(id,t,travel=0,weapon='none',options={}) {
  const body=baseBody(id,t,travel,options),kind=weaponClips[id]?.weapon||restPorts[id]?.weapon||weapon;
  if(kind==='sword')swordPose(body,id,t,Number.isFinite(options.aim)&&weaponClips[id]?travel-body.yaw:travel);
  if(kind==='bow')body.prop=bowPose(body,id,t,travel,options);
  if(kind==='daggers'||kind==='staff')body.prop=newWeaponPose(body,kind,id,t,travel);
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
  if(weaponClips[id].weapon==='daggers') {
    const s=phraseTime(id,t);
    return s<.20?'Préparation':s<.35?'Premier passage':s<.49?'Relais':s<.64?'Second passage':'Retour aux flancs';
  }
  if(weaponClips[id].weapon==='staff') {
    const s=phraseTime(id,t);
    return s<.30?'Prise d’appui':s<.94?'Canalisation':s<1.17?'Libération':'Retour au port';
  }
  if(weaponClips[id].weapon==='sword') {
    const u=cutPhase(id,t);
    return u<.36?'Préparation':u<.49?'Engagement':u<.59?'Passage de la lame':u<.73?'Fin du geste':u<1?'Retour de la main':'Reprise du pas';
  }
  const k=bowTimes(id);
  return t<k.charge?'Mise en place':t<k.release-.06?'Tension':t<k.release?'Arc tendu':t<k.release+.10?'Lâcher':t<k.rest?'Retour de la main':'Reprise du pas';
}

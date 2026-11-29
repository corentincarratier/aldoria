// Études de poses de l'atelier, en secondes. Les fenêtres ne déclenchent aucun effet de jeu.
import {presentationBody, weaponClips} from './gestes-armes.js';
import {durations, curve} from './locomotion.js';
import {clamp, ease, mix} from './pose.js';
import {bend} from './squelette.js';
import {costumeFloor} from './costume-volume.js';

const spell = (name,duration,family,gait,phases) => ({name,duration,family,gait,group:'spell',moving:gait!=='idle',phases});
const reaction = (name,duration,phases,moving=false) => ({name,duration,group:'reaction',moving,phases});
export const studyClips={
  'spell-quake':spell('Séisme',1.08,'Percussion','idle',[[0,'Prise d’appui'],[.28,'Bras levé'],[.46,'Frappe au sol'],[.65,'Redressement']]),
  'spell-wave':spell('Vague',.82,'Projection','walk',[[0,'Rassemblement'],[.23,'Transfert du poids'],[.39,'Poussée des paumes'],[.60,'Reprise du pas']]),
  'spell-fire':spell('Boule de feu',1.16,'Projection','idle',[[0,'Mains en coupe'],[.25,'Canalisation'],[.65,'Libération'],[.83,'Retour']]),
  'spell-ice':spell('Prison de glace',1.12,'Enveloppement','idle',[[0,'Mains basses'],[.26,'Écartement'],[.56,'Fermeture de la prison'],[.84,'Relâchement']]),
  'spell-tornado':spell('Tornade',1.18,'Rotation','walk',[[0,'Amorce'],[.22,'Premier arc'],[.54,'Passage transversal'],[.83,'Ouverture']]),
  'spell-rift':spell('Faille temporelle',1.30,'Enveloppement','idle',[[0,'Décalage des mains'],[.30,'Suspension'],[.67,'Écartement du plan'],[1.02,'Retour']]),
  'hit-light':reaction('Impact léger',.54,[[0,'Appui'],[.09,'Tressaillement'],[.21,'Retour']]),
  'hit-heavy':reaction('Impact lourd',.78,[[0,'Appui'],[.13,'Compression'],[.35,'Reprise du poids']]),
  stagger:reaction('Déséquilibre',1.15,[[0,'Perte d’appui'],[.21,'Bras ouverts'],[.45,'Pas de rattrapage'],[.88,'Équilibre']],true),
  recoil:reaction('Recul',.98,[[0,'Réception'],[.13,'Premier pas arrière'],[.44,'Second appui'],[.78,'Stabilisation']],true),
  launch:reaction('Projection',1.30,[[0,'Compression'],[.16,'Décollage'],[.43,'Sommet'],[.74,'Réception'],[.97,'Récupération']],true),
  stun:reaction('Étourdissement',1.85,[[0,'Rupture'],[.20,'Oscillation'],[1.34,'Reprise des appuis']]),
  freeze:reaction('Gel',1.75,[[0,'Prise du gel'],[.29,'Pose figée'],[1.12,'Dégel'],[1.38,'Reprise du pas']],true),
  death:reaction('Mort',1.80,[[0,'Dérobement'],[.28,'Genoux fléchis'],[.62,'Chute sur la hanche'],[1.04,'Contact du flanc'],[1.43,'Corps au sol']])
};

const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scaled=(a,k)=>a.map(v=>v*k);
const blended=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
const coords=p=>[p.x,p.y,p.z];
const unit=p=>scaled(p,1/(Math.hypot(...p)||1));
const turn=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];
const pulse=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t));

// Une clé porte les deux poignets dans le repère du thorax et le transfert du poids
// associé. Les mains s'écartent et se rejoignent sur des arcs indépendants.
function key(at,left,right,chest=0,sink=0,lean=0,shift=0){
  return {at,left,right,chest,sink,lean,shift};
}
const lowerLeft=[-12,0,-17],lowerRight=[12,0,-17];
function score(keys){
  const times=keys.map(k=>k.at);
  const channel=values=>t=>curve(times,values,t);
  const hand=side=>[0,1,2].map(i=>channel(keys.map(k=>k[side][i])));
  return {left:hand('left'),right:hand('right'),chest:channel(keys.map(k=>k.chest)),
    sink:channel(keys.map(k=>k.sink)),lean:channel(keys.map(k=>k.lean)),shift:channel(keys.map(k=>k.shift))};
}
const casts={
  'spell-quake':score([
    key(0,lowerLeft,lowerRight),key(.22,[-16,-4,-7],[14,-7,12],.35,-2,-.06,1.4),
    key(.34,[-18,-7,-3],[12,-8,16],.40,-2.5,-.04,1.6),
    key(.49,[-19,-6,-7],[8,-12,-17],-.42,-13,.76,-1.8),
    key(.64,[-17,-5,-9],[9,-10,-17],-.32,-12,.56,-1.6),key(1.08,lowerLeft,lowerRight)]),
  'spell-wave':score([
    key(0,lowerLeft,lowerRight),key(.22,[-8,-5,-10],[8,-5,-10],-.20,-2,-.13,-1.5),
    key(.34,[-11,-13,-3],[10,-13,-2],-.03,-2,.10),key(.45,[-12,-19,1],[11,-19,1],.10,-3,.23,1.1),
    key(.58,[-14,-15,0],[13,-15,0],.09,-2,.15),key(.82,lowerLeft,lowerRight)]),
  'spell-fire':score([
    key(0,lowerLeft,lowerRight),key(.26,[-2,-9,-9],[6,-7,-4],.35,-2,-.06,1.25),
    key(.49,[-1,-10,-7],[7,-8,-1],.42,-2,-.09,1.4),key(.64,[-2,-11,-6],[9,-9,0],.43,-2,-.07,1.6),
    key(.74,[-14,-9,-8],[8,-19,1],-.49,-3,.21,-1.8),key(.87,[-16,-5,-11],[6,-17,-2],-.36,-2,.12,-1.2),key(1.16,lowerLeft,lowerRight)]),
  'spell-ice':score([
    key(0,lowerLeft,lowerRight),key(.23,[-19,-4,-13],[19,-4,-13],0,-5,.20),
    key(.43,[-25,-8,-3],[25,-8,-3],0,-3,.10),key(.62,[-14,-12,6],[14,-12,6],0,-1,-.04),
    key(.75,[-4,-14,8],[4,-14,8],.06,-.5,-.07),key(.86,[-4,-14,7],[4,-14,7],.04,-1,-.03),key(1.12,lowerLeft,lowerRight)]),
  'spell-tornado':score([
    key(0,lowerLeft,lowerRight),key(.20,[-17,-4,-9],[0,-9,-10],-.45,-2,.11,-1.6),
    key(.37,[-17,-13,2],[7,-12,-7],-.28,-2,.10,-1.0),key(.56,[-5,-15,6],[19,-5,-4],.55,-2,-.03,1.7),
    key(.74,[0,-9,0],[21,-6,3],.62,-2,-.09,2),key(.90,[-11,-13,-6],[11,-14,9],.15,-1,-.08,.5),key(1.18,lowerLeft,lowerRight)]),
  'spell-rift':score([
    key(0,lowerLeft,lowerRight),key(.30,[-3,-7,5],[5,-13,-9],-.23,-1,-.09,-1),
    key(.53,[-3,-8,6],[4,-14,-9],-.23,-1,-.09,-1),key(.72,[-6,-9,7],[9,-14,-10],-.13,-1,-.07),
    key(.92,[-20,-8,8],[22,-10,-7],.25,-2,.04,1.6),key(1.03,[-21,-5,7],[23,-7,-8],.25,-2,.04,1.6),key(1.30,lowerLeft,lowerRight)])
};

function aimArm(body,i,target,weight,projection){
  const arm=body.arms[i];
  if(!weight||arm.hold)return;
  const side=i?1:-1;
  let goal=body.point(...target);
  if(projection?.weight){
    const reach=Math.hypot(goal[0]-arm.base[0],goal[1]-arm.base[1]);
    const directed=[arm.base[0]+reach*Math.sin(projection.angle),arm.base[1]-reach*Math.cos(projection.angle),goal[2]];
    goal=blended(goal,directed,projection.weight);
  }
  goal=blended(arm.wrist,goal,weight);
  const naturalPole=sub(arm.joint,arm.base),localPole=sub(body.point(side*9,4,-7),body.point(0,0,0));
  const pole=blended(naturalPole,localPole,weight),limb={base:{},joint:{},tip:{}};
  bend(limb,...arm.base,...goal,10.2,10,...pole);
  arm.joint=coords(limb.joint);arm.wrist=coords(limb.tip);
  arm.tip=add(arm.wrist,scaled(unit(sub(arm.wrist,arm.joint)),3.1));
}
function withGesture(options,channels,chest){
  const gesture={...options.gesture};
  for(const [key,v] of Object.entries(channels))gesture[key]=(gesture[key]||0)+v;
  return {...options,gesture,chestTurn:(options.chestTurn||0)+chest};
}
function impactOptions(id,t,options){
  const heavy=options.impact==='heavy',duration=(studyClips[id]||weaponClips[id])?.duration||durations[id]||1;
  const onset=options.impactAt??Math.min(.48,duration*.30);
  const local=options.impactTime??(t-onset);
  const weight=heavy?pulse(0,.10,.16,.57,local):pulse(0,.055,.08,.30,local);
  if(!weight)return options;
  // Les épaules restent libres de poursuivre la phrase de magie, y compris près du sol.
  const share=casts[id]?(id==='spell-quake'?.20:.6):1;
  const a=weight*(heavy?1:.40)*share;
  // À pleine allonge le tireur absorbe le choc par les jambes. La main de corde
  // peut rester contre la joue sans que le coude repasse dans le biais de la cape.
  if(weaponClips[id]?.weapon==='bow')return withGesture(options,
    {shift:1.65*a,advance:.5*a,sink:-3.6*a,bank:.021*a,lean:.033*a},-.03*a);
  return withGesture(options,{bank:.09*a,lean:.19*a,sink:-3.8*a,shift:1.35*a,
    advance:.55*a,hipTurn:.07*a,freeArm:.19*a},-.20*a);
}
function castBody(id,t,travel,weapon,options){
  const track=casts[id],clip=studyClips[id],gait=options.gait??clip.gait;
  const envelope=pulse(0,.13,clip.duration-.18,clip.duration,t);
  // Le genou libre doit conserver sa garde au sol lorsque le lanceur frappe en marchant.
  const crouch=id==='spell-quake'&&gait!=='idle'?.63:1;
  const body=presentationBody(gait,options.locomotionTime??t,travel,weapon,withGesture({...options,casting:true,castEngagement:envelope},
    {hipTurn:track.chest(t)*.4,shift:track.shift(t),sink:crouch*track.sink(t),lean:track.lean(t)},track.chest(t)));
  const wave=id==='spell-wave',fire=id==='spell-fire';
  const angle=Number.isFinite(options.aim)?travel+options.aim:body.yaw;
  const projection={angle,weight:wave?pulse(.24,.41,.54,.72,t):fire?pulse(.63,.74,.84,.98,t):0};
  aimArm(body,0,track.left.map(read=>read(t)),envelope,wave?projection:null);
  aimArm(body,1,track.right.map(read=>read(t)),envelope,projection);
  return body;
}

// Transformation rigide du personnage entier. Les repères du costume, de la paume,
// des armes et des bottes suivent les mêmes rotations que les points articulaires.
function placeBody(source,position,direction,root){
  const mapFrame=frame=>(...args)=>position(frame(...args));
  const arm=a=>({...a,base:position(a.base),joint:position(a.joint),wrist:position(a.wrist),tip:position(a.tip),
    ...(a.socket?{socket:position(a.socket)}:{}),...(a.hold?{hold:{...a.hold,point:mapFrame(a.hold.point)}}:{})});
  const leg=l=>({...l,base:position(l.base),joint:position(l.joint),ankle:position(l.ankle),bootPoint:mapFrame(l.bootPoint)});
  const prop=p=>({...p,grip:position(p.grip),axis:direction(p.axis),span:direction(p.span),
    ...(p.other?{other:prop(p.other)}:{}),...(p.nock?{nock:position(p.nock)}:{}),
    ...(p.arrow?{arrow:{...p.arrow,tail:position(p.arrow.tail),direction:direction(p.arrow.direction)}}:{})});
  return {...source,root,point:mapFrame(source.point),hipPoint:mapFrame(source.hipPoint),headPoint:mapFrame(source.headPoint),
    arms:source.arms.map(arm),legs:source.legs.map(leg),...(source.prop?{prop:prop(source.prop)}:{})};
}
const translate=(b,delta,root=b.root)=>placeBody(b,p=>add(p,delta),p=>p,root);
function plantedStep(id,t,travel,weapon,options){
  const stagger=id==='stagger',duration=studyClips[id].duration;
  const w=pulse(0,.18,.37,duration-.10,t);
  const b=presentationBody('idle',t,travel,weapon,withGesture(options,{bank:w*(stagger?.30:.11),
    shift:w*(stagger?2.6:.9),sink:-w*(stagger?6.2:5),lean:-w*(stagger?.12:.26)},w*(stagger?.25:-.23)));
  aimArm(b,0,stagger?[-25,-3,1]:[-17,-10,-4],w);aimArm(b,1,stagger?[24,-6,-2]:[16,-12,-2],w);
  const step=turn(stagger?[6.5,2,0]:[-1.5,14,0],travel);
  const feet=[[.05,.41],[.40,stagger?.85:.78]].map(([a,z])=>ease(a,z,t));
  const progress=(feet[0]+feet[1])/2,offset=scaled(step,progress),body=translate(b,offset,add(b.root,offset));
  body.speed=Math.hypot(...step)*feet.reduce((v,u,i)=>{
    const [a,z]=i===0?[.05,.41]:[.40,stagger?.85:.78];const f=clamp((t-a)/(z-a));
    return v+3*f*(1-f)/(z-a);},0);
  body.legs.forEach((l,i)=>{
    const u=feet[i],lift=Math.sin(Math.PI*u)*(stagger?3.6:3.0);
    const off=add(scaled(step,u),[0,0,lift]),goal=add(b.legs[i].ankle,off),joint={base:{},joint:{},tip:{}};
    bend(joint,...l.base,...goal,14,14,...turn([i?.1:-.1,-1,0],body.yaw));l.joint=coords(joint.joint);l.ankle=coords(joint.tip);
    const bootOffset=sub(l.ankle,b.legs[i].ankle);
    l.bootPoint=(...args)=>add(b.legs[i].bootPoint(...args),bootOffset);l.contact=u===0||u===1;
  });
  return body;
}
function tumble(source,travel,dx,dy,angle,bank,airborne){
  const pivot=source.hipPoint(0,0,0),delta=turn([dx,dy,0],travel),root=add(source.root,delta);
  const rot=p=>{
    const q=turn(p,-travel),y=q[1]*Math.cos(angle)-q[2]*Math.sin(angle),z=q[1]*Math.sin(angle)+q[2]*Math.cos(angle);
    return turn([q[0]*Math.cos(bank)+z*Math.sin(bank),y,-q[0]*Math.sin(bank)+z*Math.cos(bank)],travel);
  };
  const pose=placeBody(source,p=>add(add(pivot,delta),rot(sub(p,pivot))),rot,root);
  // L'assise et le contact final sont calculés sur les volumes réels, y compris le cuir et les bottes.
  return translate(pose,[0,0,airborne-costumeFloor(pose)]);
}
function falling(id,t,travel,weapon,options){
  const death=id==='death',end=death?1.43:1.30,s=Math.min(t,end);
  const load=death?ease(.025,.52,s):pulse(0,.12,.21,.36,s)+.88*pulse(.57,.75,.81,1.22,s);
  const body=presentationBody('idle',s,travel,weapon,withGesture(options,{sink:-(death?11-6*ease(.77,1.38,s):7.2)*load,
    lean:(death?.34-.27*ease(.67,1.38,s):.16)*load,shift:1.5*load,bank:.10*load},-.24*load));
  const reach=death?ease(.07,.57,s):pulse(0,.17,.74,1.25,s);
  aimArm(body,0,death?[-16,-8,-13]:[-22,-5,1],reach);
  aimArm(body,1,death?[20,-3,-12]:[22,-8,3],reach);
  const times=death?[0,.20,.48,.78,1.05,1.24,1.43]:[0,.13,.30,.48,.74,.86,1.30];
  const v=keys=>curve(times,keys,s);
  const forward=death?[0,.5,2.6,5.5,7.4,7.8,7.85]:[0,.3,7.6,19.3,34.5,36.4,37];
  const lateral=death?[0,.4,2.3,3.8,4.2,4.2,4.2]:[0,0,0,0,0,0,0];
  const height=death?0:v([0,0,10.6,15.8,0,0,0]);
  const pose=tumble(body,travel,v(lateral),v(forward),
    death?v([0,-.05,-.25,-.79,-1.39,-1.55,-1.57]):v([0,-.06,-.35,-.54,-.32,-.12,0]),
    death?v([0,.03,.20,.43,.39,.29,.27]):v([0,.04,.14,.19,.13,.07,0]),height);
  const velocity=keys=>(curve(times,keys,s+.001)-curve(times,keys,s-.001))/.002;
  pose.time=t;pose.speed=Math.hypot(velocity(lateral),velocity(forward));
  if(height>.05||death&&s>.50)pose.legs.forEach(l=>{l.contact=false;});
  return pose;
}
function rampDistance(t,a,b){
  const u=clamp((t-a)/(b-a));
  return (b-a)*(u*u*u-.5*u*u*u*u)+Math.max(0,t-b);
}
function controlled(id,t,travel,weapon,options){
  if(id==='recoil'||id==='stagger')return plantedStep(id,t,travel,weapon,options);
  if(id==='launch'||id==='death')return falling(id,t,travel,weapon,options);
  if(id==='freeze'){
    const stop=pulse(0,.29,1.12,1.38,t);
    const clock=t-rampDistance(t,.13,.29)+rampDistance(t,1.12,1.38);
    const body=presentationBody('walk',clock,travel,weapon,withGesture(options,{lean:.15*stop,bank:-.10*stop},.17*stop));
    aimArm(body,0,[-14,-9,-4],stop);aimArm(body,1,[17,-4,1],stop);
    body.speed*=1-ease(.13,.29,t)+ease(1.12,1.38,t);body.time=t;return body;
  }
  if(id==='stun'){
    const load=pulse(0,.15,1.32,1.80,t),sway=Math.sin(t*9)*load;
    const body=presentationBody('idle',t,travel,weapon,withGesture(options,{shift:1.65*sway,
      sink:-3.4*load,lean:.20*load,bank:.16*sway},.26*sway));
    aimArm(body,0,[-14,-7,-8],load);aimArm(body,1,[12,-12,4],load);return body;
  }
  const base=options.gait??'idle',heavy=id==='hit-heavy';
  return presentationBody(base,t,travel,weapon,impactOptions(id,t,{...options,impact:heavy?'heavy':'light',impactAt:heavy?.13:.09}));
}
export function studyBody(id,t,travel=0,weapon='none',options={}){
  if(id==='hit-light'||id==='hit-heavy')return controlled(id,t,travel,weapon,options);
  const impact=options.impact==='light'||options.impact==='heavy';
  const layered=impact?impactOptions(id,t,options):options;
  if(impact&&weaponClips[id]?.weapon==='bow'){
    // Pendant le vol, l'arc peut recevoir un autre choc. La flèche garde la
    // position et l'orientation de la paume au moment où elle a quitté la corde.
    const poseAt=time=>impactOptions(id,time,options.impactTime==null?options:
      {...options,impactTime:options.impactTime+time-t});
    return presentationBody(id,t,travel,weapon,{...layered,poseAt});
  }
  if(casts[id])return castBody(id,t,travel,weapon,layered);
  if(studyClips[id])return controlled(id,t,travel,weapon,layered);
  return presentationBody(id,t,travel,weapon,layered);
}

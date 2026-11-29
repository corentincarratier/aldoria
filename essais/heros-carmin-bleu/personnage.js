// Présentation seule. La position, les contacts de combat et les projectiles
// viennent de la boucle V1. Le drapé conserve ses coordonnées dans le monde.
import {preparePieces} from '../../assets/heros-carmin/rendu.js';
import {makeVolumeRenderer} from '../../assets/heros-carmin/volume.js';
import {presentationBody} from '../../assets/heros-carmin/gestes-armes.js';
import {createDrape,stepDrape} from '../../assets/heros-carmin/drape.js';
import {studyDuration} from '../../assets/heros-carmin/locomotion.js';
import {clamp,mix,angleDiff} from '../../assets/heros-carmin/pose.js';

const refined={refined:true};
const radius=86,density=2; // marge autour du modèle pour la lame et son ombre.
const rollTime=studyDuration('roll',refined);
const fixedStep=1/120;
const piecesURL=new URL('../../assets/heros-carmin/pieces.svg',import.meta.url);
const delta=(a,b)=>a.map((x,k)=>x-b[k]);

// Replacer un squelette du patron dans le monde de jeu. En attaque, la pose
// des bras est indépendante du nombre de foulées réellement parcourues.
function worldBody(legs,top,x,y,bearing,speed,weapon) {
  const co=Math.cos(bearing),si=Math.sin(bearing);
  const direction=([u,v,z])=>[co*u-si*v,si*u+co*v,z];
  const project=(v,origin)=>{
    const [u,w,z]=direction(delta(v,origin));
    return [x+u,y+w,z];
  };
  const lowOrigin=legs.root;
  const hips=legs.hipPoint(0,0,0),upperHips=top.hipPoint(0,0,0);
  const highOrigin=top===legs?lowOrigin:upperHips.map((v,k)=>v-hips[k]+lowOrigin[k]);
  const high=p=>project(p,highOrigin),low=p=>project(p,lowOrigin);
  const framed=(fn,move)=>(u,v,z)=>move(fn(u,v,z));
  const body={...top,phase:legs.phase,gait:legs.gait,run:legs.run,speed,yaw:bearing+top.yaw,root:[x,y,0],
    point:framed(top.point,high),hipPoint:framed(top.hipPoint,high),headPoint:framed(top.headPoint,high),
    arms:top.arms.map(a=>({...a,base:high(a.base),joint:high(a.joint),wrist:high(a.wrist),tip:high(a.tip),
      socket:a.socket&&high(a.socket),hold:a.hold&&{...a.hold,point:framed(a.hold.point,high)}})),
    legs:legs.legs.map(l=>({...l,base:low(l.base),joint:low(l.joint),ankle:low(l.ankle),bootPoint:framed(l.bootPoint,low)}))};
  if(top.prop) {
    const p=top.prop;
    body.prop={...p,grip:high(p.grip),axis:direction(p.axis),span:direction(p.span)};
    if(weapon==='bow') {
      body.prop.nock=high(p.nock);
      body.prop.arrow=p.arrow&&{...p.arrow,tail:high(p.arrow.tail),direction:direction(p.arrow.direction)};
    }
  }
  return body;
}
function enfoncerAppuis(frame,appui,t) {
  frame.legs.forEach((jambe,index) => {
    const profondeur=appui(index,jambe,t,frame.speed);
    if (!profondeur) return;
    const bootPoint=jambe.bootPoint;
    jambe.bootPoint=(...coord) => {
      const [x,y,z]=bootPoint(...coord);
      return [x,y,z-profondeur];
    };
    jambe.ankle[2]-=profondeur;
    jambe.joint[2]-=profondeur*.42;
  });
}

function settings(s) {
  return {
    x:s.x,y:s.y,time:s.time,face:s.face??0,weapon:s.weapon==='bow'?'bow':'sword',
    aiming:!!s.aiming,pull:clamp(s.pull??0),heavy:!!s.heavy,roll:clamp(s.roll??0),
    swing:clamp(s.swing??0),strike:s.strike,shot:s.shot,paused:!!s.paused,sneak:!!s.sneak
  };
}
export async function createCarminHero({viseEnMouvement=false}={}) {
  const response=await fetch(piecesURL);
  if(!response.ok)throw new Error('Planche du héros indisponible ('+response.status+').');
  const raster=makeVolumeRenderer(await preparePieces(await response.text()));
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=2*radius*density;
  const ink=sprite.getContext('2d');
  let cloth,last,observed,frame,phase,bearing,distanceWalked,charging,loose,strikeStart,lastPull,action,frames;
  function reset() {
    cloth=createDrape(undefined,'six');last=null;observed=null;frame=null;
    phase=0;bearing=0;distanceWalked=0;charging=loose=strikeStart=-Infinity;lastPull=0;action='idle';frames=0;
    ink.clearRect(0,0,sprite.width,sprite.height);
  }
  reset();
  function observe(s) {
    const old=observed,same=old?.weapon===s.weapon,first=!old||!same;
    if(first){charging=loose=strikeStart=-Infinity;lastPull=0;}
    if(s.weapon==='bow') {
      if(s.aiming&&(first||!old.aiming)){charging=s.time;loose=-Infinity;}
      if(s.aiming)lastPull=s.pull;
      // Le compteur distingue une flèche réellement créée de l’annulation
      // d’une charge. Le front descendant suffit pour l’ancien pont Godot.
      const fired=!first&&(s.shot!==undefined?s.shot!==old.shot:old.aiming&&!s.aiming);
      if(fired)loose=s.time;
      else if(!s.aiming)charging=-Infinity;
    } else if(!first&&(s.strike!==undefined?s.strike!==old.strike:s.swing>0&&(old.swing===0||s.swing<old.swing))) {
      strikeStart=s.time-.18*s.swing;
    } else if(first&&s.swing>0)strikeStart=s.time-.18*s.swing;
    observed=s;
  }
  function sample(s,t,x,y,speed,travel,dt) {
    const rolling=s.roll>0,chargingNow=s.weapon==='bow'&&t>=charging&&(s.aiming||t<loose);
    const released=s.weapon==='bow'&&t>=loose&&t-loose<.43;
    const slashing=s.weapon==='sword'&&t>=strikeStart&&t-strikeStart<.56;
    const moving=speed>.65;
    const gait=moving?(s.sneak||speed<112?'walk':'run'):'idle';
    if(moving&&!rolling)phase=(phase+dt*speed/(gait==='run'?88*.60:46*.96))%1;
    const aimed=chargingNow||released||slashing;
    const suitTrajet=moving&&(rolling||(!aimed&&!viseEnMouvement));
    // Le modèle regarde vers −Y au repos, alors que le jeu mesure l’angle depuis +X.
    const wanted=(suitTrajet?travel:s.face)+Math.PI/2;
    const turn=angleDiff(wanted,bearing);
    if(!frame||dt===0||aimed)bearing=wanted;
    else bearing+=clamp(turn,-dt*14,dt*14);
    const route=angleDiff(travel+Math.PI/2,bearing);
    const gaitTime=gait==='idle'?t%2.65:phase*(gait==='run'?.60:.96);
    let legPose=presentationBody(gait,gaitTime,route,s.weapon,refined),pose=legPose;
    action=gait;
    if(rolling) {
      action='roll';
      legPose=pose=presentationBody('roll',(1-s.roll)*rollTime,route,'none',refined);
    } else if(chargingNow||released) {
      action=chargingNow?'charge':'release';
      // Le bras rejoint la ligne de tir puis la tension suit la valeur V1,
      // y compris si le bouton reste enfoncé une fois la corde tendue.
      const raised=clamp((t-charging)/.20);
      const clock=chargingNow?.77*raised:.83+(t-loose);
      pose=presentationBody('bow',clock,0,'bow',{refined:true,charge:s.aiming?s.pull:lastPull});
      if(released)pose.prop.arrow=null; // Le projectile du jeu est déjà en vol.
    } else if(slashing) {
      action=s.heavy?'heavy':'sword';
      const elapsed=t-strikeStart;
      // Le contact de mêlée V1 se produit au clic. On prend la fin de la
      // montée sur cette image, puis le balayage et le rétablissement.
      const clock=s.heavy?(elapsed<.18?mix(.32,.57,elapsed/.18):mix(.57,.90,(elapsed-.18)/.38)):
        elapsed<.18?mix(.49,.80,elapsed/.18):mix(.80,1.60,(elapsed-.18)/.38);
      pose=presentationBody(action,clock,0,'sword',refined);
    }
    return worldBody(moving?legPose:pose,pose,x,y,bearing,speed,s.weapon);
  }
  function draw(ctx,input) {
    const s=settings(input);
    if(![s.x,s.y,s.time,s.face].every(Number.isFinite))return;
    const previous=observed;
    if(last&&(s.time<last.time||s.time-last.time>.35||Math.hypot(s.x-last.x,s.y-last.y)>140))reset();
    observe(s);
    const dt=last?s.time-last.time:0;
    const change=!previous||previous.weapon!==s.weapon||previous.aiming!==s.aiming||previous.shot!==s.shot||
      previous.strike!==s.strike||(!previous.swing&&s.swing>0)||!!previous.roll!==!!s.roll;
    if(!frame||!s.paused&&(change||dt>=1/40-1e-8)) {
      const dx=last?s.x-last.x:0,dy=last?s.y-last.y:0,hyp=Math.hypot(dx,dy);
      const speed=dt>0?hyp/dt:0,travel=hyp>0?Math.atan2(dy,dx):s.face;
      distanceWalked+=hyp;
      const steps=Math.max(1,Math.min(12,Math.ceil(dt/fixedStep))),substep=dt/steps;
      for(let i=1;i<=steps;i++) {
        const f=i/steps,t=s.time-dt*(1-f);
        const state=last?.roll>0&&s.roll>0?{...s,roll:mix(last.roll,s.roll,f)}:s;
        frame=sample(state,t,s.x-dx*(1-f),s.y-dy*(1-f),speed,travel,substep);
        if (input.appui) enfoncerAppuis(frame,input.appui,t);
        stepDrape(cloth,frame,Math.min(substep,1/60));
        // La mémoire de vent couvre 0,36 s. Les entrées successives à la
        // même image (changement d’arme, clic) gardent aussi un plafond fixe.
        if(cloth.history.length>64)cloth.history.splice(0,cloth.history.length-64);
      }
      ink.clearRect(0,0,sprite.width,sprite.height);
      raster.renderFrame(ink,frame,cloth,{x:radius*density,y:radius*density,scale:density,
        centered:true,refined:true,foldedCollar:true,shadow:true,style:'fighter'});
      last=s;frames++;
    }
    ctx.drawImage(sprite,s.x-radius,s.y-radius,2*radius,2*radius);
  }
  function inspect() {
    const head=frame&&delta(frame.headPoint(0,-1,0),frame.headPoint(0,1,0));
    const headDirection=head&&Math.atan2(head[1],head[0]);
    return {action,frames,headDirection,distance:distanceWalked,phase,bearing,root:frame?.root.slice(),speed:frame?.speed,
      bowDraw:frame?.prop?.draw??0,arrowInHand:!!frame?.prop?.arrow,
      feet:frame?.legs.map(l=>({ankle:l.ankle.slice(),heel:l.bootPoint(0,2.8,-2.7),toe:l.bootPoint(0,-7.45,-2.7),contact:l.contact})),
      hem:cloth.points.at(-4)?.slice(),points:cloth.points.length,history:cloth.history.length,anchors:cloth.pinned.filter(Boolean).length};
  }
  return {draw,reset,inspect};
}

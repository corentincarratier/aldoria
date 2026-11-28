// Une prise conserve les appuis et la vitesse du tissu entre les images du studio.
import {angleDiff, clamp, mix, solvePose} from '../../assets/heros-carmin/pose.js';
import {createCloth, stepCloth} from '../../assets/heros-carmin/cape.js';
import {buildSkeleton, createSkeleton, createSupports, plantFeet} from '../../assets/heros-carmin/squelette.js';
import {clips, motionSample} from './sequences.js';

const HZ=120;
const blended=['twist','hip','lx','ly','rx','ry','wa','ba','dip','hx','hy','speed'];
export function createTake() {
  return {id:null,tick:0,cloth:createCloth(),supports:createSupports(),skeleton:createSkeleton(),pose:{}};
}
export function sampleTake(take,id,elapsed,face,heading,gear) {
  const tick=Math.max(0,Math.floor(elapsed*HZ+1e-7));
  if (take.id===id && tick<take.tick) Object.assign(take,createTake(),{previous:null});
  const changed=take.id!==id;
  if (changed) {
    take.previous=take.id ? Object.fromEntries(blended.map(k=>[k,take.pose[k]])) : null;
    if (!take.id) {take.face=face; take.heading=heading;}
    take.id=id; take.tick=0;
  }
  const advance=(n,dt)=>{
    const time=n/HZ, period=clips[id].duration;
    const local=time<=period?time:time%period;
    const follow=1-Math.exp(-14*dt);
    take.face+=angleDiff(face,take.face)*follow;
    take.heading+=angleDiff(heading,take.heading)*follow;
    const frame=motionSample(id,local,face,take.heading,gear,time);
    frame.bodyFace=(frame.bodyFace??frame.face)+angleDiff(take.face,face);
    const p=solvePose(frame,take.pose);
    if(take.previous) {
      const u=clamp(time/.16), w=u*u*(3-2*u);
      for(const k of blended) p[k]=mix(take.previous[k],p[k],w);
      if(u===1) take.previous=null;
    }
    plantFeet(take.supports,p,dt);
    p.skeleton=buildSkeleton(p,take.skeleton);
    // L’ancrage monde comprend le balancement du buste que le dessinateur projette à l’écran.
    const a=p.face+Math.PI/2, {cx,cy}=p.skeleton;
    p.rootX+=Math.cos(a)*cx-Math.sin(a)*cy; p.rootY+=Math.sin(a)*cx+Math.cos(a)*cy;
    p.cloth=stepCloth(take.cloth,p,dt);
    p.rootX=take.supports.x; p.rootY=take.supports.y;
  };
  if (changed || tick===take.tick) advance(take.tick,0);
  while(take.tick<tick) advance(++take.tick,1/HZ);
  return take.pose;
}

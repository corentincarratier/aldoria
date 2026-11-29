// Contacts transversaux de la cape avec le porteur habillé et ses accessoires.
import assert from 'node:assert/strict';
import {studyBody,studyClips} from '../../assets/heros-carmin/etudes-gestes.js';
import {weaponClips} from '../../assets/heros-carmin/gestes-armes.js';
import {durations,studyDuration} from '../../assets/heros-carmin/locomotion.js';
import {costumeFaces} from '../../assets/heros-carmin/costume-volume.js';
import {accessoryFaces} from '../../assets/heros-carmin/accessoires.js';
import {createDrape,stepDrape,drapeFaces} from '../../assets/heros-carmin/drape.js';

const subtract=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function surface(a,b,c,part) {
  const u=subtract(b,a),v=subtract(c,a);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=Math.hypot(...normal),uu=dot(u,u),vv=dot(v,v),uv=dot(u,v);
  return {points:[a,b,c],part,u,v,uu,vv,uv,det:uu*vv-uv*uv,normal:normal.map(n=>n/(len||1)),
    lo:a.map((n,i)=>Math.min(n,b[i],c[i])),hi:a.map((n,i)=>Math.max(n,b[i],c[i]))};
}
function crosses(edges,face) {
  if(face.det<1e-9)return false;
  const relative=edges.points.map(p=>subtract(p,face.points[0]));
  const distances=relative.map(v=>dot(v,face.normal));
  for(let i=0;i<3;i++) {
    const j=(i+1)%3,a=distances[i],b=distances[j];
    if(Math.min(a,b)>=-.045||Math.max(a,b)<=.045)continue;
    const t=a/(a-b),point=relative[i].map((n,k)=>n+(relative[j][k]-n)*t);
    const x=dot(point,face.u),y=dot(point,face.v);
    const u=(x*face.vv-y*face.uv)/face.det,v=(y*face.uu-x*face.uv)/face.det;
    if(u>1e-5&&v>1e-5&&u+v<1-1e-5)return true;
  }
  return false;
}
const volumes={...studyClips,...weaponClips};
const scenes=[...Object.keys(durations),...Object.keys(volumes)].map(id=>({id}));
for(const id of ['run','sword-walk','strafe','spell-wave','spell-quake','staff-walk'])scenes.push({id,impact:'heavy'});
for(const travel of [-Math.PI/2,Math.PI])for(const id of ['strafe','sword-walk','daggers-walk','staff-walk','spell-wave'])scenes.push({id,travel,charge:.35});
let frames=0;
const misses=[];
for(const scene of scenes) {
  const {id,travel=id==='strafe'?Math.PI/2:0,charge=1,impact=''}=scene;
  if(process.argv[2]&&process.argv[2]!==id)continue;
  const clip=volumes[id],duration=clip?.duration??studyDuration(id,{refined:true});
  const weapon=clip?.weapon||(id==='cape-study'?'sword':'none');
  const options={refined:true,aim:-travel,charge,impact,impactAt:duration*.43};
  const cloth=createDrape(undefined,'six');
  const start=['run','walk'].includes(id)||weaponClips[id]?.moving?-60:0;
  let first;
  for(let i=start;i<=Math.ceil(duration*120);i++) {
    const time=i/120,body=studyBody(id,time,travel,weapon,options);
    stepDrape(cloth,body,i===start?0:1/120);
    if(i<0||i%4)continue;
    frames++;
    const costume=[],clothFaces=[];
    const collect=(a,b,c,color,part)=>{
      // La couture passe intentionnellement sous les cheveux à la nuque.
      if(part!=='tete')costume.push(surface(a,b,c,part));
    };
    costumeFaces(body,collect,options);
    if(body.prop)accessoryFaces(body,collect);
    drapeFaces(cloth,(a,b,c)=>clothFaces.push(surface(a,b,c,'cape')),{foldedCollar:true});
    for(const fabric of clothFaces)for(const part of costume){
      if(fabric.lo.some((x,k)=>x>part.hi[k]||part.lo[k]>fabric.hi[k]))continue;
      if(crosses(fabric,part)||crosses(part,fabric))first??={time,part:part.part};
    }
  }
  if(first){misses.push({scene,first});console.log('Contact',scene,first);}
}
assert.deepEqual(misses,[]);
console.log(frames+' poses en volume contrôlées à 30 images/s, tissu simulé à 120 Hz.');

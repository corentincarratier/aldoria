// Même pose et même horloge. Seules les contraintes de la couture changent.
import assert from 'node:assert/strict';
import {studyBody} from '../../assets/heros-carmin/etudes-gestes.js';
import {createDrape,foldedAnchorIndices,stepDrape} from '../../assets/heros-carmin/drape.js';
import {durations} from '../../assets/heros-carmin/locomotion.js';

const ten=createDrape(),six=createDrape(undefined,'six');
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
assert.equal(six.pinned.filter(Boolean).length,6);
const free=ten.pinned.flatMap((held,i)=>held&&!six.pinned[i]?[i]:[]);
assert.equal(free.length,13);
let opening=0,tailDifference=0,peak=0,braking=0,rest=0;
let start;
for(let tick=0;tick<=Math.round(durations['cape-study']*120);tick++){
  const t=tick/120,body=studyBody('cape-study',t,0,'sword',{refined:true,aim:0});
  for(const cloth of [ten,six])stepDrape(cloth,body,tick?1/120:0);
  for(const i of foldedAnchorIndices)assert(distance(six.points[i],ten.points[i])<1e-8,'Une attache a glissé.');
  opening=Math.max(opening,...free.map(i=>distance(six.points[i],ten.points[i])));
  const i=six.points.length-4;
  tailDifference=Math.max(tailDifference,distance(six.points[i],ten.points[i]));
  const center=body.point(0,0,0);
  // Mesurer l’ourlet dans le repère du torse, y compris pendant le demi-tour.
  const axes=[[1,0,0],[0,1,0],[0,0,1]].map(axis=>body.point(...axis).map((v,k)=>v-center[k]));
  const hem=axes.map(a=>a.reduce((s,v,k)=>s+v*(six.points[i][k]-center[k]),0));
  start??=hem;
  rest=distance(hem,start);peak=Math.max(peak,rest);
  if(tick===Math.round(6.16*120))braking=rest;
}
console.log({opening,tailDifference,peak,braking,rest});
assert(opening>.1&&opening<2,'La couture doit fléchir en restant au voisinage de la nuque.');
assert(tailDifference<2,'Le changement du col a modifié la trajectoire de l’ourlet.');
assert(peak>10&&braking>10&&rest<2,'L’ourlet doit suivre le virage, flotter au freinage puis se poser.');

// Repères 3D du patron de référence, sans projection ni lecture du film.
import {studyBody} from '../../heros-carmin/etudes-gestes.js';
import {createDrape,stepDrape} from '../../heros-carmin/drape.js';
import {studyDuration} from '../../heros-carmin/locomotion.js';
import {weaponClips} from '../../heros-carmin/gestes-armes.js';

const scale=1.76/58.5628,options={refined:true,pace:1,charge:1};
const subtract=(a,b)=>a.map((x,i)=>x-b[i]);
const rounded=p=>p.map(x=>+x.toFixed(6));
function basis(f) {
  const p=f(0,0,0);
  return {p:rounded(p),axes:[[1,0,0],[0,1,0],[0,0,1]].map(axis=>rounded(subtract(f(...axis),p)))};
}
const takes={};
for(const [name,id,weapon] of [
  ['idle','idle','sword'],['walk','walk','sword'],['run','run','sword'],['turn','turn','sword'],
  ['roll','roll','none'],['sword','sword','sword'],['bow','bow','bow'],['cape','cape-study','sword']]) {
  const duration=weaponClips[id]?.duration??studyDuration(id,options),frames=[];
  const cloth=createDrape(undefined,'six');
  // Ajouter plusieurs cycles de chauffe pour que la couture et le drapé
  // soient déjà en régime lors de la première image de marche ou de course.
  const periodic=id==='walk'||id==='run',start=periodic?-Math.round(4*duration*120):0,end=Math.ceil(duration*120);
  const events={
    roll:[.038,.092,.147,.209,.278,.372,.461],
    sword:[.14,.30,.44,.49,.50,.59,.69,.78,.96,1.16,1.24,1.50],
    bow:[.23,.77,.83,.84,.865,.87,.93,.985,.99,.995],
    turn:[.46,.88],cape:[4.54,4.96,6.16,6.50]
  }[name]??[];
  // Inclure chaque image exportée pour que le sol reste exact au milieu de la roulade.
  if(name==='roll')for(let f=0;f<=Math.round(duration*100);f++)events.push(f/100);
  const times=new Set(events);
  for(let i=start;i<=end;i++)times.add(Math.min(i/120,duration));
  let last=null;
  for(const t of [...times].sort((a,b)=>a-b)) {
    const b=studyBody(id,t,0,weapon,options);
    stepDrape(cloth,b,last===null?0:t-last);
    last=t;
    const tick=Math.round(t*120);
    if(t<0||t!==duration&&!events.includes(t)&&tick%(id==='roll'?1:4)!==0)continue;
    const sample={t:+t.toFixed(7),root:rounded(b.root),hips:basis(b.hipPoint),chest:basis(b.point),head:basis(b.headPoint),
      arms:b.arms.map(a=>({base:rounded(a.base),elbow:rounded(a.joint),wrist:rounded(a.wrist),
        tip:rounded(a.tip),socket:a.socket&&rounded(a.socket),pinch:a.hold?.style==='pinch'})),
      legs:b.legs.map(l=>({hip:rounded(l.base),knee:rounded(l.joint),ankle:rounded(l.ankle),
        foot:basis(l.bootPoint),contact:l.contact})),
      // Points homologues de la lèvre supérieure, des plis et du bas du pan.
      fabric:[1,17,58,74,85,90,101,106,125,130].map(k=>rounded(cloth.points[k]))};
    const p=b.prop;
    if(p)sample.prop={kind:p.kind,grip:rounded(p.grip),axis:rounded(p.axis),span:rounded(p.span),
      draw:p.draw,nock:p.nock&&rounded(p.nock),arrow:p.arrow&&{tail:rounded(p.arrow.tail),direction:rounded(p.arrow.direction)}};
    frames.push(sample);
  }
  takes[name]={duration,frames};
}
process.stdout.write(JSON.stringify({scale,takes}));

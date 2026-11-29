import assert from 'node:assert/strict';
import {studyBody, durations, rollKeys, takeRollStart} from '../../assets/heros-carmin/locomotion.js';
import {presentationBody,weaponClips,weaponWalkTime,restPorts} from '../../assets/heros-carmin/gestes-armes.js';
import {createDrape,stepDrape,drapeFaces,collarAnchorIndices,collarFoldIndices} from '../../assets/heros-carmin/drape.js';
import {costumeFaces,costumeFloor,pauldronBackPlane,pauldronCollarPlane,pauldronFaces} from '../../assets/heros-carmin/costume-volume.js';

const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const near=(actual,expected,tolerance=1e-6)=>assert(Math.abs(actual-expected)<tolerance,`${actual} ≠ ${expected}`);
let samples=0;
for(const [id,duration] of Object.entries(durations)) {
  for(const travel of [0,Math.PI/2,-Math.PI/2,Math.PI]) {
    for(let n=0;n<=duration*120;n++) {
      const b=studyBody(id,n/120,.53,travel);
      for(const a of b.arms){near(distance(a.base,a.joint),10.2);near(distance(a.joint,a.wrist),10);}
      for(const l of b.legs){near(distance(l.base,l.joint),14);near(distance(l.joint,l.ankle),14);}
      if(b.roll!==null)near(costumeFloor(b),0);
      samples++;
    }
  }
}
const scheduled=t=>studyBody('take',t);
const capeStudy=t=>presentationBody('cape-study',t,0,'sword');
const stopped=capeStudy(6.50);
for(let tick=0;tick<=durations['cape-study']*120;tick++) {
  const t=tick/120,body=capeStudy(t);
  assert.equal(body.roll,null);assert.equal(body.prop.kind,'sword');
  const feet=t<6.5?scheduled(t):stopped;
  for(const side of [0,1])near(distance(body.legs[side].ankle,feet.legs[side].ankle),0);
  if(t>=6.5) {
    near(body.speed,0);near(distance(body.root,stopped.root),0);
    assert(body.legs.every(leg=>leg.contact));
  }
}
const support=b=>b.legs[0].bootPoint(0,-5.7,-2.7);
const pivot=support(scheduled(4.54));
for(let i=0;i<=50;i++)near(distance(support(scheduled(4.54+i/120)),pivot),0);
const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const orientations=b=>[bearing(b.arms[0].base,b.arms[1].base),bearing(b.legs[0].base,b.legs[1].base)];
const old=orientations(scheduled(4.54)),first=orientations(scheduled(4.54+1/60));
for(let i=0;i<2;i++)assert(first[i]-old[i]>.005);

for(const [t,part] of [[rollKeys[2],'botteD'],[rollKeys[4],'epauleD'],[rollKeys[5],'torse'],[.404,'bassin'],[rollKeys[6],'botteD']]) {
  const byPart={};
  costumeFloor(studyBody('roll',t),byPart);
  near(byPart[part],0);
}
const inverted=studyBody('roll',rollKeys[5]);
for(const l of inverted.legs)assert(l.ankle[2]>inverted.hipPoint(0,0,0)[2]);
assert(studyBody('run',.25).legs.every(l=>!l.contact));
for(const k of [0,1])assert(distance(scheduled(takeRollStart+durations.roll+.001).legs[k].ankle,scheduled(8.59).legs[k].ankle)<.1);
console.log(samples+' poses, longueurs, pivot, suspension, contacts épaule–dos–hanche–pied et repos final vérifiés.');

let armedSamples=0, maxSlide=0, maxGrip=0;
for(const [id,clip] of Object.entries(weaponClips))for(let direction=0;direction<8;direction++) {
  const travel=direction*Math.PI/4;
  let previous=null;
  for(let n=0;n<=Math.round(clip.duration*120);n++) {
    const t=n/120,body=presentationBody(id,t,travel),prop=body.prop;
    const neutral=studyBody(clip.moving?'walk':'idle',weaponWalkTime(id,t),0,travel);
    const palm=body.arms[clip.weapon==='bow'?0:1].hold.point(0,0,0);
    maxGrip=Math.max(maxGrip,distance(palm,prop.grip));
    if(id==='heavy')near(distance(body.arms[0].socket,prop.grip.map((v,i)=>v-3.35*prop.axis[i])),0);
    if(id==='strafe'&&t>=.60&&t<=1.20) {
      near(distance(body.arms[1].hold.point(0,0,0),prop.nock),0);
      near(distance(prop.arrow.tail,prop.nock),0);
    }
    for(let i=0;i<2;i++) {
      const arm=body.arms[i],foot=body.legs[i],other=neutral.legs[i];
      near(distance(arm.base,arm.joint),10.2);near(distance(arm.joint,arm.wrist),10);
      near(distance(foot.ankle,other.ankle),0);
      const old=previous?.legs[i];
      if(old?.contact&&foot.contact) {
        // Pendant le déroulé, le contact immobile passe du talon à l'avant-pied.
        const drift=[2.8,-7.45].map(y=>distance(foot.bootPoint(0,y,-2.7),old.bootPoint(0,y,-2.7)));
        maxSlide=Math.max(maxSlide,Math.min(...drift));
      }
    }
    previous=body;armedSamples++;
  }
}
near(maxGrip,0);near(maxSlide,0);
const release=presentationBody('strafe',1.20,Math.PI/2).prop;
const after=presentationBody('strafe',1.25,Math.PI/2);
assert(distance(after.arms[1].socket,after.prop.nock)>8);
near(distance(after.prop.arrow.tail,release.nock.map((v,i)=>v+350*.05*release.axis[i])),0);
console.log({armedSamples,maxGrip,maxSlide});


// Une prise commence et se termine dans la pose portée réellement par le repos équipé.
const slash=t=>presentationBody('sword',t,0);
for(const time of [0,weaponClips.sword.duration]) {
  const atRest=presentationBody('idle',time,0,'sword'),inTake=slash(time);
  near(distance(inTake.prop.grip,atRest.prop.grip),0,.1);
  near(distance(inTake.prop.axis,atRest.prop.axis),0,.01);
}
const low=slash(0), raised=slash(.44), swung=slash(.77), returning=slash(1.16);
assert(raised.prop.grip[2]>returning.prop.grip[2]+2);
assert(returning.prop.grip[2]>low.prop.grip[2]+1);
assert(distance(raised.hipPoint(0,0,0),swung.hipPoint(0,0,0))>1);
assert(distance(raised.legs[0].joint,swung.legs[0].joint)>1);
assert(distance(raised.arms[0].tip,swung.arms[0].tip)>2);

for(const [id,port] of Object.entries(restPorts)) {
  for(const t of [0,.75,1.5,2.25]) {
    const body=presentationBody(id,t,0),hand=body.arms[port.weapon==='sword'?1:0];
    near(distance(hand.hold.point(0,0,0),body.prop.grip),0);
    near(distance(body.root,[0,0,0]),0);
    if(port.weapon==='bow')assert.equal(body.prop.arrow,null);
  }
}
for(const weapon of ['none','sword','bow']) {
  const poses=Array.from({length:73},(_,i)=>presentationBody('run',i/120,0,weapon));
  for(const side of [0,1])for(const [joint,minSwing] of [['base',2],['joint',6],['wrist',8]]) {
    const forward=poses.map(body=>body.arms[side][joint][1]-body.root[1]);
    assert(Math.max(...forward)-Math.min(...forward)>minSwing,weapon+' '+side+' '+joint);
  }
}
// Les coutures de nuque sont appariées aux triangles réellement dessinés de la
// tunique. Les témoins latéraux sont mesurés dans le repère des matières sous-jacentes.
const subtract=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a.reduce((sum,v,k)=>sum+v*b[k],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const length=Math.hypot(...v);return v.map(x=>x/length);};
function costumeSurfaces(body) {
  const tunic=[],sleeve=[],left=[],armor=[],pelvis=[];
  costumeFaces(body,(a,b,c,color,part)=>{
    if(part==='torse')tunic.push([a,b,c]);
    if(part==='epauleD')sleeve.push([a,b,c]);
    if(part==='epauleG')left.push([a,b,c]);
    if(part==='bassin')pelvis.push([a,b,c]);
  });
  pauldronFaces(body,(a,b,c)=>armor.push([a,b,c]));
  return {tunic,sleeve,left,armor,pelvis};
}
function relativeToFace(point,[a,b,c]) {
  const x=unit(subtract(b,a)),z=unit(cross(x,subtract(c,a))),v=subtract(point,a);
  return [dot(v,x),dot(v,cross(z,x)),dot(v,z)];
}
function materialPoint(triangle,weights) {
  return triangle[0].map((_,k)=>triangle.reduce((sum,p,i)=>sum+p[k]*weights[i],0));
}
function matchClothToCostume(point,faces) {
  // Coordonnées barycentriques de la projection sur chaque face visible du patron.
  for(const [index,[a,b,c]] of faces.entries()) {
    const u=subtract(b,a),v=subtract(c,a),p=subtract(point,a);
    const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),up=dot(u,p),vp=dot(v,p);
    const det=uu*vv-uv*uv;
    if(det<1e-10)continue;
    const beta=(up*vv-vp*uv)/det,gamma=(vp*uu-up*uv)/det;
    const weights=[1-beta-gamma,beta,gamma];
    if(Math.min(...weights)>=-1e-7 && distance(point,materialPoint(faces[index],weights))<1e-6)
      return {index,weights};
  }
  assert.fail('Couture sans contact avec un triangle du costume rendu');
}
// Détecter un franchissement réel de la surface, en laissant le tissu poser
// sur un triangle. Le test est symétrique, y compris aux raccords des pièces.
function crossedByEdge(tri,[a,b,c]) {
  const u=subtract(b,a),v=subtract(c,a),n=cross(u,v),length=Math.hypot(...n);
  const h=tri.map(p=>dot(subtract(p,a),n)),margin=.045*length;
  if(Math.min(...h)>=-margin||Math.max(...h)<=margin||length<1e-7)return false;
  const uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),det=uu*vv-uv*uv;
  for(let i=0;i<3;i++) {
    const j=(i+1)%3;
    if(Math.min(h[i],h[j])>=-margin||Math.max(h[i],h[j])<=margin)continue;
    const f=h[i]/(h[i]-h[j]),p=tri[i].map((x,k)=>x+f*(tri[j][k]-x)-a[k]);
    const pu=dot(p,u),pv=dot(p,v),beta=(pu*vv-pv*uv)/det,gamma=(pv*uu-pu*uv)/det;
    if(beta>1e-5&&gamma>1e-5&&beta+gamma<1-1e-5)return true;
  }
  return false;
}
function intersects(a,b) {
  for(let k=0;k<3;k++) {
    const aa=a.map(p=>p[k]),bb=b.map(p=>p[k]);
    if(Math.min(...aa)>Math.max(...bb)||Math.min(...bb)>Math.max(...aa))return false;
  }
  return crossedByEdge(a,b)||crossedByEdge(b,a);
}
const atRest=presentationBody('idle',0,0,'sword'),restCloth=createDrape();
stepDrape(restCloth,atRest,0);
function drawnCollar(cloth) {
  const faces=[];
  drapeFaces(cloth,(a,b,c)=>faces.push([a,b,c]),{yokeOnly:true});
  return faces;
}
const restCollar=drawnCollar(restCloth),restTunic=costumeSurfaces(atRest).tunic;
const backOfNeck=subtract(atRest.point(0,1,0),atRest.point(0,0,0));
const stitches=Array.from({length:19},(_,index)=>{
  const point=restCloth.points[index];
  assert(dot(subtract(point,atRest.point(0,0,0)),backOfNeck)>0,'Couture hors de la nuque');
  const face=restCollar.findIndex(tri=>tri.some(p=>distance(p,point)<1e-7));
  assert(face>=0,'La ligne de nuque doit appartenir au col rendu');
  const corner=restCollar[face].findIndex(p=>distance(p,point)<1e-7);
  return {index,face,corner,material:matchClothToCostume(point,restTunic)};
});

// Le fil suit les arêtes de l'encolure jusque dans les changements de facette,
// sans raccourci par le dessus du col.
function onSegment(p,a,b) {
  const edge=subtract(b,a),square=dot(edge,edge);
  if(square<1e-10)return false;
  const f=dot(subtract(p,a),edge)/square;
  return f>=-1e-7&&f<=1+1e-7&&distance(p,a.map((x,i)=>x+f*edge[i]))<1e-6;
}
const restOrigin=atRest.point(0,0,0),up=subtract(atRest.point(0,0,1),restOrigin);
const level=dot(subtract(restCloth.points[9],restOrigin),up);
const edgesOfTunic=[];
for(const tri of restTunic) {
  const heights=tri.map(p=>dot(subtract(p,restOrigin),up)-level);
  const atLip=tri.filter((_,i)=>Math.abs(heights[i])<1e-6);
  if(atLip.length===2&&Math.min(...heights)<-.1)edgesOfTunic.push(atLip);
}
for(let i=1;i<19;i++) {
  const a=restCloth.points[i-1],b=restCloth.points[i];
  assert(edgesOfTunic.some(([p,q])=>onSegment(a,p,q)&&onSegment(b,p,q)),
    'Le fil de nuque coupe une facette du col');
}
const acrossBack=subtract(atRest.point(1,0,0),atRest.point(0,0,0));
const heroWidth=(a,b)=>dot(subtract(restCloth.points[b],restCloth.points[a]),acrossBack);
assert(heroWidth(0,18)>7&&heroWidth(0,18)<7.3,'Ouverture au bas de la nuque');
near(heroWidth(57,75),15.8);
near(heroWidth(124,131),12.06,.15); // Pointes rentrées de l'ourlet de 17,5 en pose de confection.

// Une face de tissu doit rester entièrement du même côté de l'un des deux
// plans qui séparent la coque de l'empiècement et du grand pan, y compris à la jonction.
assert.equal(collarAnchorIndices.length,10);
const rollBackTick=(takeRollStart+rollKeys[5])*120;
const contactChecks=new Set([0,.40,.44,.933,4.80,6.16,takeRollStart+.40].map(t=>Math.round(t*120)));
contactChecks.add(23);contactChecks.add(Math.round(takeRollStart*120)+23);
contactChecks.add(Math.floor(rollBackTick));contactChecks.add(Math.ceil(rollBackTick));
for(const id of ['run','sword','sword-walk','heavy','bow','strafe','roll','take','turn','cape-study']) {
  const cloth=createDrape(),duration=weaponClips[id]?.duration??durations[id];
  let initial,restHem,previousStitches,initialSides,previousPivot;
  const slip=[0,0];
  const movement=[0,0];
  for(let tick=0;tick<=Math.round(duration*120);tick++) {
    const body=presentationBody(id,tick/120,id==='strafe'?Math.PI/2:0,id==='cape-study'?'sword':'none');
    stepDrape(cloth,body,tick?1/120:0);
    const {tunic,sleeve,left,armor,pelvis}=costumeSurfaces(body),collar=drawnCollar(cloth);
    const current=stitches.map(({index,face,corner,material},j)=>{
      const seam=collar[face][corner],skin=materialPoint(tunic[material.index],material.weights);
      near(distance(seam,cloth.points[index]),0);
      assert(distance(skin,seam)<1e-6,id+' couture '+index+' hors du costume à '+tick);
      if(previousStitches) {
        const previous=previousStitches[j];
        const motion=subtract(skin,previous.skin);
        near(distance(subtract(seam,previous.seam),motion),0);
      }
      return {skin,seam:seam.slice()};
    });
    previousStitches=current;
    const sides=[relativeToFace(cloth.points[59],armor[0]),relativeToFace(cloth.points[73],sleeve[0])];
    if(tick===0)initialSides=sides;
    sides.forEach((p,i)=>{slip[i]=Math.max(slip[i],distance(p,initialSides[i]));});
    const center=body.point(0,0,0);
    const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>body.point(...v).map((x,i)=>x-center[i]));
    const local=p=>axes.map(axis=>axis.reduce((s,v,i)=>s+v*(p[i]-center[i]),0));
    const tracked=[...collarAnchorIndices,...collarFoldIndices].map(i=>local(cloth.points[i]));
    if(tick===0)initial=tracked;
    if(id==='cape-study') {
      const hem=local(cloth.points.at(-4));
      if(tick===0)restHem=hem;
      if(tick>=Math.floor(4.54*120)-1&&tick<=Math.ceil(4.96*120)) {
        const here=cloth.points.map(local);
        if(previousPivot)assert(here.every((p,i)=>distance(p,previousPivot[i])<3.5),
          'Discontinuité du tissu au pivot à '+tick);
        previousPivot=here;
      }
      // L'ourlet est encore en l'air quand le bassin s'arrête puis revient sur le dos.
      if(tick===Math.round(4.8*120)) {
        // Sur la même pose du pivot, l'ourlet lancé à la course conserve son inertie.
        const fresh=createDrape();stepDrape(fresh,body,0);
        assert(distance(cloth.points.at(-4),fresh.points.at(-4))>10);
      }
      if(tick===Math.round(6.16*120))assert(distance(hem,restHem)>10);
      if(tick===duration*120)assert(distance(hem,restHem)<2);
    }
    collarAnchorIndices.forEach((_,i)=>near(distance(tracked[i],initial[i]),0));
    collarFoldIndices.forEach((_,i)=>{
      const j=collarAnchorIndices.length+i;
      movement[i]=Math.max(movement[i],distance(tracked[j],initial[j]));
    });
    const planes=[pauldronBackPlane(body),pauldronCollarPlane(body)];
    const gap=(p,plane)=>p.reduce((s,v,i)=>s+v*plane.normal[i],0)-plane.offset;
    for(const plane of planes) {
      let closest=-Infinity;
      for(const tri of armor)for(const p of tri)closest=Math.max(closest,gap(p,plane));
      near(closest,-.30);
    }
    // Sur ces poses, contrôler aussi les vraies faces du dos et du lin :
    // nuque au départ, armé, retour de l’épée, roulade, pivot et freinage.
    const inspect=contactChecks.has(tick)||tick===Math.round(duration*120);
    const worn=inspect?[...tunic,...sleeve,...left,...pelvis]:[];
    drapeFaces(cloth,(a,b,c)=>{
      const triangle=[a,b,c];
      assert(planes.some(pl=>triangle.every(p=>gap(p,pl)>=-.05)),id+' tissu/coque à '+tick);
      if(inspect)assert(!worn.some(face=>intersects(triangle,face)),id+' tissu/costume à '+tick);
    });
  }
  if(id==='run'||id==='cape-study')assert(slip.every(d=>d>.5),id+' tissu figé sur une épaule');
  if(id==='sword'||id==='take')assert(movement.every(d=>d>.35),id+' plis du col');
}
// Buste de confection dépourvu de bras et d'équipement.
const measurements={
  neckArcDegrees:60,neckWidth:8.1,neckDepth:4,neckHeight:3,upperWidth:26,hemWidth:21,length:32,backDepth:6,
  contacts:()=>({
    upperHeight:(x,y)=>Math.abs(x)<13 && Math.abs(y)<5.2 ? 1.6-.014*x*x-.025*y*y:-Infinity,
    backClearance:(side,u)=>6-1.9*side*side+.5*Math.sin(Math.PI*u)
  })
};
function mannequin(t=0) {
  const yaw=.45*Math.sin(t),co=Math.cos(yaw),si=Math.sin(yaw),root=[5*t*t,-7.5*t*t,0];
  return {time:t,yaw,phase:t,root,run:0,roll:null,speed:t*Math.hypot(10,15),
    point:(x,y,z)=>[root[0]+x*co-y*si,root[1]+x*si+y*co,45+z]};
}

// La ligne de confection de ce second costume comporte quatre arêtes droites.
const w=measurements.neckWidth/2,h=measurements.neckDepth,z=measurements.neckHeight;
const outline=[[-w,h/2,z],[-w/Math.sqrt(3),h*Math.sqrt(3)/2,z],[0,h,z],
  [w/Math.sqrt(3),h*Math.sqrt(3)/2,z],[w,h/2,z]];
const wide=createDrape(measurements);
for(let tick=0;tick<=120;tick++) {
  const body=mannequin(tick/120);stepDrape(wide,body,tick?1/120:0);
  const rim=outline.map(p=>body.point(...p));
  for(const p of wide.points.slice(0,19)) {
    const onRim=rim.slice(1).some((b,i)=>onSegment(p,rim[i],b));
    assert(onRim,'Le second col a quitté son encolure');
  }
  near(distance(wide.points[0],rim[0]),0);near(distance(wide.points[18],rim[4]),0);
  assert(wide.points.every(p=>p.every(Number.isFinite)));
  if(tick===0) {
    near(wide.points[75][0]-wide.points[57][0],measurements.upperWidth);
    // Le galbe rentre les pointes d'ourlet. Réduire seulement l'ampleur
    // nominale doit rétrécir le bas sans modifier l'encolure ni la carrure.
    const narrow=createDrape({...measurements,hemWidth:.75*measurements.hemWidth});
    stepDrape(narrow,body,0);
    near(distance(narrow.points[57],wide.points[57]),0);
    near(distance(narrow.points[18],wide.points[18]),0);
    const hemWidth=cloth=>cloth.points.at(-1)[0]-cloth.points.at(-8)[0];
    assert(hemWidth(wide)>1.25*hemWidth(narrow));
    near(wide.points[80][2]-wide.points.at(-4)[2],measurements.length,1);
    assert(wide.points[66][1]-wide.points[9][1]>.8*measurements.backDepth);
    const largeFaces=[];
    drapeFaces(wide,(a,b,c)=>largeFaces.push([a,b,c]));
    let heroFaces=0;drapeFaces(restCloth,()=>heroFaces++);
    assert.equal(largeFaces.length,heroFaces);
  }
}
// Sur le patron aplati, retrouver la maille de tissu et les coordonnées
// barycentriques qui portent chaque facette des pans et des ornements.
function garmentFaces(state) {
  const faces=[];
  drapeFaces(state,(a,b,c,color)=>faces.push({triangle:[a,b,c],color}));
  return faces;
}
function weightsXY(p,[a,b,c]) {
  const u=subtract(b,a),v=subtract(c,a),d=subtract(p,a),det=u[0]*v[1]-u[1]*v[0];
  if(Math.abs(det)<1e-9)return null;
  const s=(d[0]*v[1]-d[1]*v[0])/det,t=(u[0]*d[1]-u[1]*d[0])/det;
  return Math.min(s,t,1-s-t)>=-1e-7?[1-s-t,s,t]:null;
}
const flat=restCloth.points.map((_,i)=>i<76?[(i%19)/18,Math.floor(i/19),0]:
  [((i-76)%8)/7,4+Math.floor((i-76)/8),0]);
const vertex=new Map(flat.map((p,i)=>[p,i]));
const backing=garmentFaces({points:flat}).map(f=>f.triangle).filter(t=>t.every(p=>vertex.has(p)));
const divided={style:'trois-pans'},pieces=garmentFaces({...divided,points:flat});
const links=pieces.map(({triangle})=>{
  for(const face of backing) {
    const coordinates=triangle.map(p=>weightsXY(p,face));
    if(coordinates.every(Boolean))return {vertices:face.map(p=>vertex.get(p)),coordinates};
  }
  assert.fail('Facette du galon ou du pan en travers d’un pli du tissu');
});
const drawnPins=flat.slice(0,19).map(p=>{
  const face=pieces.findIndex(({triangle})=>triangle.some(v=>distance(v,p)<1e-6));
  assert(face>=0,'Point de nuque absent du col ivoire rendu');
  return [face,pieces[face].triangle.findIndex(v=>distance(v,p)<1e-6)];
});
// Une coupe horizontale inclut le tissu et tous ses décors : les jours doivent
// subsister aussi lorsque les liserés des pans se trouvent au même niveau.
function cutAt(row) {
  const intervals=[];
  for(const {triangle} of pieces) {
    const hits=[];
    for(let j=0;j<3;j++) {
      const p=triangle[j],q=triangle[(j+1)%3];
      if((p[1]>row)===(q[1]>row))continue;
      hits.push(p[0]+(row-p[1])*(q[0]-p[0])/(q[1]-p[1]));
    }
    if(hits.length===2)intervals.push(hits.sort((a,b)=>a-b));
  }
  const runs=[];
  for(const [a,b] of intervals.sort((p,q)=>p[0]-q[0])) {
    const last=runs.at(-1);
    if(!last||a>last[1]+1e-6)runs.push([a,b]);
    else last[1]=Math.max(last[1],b);
  }
  return runs;
}
assert.equal(cutAt(5.5).length,1,'Naissance des trois pans ouverte');
for(const row of [7.2,7.8,8.4]) {
  const runs=cutAt(row);
  assert.equal(runs.length,3,'Fente bouchée par le tissu ou la broderie');
  assert(runs[1][0]-runs[0][1]>.02&&runs[2][0]-runs[1][1]>.02);
}
// Repérer chacune des trois extrémités sur la coupe plane pour pouvoir
// suivre le même point matériel une fois la cape déformée.
const tips=[null,null,null];
pieces.forEach(({triangle},face)=>triangle.forEach(([x,y],corner)=>{
  const panel=x<.30?0:x>.70?2:1;
  if(!tips[panel]||y>tips[panel].y)tips[panel]={face,corner,y};
}));
const bottom=cutAt(9.8);
assert.equal(bottom.length,1);assert(bottom[0][0]<.5&&bottom[0][1]>.5);
const colors=new Set(pieces.map(f=>f.color));
assert(colors.has('#f0ddbd')&&colors.has('#d2a35e'),'Le col ivoire et les galons doivent être dessinés');

function verifyDividedFrame(cloth,body,id,tick) {
  const faces=garmentFaces(cloth);
  assert.equal(faces.length,links.length);
  // Une simulation déformée, y compris en roulade, conserve exactement le
  // support de chaque sommet de tissu et de chaque sommet de passementerie.
  faces.forEach(({triangle},i)=>{
    const {vertices,coordinates}=links[i],base=vertices.map(j=>cloth.points[j]);
    triangle.forEach((p,k)=>near(distance(p,materialPoint(base,coordinates[k])),0));
  });
  // Les limites de volume éliminent les paires éloignées avant le test
  // symétrique des vraies arêtes. La chevelure recouvre la couture par-dessus.
  const worn=[],hair=[],tunic=[];
  function bounds(tri) {
    return [0,1,2].map(k=>[Math.min(...tri.map(p=>p[k])),Math.max(...tri.map(p=>p[k]))]);
  }
  costumeFaces(body,(a,b,c,color,part,uv)=>{
    const triangle=[a,b,c];
    if(part==='torse')tunic.push(triangle);
    if(part==='tete') {
      if(uv)hair.push(triangle);
    } else worn.push({triangle,part,box:bounds(triangle)});
  });
  for(const {triangle} of faces) {
    const box=bounds(triangle);
    for(const other of worn) {
      if(box.some(([lo,hi],k)=>lo>other.box[k][1]||hi<other.box[k][0]))continue;
      assert(!crossedByEdge(triangle,other.triangle)&&!crossedByEdge(other.triangle,triangle),
        id+' trois pans / '+other.part+' à '+tick);
    }
  }
  drawnPins.forEach(([face,corner],j)=>{
    const {index,weights}=stitches[j].material;
    near(distance(faces[face].triangle[corner],materialPoint(tunic[index],weights)),0);
  });
  if(id==='idle'||id==='run'||id==='bow') {
    for(const [face,corner] of drawnPins) {
      const p=faces[face].triangle[corner];
      const covered=hair.some(tri=>{
        const w=weightsXY(p,tri);
        return w&&materialPoint(tri,w)[2]>p[2];
      });
      assert(covered,id+' fil apparent au-dessus des cheveux à '+tick);
    }
  }
  return tips.map(({face,corner})=>faces[face].triangle[corner]);
}
const slashReturn=new Set([105,106,107]); // Main gauche, 0,875 à 0,892 s.
for(const id of ['idle','walk','run','sword','sword-walk','heavy','bow','strafe','roll','turn','cape-study','take']) {
  const cloth=createDrape(divided),duration=weaponClips[id]?.duration??durations[id];
  const spacing=[[],[]];
  for(let tick=0;tick<=Math.round(duration*120);tick++) {
    const body=presentationBody(id,tick/120,id==='strafe'?Math.PI/2:0,id==='cape-study'?'sword':'none');
    stepDrape(cloth,body,tick?1/120:0);
    assert(cloth.points.every(p=>p[2]>=-1e-6),id+' tissu sous le sol à '+tick);
    if(tick===0||tick===Math.round(duration*120)||contactChecks.has(tick)||(id==='sword'&&slashReturn.has(tick))) {
      const [left,center,right]=verifyDividedFrame(cloth,body,id,tick);
      if(id==='idle'&&tick===0) {
        assert(left[2]-center[2]>5&&right[2]-center[2]>5,'La pointe centrale doit descendre sous les latérales');
      }
      spacing[0].push(distance(left,center));
      spacing[1].push(distance(right,center));
    }
  }
  if(id==='run'||id==='turn')
    assert(spacing.every(series=>Math.max(...series)-Math.min(...series)>1),'Pointes solidaires en '+id);
}

console.log('Prises, appuis, couture de nuque, glissement du costume sous la cape et inertie de l’ourlet vérifiés. Les trois pointes, les galons et la couture sous les cheveux suivent le tissu.');

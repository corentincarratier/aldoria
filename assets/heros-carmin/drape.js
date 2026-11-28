// Patron dans le repère du thorax. La trame horizontale se déploie depuis
// la nuque et le cuir des épaules. Les points mobiles vivent dans le monde.
import {pauldronBackPlane,pauldronCollarPlane,pauldronSeamPlanes,shoulderSeams,upperTorsoHeight} from './costume-volume.js';

const ROW = [0, .13, .31, .53, .73, .89, 1];
const SELVAGE = [-1, -.78, -.47, -.21, .06, .39, .68, 1];
const CREASE = [-.44, -.65, .84, .68, -.62, .52, .37, -.50];
const HEM = [-4.7, -.62, 1.25, 1.5, -.65, .37, -.7, -4.8];
const WIDTH = SELVAGE.length;
// Le col suit la nuque en fer à cheval. Dix points de couture prennent le bord
// intérieur, les trois rangées suivantes portent l'ampleur de l'empiècement.
const YOKE_WIDTH=19, YOKE_RADIUS=[0,.28,.63,1];
const BACK=YOKE_WIDTH*YOKE_RADIUS.length;
export const collarAnchorIndices=Object.freeze(Array.from({length:10},(_,i)=>i*2));
// Deux plis de l'empiècement, à mi-chemin entre la couture et la lisière.
export const collarFoldIndices=Object.freeze([YOKE_WIDTH*2+4,YOKE_WIDTH*2+14]);
const rim=c=>BACK-YOKE_WIDTH+c;
export const shoulderAnchorIndices=Object.freeze([
  Object.freeze([0,1,2,3,4].map(rim)),Object.freeze([14,15,16,17,18].map(rim))
]);
const contacts=new Set([...collarAnchorIndices,...shoulderAnchorIndices.flat()]);
const pinned=i=>contacts.has(i);
const LENGTH = 23.5;
const TAU = Math.PI * 2;
const PANELS = ['#86364a','#aa4554','#b34c59','#a24152','#a34151','#ab4755','#963e50'];
const LINING = ['#502e40','#633348','#733b50','#63384c','#6a374c','#522f42','#633448'];
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const smooth = v => v*v*(3-2*v);
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const delta = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const crossZ = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

const stillAir={across:0,astern:0,strength:0,run:0,beat:0,turn:0,brake:0,twist:0};

// Un pli traverse la largeur de l'étoffe. Son déphasage longitudinal provient
// du temps de transmission de la pression entre les rangées (stepDrape).
function foldPulse(air,side) {
  return air.strength*(.76*Math.sin(air.beat+side*1.18)+.24*Math.sin(2*air.beat-side*.84));
}
// À l'arrêt, un souffle de faible amplitude se transmet depuis le haut du dos.
function breath(body,air,delay) {
  if(body.time==null || body.roll!=null)return 0;
  const quiet=1-clamp((air.strength+Math.abs(air.turn))/.14,0,1);
  return quiet*Math.sin((body.time-delay)*TAU/2.65);
}
function patron(body,row,col,air=stillAir) {
  const u=ROW[row], side=SELVAGE[col], edge=Math.abs(side);
  const tuck=body.roll==null?0:smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));
  const str=air.strength*(1-tuck),running=air.run*(1-tuck);
  const windX=air.across*(1-tuck),windY=air.astern;
  const wave=foldPulse(air,side)*(1-tuck);
  const flare=.29*str+.76*running;
  const tilt=(.097+flare*(.63+.37*Math.max(0,windY))+.24*wave)*(1-.85*tuck);
  const reach=(LENGTH+HEM[col]*u)*u;
  const sail=reach*Math.sin(tilt);
  const spread=Math.sin(Math.PI*u*.83);
  const half=8.65+spread*(1.2+3.15*running)-1.9*u**3;
  const fan=(1-u)*(.32+.68*edge**1.2)+u;
  const fold=CREASE[col]*(.45+1.12*spread)*(1+.32*wave+.23*side*windX);
  const transverse=clamp(windX*1.23,-.94,.94);
  const returning=(1.95+.46*spread)*Math.min(u/.24,1)*Math.max(0,-side)**2.25*(1-.72*running);
  const flex=Math.sin(Math.PI*(.06+.48*u));
  const yaw=air.turn*(1-tuck);
  const across=side*fan*half,twist=air.twist*(1-tuck);
  const resting=breath(body,air,.12+.22*u);
  const x=.09*u*resting+across*Math.cos(twist)-1.1*u*u+.85*spread*(1-edge)+returning+tuck*u*u*2.4
    +sail*transverse+flex*(2.7*wave+2.4*yaw)+u*wave*(1.22+side*.77);
  const y=2.05+(.12+.20*u)*resting+across*Math.sin(twist)+3.08*(1-side*side)+3.5*Math.max(-side,0)**3*(1-u)**2
    +(3.55-.86*str)*Math.sin(Math.min(u/.38,1)*Math.PI/2)
    +sail*Math.sqrt(1-transverse**2)+fold*Math.cos(tilt)-1.85*(u*edge)**3
    +.34*u*Math.sin(side*5.5)+1.8*(1-u)**3+flex*(1.53*wave+1.32*side*yaw)
    +air.brake*(1-tuck)*spread*(2.1+side);
  const z=1.55+(.11+.18*u)*resting-.92*side*side-reach*Math.cos(tilt)+fold*Math.sin(tilt)-1.48*(1-u)**4
    +flex*wave*(2.0+.58*side)+spread*(side*yaw*1.6+str*(1-edge)*1.23);
  return [x,y,z];
}

// Le bord intérieur longe le cou. De part et d’autre, la grande pièce s’évase
// sur les clavicules avant de se rabattre derrière les épaules.
// L'encoche à gauche épouse le cuir puis s'évase sur son bord arrière.
const leftLobe=[[-6.40,-3.45,2.5],[-7.04,-2.12,2.38],[-7.85,.18,2.07],[-8.58,2.93,1.68],
  [-9.64,4.74,1.15],[-9.60,5.77,.76],[-7.82,6.96,.72],[-5.27,7.89,.85],[-2.66,8.38,.84]];
function yokePattern(body,r,c,air=stillAir) {
  const u=YOKE_RADIUS[r], t=(c-9)/9, theta=t*2.14;
  const sa=Math.sin(theta), ca=Math.cos(theta);
  const inner=[4.1*sa,.15+3.28*ca,2.08+.30*ca];
  const outer=leftLobe[c]??[10.54*sa,.38+7.9*ca,.48+.48*ca];
  const x=inner[0]+u*(outer[0]-inner[0]);
  const y=inner[1]+u*(outer[1]-inner[1]);
  const arch=Math.sin(Math.PI*u);
  const side=Math.sin(theta),pulse=foldPulse(air,side),resting=breath(body,air,.12*u)*u;
  const crease=Math.cos(2.6*theta+.27); // Revers plus étroit à l'épaule de cuir.
  const strain=air.turn*side+.63*air.brake*(.52+side)+.48*air.across*side;
  return [x+arch*(.23*crease+1.04*strain)+u*(.68*pulse+.92*air.across),
    y+.14*resting+u*(1.24*strain+.79*pulse+.46*air.strength),
    inner[2]+.12*resting+u*(outer[2]-inner[2])+arch*(.72+.68*crease+1.14*strain)+
      u*(.72*pulse+air.brake*.76)-.53*u**3];
}

const seams=[], bridge=[];
const rest={speed:0,run:0,roll:null,phase:0};
const restShape=[];
for(let r=0;r<YOKE_RADIUS.length;r++)for(let c=0;c<YOKE_WIDTH;c++)
  restShape.push(yokePattern(rest,r,c));
for(let r=0;r<ROW.length;r++)for(let c=0;c<WIDTH;c++)restShape.push(patron(rest,r,c));
function seam(a,b,stretch) {
  seams.push([a,b,distance(restShape[a],restShape[b])*stretch]);
}
function weave(offset,width,height) {
  for(let r=0;r<height;r++)for(let c=0;c<width;c++) {
    const b=offset+r*width+c;
    for(const [dr,dc,stretch] of [[1,0,1.09],[0,-1,1.21],[1,-1,1.15],[1,1,1.15]]) {
      const rr=r-dr,cc=c+dc;
      if(rr>=0&&cc>=0&&cc<width)seam(offset+rr*width+cc,b,stretch);
    }
  }
}
const leftJoin=5, rightJoin=15;
const upperJoin=i=>i>=rim(leftJoin)&&i<=rim(rightJoin);
// Le biais du col est entraîné par son côté. L'influence décroît vers
// le milieu du dos et le bas du pan, où les plis gardent toute leur inertie.
const binding=restShape.map((_,i)=>{
  const yoke=i<BACK,row=yoke?Math.floor(i/YOKE_WIDTH):Math.floor((i-BACK)/WIDTH);
  const c=yoke?i%YOKE_WIDTH:(i-BACK)%WIDTH;
  const side=yoke?(c<9?0:1):(SELVAGE[c]<0?0:1);
  const slot=yoke?clamp(side?c-14:c,0,4):(side?0:4);
  const reach=yoke?Math.max(0,side?14-c:c-4):0;
  const weight=yoke?YOKE_RADIUS[row]**1.18*(1-smooth(clamp(reach/5,0,1))):
    (.11+.62*Math.abs(SELVAGE[c])**1.5)*(1-ROW[row])**3;
  return {side,slot,weight};
});
const patternFrame={point:(x,y,z)=>[x,y,z+45],arms:[null,{base:[10,0,44.35],joint:[10,0,34.15]}]};
const restSources=shoulderAnchorIndices.map(indices=>indices.map(i=>restShape[i].slice()));
function shoulderFrame(body) {
  const {left,right}=shoulderSeams(body),a=delta(right[4],right[0]),b=delta(right[2],right[0]);
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const length=Math.hypot(...n),normal=n.map(v=>v/length);
  const points=[left,right],offsets=points.map((line,s)=>line.map((p,j)=>delta(p,body.point(...restSources[s][j]))));
  return {points,offsets,left:pauldronSeamPlanes(body),right:{normal,offset:dot(normal,right[0])}};
}
function fitShoulders(p,i,frame) {
  const {side,slot,weight}=binding[i],move=frame.offsets[side][slot];
  for(let k=0;k<3;k++)p[k]+=weight*move[k];
}
function clearTorso(p,center,right,behind,up) {
  const d=delta(p,center),x=dot(d,right),y=dot(d,behind);
  // Le biais franchit les angles du plastron entre deux points du patron.
  // Sa courbure s'appuie un peu au-delà de l'arête, même au sommet de la foulée.
  const support=Math.max(upperTorsoHeight(x,y),upperTorsoHeight(x*.89,y*.77));
  const lift=support+.64-dot(d,up);
  if(lift>0)for(let k=0;k<3;k++)p[k]+=lift*up[k];
}
function shoulderClearance(p,i,frame) {
  if(i<2*YOKE_WIDTH||i>=BACK||pinned(i))return;
  const c=i%YOKE_WIDTH;
  if(c<=5) {
    for(let j=Math.max(0,c-1);j<=Math.min(3,c);j++)clearPlane(p,frame.left[j]);
    if(c===5)clearPlane(p,frame.left[3]);
  } else if(c>=13)clearPlane(p,frame.right);
}
const backRest=pauldronBackPlane(patternFrame), innerRest=pauldronCollarPlane(patternFrame),mountRest=shoulderFrame(patternFrame);
restShape.forEach((p,i)=>{
  p[2]+=45;
  fitShoulders(p,i,mountRest);
  if(shoulderAnchorIndices.some(line=>line.includes(i)))return;
  clearArmor(p,i,backRest,innerRest,[0,0,1],[0,1,0]);
  shoulderClearance(p,i,mountRest);
});
weave(0,YOKE_WIDTH,YOKE_RADIUS.length);
weave(BACK,WIDTH,ROW.length);
// Toutes les mailles de l'arc arrière rejoignent le grand pan. Les deux pointes
// de l'encolure devant les épaules gardent une lisière libre.
let high=leftJoin,low=0;
while(high<rightJoin||low<WIDTH-1) {
  seam(rim(high),BACK+low,1.10);
  if((high-leftJoin+1)/(rightJoin-leftJoin)<=(low+1)/(WIDTH-1)&&high<rightJoin) {
    bridge.push([rim(high),rim(high+1),BACK+low]);high++;
  } else {
    bridge.push([rim(high),BACK+low+1,BACK+low]);low++;
  }
}
seam(rim(high),BACK+low,1.10);

export function createDrape() {
  return {points:[],previous:[],shoulder:null,right:null,root:null,history:[],clock:0,quiet:0};
}

function separate(point,normal,offset) {
  const d=offset-dot(point,normal);
  if(d>0)for(let k=0;k<3;k++)point[k]+=d*normal[k];
}
function clearPlane(p,plane) {
  separate(p,plane.normal,plane.offset);
  if(p[2]>=.22)return;
  p[2]=.22;
  const d=plane.offset-dot(p,plane.normal);
  if(d<=0)return;
  const n=plane.normal,h=n[0]*n[0]+n[1]*n[1];
  if(h>1e-8){p[0]+=d*n[0]/h;p[1]+=d*n[1]/h;}
}
function clearArmor(p,i,back,inner,up,behind) {
  if(i>=BACK){clearPlane(p,back);return;}
  // Sur le col taillé, conserver la largeur de patron quand la coque soulève
  // l'étoffe. Le bord en contact avec le pan arrière passe autour de sa lèvre.
  const innerGap=inner.offset-dot(p,inner.normal);
  if(innerGap>0) {
    const lift=innerGap/dot(up,inner.normal);
    for(let k=0;k<3;k++)p[k]+=lift*up[k];
  }
  if(upperJoin(i)){
    const backGap=back.offset-dot(p,back.normal);
    if(backGap>0) {
      const shift=backGap/dot(behind,back.normal);
      for(let k=0;k<3;k++)p[k]+=shift*behind[k];
    }
  }
  if(p[2]<.22){
    clearPlane(p,inner);
    if(upperJoin(i))clearPlane(p,back);
  }
}
// Le vent apparent est la vitesse du terrain relative au costume. La direction
// est mémorisée dans le monde : au pivot le bas reçoit encore le vent de l'aller.
function pressure(state,body,center,right,behind,dt,reset) {
  const root=body.root,old=state.history.at(-1);
  let vx=-behind[0]*body.speed,vy=-behind[1]*body.speed,rotation=0,braking=0;
  if(!reset && dt>0) {
    vx=(root[0]-state.root[0])/dt;vy=(root[1]-state.root[1])/dt;
    // Le balancement du thorax déplace aussi l'air quand le bassin reste sur place.
    vx+=.36*((center[0]-state.shoulder[0])/dt-vx);
    vy+=.36*((center[1]-state.shoulder[1])/dt-vy);
    rotation=clamp(dot(delta(right,state.right),behind)/dt*.24,-1.25,1.25);
    braking=clamp((old.speed-body.speed)/dt/135,0,1);
  }
  const k=reset?1:1-Math.exp(-dt*22);
  const damp=(a,b)=>a+(b-a)*k;
  const speed=Math.hypot(vx,vy);
  const target={time:state.clock,wx:-vx/88,wy:-vy/88,rx:right[0],ry:right[1],
    str:clamp(speed/88,0,1.25),run:body.run,beat:body.phase*TAU,
    turn:rotation,brake:braking,speed:body.speed};
  if(!reset && old) {
    for(const key of ['wx','wy','str','turn','brake'])target[key]=damp(old[key],target[key]);
  }
  if(reset){state.history=[];state.quiet=0;}
  if(!old||reset||dt>0)state.history.push(target);
  while(state.history.length>1 && state.history[1].time<state.clock-.36)state.history.shift();
  state.root=root.slice();state.shoulder=center;state.right=right;
}
function airAt(state,delay,right,behind) {
  const t=state.clock-delay,history=state.history;
  let i=history.length-1;
  while(i>0&&history[i].time>t)i--;
  const a=history[i],b=history[i+1]||a;
  const k=clamp((t-a.time)/Math.max(1e-8,b.time-a.time),0,1);
  const get=key=>a[key]+k*(b[key]-a[key]);
  const wx=get('wx'),wy=get('wy'),rx=get('rx'),ry=get('ry');
  const angle=Math.atan2(rx*behind[0]+ry*behind[1],rx*right[0]+ry*right[1]);
  return {across:clamp(wx*right[0]+wy*right[1],-1.25,1.25),
    astern:clamp(wx*behind[0]+wy*behind[1],-1,1),
    strength:get('str'),run:get('run'),beat:get('beat'),turn:get('turn'),brake:get('brake'),
    twist:clamp(angle,-1.3,1.3)};
}
export function stepDrape(state,body,dt) {
  const center=body.point(0,0,0),right=delta(body.point(1,0,0),center);
  const behind=delta(body.point(0,1,0),center),up=delta(body.point(0,0,1),center);
  const back=pauldronBackPlane(body),inner=pauldronCollarPlane(body);
  const reset=!state.shoulder||distance(center,state.shoulder)>55;
  state.clock=reset?0:state.clock+dt;
  const carried=reset?[0,0,0]:delta(body.root,state.root);
  pressure(state,body,center,right,behind,dt,reset);
  const tuck=body.roll==null?0:smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));
  const shoulders=shoulderFrame(body);
  const goals=[];
  for(let r=0;r<YOKE_RADIUS.length;r++) {
    const air=airAt(state,.022*YOKE_RADIUS[r],right,behind);
    for(let c=0;c<YOKE_WIDTH;c++)goals.push(body.point(...yokePattern(body,r,c,air)));
  }
  for(let r=0;r<ROW.length;r++) {
    const air=airAt(state,.023+.205*ROW[r],right,behind);
    for(let c=0;c<WIDTH;c++)goals.push(body.point(...patron(body,r,c,air)));
  }
  goals.forEach((p,i)=>{
    fitShoulders(p,i,shoulders);
    if(i<BACK&&!pinned(i))clearTorso(p,center,right,behind,up);
    clearArmor(p,i,back,inner,up,behind);
    shoulderClearance(p,i,shoulders);
  });
  shoulderAnchorIndices.forEach((line,s)=>line.forEach((i,j)=>{goals[i]=shoulders.points[s][j]}));
  const last=state.mounts??shoulders.points,older=state.previousMounts??last;
  state.mounts=shoulders.points;state.previousMounts=reset?shoulders.points:last;
  if(reset) {
    state.points=goals;state.previous=goals.map(p=>[...p]);return state;
  }
  const now=state.points,previous=state.previous;
  const gust=state.history.at(-1);
  const activity=clamp(gust.str+.54*Math.abs(gust.turn),0,1);
  if(activity<.065)state.quiet+=dt;else state.quiet=0;
  const settle=smooth(clamp((state.quiet-.12)/.37,0,1));
  const carriedFraction=.93-.30*body.run;
  for(let i=0;i<now.length;i++) {
    if(pinned(i)) {now[i]=goals[i];previous[i]=[...goals[i]];continue;}
    if(dt<=0)continue;
    const yoke=i<BACK, row=yoke?Math.floor(i/YOKE_WIDTH):Math.floor((i-BACK)/WIDTH);
    const u=yoke?YOKE_RADIUS[row]:ROW[row];
    // Le patron exerce surtout un rappel de courbure par rapport au rang voisin.
    // Les deux emmanchures et le bord de nuque se déplacent dans cette image.
    const parent=yoke?Math.max(0,row-1)*YOKE_WIDTH+i%YOKE_WIDTH:
      row>0?i-WIDTH:rim(leftJoin+Math.round((i-BACK)%WIDTH*(rightJoin-leftJoin)/(WIDTH-1)));
    const stiffness=yoke?205+130*(1-u):106-49*u+175*tuck+115*settle;
    const coupling=yoke?.38*u:.44+.26*u;
    const {side,slot,weight}=binding[i];
    const anchor=shoulders.points[side][slot],before=last[side][slot],prior=older[side][slot];
    const memory=Math.exp(-(12.3-5.0*activity+3.0*(1-u)+7*tuck+4*settle)*dt);
    for(let k=0;k<3;k++) {
      const p=now[i][k];
      const target=goals[i][k]+coupling*(now[parent][k]-goals[parent][k]);
      // L'amortissement agit relativement au corps. Soustraire la translation
      // commune évite une traction permanente qui raidissait le pan à la marche.
      const relativeMotion=anchor[k]-before[k]-(before[k]-prior[k])*memory;
      const drift=weight*relativeMotion+(1-weight)*carried[k]*(1-memory)*carriedFraction;
      now[i][k]+=(p-previous[i][k])*memory+drift+(target-p)*stiffness*dt*dt;
      previous[i][k]=p;
    }
  }
  if(dt<=0)return state;
  const origin=dot(center,behind);
  // Résistance à la flexion transversale : une bande peut se plisser, mais ses
  // deux lisières ne se replient pas ensemble lors d'un brusque changement de cap.
  const widths=ROW.map((_,r)=>{
    const j=BACK+r*WIDTH,d=delta(goals[j+WIDTH-1],goals[j]),len=Math.hypot(...d);
    return {axis:d.map(v=>v/len),minimum:len*(.72-.23*tuck)};
  });
  for(let pass=0;pass<5;pass++) {
    for(let r=0;r<ROW.length;r++) {
      const j=BACK+r*WIDTH,{axis,minimum}=widths[r];
      const missing=minimum-dot(delta(now[j+WIDTH-1],now[j]),axis);
      if(missing<=0)continue;
      for(let c=0;c<WIDTH;c++)for(let k=0;k<3;k++)now[j+c][k]+=.23*missing*.5*SELVAGE[c]*axis[k];
    }
    for(const [a,b,len] of seams) {
      const p=now[a],q=now[b],d=distance(p,q);
      if(d<=len)continue;
      const stretch=(d-len)/d, pa=pinned(a)?0:pinned(b)?1:.5,pb=pinned(b)?0:1-pa;
      for(let k=0;k<3;k++) {
        const v=(q[k]-p[k])*stretch;p[k]+=v*pa;q[k]-=v*pb;
      }
    }
    for(let i=0;i<now.length;i++) {
      if(pinned(i))continue;
      if(i>=BACK) {
        const j=i-BACK,col=j%WIDTH,u=ROW[Math.floor(j/WIDTH)];
        separate(now[i],behind,origin+1.4+2.45*(1-SELVAGE[col]**2)+1.6*Math.sin(Math.PI*u*.88));
      }
      if(i<BACK)clearTorso(now[i],center,right,behind,up);
      clearArmor(now[i],i,back,inner,up,behind);
      shoulderClearance(now[i],i,shoulders);
    }
  }
  return state;
}

export function drapeFaces(state,face,{yokeOnly=false}={}) {
  const points=state.points;
  if(!points.length) return;
  const tri=(a,b,c,color)=>face(a,b,c,color,'cape');
  const carmin=['#af4655','#c0535d','#b44957','#983d50','#ad4557'];
  for(let r=0;r<YOKE_RADIUS.length-1;r++)for(let col=0;col<YOKE_WIDTH-1;col++) {
    const i=r*YOKE_WIDTH+col;
    const a=points[i],b=points[i+1],c=points[i+YOKE_WIDTH],d=points[i+YOKE_WIDTH+1];
    const color=carmin[Math.floor(col/2+r*.47)%carmin.length];
    tri(a,b,c,color);tri(b,d,c,color);
  }
  for(const [a,b,c] of bridge)tri(points[a],points[b],points[c],'#983c4f');
  if(yokeOnly)return;
  for(let row=0;row<ROW.length-1;row++) {
    for(let col=0;col<WIDTH-1;col++) {
      const i=BACK+row*WIDTH+col;
      const a=points[i],b=points[i+1],c=points[i+WIDTH],d=points[i+WIDTH+1];
      const outside=row===0 ? ['#94394b','#b54d59','#cc6269','#b04b56','#a44252','#993f51','#873749'][col] : PANELS[col];
      tri(a,b,c,crossZ(a,b,c)<0 ? LINING[col] : outside);
      tri(b,d,c,crossZ(b,d,c)<0 ? LINING[col] : outside);
      // Chaque point de broderie appartient à un triangle du tissu et suit son pli.
      const at=(s,t)=>{
          const p=s+t<=1
            ? a.map((v,k)=>v+s*(b[k]-v)+t*(c[k]-v))
            : d.map((v,k)=>v+(1-s)*(c[k]-v)+(1-t)*(b[k]-v));
          p[2]+=.045;
          return p;
        };
        const band=(s0,s1,t0,t1,color)=>{
          const p=at(s0,t0),q=at(s1,t0),r=at(s0,t1),v=at(s1,t1);
          tri(p,q,r,color);tri(q,v,r,color);
        };
      if (row===2 && col===1) {
        // Une petite pointe de lumière reprend le grand pli du patron carmin.
        tri(at(.51,.03),at(.96,.95),at(.63,.50),'#be5662');
      }
      if(row===4 && col===2 && crossZ(a,b,c)>0) {
        const corners=[[.45,.01],[.89,.44],[.43,.99],[.03,.52]];
        const middle=[[.46,.25],[.68,.46],[.43,.75],[.24,.51]];
        for(let j=0;j<4;j++) {
          const k=(j+1)%4;
          tri(at(...corners[j]),at(...corners[k]),at(...middle[k]),'#dfb082');
          tri(at(...corners[j]),at(...middle[k]),at(...middle[j]),'#c69778');
        }
      }
      if(row===ROW.length-2) {
        band(0,1,.69,1,'#653248');
        if(col!==3) band(.05,.94,.12,.38,'#cf9f7c');
      }
    }
  }
}

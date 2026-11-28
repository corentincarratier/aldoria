// Patron dans le repère du thorax. La trame horizontale se déploie depuis
// la nuque et le cuir des épaules. Les points mobiles vivent dans le monde.
import {pauldronBackPlane,pauldronCollarPlane} from './costume-volume.js';

const ROW = [0, .13, .31, .53, .73, .89, 1];
const SELVAGE = [-1, -.78, -.47, -.21, .06, .39, .68, 1];
const CREASE = [-.44, -.65, .84, .68, -.62, .52, .37, -.50];
const HEM = [-4.7, -.62, 1.25, 1.5, -.65, .37, -.7, -4.8];
const WIDTH = SELVAGE.length;
// Le col suit la nuque en fer à cheval. Dix points de couture prennent le bord
// intérieur, les trois rangées suivantes portent l'ampleur de l'empiècement.
const NECK=4, YOKE_WIDTH=19, YOKE_RADIUS=[0,.28,.63,1];
const BACK=YOKE_WIDTH*YOKE_RADIUS.length;
export const collarAnchorIndices=Object.freeze(Array.from({length:10},(_,i)=>i*2));
// Deux plis de l'empiècement, à mi-chemin entre la couture et la lisière.
export const collarFoldIndices=Object.freeze([YOKE_WIDTH*2+4,YOKE_WIDTH*2+14]);
const pinned=i=>i<YOKE_WIDTH && i%2===0;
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

function patron(body, row, col) {
  const u=ROW[row], side=SELVAGE[col];
  const walking=clamp(body.speed/47,0,1), running=clamp(body.run,0,1);
  const tuck=body.roll == null ? 0 : smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));
  const stride=TAU*body.phase;
  const flutter=(.16*walking+.75*running)*(1-tuck);
  const reach=(LENGTH+HEM[col]*u)*u;
  // L’angle de l'étoffe change, sa longueur déroulée reste presque constante.
  const tilt=(.097-.083*walking+1.11*running)*(1-.87*tuck);
  const edge=Math.abs(side);
  const spread=Math.sin(Math.PI*u*.83);
  const half=8.65+spread*(1.2+3.15*running)-1.9*u*u*u;
  // Les deux plis partent de la nuque, s'écartent, puis se recourbent
  // au bord libre. Aux coins, le revers remonte vers la hanche.
  const fan=(1-u)*(.32+.68*edge**1.2)+u;
  const fold=CREASE[col]*(.45+1.12*spread)*(1-.19*running);
  const span=col<=NECK?col/NECK:(col-NECK)/(WIDTH-1-NECK);
  const arch=Math.sin(Math.PI*span)**2;
  const mobile=.22*arch*(1-u)+.86*Math.sin(Math.PI*u*.57);
  const ripple=flutter*mobile*Math.sin(stride-3.8*u+side*1.38);
  const sway=flutter*mobile*Math.sin(stride-2.6*u);
  // Au repos le pan gauche retombe en dedans du bord de cuir, sans bec latéral.
  const returnEdge=(1.95+.46*spread)*Math.min(u/.24,1)*Math.max(0,-side)**2.25*(1-.72*running);
  const x=side*fan*half-1.1*u*u+.85*spread*(1-edge)+sway+tuck*u*u*2.4+returnEdge;
  const y=2.05+3.08*(1-side*side)+3.5*Math.max(-side,0)**3*(1-u)**2+(3.55-1.23*walking)*Math.sin(Math.min(u/.38,1)*Math.PI/2)
    +reach*Math.sin(tilt)+fold*Math.cos(tilt)
    -1.85*(u*edge)**3 +.34*u*Math.sin(side*5.5)+ripple*(.66+.26*CREASE[col]);
  const z=1.55-.92*side*side-reach*Math.cos(tilt)+fold*Math.sin(tilt)
    +ripple*(.40+.57*u)+flutter*u*u*.55*side;
  return [x,y+1.8*(1-u)**3,z-1.48*(1-u)**4];
}

// Le bord intérieur longe le cou. De part et d’autre, la grande pièce s’évase
// sur les clavicules avant de se rabattre derrière les épaules.
// L'encoche à gauche épouse le cuir puis s'évase sur son bord arrière.
const leftLobe=[[-6.40,-3.45,2.5],[-7.04,-2.12,2.38],[-7.85,.18,2.07],[-8.58,2.93,1.68],
  [-9.64,4.74,1.15],[-9.60,5.77,.76],[-7.82,6.96,.72],[-5.27,7.89,.85],[-2.66,8.38,.84]];
function yokePattern(body,r,c,turn,brake) {
  const u=YOKE_RADIUS[r], t=(c-9)/9, theta=t*2.14;
  const sa=Math.sin(theta), ca=Math.cos(theta);
  const inner=[4.1*sa,.15+3.28*ca,2.08+.30*ca];
  const outer=leftLobe[c]??[10.54*sa,.38+7.9*ca,.48+.48*ca];
  const x=inner[0]+u*(outer[0]-inner[0]);
  const y=inner[1]+u*(outer[1]-inner[1]);
  const arch=Math.sin(Math.PI*u);
  const running=clamp(body.run,0,1), side=Math.sin(theta);
  const crease=Math.cos(2.6*theta+.27); // Revers plus étroit à l'épaule de cuir.
  const pulse=Math.cos(3.35*theta+u*1.8+body.phase*TAU);
  const strain=turn*side+.46*brake*(.52+side);
  return [x+arch*(.23*crease+.48*strain),
    y+u*(.51*strain+.26*running*pulse),
    inner[2]+u*(outer[2]-inner[2])+arch*(.72+.68*crease+.78*strain)+
      u*(running*.31*pulse+brake*.47)-.53*u**3];
}

const seams=[], bridge=[];
const rest={speed:0,run:0,roll:null,phase:0};
const restShape=[];
for(let r=0;r<YOKE_RADIUS.length;r++)for(let c=0;c<YOKE_WIDTH;c++)
  restShape.push(yokePattern(rest,r,c,0,0));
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
const rim=c=>BACK-YOKE_WIDTH+c;
const upperJoin=i=>i>=rim(leftJoin)&&i<=rim(rightJoin);
const patternFrame={point:(x,y,z)=>[x,y,z+45]};
const backRest=pauldronBackPlane(patternFrame), innerRest=pauldronCollarPlane(patternFrame);
restShape.forEach((p,i)=>{
  p[2]+=45;
  clearArmor(p,i,backRest,innerRest,[0,0,1],[0,1,0]);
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
  return {points:[],previous:[],shoulder:null,right:null,speed:0,turn:0,brake:0};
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
function followPose(p,target,limit) {
  const d=distance(p,target);
  if(d<=limit)return;
  const k=limit/d;
  for(let j=0;j<3;j++)p[j]=target[j]+(p[j]-target[j])*k;
}

export function stepDrape(state,body,dt) {
  const center=body.point(0,0,0),right=delta(body.point(1,0,0),center);
  const behind=delta(body.point(0,1,0),center),up=delta(body.point(0,0,1),center);
  const back=pauldronBackPlane(body),inner=pauldronCollarPlane(body);
  const reset=!state.shoulder||distance(center,state.shoulder)>55;
  if(reset){state.turn=0;state.brake=0;}
  else if(dt>0) {
    const fall=1-Math.exp(-dt*9);
    const rotation=dot(delta(right,state.right),behind)/dt;
    state.turn+=fall*(clamp(rotation*.22,-1,1)-state.turn);
    state.brake+=fall*(clamp((state.speed-body.speed)/dt/130,0,1)-state.brake);
  }
  state.shoulder=center;state.right=right;state.speed=body.speed;
  const tuck=body.roll==null?0:smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));
  const goals=[];
  for(let r=0;r<YOKE_RADIUS.length;r++)for(let c=0;c<YOKE_WIDTH;c++)
    goals.push(body.point(...yokePattern(body,r,c,state.turn,state.brake)));
  for(let r=0;r<ROW.length;r++)for(let c=0;c<WIDTH;c++)goals.push(body.point(...patron(body,r,c)));
  goals.forEach((p,i)=>clearArmor(p,i,back,inner,up,behind));
  if(reset) {
    state.points=goals;state.previous=goals.map(p=>[...p]);return state;
  }
  const now=state.points,previous=state.previous;
  const walking=clamp(body.speed/47,0,1)*(1-clamp(body.run,0,1));
  for(let i=0;i<now.length;i++) {
    if(pinned(i)) {now[i]=goals[i];previous[i]=[...goals[i]];continue;}
    if(dt<=0)continue;
    const yoke=i<BACK;
    const u=yoke?YOKE_RADIUS[Math.floor(i/YOKE_WIDTH)]:ROW[Math.floor((i-BACK)/WIDTH)];
    const stiffness=yoke?260+185*(1-u):82+193*walking+132*(1-u)**2+195*tuck;
    const memory=Math.exp(-(10.3+3.7*(1-u)+7*tuck)*dt);
    for(let k=0;k<3;k++) {
      const p=now[i][k];
      now[i][k]+=(p-previous[i][k])*memory+(goals[i][k]-p)*stiffness*dt*dt;
      previous[i][k]=p;
    }
  }
  if(dt<=0)return state;
  const origin=dot(center,behind);
  for(let pass=0;pass<5;pass++) {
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
      if(i<BACK) {
        const u=YOKE_RADIUS[Math.floor(i/YOKE_WIDTH)];
        followPose(now[i],goals[i],.34+1.39*u);
      } else {
        const j=i-BACK,col=j%WIDTH,u=ROW[Math.floor(j/WIDTH)];
        separate(now[i],behind,origin+1.4+2.45*(1-SELVAGE[col]**2)+1.6*Math.sin(Math.PI*u*.88));
      }
      clearArmor(now[i],i,back,inner,up,behind);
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

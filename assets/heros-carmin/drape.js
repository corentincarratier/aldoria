// Coupe dans le repère du haut du dos (+y vers l'arrière, +z vers la tête).
// La nuque porte le vêtement ; le reste de l'étoffe se déplace dans le monde.
import {carminNape,carminCapeContacts,neckArc} from './costume-volume.js';
import {threePanelFaces,threePanelColumns} from './trois-pans.js';

const ROW = [0, .13, .31, .53, .73, .89, 1];
const SELVAGE = [-1, -.78, -.47, -.21, .06, .39, .68, 1];
const CREASE = [-.44, -.65, .84, .68, -.62, .52, .37, -.50];
const HEM = [-4.7, -.62, 1.25, 1.5, -.65, .37, -.7, -4.8];
const THREE_PANEL_HEM = [-1.2,-.4,-.8,.8,1.0,-.7,-.2,-1.1];
const WIDTH = SELVAGE.length;
// Dix points cousus sur l'arc postérieur. Les trois rangs suivants s'évasent sur le dos.
const YOKE_WIDTH=19, YOKE_RADIUS=[0,.28,.63,1];
const BACK=YOKE_WIDTH*YOKE_RADIUS.length;
export const collarAnchorIndices=Object.freeze(Array.from({length:10},(_,i)=>i*2));
// Deux plis de l'empiècement, à mi-chemin entre la couture et la lisière.
export const collarFoldIndices=Object.freeze([YOKE_WIDTH*2+4,YOKE_WIDTH*2+14]);
const rim=c=>BACK-YOKE_WIDTH+c;
// Les intercalaires restent sur l'arête entre deux points de couture.
const pinned=i=>i<YOKE_WIDTH;
const carminCut=Object.freeze({...carminNape,neckRadius:carminNape.neckWidth/(2*neckArc(carminNape.neckArcDegrees)[0]),upperWidth:15.8,hemWidth:17.5,length:23.5,backDepth:5.3,
  contacts:carminCapeContacts});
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
function patron(cut,body,row,col,air=stillAir) {
  const divided=cut.style==='trois-pans';
  const u=ROW[row],side=divided?threePanelColumns[col]:SELVAGE[col],edge=Math.abs(side);
  const tuck=body.roll==null?0:smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));
  const str=air.strength*(1-tuck),running=air.run*(1-tuck);
  const windX=air.across*(1-tuck),windY=air.astern;
  const wave=foldPulse(air,side)*(1-tuck);
  const flare=.29*str+.76*running;
  const tilt=(.097+flare*(.63+.37*Math.max(0,windY))+.24*wave)*(1-.85*tuck);
  const hem=divided?THREE_PANEL_HEM[col]:HEM[col];
  const reach=cut.length*(1+hem/23.5*u)*u;
  const sail=reach*Math.sin(tilt);
  const spread=Math.sin(Math.PI*u*.83);
  const half=.5*(cut.upperWidth+(cut.hemWidth-cut.upperWidth)*Math.sin(u*Math.PI/2))
    *(1+(.11+.28*running)*spread);
  const fan=.9+.1*edge;
  const fold=CREASE[col]*(.45+1.12*spread)*(1+.32*wave+.23*side*windX)*(divided?1.5:1);
  const transverse=clamp(windX*1.23,-.94,.94);
  const returning=(.75+.25*spread)*Math.min(u/.24,1)*Math.max(0,-side)**2.25*(1-.72*running);
  const flex=Math.sin(Math.PI*(.06+.48*u));
  const yaw=air.turn*(1-tuck);
  const taper=1-.30*(1-.74*running)*edge**2*smooth(clamp((u-.54)/.46,0,1));
  const across=side*fan*half*taper,twist=air.twist*(1-tuck);
  const resting=breath(body,air,.12+.22*u);
  const x=.09*u*resting+across*Math.cos(twist)-1.1*u*u+.85*spread*(1-edge)+returning+tuck*u*u*2.4
    +sail*transverse+flex*(2.7*wave+2.4*yaw)+u*wave*(1.22+side*.77);
  const y=cut.neckDepth+cut.backDepth*(.70+.22*(1-edge*edge))+(.12+.20*u)*resting
    +across*Math.sin(twist)+(2.55-.86*str)*Math.sin(Math.min(u/.38,1)*Math.PI/2)
    +sail*Math.sqrt(1-transverse**2)+fold*Math.cos(tilt)-.92*(u*edge)**3
    +.34*u*Math.sin(side*5.5)+flex*(1.53*wave+1.32*side*yaw)
    +air.brake*(1-tuck)*spread*(2.1+side);
  const z=cut.neckHeight-2.95+(.11+.18*u)*resting-.48*side*side-reach*Math.cos(tilt)+fold*Math.sin(tilt)
    +flex*wave*(2.0+.58*side)+spread*(side*yaw*1.6+str*(1-edge)*1.23);
  return [x,y,z];
}

// Le fil suit le contour facetté de l'encolure jusqu'à l'angle du patron.
function nape(cut,c) {
  const half=(YOKE_WIDTH-1)/2,j=Math.abs(c-half),arc=cut.neckArcDegrees;
  let first=0,start=0,angle=0;
  // Une couture change de direction exactement sur une arête du col.
  for(let end=Math.min(30,arc);;end=Math.min(end+30,arc)) {
    const last=Math.round(half*end/arc);
    if(j<=last) {angle=start+(end-start)*(j-first)/(last-first||1);break;}
    first=last;start=end;
  }
  const [x,y]=neckArc(Math.sign(c-half)*angle);
  return [cut.neckRadius*x,cut.neckDepth*y,cut.neckHeight];
}
function neckEdges(cut) {
  return Array.from({length:YOKE_WIDTH-1},(_,i)=>{
    const a=nape(cut,i),b=nape(cut,i+1),dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    const x=-dy/length,y=dx/length;
    return {x,y,offset:a[0]*x+a[1]*y};
  });
}
function yokePattern(cut,body,r,c,air=stillAir) {
  const u=YOKE_RADIUS[r],side=(c-9)/9,edge=Math.abs(side),start=nape(cut,c);
  const arch=Math.sin(Math.PI*u),wave=foldPulse(air,side),resting=breath(body,air,.12*u);
  const tension=air.turn*side+.45*air.brake*(.38+side)+.27*air.across*side;
  const flare=u*(.50+.50*u),endX=.5*cut.upperWidth*side;
  const endY=cut.neckDepth+cut.backDepth*(.70+.22*(1-edge*edge));
  return [start[0]+(endX-start[0])*flare+u*u*(.66*wave+.78*air.across),
    start[1]+(endY-start[1])*u+u*u*(.65*tension+.73*wave+.14*resting),
    start[2]-(2.05+.35*edge)*u+arch*(.44+.21*Math.cos(side*6.2)+.50*tension)
      +u*u*(.46*wave+.14*resting+air.brake*.50)];
}
const leftJoin=0,rightJoin=YOKE_WIDTH-1;
const bridge=[];
let high=leftJoin,low=0;
while(high<rightJoin||low<WIDTH-1) {
  if((high+1)/rightJoin<=(low+1)/(WIDTH-1)&&high<rightJoin) {
    bridge.push([rim(high),rim(high+1),BACK+low]);high++;
  } else {
    bridge.push([rim(high),BACK+low+1,BACK+low]);low++;
  }
}
const edges=[];
function weave(offset,width,height) {
  for(let r=0;r<height;r++)for(let c=0;c<width;c++) {
    const b=offset+r*width+c;
    for(const [dr,dc,stretch] of [[1,0,1.09],[0,-1,1.21],[1,-1,1.15],[1,1,1.15]]) {
      const rr=r-dr,cc=c+dc;
      if(rr>=0&&cc>=0&&cc<width)edges.push([offset+rr*width+cc,b,stretch]);
    }
  }
}
weave(0,YOKE_WIDTH,YOKE_RADIUS.length);
weave(BACK,WIDTH,ROW.length);
for(const [a,b,c] of bridge) {
  if(b>=BACK)edges.push([a,b,1.10]);
  edges.push([a,c,1.10]);
}
edges.push([rim(rightJoin),BACK+WIDTH-1,1.10]);

function restSeams(cut) {
  const rest={roll:null},points=[];
  for(let r=0;r<YOKE_RADIUS.length;r++)for(let c=0;c<YOKE_WIDTH;c++)
    points.push(yokePattern(cut,rest,r,c));
  for(let r=0;r<ROW.length;r++)for(let c=0;c<WIDTH;c++)points.push(patron(cut,rest,r,c));
  const strands=cut.style==='trois-pans'?edges.filter(([a,b])=>{
    if(Math.min(a,b)<BACK+WIDTH*3)return true;
    const lo=Math.min((a-BACK)%WIDTH,(b-BACK)%WIDTH),hi=Math.max((a-BACK)%WIDTH,(b-BACK)%WIDTH);
    return !(lo<=1&&hi>=2||lo<=5&&hi>=6);
  }):edges;
  return strands.map(([a,b,stretch])=>[a,b,distance(points[a],points[b])*stretch]);
}
const carminSeams=restSeams(carminCut);
export function createDrape(options) {
  const variant=options?.style==='trois-pans'?{length:30,hemWidth:22.0,upperWidth:16.3}:null;
  const cut=options?{...carminCut,...variant,...options}:carminCut;
  if(options) {
    for(const key of ['neckWidth','neckDepth','upperWidth','hemWidth','length','backDepth']) {
      if(!Number.isFinite(cut[key])||cut[key]<=0)throw new RangeError(key+' doit être une mesure positive.');
    }
    if(!Number.isFinite(cut.neckHeight)||!Number.isFinite(cut.neckArcDegrees)||
      cut.neckArcDegrees<=0||cut.neckArcDegrees>90)throw new RangeError('Mesures de nuque invalides.');
    if(typeof cut.contacts!=='function')throw new TypeError('Le porteur doit fournir ses surfaces de contact.');
    cut.neckRadius=cut.neckWidth/(2*neckArc(cut.neckArcDegrees)[0]);
  }
  return {cut,style:cut.style,neckEdges:neckEdges(cut),seams:options?restSeams(cut):carminSeams,points:[],previous:[],
    shoulder:null,right:null,root:null,history:[],clock:0,quiet:0};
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
// Chaque porteur fournit son relief ; seuls les contacts normaux déplacent le
// tissu. Aucun point du patron ne recopie la transformation d'une épaule.
function clearSide(p,plane) {
  const gap=plane.offset-dot(p,plane.normal);
  if(gap<=0)return;
  if(!plane.from){clearPlane(p,plane);return;}
  // Le support fini de la manche se termine en arrondi. Choisir la sortie
  // la plus proche permet au pli de glisser autour du bras pendant le pivot.
  const axis=delta(plane.to,plane.from),d=delta(p,plane.from);
  const k=clamp(dot(axis,d)/dot(axis,axis),0,1),radial=d.map((v,j)=>v-k*axis[j]);
  const distance=Math.hypot(...radial),depth=plane.radius-distance;
  if(depth<=0)return;
  if(gap<=depth||distance<1e-6){clearPlane(p,plane);return;}
  for(let j=0;j<3;j++)p[j]+=radial[j]*depth/distance;
}
// Les longs pans peuvent rejoindre les poignets quand la pose ramène
// une main derrière le dos. Le dégagement est un contact, sans liaison.
function armClearances(arms) {
  const sleeves=[];
  for(const arm of arms) {
    const radius=distance(arm.joint,arm.wrist)*.43;
    for(const [from,to,r] of [[arm.joint,arm.wrist,radius],[arm.wrist,arm.tip,radius*.85]]) {
      const axis=delta(to,from);
      sleeves.push({from,axis,squared:dot(axis,axis)||1,radius:r});
    }
  }
  return sleeves;
}
function clearArms(p,sleeves) {
  for(const sleeve of sleeves) {
    const d=delta(p,sleeve.from),k=clamp(dot(d,sleeve.axis)/sleeve.squared,0,1);
    const dx=d[0]-k*sleeve.axis[0],dy=d[1]-k*sleeve.axis[1],dz=d[2]-k*sleeve.axis[2];
    const n=Math.hypot(dx,dy,dz);
    if(n>=sleeve.radius||n<1e-7)continue;
    const push=sleeve.radius/n-1;
    p[0]+=dx*push;p[1]+=dy*push;p[2]+=dz*push;
  }
}
function clearBody(p,i,state,relief,center,right,behind,up) {
  const cut=state.cut,yoke=i<BACK,atJoin=yoke && i>=rim(0);
  const d=delta(p,center),x=dot(d,right),y=dot(d,behind),z=dot(d,up);
  if(yoke) {
    if(i>=YOKE_WIDTH && i<2*YOKE_WIDTH) {
      const c=i%YOKE_WIDTH;
      for(let j=Math.max(0,c-1);j<=Math.min(c,YOKE_WIDTH-2);j++) {
        const edge=state.neckEdges[j],d=delta(p,center);
        const push=edge.offset+.12-dot(d,right)*edge.x-dot(d,behind)*edge.y;
        if(push>0)for(let k=0;k<3;k++)p[k]+=push*(edge.x*right[k]+edge.y*behind[k]);
      }
    }
    // La rangée libre sort vers l'arrière du cou, même si la tête plonge.
    const neckX=Math.abs(x)/cut.neckRadius;
    if(neckX<1) {
      const push=cut.neckDepth*Math.sqrt(1-neckX*neckX)+.09-y;
      if(push>0)for(let k=0;k<3;k++)p[k]+=push*behind[k];
    }
    const landing=relief.upperHeight(x,dot(delta(p,center),behind))+.25;
    const lip=i<2*YOKE_WIDTH?cut.neckHeight+.12:-Infinity;
    const lift=Math.max(landing,lip)-z;
    if(lift>0)for(let k=0;k<3;k++)p[k]+=lift*up[k];
  }
  if((!yoke||atJoin)&&relief.rearDepth) {
    const push=relief.rearDepth(x,z)-dot(delta(p,center),behind);
    if(push>0) {
      for(let k=0;k<3;k++)p[k]+=push*behind[k];
      // Quand le dos touche terre, la maille continue sa course sur le sol.
      // Le déplacement tangent conserve le dégagement entre les deux surfaces.
      if(i<BACK+WIDTH && p[2]<.22 && behind[2]<-.35) {
        const h=behind[0]**2+behind[1]**2;
        const slip=(.22-p[2])*(-behind[2])/Math.max(.12,h);
        p[0]+=slip*behind[0];p[1]+=slip*behind[1];p[2]=.22;
      }
    }
  }
  const inner=relief.collarPlane,back=relief.backPlane;
  if(yoke&&inner) {
    const lift=(inner.offset-dot(p,inner.normal))/dot(up,inner.normal);
    if(lift>0)for(let k=0;k<3;k++)p[k]+=lift*up[k];
  }
  if((!yoke||atJoin)&&back) {
    if(yoke) {
      const shift=(back.offset-dot(p,back.normal))/dot(behind,back.normal);
      if(shift>0)for(let k=0;k<3;k++)p[k]+=shift*behind[k];
    } else clearPlane(p,back);
  }
  if(relief.sleeves&&!yoke)clearArms(p,relief.sleeves);
  if(relief.sidePlane)clearSide(p,relief.sidePlane);
  if(p[2]<.22) {
    p[2]=.22;
    if(yoke&&inner)clearPlane(p,inner);
    if((!yoke||atJoin)&&back)clearPlane(p,back);
  }
  if(atJoin&&inner&&back&&p[2]<=.221) {
    for(let pass=0;pass<3;pass++){clearPlane(p,inner);clearPlane(p,back);}
  }
  if(!yoke&&relief.lowerBack)relief.lowerBack(p);
}
// Le vent apparent est la vitesse du terrain relative au costume. La direction
// est mémorisée dans le monde : au pivot le bas reçoit encore le vent de l'aller.
function pressure(state,body,center,right,behind,dt,reset) {
  const root=body.root??center,old=state.history.at(-1);
  const pace=body.speed??0;
  let vx=-behind[0]*pace,vy=-behind[1]*pace,rotation=0,braking=0;
  if(!reset && dt>0) {
    vx=(root[0]-state.root[0])/dt;vy=(root[1]-state.root[1])/dt;
    // Le balancement du thorax déplace aussi l'air quand le bassin reste sur place.
    vx+=.36*((center[0]-state.shoulder[0])/dt-vx);
    vy+=.36*((center[1]-state.shoulder[1])/dt-vy);
    rotation=clamp(dot(delta(right,state.right),behind)/dt*.24,-1.25,1.25);
    braking=clamp((old.speed-pace)/dt/135,0,1);
  }
  const k=reset?1:1-Math.exp(-dt*22);
  const damp=(a,b)=>a+(b-a)*k;
  const speed=Math.hypot(vx,vy);
  const target={time:state.clock,wx:-vx/88,wy:-vy/88,rx:right[0],ry:right[1],
    str:clamp(speed/88,0,1.25),run:body.run??0,beat:(body.phase??0)*TAU,
    turn:rotation,brake:braking,speed:pace};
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
  const {cut,seams}=state,contacts=cut.contacts(body);
  const relief=cut.style==='trois-pans'&&body.arms?{...contacts,sleeves:armClearances(body.arms)}:contacts;
  const reset=!state.shoulder||distance(center,state.shoulder)>55;
  state.clock=reset?0:state.clock+dt;
  const carried=reset?[0,0,0]:delta(body.root??center,state.root);
  pressure(state,body,center,right,behind,dt,reset);
  const tuck=body.roll==null?0:smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));

  const goals=[];
  for(let r=0;r<YOKE_RADIUS.length;r++) {
    const air=airAt(state,.022*YOKE_RADIUS[r],right,behind);
    for(let c=0;c<YOKE_WIDTH;c++)goals.push(body.point(...yokePattern(cut,body,r,c,air)));
  }
  for(let r=0;r<ROW.length;r++) {
    const air=airAt(state,.023+.205*ROW[r],right,behind);
    const tails=cut.style==='trois-pans'&&r>=3;
    const left=tails?airAt(state,.023+.265*ROW[r],right,behind):air;
    const rightTail=tails?airAt(state,.023+.237*ROW[r],right,behind):air;
    for(let c=0;c<WIDTH;c++)goals.push(body.point(...patron(cut,body,r,c,c<2?left:c>5?rightTail:air)));
  }
  goals.forEach((p,i)=>{if(!pinned(i))clearBody(p,i,state,relief,center,right,behind,up);});
  const anchors=goals.slice(0,YOKE_WIDTH),last=state.anchors??anchors,older=state.previousAnchors??last;
  state.anchors=anchors;state.previousAnchors=reset?anchors:last;
  if(reset) {
    state.points=goals;state.previous=goals.map(p=>[...p]);return state;
  }
  const now=state.points,previous=state.previous;
  const gust=state.history.at(-1);
  const activity=clamp(gust.str+.54*Math.abs(gust.turn),0,1);
  if(activity<.065)state.quiet+=dt;else state.quiet=0;
  const settle=smooth(clamp((state.quiet-.12)/.37,0,1));
  const carriedFraction=.93-.30*(body.run??0);
  for(let i=0;i<now.length;i++) {
    if(pinned(i)) {now[i]=goals[i];previous[i]=[...goals[i]];continue;}
    if(dt<=0)continue;
    const yoke=i<BACK, row=yoke?Math.floor(i/YOKE_WIDTH):Math.floor((i-BACK)/WIDTH);
    const u=yoke?YOKE_RADIUS[row]:ROW[row];
    // Le patron exerce surtout un rappel de courbure par rapport au rang voisin.
    // La part entraînée par le cou décroît du biais vers le panneau libre.
    const parent=yoke?Math.max(0,row-1)*YOKE_WIDTH+i%YOKE_WIDTH:
      row>0?i-WIDTH:rim(leftJoin+Math.round((i-BACK)%WIDTH*(rightJoin-leftJoin)/(WIDTH-1)));
    const stiffness=yoke?205+130*(1-u):106-49*u+175*tuck+115*settle;
    const coupling=yoke?.38*u:.44+.26*u;
    const slot=yoke?i%YOKE_WIDTH:Math.round((i-BACK)%WIDTH*(YOKE_WIDTH-1)/(WIDTH-1));
    const weight=yoke?.90*(1-u)**2+.10:.10*(1-u)**3;
    const anchor=anchors[slot],before=last[slot],prior=older[slot];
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
        separate(now[i],behind,origin+relief.backClearance(SELVAGE[col],u));
      }
      clearBody(now[i],i,state,relief,center,right,behind,up);
    }
  }
  return state;
}

export function drapeFaces(state,face,{yokeOnly=false}={}) {
  const points=state.points;
  if(!points.length) return;
  if((state.style??state.cut?.style)==='trois-pans') {
    threePanelFaces(points,face,{bridge,rows:ROW,yokeWidth:YOKE_WIDTH,back:BACK,yokeOnly});
    return;
  }
  const tri=(a,b,c,color)=>face(a,b,c,color,'cape');
  const carmin=[['#973a4b','#ae4655','#bd515b','#aa4351','#963b4b'],
    ['#a34252','#b34a56','#bc505b','#ae4855','#983e50'],
    ['#a34252','#a94554','#b34b57','#a64453','#963d4e']];
  for(let r=0;r<YOKE_RADIUS.length-1;r++)for(let col=0;col<YOKE_WIDTH-1;col++) {
    const i=r*YOKE_WIDTH+col;
    const a=points[i],b=points[i+1],c=points[i+YOKE_WIDTH],d=points[i+YOKE_WIDTH+1];
    const color=carmin[r][Math.min(4,Math.floor(col*5/(YOKE_WIDTH-1)))];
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

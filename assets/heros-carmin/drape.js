// Patron dans le repère du thorax. La trame horizontale se déploie depuis
// la nuque et le cuir des épaules. Les points mobiles vivent dans le monde.
const ROW = [0, .13, .31, .53, .73, .89, 1];
const SELVAGE = [-1, -.78, -.47, -.21, .06, .39, .68, 1];
const CREASE = [-.44, -.65, .84, .68, -.62, .52, .37, -.50];
const HEM = [-4.7, -.62, 1.25, 1.5, -.65, .37, -.7, -4.8];
const WIDTH = SELVAGE.length;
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
  const sway=flutter*u*u*Math.sin(stride-2.5*u);
  const x=side*fan*half-1.1*u*u+.85*spread*(1-edge)+sway+tuck*u*u*2.4;
  const y=2.05+3.08*(1-side*side)+(3.55-1.23*walking)*Math.sin(Math.min(u/.38,1)*Math.PI/2)
    +reach*Math.sin(tilt)+fold*Math.cos(tilt)
    -1.85*(u*edge)**3 +.34*u*Math.sin(side*5.5);
  const z=1.55-.92*side*side-reach*Math.cos(tilt)+fold*Math.sin(tilt)
    +flutter*u*u*(.6*Math.sin(stride-3*u+side)+.55*side);
  return [x,y,z];
}

const seams=[];
const rest={speed:0,run:0,roll:null,phase:0};
for(let row=1;row<ROW.length;row++) {
  for(let col=0;col<WIDTH;col++) {
    const b=row*WIDTH+col;
    // Chaîne, trame et biais résistent à la traction tout en autorisant
    // la compression de l'étoffe et l'ouverture de ses plis.
    for(const [dr,dc,stretch] of [[1,0,1.1],[0,-1,1.26],[1,-1,1.17],[1,1,1.17]]) {
      const rr=row-dr, cc=col+dc;
      if(cc<0 || cc>=WIDTH) continue;
      seams.push([rr*WIDTH+cc,b,
        distance(patron(rest,row,col),patron(rest,rr,cc))*stretch]);
    }
  }
}

export function createDrape() {
  return {points:[],previous:[],shoulder:null};
}

function pushBack(point,center,back,minimum) {
  const d=minimum-dot(delta(point,center),back);
  if(d>0) for(let k=0;k<3;k++) point[k]+=d*back[k];
}

export function stepDrape(state,body,dt) {
  const center=body.point(0,0,0);
  const behind=delta(body.point(0,1,0),center);
  const tuck=body.roll == null ? 0 : smooth(Math.sin(Math.PI*clamp(body.roll,0,1)));
  const goals=ROW.flatMap((_,r)=>SELVAGE.map((__,c)=>body.point(...patron(body,r,c))));
  if(!state.shoulder || distance(center,state.shoulder)>55) {
    state.points=goals;
    state.previous=goals.map(p=>[...p]);
    state.shoulder=center;
    return state;
  }
  state.shoulder=center;
  const now=state.points, previous=state.previous;
  for(let col=0;col<WIDTH;col++) {
    now[col]=goals[col];
    previous[col]=[...goals[col]];
  }
  if(dt<=0) return state;
  for(let i=WIDTH;i<now.length;i++) {
    const u=ROW[Math.floor(i/WIDTH)];
    const againstBack=clamp(body.speed/47,0,1)*(1-clamp(body.run,0,1));
    const stiffness=84+320*againstBack+370*(1-u)*(1-u)+240*tuck;
    const memory=Math.exp(-(12+6*(1-u)+7*tuck)*dt);
    for(let k=0;k<3;k++) {
      const p=now[i][k];
      now[i][k]+=(p-previous[i][k])*memory+(goals[i][k]-p)*stiffness*dt*dt;
      previous[i][k]=p;
    }
  }
  for(let pass=0;pass<4;pass++) {
    for(const [a,b,len] of seams) {
      const p=now[a],q=now[b],d=distance(p,q);
      if(d<=len) continue;
      const correction=(d-len)/d, weight=a<WIDTH?0:.5;
      for(let k=0;k<3;k++) {
        const v=(q[k]-p[k])*correction;
        p[k]+=v*weight;
        q[k]-=v*(1-weight);
      }
    }
    for(let i=WIDTH;i<now.length;i++) {
      const col=i%WIDTH, u=ROW[Math.floor(i/WIDTH)];
      // Le dos soutient le tissu. Le plancher porte le pan pendant la bascule.
      const back=1.4+2.45*(1-SELVAGE[col]**2)+1.6*Math.sin(Math.PI*u*.88);
      pushBack(now[i],center,behind,back);
      now[i][2]=Math.max(.22,now[i][2]);
    }
  }
  return state;
}

export function drapeFaces(state,face) {
  const points=state.points;
  if(!points.length) return;
  const tri=(a,b,c,color)=>face(a,b,c,color,'cape');
  for(let row=0;row<ROW.length-1;row++) {
    for(let col=0;col<WIDTH-1;col++) {
      const i=row*WIDTH+col;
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

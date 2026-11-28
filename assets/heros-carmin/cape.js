// Quinze points de tissu dans le monde. Les trois points du col suivent le torse.
// Le repère du patron a son origine au milieu des épaules, +y vers l'ourlet.
const STEP = 1 / 120;
const ROWS = 5, COLS = 3;
const LEVEL = [-3, 3, 10.5, 18.5, 27];
const HALF = [8.8, 9.6, 10.8, 12.4, 14];
const CENTER = [0, -.25, -.6, -1.2, -1.6];
const REST = new Float64Array(ROWS * COLS * 2);
const LINKS = [];
const limit = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function link(a, b, across) {
  const length = Math.hypot(REST[a] - REST[b], REST[a+1] - REST[b+1]);
  LINKS.push({a,b,length,across});
}
for (let r = 0; r < ROWS; r++) {
  for (let col = 0; col < COLS; col++) {
    const i = (r * COLS + col) * 2;
    REST[i] = CENTER[r] + (col - 1) * HALF[r];
    REST[i+1] = LEVEL[r];
    if (col > 0) link(i-2, i, true);
    if (r > 0) {
      link(i-6, i, false);
      if (col > 0) link(i-8, i, false);
      if (col < 2) link(i-4, i, false);
    }
  }
}

export function createCloth() {
  return {
    position:new Float64Array(REST.length), previous:new Float64Array(REST.length),
    local:new Float64Array(REST.length), initialized:false, remainder:0,
    x:0, y:0, angle:0,
  };
}

function initialize(cloth, x, y, angle, sx, sy) {
  const ca = Math.cos(angle), sa = Math.sin(angle);
  for (let i=0; i < REST.length; i+=2) {
    cloth.position[i] = cloth.previous[i] = x + ca*sx*REST[i] - sa*sy*REST[i+1];
    cloth.position[i+1] = cloth.previous[i+1] = y + sa*sx*REST[i] + ca*sy*REST[i+1];
  }
  cloth.x=x; cloth.y=y; cloth.angle=angle; cloth.initialized=true; cloth.remainder=0;
}

function advance(cloth, pose, x, y, angle, sx, sy) {
  const now=cloth.position, prior=cloth.previous;
  const ca=Math.cos(angle), sa=Math.sin(angle);
  const speed=pose.speed || 0, travel=(pose.travel || 0)-(pose.twist || 0);
  const trailX=-Math.sin(travel)*speed, trailY=Math.cos(travel)*speed;
  const tuck=Math.sin(Math.PI*(pose.roll || 0)), cycle=pose.cycle || 0;
  for (let r=0; r<ROWS; r++) {
    const u=r/(ROWS-1), memory=.917 + .034*u;
    // Rappel vers le tombé du dos. Les couches du bas sont plus libres.
    const spring=(260*(1-u)*(1-u)+58)*STEP*STEP;
    const sway = u*u * (1.1*(pose.breath || 0) + speed*2.7*Math.sin(cycle-2*u));
    const ry = LEVEL[r] + u*u*(trailY*5.3-tuck*13.4);
    for (let col=0; col<COLS; col++) {
      const i=2*(r*COLS+col), side=col-1;
      const rx=REST[i]*(1-u*tuck*.35) + u*u*trailX*15 + sway;
      const ridge = speed*u*u * side * 1.65 * Math.sin(cycle-2.5*u);
      const goalX=x + ca*sx*rx - sa*sy*(ry+ridge), goalY=y + sa*sx*rx + ca*sy*(ry+ridge);
      if (r===0) {
        now[i]=prior[i]=goalX; now[i+1]=prior[i+1]=goalY;
      } else {
        const px=now[i], py=now[i+1];
        now[i] += (px-prior[i])*memory + (goalX-px)*spring;
        now[i+1] += (py-prior[i+1])*memory + (goalY-py)*spring;
        prior[i]=px; prior[i+1]=py;
      }
    }
  }
  // Chaîne, trame et biais résistent à l'allongement. Du jeu autorise le pli.
  for (let pass=0; pass<3; pass++) {
    for (const {a,b,length,across} of LINKS) {
      const dx=now[b]-now[a], dy=now[b+1]-now[a+1], d=Math.hypot(dx,dy);
      if (d < .00001) continue;
      const lo=length*(across ? .59 : .43)*(1-.28*tuck);
      const hi=length*(across ? 1.08 : 1.12);
      const fix=(d-limit(d,lo,hi))/d;
      const weight=a<6 ? 0 : .5;
      if (b<6 || !fix) continue;
      now[a]+=dx*fix*weight; now[a+1]+=dy*fix*weight;
      now[b]-=dx*fix*(1-weight); now[b+1]-=dy*fix*(1-weight);
    }
    // En projection verticale le drap rencontre le dos. Pendant un demi-tour
    // l'ourlet peut balayer le flanc ; seules les inversions du tissu sont limitées.
    for (let r=1;r<ROWS;r++) {
      let lastX=-Infinity;
      for (let col=0;col<COLS;col++) {
        const i=2*(r*COLS+col), dx=now[i]-x, dy=now[i+1]-y;
        const minX=Math.max(REST[i]-r*5.4,lastX+HALF[r]*(.50-.13*tuck));
        const lx=limit((ca*dx+sa*dy)/sx,minX,REST[i]+r*5.4);
        const minY=LEVEL[0]+(LEVEL[r]-LEVEL[0])*(.19-.07*tuck);
        const ly=limit((-sa*dx+ca*dy)/sy,minY,LEVEL[r]+r*1.7);
        lastX=lx;
        now[i]=x+ca*sx*lx-sa*sy*ly; now[i+1]=y+sa*sx*lx+ca*sy*ly;
      }
    }
  }
}

// dt est le temps de présentation en secondes ; rootX et rootY utilisent les unités du patron.
// La vue renvoyée contient les déplacements locaux entre patron et points simulés.
// Plusieurs caméras ou fonds peuvent relire cette même vue, y compris en pause.
export function stepCloth(cloth, pose, dt) {
  const x=pose.rootX ?? 0, y=pose.rootY ?? 0, angle=pose.face+Math.PI/2+(pose.twist || 0);
  const sx=1+(pose.dip||0)*.14, sy=1-(pose.dip||0)*.53;
  if (!cloth.initialized || Math.hypot(x-cloth.x,y-cloth.y)>90) initialize(cloth,x,y,angle,sx,sy);
  const elapsed=limit(Number.isFinite(dt)?dt:0,0,.25), start=cloth.remainder;
  const count=Math.floor((start+elapsed+1e-10)/STEP);
  const rotation=Math.atan2(Math.sin(angle-cloth.angle),Math.cos(angle-cloth.angle));
  for (let n=1;n<=count;n++) {
    const u=limit((n*STEP-start)/elapsed,0,1);
    advance(cloth,pose,cloth.x+(x-cloth.x)*u,cloth.y+(y-cloth.y)*u,cloth.angle+rotation*u,sx,sy);
  }
  cloth.remainder=Math.max(0,start+elapsed-count*STEP);
  cloth.x=x; cloth.y=y; cloth.angle=angle;
  const ca=Math.cos(angle), sa=Math.sin(angle);
  for (let i=6;i<REST.length;i+=2) {
    const dx=cloth.position[i]-x, dy=cloth.position[i+1]-y;
    cloth.local[i]=(ca*dx+sa*dy)/sx-REST[i];
    cloth.local[i+1]=(-sa*dx+ca*dy)/sy-REST[i+1];
  }
  return cloth.local;
}

// À l'import, relier chaque sommet et point de contrôle à sa maille de tissu.
// Le dessin de chaque pli et celui de la broderie suivent les mêmes quatre points.
function bindVertex(x,y) {
  let row=0;
  while(row < ROWS-2 && y>LEVEL[row+1]) row++;
  const t=limit((y-LEVEL[row])/(LEVEL[row+1]-LEVEL[row]),0,1);
  const half=HALF[row]+(HALF[row+1]-HALF[row])*t;
  const center=CENTER[row]+(CENTER[row+1]-CENTER[row])*t;
  const across=limit((x-center)/half+1,0,2), col=Math.min(1,Math.floor(across));
  const s=across-col;
  return {x,y, i:(row*COLS+col)*2, w0:(1-t)*(1-s),w1:(1-t)*s,w2:t*(1-s),w3:t*s};
}
const sizes={M:2,L:2,Q:4,C:6,Z:0};
export function readMantle(group) {
  return Array.from(group.querySelectorAll('path'),path=>{
    const tokens=path.getAttribute('d').match(/[MLQCZ]|-?(?:\d*\.)?\d+/g);
    const commands=[];
    for (let i=0;i<tokens.length;) {
      const op=tokens[i++], count=sizes[op];
      if (count===undefined) throw new Error('Tracé de cape non pris en charge');
      const vertices=[];
      for (let k=0;k<count;k+=2) vertices.push(bindVertex(Number(tokens[i++]),Number(tokens[i++])));
      commands.push({op,vertices});
    }
    return {fill:path.getAttribute('fill'),stroke:path.getAttribute('stroke'),
      width:Number(path.getAttribute('stroke-width')),commands};
  });
}

const coordinates = new Float64Array(6);
export function drawMantle(c,p,seam) {
  const d=p.cloth;
  c.lineJoin='round'; c.lineCap='round';
  for (const panel of seam) {
    c.beginPath();
    for (const {op,vertices} of panel.commands) {
      for (let k=0;k<vertices.length;k++) {
        const v=vertices[k], i=v.i;
        coordinates[2*k]=v.x+(d ? v.w0*d[i]+v.w1*d[i+2]+v.w2*d[i+6]+v.w3*d[i+8] : 0);
        coordinates[2*k+1]=v.y+(d ? v.w0*d[i+1]+v.w1*d[i+3]+v.w2*d[i+7]+v.w3*d[i+9] : 0);
      }
      const [a,b,h,j,f,g]=coordinates;
      if (op==='M') c.moveTo(a,b);
      else if (op==='L') c.lineTo(a,b);
      else if (op==='Q') c.quadraticCurveTo(a,b,h,j);
      else if (op==='C') c.bezierCurveTo(a,b,h,j,f,g);
      else c.closePath();
    }
    if (panel.fill && panel.fill!=='none') { c.fillStyle=panel.fill; c.fill(); }
    if (panel.stroke && panel.stroke!=='none') { c.strokeStyle=panel.stroke; c.lineWidth=panel.width; c.stroke(); }
  }
}

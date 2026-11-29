// Patron rigide du costume. Chaque pièce est construite une fois dans le repère de son os.
const TAU = Math.PI * 2;
const linen = '#cabc9f', linenDark = '#a29682', leather = '#895d45';
const hide = '#694738', umber = '#493735', brass = '#c5a36b';
const neckRim=[2.15,3.65,3.0];
const skin = '#c6906d', skinLight = '#deae85', hair = '#4f3934';

function mesh(part) {
  return {part, points: [], faces: []};
}
function vertex(m, xyz) {
  m.points.push(xyz);
  return m.points.length - 1;
}
function triangle(m, a, b, c, color, textured = false) {
  const uv = textured ? [a,b,c].map(i => m.points[i].slice(0,2)) : undefined;
  m.faces.push([a,b,c,color,uv]);
}
function quad(m, a,b,c,d, color, textured) {
  triangle(m,a,b,c,color,textured);
  triangle(m,a,c,d,color,textured);
}

// Les contours se parcourent du côté droit vers le dos. Les étages vont du bas vers le haut.
function shell(m, rows, colors, {bottom = colors[0], top = colors.at(-1), textureFrom = Infinity} = {}) {
  const rings = rows.map(row => row.map(p => vertex(m,p)));
  const count = rings[0].length;
  for (let level=0; level<rings.length-1; level++) {
    for (let i=0; i<count; i++) {
      const j=(i+1)%count;
      const color = colors[level] ?? colors.at(-1);
      quad(m,rings[level][i],rings[level][j],rings[level+1][j],rings[level+1][i],color,level>=textureFrom);
    }
  }
  for (const [level,color,upper] of [[0,bottom,false],[rings.length-1,top,true]]) {
    if (!color) continue;
    const avg = [0,0,0];
    for (const p of rows[level]) for(let k=0;k<3;k++) avg[k]+=p[k]/count;
    const center=vertex(m,avg);
    for(let i=0;i<count;i++) {
      const j=(i+1)%count;
      triangle(m,center,rings[level][upper?i:j],rings[level][upper?j:i],color,upper && level>=textureFrom);
    }
  }
}
function oval(count, rx,ry,z,cx=0,cy=0) {
  return Array.from({length:count}, (_,i)=>{
    const a=TAU*i/count;
    return [cx+rx*Math.cos(a), cy+ry*Math.sin(a),z];
  });
}
function loft(m, sections, colors, count=8, options) {
  shell(m,sections.map(([z,rx,ry,cx,cy])=>oval(count,rx,ry,z,cx,cy)),colors,options);
}
function patch(m, polygon, color) {
  const ids = polygon.map(p=>vertex(m,p));
  for (let i=1;i<ids.length-1;i++) triangle(m,ids[0],ids[i],ids[i+1],color);
}
function bodyMesh() {
  const m=mesh('torse');
  loft(m,[[-14.8,6.4,4.0],[-11.7,6.65,4.1],[-7.8,8.65,5.15,0,-.2],
    [-3.2,10.1,5.5,0,-.35],[-.5,10.2,4.85],[1.05,7.0,3.8],[1.5,3.5,3.0]],
    [linenDark,linen,linen,linen,'#d4c7ab','#ded1b5'],12);
  // Sangle du baudrier passant en diagonale devant le plastron et autour de l'épaule droite.
  const strap=[
    [[-6.1,-2.4,-12.9],[-4.9,-3.63,-13.3]],
    [[-3.45,-4.96,-10.7],[-1.65,-5.22,-11.15]],
    [[.6,-5.72,-7.2],[2.75,-5.43,-7.75]],
    [[4.3,-5.37,-3.2],[6.35,-4.87,-3.75]],
    [[6.9,-3.87,.2],[8.68,-2.74,-.25]],
    [[6.82,-.5,1.35],[8.83,-.15,.78]],
    [[6.52,2.4,.8],[8.2,2.55,.12]],
    [[4.78,4.44,-3.8],[6.85,3.75,-4.1]]
  ];
  for(let i=1;i<strap.length;i++) patch(m,[...strap[i-1],strap[i][1],strap[i][0]],'#80553f');
  patch(m,[[6.89,-2.05,1.02],[8.62,-1.55,.66],[8.65,-.87,.80],[6.9,-1.32,1.18]],brass);
  // Les deux lèvres de l'encolure encadrent le cou sous les cheveux.
  loft(m,[[.65,4.7,3.8],[1.6,4.18,3.47],neckRim],['#79344a','#a04350'],12);
  loft(m,[[1.5,3.08,2.86],[4.2,3.04,2.98]],['#b67d60']);
  return m;
}
function pelvisMesh() {
  const m=mesh('bassin');
  const hem=oval(12,8.45,5.05,-4.8).map(([x,y,z],i)=>[x,y,z+((i===8||i===3)?1.15:0)]);
  shell(m,[hem,oval(12,8.3,4.95,-3.7),oval(12,7.48,4.45,.3),oval(12,6.7,4.18,2.85)],
    ['#9e907d','#baaa90',linen]);
  loft(m,[[.45,7.53,4.56],[.75,7.56,4.6],[2.46,7.21,4.48],[2.74,7.15,4.43]],
    [umber,leather,'#af8560'],12);
  patch(m,[[-.42,-4.64,.95],[2.0,-4.54,.95],[2.0,-4.5,2.36],[-.42,-4.61,2.36]],brass);
  patch(m,[[.02,-4.68,1.26],[1.6,-4.59,1.26],[1.6,-4.55,2.02],[.02,-4.65,2.02]],hide);
  loft(m,[[-2.2,1.15,1.05,6.96,-2.25],[-1.7,2.0,1.83,6.91,-1.95],
    [.45,2.26,1.85,6.93,-1.97],[1.1,1.8,1.56,6.92,-1.95]],['#66483a',leather,hide]);
  return m;
}

function headMesh() {
  const m=mesh('tete');
  loft(m,[[-7.3,2.75,3.25,0,-1.4],[-5.85,4.68,4.32,0,-1.36],
    [-3.25,6.12,5.9,0,-.52],[-.35,6.9,7.15,0,-.15],[2.5,7.0,7.1],[5.0,6.2,6.3]],
    ['#ab745a',skin,skin,skinLight,'#c99b79'],14);
  for(const s of [-1,1]) {
    loft(m,[[-3.08,.42,.55,6.68*s,.1],[-1.92,1.1,1.78,6.91*s,.14],
      [-.25,1.4,2.04,6.92*s,.07],[.95,.77,1.55,6.94*s,.0]],
      ['#b37c60',skin,'#e3b990']);
    // Sourcils et pupilles sont visibles quand la tête bascule en avant.
    patch(m,[[s*1.35,-6.82,-1.37],[s*4.32,-5.75,-1.17],[s*4.5,-5.78,-.53],[s*1.44,-6.98,-.8]],'#5e4339');
    patch(m,[[s*1.64,-6.79,-1.88],[s*3.95,-6.01,-1.65],[s*3.02,-6.45,-2.16]],'#57413c');
  }
  const noseTip=[0,-8.47,-2.8];
  patch(m,[[-1.25,-6.65,-3.05],noseTip,[0,-7.19,-.42]],'#c38e6c');
  patch(m,[[0,-7.19,-.42],noseTip,[1.35,-6.65,-3.0]],'#e3b18a');
  patch(m,[[-1.25,-6.65,-3.05],[1.35,-6.65,-3.0],noseTip],'#a66e54');
  patch(m,[[-1.62,-6.17,-4.52],[1.58,-6.17,-4.51],[.18,-6.32,-4.93]],'#a06c58');

  // La ligne d'implantation descend sur la nuque, dégage les tempes et se brise en mèches.
  const n=24;
  const fringe=Array.from({length:n},(_,i)=>{
    const a=TAU*i/n, sn=Math.sin(a), cs=Math.cos(a);
    const point=i%3===0 ? -.92 : .32;
    return [7.2*cs, .45+7.6*sn, -.75-3.2*sn+point];
  });
  const temple=fringe.map(([x,y,z])=>[x*1.045,y*1.025,z+1.03]);
  const crown=[oval(n,7.63,7.95,3.42,0,.34),oval(n,6.33,6.56,5.84,-.22,.43),
    oval(n,3.83,3.88,7.34,-.39,.68),oval(n,1.12,1.14,7.9,-.54,.83)];
  shell(m,[fringe,temple,...crown],['#4a3634','#5d4137',hair,hair,hair],{textureFrom:1,top:hair});
  return m;
}
function sleeve(side) {
  const m=mesh(side<0?'epauleG':'epauleD');
  if(side<0) {
    // L'emmanchure est cousue sous la coque. Il n'y a pas de deuxième calotte
    // de lin au-dessus de la protection lorsque le bras remonte.
    loft(m,[[-10.25,2.72,2.42],[-9.82,3.08,2.79],[-9.12,3.31,3.04],[-7.34,3.13,2.92],
      [-4.65,2.62,2.42],[-1.97,2.24,2.08],[0,2.23,2.10]],
      [linenDark,'#e2d5b9',linenDark,linen,'#d8cbb2',linen]);
    return m;
  }
  loft(m,[[-10.25,2.72,2.42],[-9.82,3.08,2.79],[-9.12,3.31,3.04],[-7.91,3.57,3.32],
    [-4.95,4.15,3.87],[-1.42,4.38,4.06],[.57,3.83,3.62],[1.42,2.08,2.49]],
    [linenDark,'#e2d5b9',linenDark,linen,'#d8cbb2','#dfd4b8','#e7dac1']);
  return m;
}
function armholeMesh() {
  const m=mesh('epauleG');
  loft(m,[[-6.7,2.70,2.66,-10.25],[-5.15,3.53,3.40,-10.25],
    [-3.06,3.66,3.49,-10.25],[-1.78,2.99,3.11,-10.25]],
    [linen,'#d8cbb2',linenDark],10);
  return m;
}
function pauldronMesh() {
  const m=mesh('epauleG');
  const rings=[
    [-3.1,4.3,4.1,-10.25],[-2.45,4.95,4.62,-10.35],[-1.75,5.12,4.72,-10.35],
    [-.83,4.93,4.67,-10.4],[.1,5,4.83,-10.37],[1.3,4.47,4.18,-10.37],
    [2.35,3.31,3.36,-10.08],[2.8,1.61,1.86,-9.94]
  ];
  loft(m,rings,[umber,'#936847','#a87a55',hide,'#a47753','#af805b','#c49568'],12);
  // Fibule forgée en losange, légèrement surélevée au bord avant.
  const p=[[-10.35,-2.0,2.73],[-9.08,-3.47,2.15],[-7.9,-2.2,2.51],[-9.1,-.91,2.91]];
  for(let i=0;i<4;i++) patch(m,[p[i],p[(i+1)%4],[-9.1,-2.15,3.48]],['#bb975f','#9e7f55',brass,'#efd291'][i]);
  return m;
}
function bracer(side) {
  const m=mesh(side<0?'brasG':'brasD');
  loft(m,[[-10.2,1.78,1.62],[-9.58,1.95,1.87],[-8.91,2.12,2.0],[-8.15,2.21,2.04],
    [-6.88,2.24,2.1],[-3.37,2.71,2.39],[-2.64,2.87,2.52],[-1.84,2.94,2.59],
    [-1.37,2.82,2.47],[-.3,2.57,2.43],[.55,2.25,2.09]],
    ['#b68860','#a17453',hide,umber,'#a47957','#a47957',umber,hide,'#ad8260',linenDark]);
  const x=side*2.84;
  patch(m,[[x,-.84,-2.96],[x,.68,-2.92],[side*2.99,.67,-1.99],[side*2.99,-.82,-2]],brass);
  return m;
}
function hand(side) {
  const m=mesh(side<0?'mainG':'mainD');
  // Le plan de la paume est parallèle à la cuisse. Le pouce repose légèrement en avant.
  loft(m,[[-2.80,.89,1.48],[-2.44,1.14,1.76],[-1.58,1.39,1.99],[-.27,1.47,1.75],[.44,1.32,1.56]],
    ['#b27e5e','#c5936d','#c89671','#ae805f']);
  for (const [y,length] of [[-1.27,3.68],[-.42,4.03],[.43,3.88],[1.24,3.42]]) {
    loft(m,[[-length,.39,.35,-side*.27,y],[-length+.40,.66,.44,-side*.16,y],
      [-2.24,.89,.49,0,y]],['#c68e69','#d6a27a'],5);
  }
  loft(m,[[-3.1,.57,.67,-side*.46,-1.73],[-2.14,.78,.85,-side*.27,-1.88],
    [-.84,.58,.69,-side*.12,-1.62]],['#bf8968','#d3a17a'],6);
  return m;
}
// Poing de prise dans le repère du manche. Les quatre doigts passent devant
// la poignée, le pouce revient sur son côté. L'origine correspond au contact.
function grippingHand(side,pinch) {
  const m=mesh(side<0?'mainG':'mainD');
  const breadth=pinch?1.17:1.73;
  loft(m,[[-.40,breadth,.95,0,-1.65],[.35,breadth+.21,1.65,0,-1.04],
    [1.30,breadth,1.37,0,-.72],[1.67,breadth*.68,1.02,0,-.82]],
    ['#ae7d60','#ca9873','#dfb18c']);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*(pinch?.56:.82),y=(pinch?1.05:1.30)-.16*Math.abs(i-1);
    loft(m,[[-.72,.31,.62,x,y-.30],[-.22,.44,.68,x,y],[.83,.46,.72,x,y-.12],
      [1.27,.37,.68,x,y-.44]],['#b47e5b','#cf9973','#dca982'],6);
  }
  loft(m,[[-.53,.50,.61,side*breadth,-.39],[.35,.68,1.07,side*(breadth-.15),-.13],
    [1.48,.63,.84,side*(breadth-.44),.08],[1.78,.40,.45,side*(breadth-.68),.30]],
    ['#ba8767','#deb18a','#d19e78'],7);
  return m;
}
function thigh(side) {
  const m=mesh(side<0?'cuisseG':'cuisseD');
  loft(m,[[-14.47,2.64,2.94],[-13.85,2.95,3.34],[-11.73,3.11,3.45],
    [-10.7,2.99,3.37],[-6.0,3.7,4.16],[-1.79,4.03,4.27],[.9,3.53,3.71]],
    ['#61585a','#696066','#504b50','#675e62','#6e6667','#605a60']);
  return m;
}
function shin(side) {
  const m=mesh(side<0?'jambeG':'jambeD');
  loft(m,[[-14.28,2.3,2.32],[-12.88,2.37,2.55],[-9.11,2.38,2.64],
    [-5.4,2.94,3.04],[-4.83,3.2,3.24],[-3.79,3.37,3.36],[-3.36,3.22,3.12],
    [-2.69,2.87,2.95],[-.37,2.77,2.87],[.65,2.47,2.62]],
    [umber,'#76513e','#865d45',hide,'#926647','#bb895f',umber,'#645c60','#6e6667']);
  return m;
}

// Empeigne asymétrique, trépointe et semelle épaisse. Les crampons ont leur propre relief.
function boot(side) {
  const m=mesh(side<0?'botteG':'botteD');
  const outline=[[3.08,-2.6],[2.65,.46],[2.49,2.31],[1.74,3.07],
    [-1.66,3.07],[-2.63,2.28],[-2.71,-1.95],[-3.13,-4.97],
    [-2.8,-6.98],[-1.61,-7.76],[.93,-7.71],[2.48,-6.86],[3.02,-5.37]];
  const footRow=(sw,sl,z,cy=0)=>outline.map(([x,y])=>[x*sw, y*sl+cy,typeof z==='function'?z(y):z]);
  shell(m,[footRow(.91,.956,-2.6),footRow(1.035,1.015,-2.31),
    footRow(1.045,1.016,-1.83),footRow(.975,.984,-1.49),
    footRow(.965,.956,y=>y< -5?-.43:.42),footRow(.833,.86,y=>y< -5?.48:1.43)],
    ['#46383a','#594238','#ac7d53',hide,leather],{bottom:'#89694f',top:'#996e4e'});
  loft(m,[[-.4,2.63,2.84,0,-.2],[1.21,2.79,2.91,0,-.29],[2.58,2.45,2.61,0,.05]],
    ['#956a4d','#77503e'],10);
  // Sur la bascule, l'empeigne laisse place au talon et aux trois barrettes de cuir du dessous.
  const pad=(cx,cy,w,h,angle)=>{
    const row=(z,scale)=>[[-w+.36,-h],[w-.36,-h],[w,-h+.27],[w,h-.27],
      [w-.36,h],[-w+.36,h],[-w,h-.27],[-w,-h+.27]].map(([x,y])=>[
        cx+scale*(x*Math.cos(angle)-y*Math.sin(angle)),
        cy+scale*(x*Math.sin(angle)+y*Math.cos(angle)),z]);
    shell(m,[row(-2.70,.92),row(-2.56,1)],['#614330'],{bottom:'#594234',top:null});
  };
  pad(0,1.31,1.93,.97,0);
  for(const y of [-2.5,-4.08,-5.65]) pad(0,y,2.03,.33,side*.1);
  patch(m,[[-2.39,-5.2,.53],[2.23,-5.2,.53],[2.28,-4.77,.73],[-2.44,-4.77,.73]],'#ba926d');
  return m;
}

const chest=bodyMesh(), pelvis=pelvisMesh(), head=headMesh(), armor=pauldronMesh(), armhole=armholeMesh();
const limbs=[-1,1].map(s=>({sleeve:sleeve(s),bracer:bracer(s),hand:hand(s),wrap:grippingHand(s,false),pinch:grippingHand(s,true),
  thigh:thigh(s),shin:shin(s),boot:boot(s)}));

function sub(a,b) { return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
function dot(a,b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function cross(a,b) { return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function unit(v) {
  const length=Math.hypot(...v)||1;
  return [v[0]/length,v[1]/length,v[2]/length];
}
function bonePoint(start,end,right,front) {
  const z=unit(sub(start,end));
  const hint=Math.abs(dot(z,right))>.96?front:right;
  const y=unit(cross(z,hint)), x=cross(y,z);
  return (u,v,w)=>[start[0]+u*x[0]+v*y[0]+w*z[0],
    start[1]+u*x[1]+v*y[1]+w*z[1],start[2]+u*x[2]+v*y[2]+w*z[2]];
}
function drawPiece(m,point,emit) {
  const points=m.points.map(p=>point(p[0],p[1],p[2]));
  for(const [a,b,c,color,uvs] of m.faces) emit(points[a],points[b],points[c],color,m.part,uvs);
}
function rightSleevePoint(body,right,front) {
  const arm=body.arms[1];
  return bonePoint(arm.base,arm.joint,right,front);
}
function torsoAxes(body) {
  const origin=body.point(0,0,0);
  return {right:unit(sub(body.point(1,0,0),origin)),front:unit(sub(body.point(0,-1,0),origin))};
}
function visitCostume(body, visit) {
  visit(pelvis,body.hipPoint);
  visit(chest,body.point);
  visit(head,body.headPoint);
  const {right,front}=torsoAxes(body);
  for(let i=0;i<2;i++) {
    const art=limbs[i], arm=body.arms[i], leg=body.legs[i];
    visit(art.thigh,bonePoint(leg.base,leg.joint,right,front));
    visit(art.shin,bonePoint(leg.joint,leg.ankle,right,front));
    visit(art.boot,leg.bootPoint);
    if(i===0) {
      const socket=body.point(-10.25,0,-6.15);
      const toward=sub(arm.joint,socket);
      const outward=[dot(toward,right),-dot(toward,front)];
      const span=Math.max(2.6,Math.hypot(...outward));
      const mount=body.point(-10.25+1.72*outward[0]/span,1.72*outward[1]/span,-6.15);
      const fit=Math.hypot(...sub(arm.joint,mount))/10.2;
      const fabric=bonePoint(mount,arm.joint,right,front);
      visit(art.sleeve,(x,y,z)=>fabric(x,y,z*fit));
    } else visit(art.sleeve,rightSleevePoint(body,right,front));
    visit(art.bracer,bonePoint(arm.joint,arm.wrist,right,front));
    if(arm.hold)visit(art[arm.hold.style],arm.hold.point);
    else visit(art.hand,bonePoint(arm.wrist,arm.tip,right,front));
  }
  visit(armhole,body.point);
  visit(armor,body.point);
}

// Plan tangent au revers intérieur de l'épaulette. Le support est calculé sur
// l'ensemble des sommets de la coque et de la fibule, dans le repère de confection.
function tangentToArmor(n) {
  const normal=unit(n), support=Math.max(...armor.points.map(p=>dot(p,normal)));
  return body=>{
    const origin=body.point(0,0,0), axis=sub(body.point(...normal),origin);
    return {normal:axis,offset:dot(origin,axis)+support+.30};
  };
}
export const pauldronBackPlane=tangentToArmor([.43,.89,-.19]);
// L'empiècement passe sur le bord intérieur de la coque, à côté de la fibule.
export const pauldronCollarPlane=tangentToArmor([.49,.40,.78]);
// Hauteur du plastron et du baudrier sous le biais. Les triangles supérieurs
// sont indexés dans le patron, puis consultés dans le repère actuel du thorax.
function surfaceHeight(piece,axisU,axisV,heightAxis) {
  const bins=new Map(),key=(u,v)=>Math.floor(u)+64*Math.floor(v);
  for(const [a,b,c,color] of piece.faces) {
    if(color==='#b67d60')continue; // Le cou est protégé par le contour de l'encolure.
    const [p,q,r]=[a,b,c].map(i=>piece.points[i]);
    const n=cross(sub(q,p),sub(r,p));
    if(n[heightAxis]<=1e-6)continue;
    const facet={p,q,r,n};
    for(let v=Math.floor(Math.min(p[axisV],q[axisV],r[axisV]));v<=Math.floor(Math.max(p[axisV],q[axisV],r[axisV]));v++)
      for(let u=Math.floor(Math.min(p[axisU],q[axisU],r[axisU]));u<=Math.floor(Math.max(p[axisU],q[axisU],r[axisU]));u++) {
        const cell=key(u,v);
        if(!bins.has(cell))bins.set(cell,[]);
        bins.get(cell).push(facet);
      }
  }
  const edge=(a,b,u,v)=>(b[axisU]-a[axisU])*(v-a[axisV])-(b[axisV]-a[axisV])*(u-a[axisU]);
  return (u,v)=>{
    const faces=bins.get(key(u,v));
    let height=-Infinity;
    if(faces)for(const {p,q,r,n} of faces) {
      if(edge(p,q,u,v)<-1e-6||edge(q,r,u,v)<-1e-6||edge(r,p,u,v)<-1e-6)continue;
      height=Math.max(height,p[heightAxis]-((u-p[axisU])*n[axisU]+(v-p[axisV])*n[axisV])/n[heightAxis]);
    }
    return height;
  };
}
export const upperTorsoHeight=surfaceHeight(chest,0,1,2);
const backSurface=surfaceHeight(chest,2,0,1),beltSurface=surfaceHeight(pelvis,2,0,1);
export function neckArc(degrees) {
  const step=degrees/30,segment=Math.floor(step),blend=step-segment;
  const a=segment*Math.PI/6,b=a+Math.PI/6;
  return [Math.sin(a)*(1-blend)+Math.sin(b)*blend,Math.cos(a)*(1-blend)+Math.cos(b)*blend];
}
// Seule la lèvre postérieure de l'encolure porte le vêtement.
export const carminNape=Object.freeze({
  neckArcDegrees:84,neckWidth:2*neckRim[1]*neckArc(84)[0],neckDepth:neckRim[2],neckHeight:neckRim[0]
});
// Le lin constitue un obstacle convexe qui passe librement sous le tissu.
// Son plan d'appui glisse entre la face interne et le revers selon la foulée.
function beltContact(body) {
  const center=body.hipPoint(0,0,0);
  const [right,behind,up]=[[1,0,0],[0,1,0],[0,0,1]].map(v=>sub(body.hipPoint(...v),center));
  // La trame passe par-dessus le biseau arrière de la ceinture. Ce plan
  // oblique commun empêche une maille tendue de traverser son angle supérieur.
  const slope=1.9,n=behind.map((v,j)=>v+slope*up[j]),squared=dot(n,n);
  return p=>{
    const h=sub(p,center),x=dot(h,right),z=dot(h,up);
    if(Math.abs(x)>=9||z<=-3||z>=6)return;
    const support=beltSurface(2.42,x*.90)+.70+slope*2.74;
    const gap=support-dot(h,n);
    if(gap<=0)return;
    for(let j=0;j<3;j++)p[j]+=n[j]*gap/squared;
    if(p[2]<.22) {
      const height=.22-p[2],slide=-n[2]*height/Math.max(.14,n[0]**2+n[1]**2);
      p[0]+=n[0]*slide;p[1]+=n[1]*slide;p[2]=.22;
    }
  };
}
export function carminCapeContacts(body) {
  const {right,front}=torsoAxes(body),arm=body.arms[1];
  const sleeve=rightSleevePoint(body,right,front);
  const towards=dot(sub(arm.joint,arm.base),front);
  const local=unit([-.89,Math.max(.18,Math.min(.87,.48+towards*.047)),.06]);
  const origin=body.point(0,0,0),normal=sub(body.point(...local),origin);
  const axisOrigin=sleeve(0,0,0);
  const axis=[[1,0,0],[0,1,0],[0,0,1]].map(p=>dot(sub(sleeve(...p),axisOrigin),normal));
  let support=-Infinity;
  for(const vertex of limbs[1].sleeve.points)support=Math.max(support,dot(vertex,axis));
  const lowerBack=body.roll==null?null:beltContact(body);
  return {lowerBack,upperHeight:(x,y)=>Math.max(upperTorsoHeight(x,y),upperTorsoHeight(x*.89,y*.77))+.39,
    backClearance:(side,u)=>1.7+2.72*(1-side*side)+1.55*Math.sin(Math.PI*u*.88),
    rearDepth:(x,z)=>Math.max(backSurface(z,x),backSurface(z*.92,x*.89),
      body.roll==null?-Infinity:backSurface(z-.95,x*.89))+.66,
    collarPlane:pauldronCollarPlane(body),backPlane:pauldronBackPlane(body),
    sidePlane:{normal,offset:dot(axisOrigin,normal)+support+.15,from:arm.base,to:arm.joint,radius:5.55}};
}
export function pauldronFaces(body,face) {
  drawPiece(armor,body.point,face);
}

export function costumeFaces(body,face) {
  visitCostume(body,(piece,point)=>drawPiece(piece,point,face));
}

// Le sol et le dessin consultent les mêmes sommets aux mêmes articulations.
// Par convexité l'altitude minimale d'une face triangulaire est celle d'un de ses sommets.
export function costumeFloor(body, byPart) {
  let lowest=Infinity;
  visitCostume(body,(piece,point)=>{
    const z=point(0,0,0)[2];
    const ux=point(1,0,0)[2]-z, uy=point(0,1,0)[2]-z, uz=point(0,0,1)[2]-z;
    let bottom=Infinity;
    for(const p of piece.points) bottom=Math.min(bottom,z+ux*p[0]+uy*p[1]+uz*p[2]);
    lowest=Math.min(lowest,bottom);
    if(byPart) byPart[piece.part]=Math.min(byPart[piece.part]??Infinity,bottom);
  });
  return lowest;
}

// Accessoires du patron carmin. L'observation fournit leurs repères et les points de corde.
const steel = ['#d6ddd7','#788b90','#53656d','#a5b2b2'];
const brass = ['#dcbe86','#af9264','#736247','#aa8b63'];
const wood = ['#c09969','#906849','#61493e','#9b7650'];
const wrap = ['#927159','#775440','#4c3b34','#896447'];
// Distance entre la poignée et la corde droite quand l'arc est détendu.
export const bowBraceHeight = 7.45;
const string = ['#86785f','#6e604f','#554b40','#756855'];
const shaft = ['#b2936a','#947552','#675341','#876e51'];

function cross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
function dot(a,b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function unit(p) {
  const k=1/(Math.hypot(...p)||1);
  return p.map(v=>v*k);
}
function at(origin,axis,span) {
  const normal=cross(axis,span);
  return (s,u,h=0)=>[0,1,2].map(k=>origin[k]+s*axis[k]+u*span[k]+h*normal[k]);
}
function quad(face,a,b,c,d,color,part) {
  face(a,b,c,color,part);
  face(a,c,d,color,part);
}
// Sections losangées. Chaque teinte appartient à une face et reste lisible quand l'objet pivote.
function join(face,part,a,b,palette) {
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    quad(face,a[i],a[j],b[j],b[i],palette[i],part);
  }
}
function cap(face,part,r,color) {
  quad(face,r[0],r[1],r[2],r[3],color,part);
}
function axialRing(p,s,w,h) {
  return [p(s,-w),p(s,0,h),p(s,w),p(s,0,-h)];
}
function band(p,face,part,a,b,w,h,palette) {
  const start=axialRing(p,a,w,h),end=axialRing(p,b,w,h);
  join(face,part,start,end,palette);
  cap(face,part,start,palette[2]);cap(face,part,end,palette[0]);
}
function lateralRing(p,s,u,w,h) {
  return [p(s-w,u),p(s,u,h),p(s+w,u),p(s,u,-h)];
}

function sword(p,face) {
  const part='epee';
  band(p,face,part,-3.57,3.02,.96,.88,wrap);
  for(const z of [-2.85,-1.53,-.21,1.11]) {
    // Les quatre passages de la lanière suivent l'enroulement du dessin d'origine.
    const r=axialRing(p,z,1.04,.96),s=axialRing(p,z+.31,1.04,.96);
    join(face,part,r,s,['#c19871','#a57e5c','#77543e','#a77d58']);
  }
  const root=axialRing(p,-3.43,1.11,1.02),pommel=axialRing(p,-4.02,1.51,1.22);
  join(face,part,root,pommel,steel);
  for(let i=0;i<4;i++) face(pommel[i],pommel[(i+1)%4],p(-4.52,0),steel[i],part);

  const guard=[[-4.85,3.88,.37,.38],[-4.35,4.02,.58,.47],[-2.18,3.5,.64,.58],
    [0,3.28,.89,.89],[2.17,3.5,.65,.59],[4.25,4.00,.59,.46],[4.84,3.88,.35,.36]];
  let sections=guard.map(([u,s,w,h])=>lateralRing(p,s,u,w,h));
  cap(face,part,sections[0],brass[1]);
  for(let i=1;i<sections.length;i++)join(face,part,sections[i-1],sections[i],brass);
  cap(face,part,sections.at(-1),brass[1]);

  sections=[[3.48,1.86,.64],[4.63,1.92,.72],[10.8,1.69,.55],[19.55,1.25,.41],
    [21.65,.98,.33]].map(([s,w,h])=>axialRing(p,s,w,h));
  cap(face,part,sections[0],steel[2]);
  for(let i=1;i<sections.length;i++)join(face,part,sections[i-1],sections[i],steel);
  const last=sections.at(-1),tip=p(24.4,0);
  for(let i=0;i<4;i++)face(last[i],last[(i+1)%4],tip,steel[i],part);
}

function cordSegment(face,a,b,preferredNormal) {
  const delta=b.map((v,i)=>v-a[i]), length=Math.hypot(...delta);
  if(length<.001)return;
  const dir=unit(delta);
  const hint=Math.abs(dot(dir,preferredNormal))<.94?preferredNormal:
    Math.abs(dir[0])<.8?[1,0,0]:[0,1,0];
  const p=at(a,dir,unit(cross(dir,hint)));
  join(face,'corde',axialRing(p,0,.43,.36),axialRing(p,length,.43,.36),string);
}

function bow(prop,p,face) {
  const tension=Math.max(0,Math.min(1,prop.draw||0));
  for(const side of [-1,1]) {
    // Bois recourbé, bord tenant la lumière et deux poupées claires aux extrémités.
    const profile=[[0,0,1.22,.98,0],[2.22,.08,1.19,.95,.06],
      [4.33,.27,1.11,.82,.14],[6.52,-.17,.98,.74,.23],
      [8.39,-1.10,.87,.65,.36],[10.46,-2.3,.74,.57,.51],
      [12.21,-2.66,.66,.51,.66],[13.77,-2.66,.58,.44,.81],
      [15.1,-3.45,.46,.37,.93],[15.88,-4.91,.34,.28,1],
      [16.06,-5.67,.23,.22,1]];
    const shape=profile.map(([u,s,w,h,flex])=>{
      const across=side*(u-flex*.98*tension);
      const relaxed=s<0 ? s*bowBraceHeight/5.67 : s;
      const along=relaxed-2.15*flex*tension;
      return lateralRing(p,along,across,w,h);
    });
    for(let i=1;i<shape.length;i++) {
      const color=i<2?wrap:i===shape.length-1?brass:wood;
      join(face,'arc',shape[i-1],shape[i],color);
    }
    const end=shape.at(-1);
    cap(face,'arc',end,brass[1]);
    if(prop.nock) {
      const anchor=end[0].map((v,i)=>(v+end[2][i])/2);
      cordSegment(face,anchor,prop.nock,unit(cross(prop.axis,prop.span)));
    }
  }
  for(const u of [-1.69,-.73,.34,1.31]) {
    const a=lateralRing(p,.04,u,1.27,1.02),b=lateralRing(p,.04,u+.29,1.27,1.02);
    join(face,'arc',a,b,['#b79c79','#946f53','#73513d','#a58462']);
  }
}
function arrow(prop,face) {
  const arrow=prop.arrow;
  if(!arrow || (arrow.opacity??1)<=0)return;
  const dir=unit(arrow.direction);
  const side=Math.abs(dot(dir,prop.span))<.98?prop.span:prop.axis;
  const projection=dot(dir,side);
  const lateral=unit(side.map((v,i)=>v-projection*dir[i]));
  const p=at(arrow.tail,dir,lateral);
  band(p,face,'fleche',0,21.9,.38,.36,shaft);
  const rim=axialRing(p,21.0,1.31,.55), ridge=axialRing(p,21.91,.98,.50),tip=p(24.25,0);
  cap(face,'fleche',rim,'#596a70');
  join(face,'fleche',rim,ridge,steel);
  for(let i=0;i<4;i++)face(ridge[i],ridge[(i+1)%4],tip,steel[i],'fleche');
  for(const side of [-1,1]) {
    quad(face,p(.30,side*.15),p(.63,side*1.35,.08),p(3.41,side*1.02,.12),p(5.14,side*.16),
      side===1?'#b96b6a':'#843e50','fleche');
  }
  quad(face,p(.42,0,.20),p(.83,0,1.01),p(3.81,0,.79),p(4.87,0,.16),'#ceb1a0','fleche');
}
// Les proportions, l’acier courbe et le bois fourchu reprennent les accessoires
// du patron en pièces. Leur origine reste le milieu de la paume.
function dagger(p,face,part) {
  band(p,face,part,-2.48,2.65,.88,.82,wrap);
  band(p,face,part,-2.82,-2.28,1.04,.86,brass);
  const guard=[[-3,3.24,.34],[-1.35,2.9,.46],[0,2.97,.54],[1.58,3.23,.45],[2.95,3.85,.28]]
    .map(([u,s,w])=>lateralRing(p,s,u,w,.42));
  for(let i=1;i<guard.length;i++)join(face,part,guard[i-1],guard[i],brass);
  const sections=[[3.15,-.06,1.50,.47],[6.4,-.22,1.56,.50],[10.2,.02,1.03,.32],
    [12.3,.65,.51,.18]].map(([s,u,w,h])=>[p(s,u-w),p(s,u,h),p(s,u+w),p(s,u,-h)]);
  for(let i=1;i<sections.length;i++)join(face,part,sections[i-1],sections[i],steel);
  const last=sections.at(-1);
  for(let j=0;j<4;j++)face(last[j],last[(j+1)%4],p(13.8,1.44),steel[j],part);
}
function staff(p,face) {
  const part='baton',timber=['#a7835b','#876347','#593e32','#95704d'];
  const ring=(s,u,w,h)=>[p(s,u-w),p(s,u,h),p(s,u+w),p(s,u,-h)];
  const sections=[[-14.2,-.55,.71,.73],[-7.9,-.31,.89,.92],[0,0,.93,.94],
    [7.4,-.10,1.05,1],[14.1,.19,.9,.94],[20.8,-.33,1.07,.94],[23.0,-.29,1.31,1.05]]
    .map(row=>ring(...row));
  cap(face,part,sections[0],timber[2]);
  for(let i=1;i<sections.length;i++)join(face,part,sections[i-1],sections[i],timber);
  const crown=sections.at(-1);
  for(const side of [-1,1]) {
    const middle=ring(24.9,side*1.62,1.0,.9),end=ring(side<0?28.1:26.6,side*2.55,.43,.49);
    join(face,part,crown,middle,timber);join(face,part,middle,end,timber);cap(face,part,end,timber[0]);
  }
  band(p,face,part,18.4,19.0,1.25,1.06,brass);
  band(p,face,part,-2.4,2.2,1.08,.98,wrap);
  const gem=['#94b8b2','#628a89','#435f68','#74999b'];
  const bead=ring(25.4,.05,1.45,1.35);
  for(let i=0;i<4;i++){
    face(bead[i],bead[(i+1)%4],p(27.4,.04),gem[i],part);
    face(bead[(i+1)%4],bead[i],p(23.4,0),gem[(i+1)%4],part);
  }
}

export function accessoryFaces(body,face) {
  const prop=body.prop;
  if(!prop)return;
  const p=at(prop.grip,prop.axis,prop.span);
  if(prop.kind==='sword')sword(p,face);
  if(prop.kind==='daggers') {
    dagger(p,face,'dagueD');
    dagger(at(prop.other.grip,prop.other.axis,prop.other.span),face,'dagueG');
  }
  if(prop.kind==='staff')staff(p,face);
  if(prop.kind==='bow') {
    bow(prop,p,face);
    arrow(prop,face);
  }
}

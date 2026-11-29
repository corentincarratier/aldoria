// Patron en coordonnées d'étoffe : x parcourt la largeur, y descend du col
// à la pointe. La découpe et les couleurs sont établies une seule fois.
export const threePanelColumns=Object.freeze([-1,-.73,-.54,-.21,.18,.53,.73,1]);

const crimson=['#792937','#97343c','#a23d41','#89303a','#94333a','#762934','#90333b'];
const wine=['#5c2934','#74313b','#83353e','#692c37','#79323c','#5d2933','#74303a'];
const gold='#d2a35e',lightGold='#efd08a',oldGold='#a87843',ink='#652f37';
const wedge=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const mix=(a,b,t)=>a+(b-a)*t;

// Les polygones de peinture et de coupe sont convexes. À chaque intersection
// avec une maille, on conserve ses barycentriques dans le vrai triangle 3D.
function clip(poly,mask) {
  let result=poly;
  for(let k=0;k<mask.length&&result.length;k++) {
    const a=mask[k],b=mask[(k+1)%mask.length],input=result;
    result=[];
    let prev=input.at(-1),before=wedge(a,b,prev);
    for(const p of input) {
      const after=wedge(a,b,p);
      if((after>=-1e-10)!==(before>=-1e-10)) {
        const f=before/(before-after);
        result.push([mix(prev[0],p[0],f),mix(prev[1],p[1],f)]);
      }
      if(after>=-1e-10)result.push(p);
      prev=p;before=after;
    }
  }
  return result;
}
function signedArea(poly) {
  let sum=0;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];sum+=a[0]*b[1]-b[0]*a[1];}
  return sum;
}
function positive(poly) {
  return signedArea(poly)<0?[...poly].reverse():poly;
}
const strip=(y0,y1,l0,r0,l1,r1)=>[[l0,y0],[r0,y0],[r1,y1],[l1,y1]];

// À la bifurcation, le rouge est continu. Le jour entre les trois pans
// s'ouvre ensuite réellement, jusqu'aux deux pointes courtes et au grand écu.
function pattern() {
  const fork=.43,masks=[strip(-.24,fork,-1,1,-1,1)],paint=[];
  const add=(polygon,color)=>paint.push({polygon:positive(polygon),color});
  const center=[[fork,-.615,.615],[.64,-.53,.53],[.775,-.47,.47],[1,0,0]];
  const side=[[fork,.615,1],[.59,.67,1],[.73,.71,.985],[.81,.77,.95],[.855,.87,.87]];
  function panel(rows,mirror,central) {
    for(let i=1;i<rows.length;i++) {
      const [v,l,r]=rows[i-1],[y,L,R]=rows[i];
      const transform=poly=>positive(poly.map(([x,h])=>[mirror*x,h]));
      masks.push(transform(strip(v,y,l,r,L,R)));
      const fade=central?.060:.050;
      const a=Math.min(fade,(r-l)*.5),b=Math.min(fade,(R-L)*.5);
      add(transform(strip(v,y,l,l+a,L,L+b)),oldGold);
      add(transform(strip(v,y,l+a*.42,l+a,L+b*.42,L+b)),gold);
      if(central||i>=3)add(transform(strip(v,y,r-a,r,R-b,R)),gold);
      if(central&&i===rows.length-1) {
        // Deux diagonales continues, puis une vraie pointe dorée sous le drap.
        add(transform(strip(v,y,l,r,L,R)),gold);
        add(transform([[l+.081,v],[r-.081,v],[0,y-.055]]),'#822f39');
        add(transform([[l,v],[l+.032,v],[0,y-.018],[0,y]]),lightGold);
      } else if(i===rows.length-1) {
        const start=.59,top=mix(v,y,start);
        add(transform(strip(top,y,mix(l,L,start),mix(r,R,start),L,R)),gold);
        const crest=(L+R)*.5;
        add(transform([[mix(l,L,start)+a*.24,top],[mix(r,R,start)-a*.24,top],[crest,y-.014]]),ink);
      }
    }
  }
  panel(center,1,true);panel(side,1,false);panel(side,-1,false);

  // Le revers ivoire descend en V arrondi, avec un pli clair sur la lèvre
  // et une bordure mate qui sépare la laine claire du drap grenat.
  const collar=[[-1,-.225,-.11],[-.78,-.19,-.036],[-.45,-.094,.085],
    [-.16,-.047,.15],[.05,-.04,.169],[.33,-.075,.119],[.68,-.153,.005],[1,-.225,-.11]];
  const cream=['#d3bfa4','#e5cfaf','#d5bea0','#cbb499','#e2cbac','#eed9b7','#cfb79a'];
  for(let i=1;i<collar.length;i++) {
    const [a,t0,outer0]=collar[i-1],[b,t1,outer1]=collar[i];
    const b0=mix(t0,outer0,.66+.34*Math.abs(a)),b1=mix(t1,outer1,.66+.34*Math.abs(b));
    const band=(u,v,color)=>add([[a,mix(t0,b0,u)],[b,mix(t1,b1,u)],
      [b,mix(t1,b1,v)],[a,mix(t0,b0,v)]],color);
    band(0,1.11,'#8b674d');band(0,1,cream[i-1]);band(.77,1,'#ae9781');
    band(.04,.26,'#f0ddbd');
  }
  // Trois pendants d’Aldoria : cabochon en navette, fente brune et pied d'or.
  function pendant(x,y,wide,height) {
    const p=(u,v)=>[x+u*wide,y+v*height];
    add([p(0,0),p(1,.22),p(.54,.44),p(-.54,.44),p(-1,.22)],gold);
    add([p(-.54,.36),p(.54,.36),p(.59,1),p(-.59,1)],oldGold);
    add([p(-.28,.40),p(.27,.40),p(.29,.92),p(-.28,.92)],ink);
    add([p(0,.075),p(.61,.23),p(0,.36),p(-.61,.23)],'#b44944');
    add([p(-.78,.22),p(0,.025),p(.22,.08),p(-.50,.24)],lightGold);
    add([p(-.59,.93),p(.59,.93),p(.59,1),p(-.59,1)],gold);
  }
  pendant(-.73,.115,.094,.224);pendant(0,.181,.105,.249);pendant(.73,.115,.094,.224);
  // Deux branches dorées rejoignent la pointe, en laissant respirer le champ rouge.
  for(const sign of [-1,1]) {
    const mirrored=poly=>poly.map(([x,y])=>[sign*x,y]);
    add(mirrored([[.275,.715],[.348,.701],[.373,.792],[.321,.807]]),oldGold);
    add(mirrored([[.275,.715],[.307,.71],[.343,.799],[.321,.807]]),lightGold);
    add(mirrored([[.321,.807],[.373,.792],[.025,.952],[0,.952]]),gold);
    add(mirrored([[.259,.715],[.289,.696],[.348,.701],[.279,.728]]),gold);
  }
  return {masks,paint};
}

function compile({bridge,rows,yokeWidth,back}) {
  const {masks,paint}=pattern(),uv=[],cells=[];
  const collarHeights=[-.23,-.17,-.092,-.025];
  for(const h of collarHeights)for(let c=0;c<yokeWidth;c++)uv.push([2*c/(yokeWidth-1)-1,h]);
  for(const y of rows)for(const x of threePanelColumns)uv.push([x,y]);
  function cell(a,b,c,color,inside,yoke) {
    const ids=[a,b,c],points=ids.map(i=>uv[i]),area=wedge(...points);
    if(Math.abs(area)<1e-8)return;
    const bounds=positive(points);
    cells.push({ids,points,area,bounds,color,inside,yoke});
  }
  const grid=(start,width,height,yoke)=>{
    for(let r=0;r<height-1;r++)for(let j=0;j<width-1;j++) {
      const i=start+r*width+j;
      const k=yoke?Math.min(6,Math.floor(j*7/(width-1))):j;
      cell(i,i+1,i+width,crimson[k],wine[k],yoke);
      cell(i+1,i+width+1,i+width,crimson[k],wine[k],yoke);
    }
  };
  grid(0,yokeWidth,4,true);
  for(const [a,b,c] of bridge)cell(a,b,c,'#8f333b','#71303a',true);
  grid(back,threePanelColumns.length,rows.length,false);
  const vertices=[],base=[],trim=[];
  for(const cell of cells) {
    const {ids,points,area,yoke}=cell,[a,b,c]=points,registered=new Map();
    function vertex(p) {
      const key=Math.round(p[0]*1e7)+','+Math.round(p[1]*1e7);
      if(registered.has(key))return registered.get(key);
      const w=wedge(b,c,p)/area,u=wedge(c,a,p)/area,v=1-w-u;
      const id=vertices.length;
      vertices.push({ids,weights:[w,u,v]});registered.set(key,id);return id;
    }
    function fill(poly,color,inside,out) {
      if(poly.length<3)return;
      const start=vertex(poly[0]);
      for(let j=1;j+1<poly.length;j++)if(Math.abs(wedge(poly[0],poly[j],poly[j+1]))>1e-10)
        out.push([start,vertex(poly[j]),vertex(poly[j+1]),color,inside,yoke]);
    }
    for(const mask of masks) {
      const support=clip(cell.bounds,mask);
      if(support.length<3||signedArea(support)<1e-9)continue;
      fill(support,cell.color,cell.inside,base);
      for(const {polygon,color} of paint)fill(clip(polygon,support),color,color,trim);
    }
  }
  return {vertices,faces:base.concat(trim)};
}

let drawing;
export function threePanelFaces(points,face,structure) {
  drawing??=compile(structure);
  const posed=drawing.vertices.map(({ids,weights})=>{
    const a=points[ids[0]],b=points[ids[1]],c=points[ids[2]],[w,u,v]=weights;
    return [a[0]*w+b[0]*u+c[0]*v,a[1]*w+b[1]*u+c[1]*v,a[2]*w+b[2]*u+c[2]*v];
  });
  for(const [a,b,c,out,inside,yoke] of drawing.faces) {
    if(structure.yokeOnly&&!yoke)continue;
    const p=posed[a],q=posed[b],r=posed[c];
    face(p,q,r,wedge(p,q,r)>=0?out:inside,'cape');
  }
}

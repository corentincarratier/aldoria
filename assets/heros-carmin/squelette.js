// Positions en unités du costume, z vertical. Seuls x et y sont projetés sur le dessin.
import {angleDiff, clamp, mix, TAU} from './pose.js';

function point(x=0,y=0,z=0) {return {x,y,z};}
function place(v,x,y,z) {v.x=x; v.y=y; v.z=z; return v;}
function chain() {return {base:point(),joint:point(),tip:point()};}

// Deux segments de longueur constante, genou ou coude orienté par un pôle local.
export function bend(limb, bx,by,bz, tx,ty,tz, first,second, poleX,poleY,poleZ) {
  const dx=tx-bx, dy=ty-by, dz=tz-bz, distance=Math.max(.001,Math.hypot(dx,dy,dz));
  const x=dx/distance, y=dy/distance, z=dz/distance;
  const d=clamp(distance, Math.abs(first-second)+.01, first+second-.025);
  const along=(first*first-second*second+d*d)/(2*d);
  const height=Math.sqrt(Math.max(0,first*first-along*along));
  const dot=poleX*x+poleY*y+poleZ*z;
  const px=poleX-dot*x, py=poleY-dot*y, pz=poleZ-dot*z;
  const factor=height/Math.max(.001,Math.hypot(px,py,pz));
  place(limb.base,bx,by,bz);
  place(limb.joint,bx+x*along+px*factor,by+y*along+py*factor,bz+z*along+pz*factor);
  place(limb.tip,bx+x*d,by+y*d,bz+z*d);
}

export function createSkeleton() {
  return {arms:[chain(),chain()],legs:[chain(),chain()]};
}
export function buildSkeleton(p, skeleton=createSkeleton()) {
  const sideLoad=Math.sin(p.cycle)*p.speed;
  const tuck=Math.sin(Math.PI*p.roll);
  const sway=-1.5*sideLoad, lean=p.speed*(1.2+.45*Math.cos(2*p.cycle));
  skeleton.cx=sway+Math.sin(p.travel)*lean;
  skeleton.cy=-Math.cos(p.travel)*lean-p.dip*.7;
  const cos=Math.cos(p.hip),sin=Math.sin(p.hip);
  const hipY=2.1;
  let hipZ=25-p.dip*6-.8*p.speed*Math.sin(p.cycle)**2;
  // Le bassin descend sur les deux hanches ensemble lorsque l'appui s'éloigne en virage.
  for (let i=0;i<2 && p.feet;i++) {
    const foot=p.feet[i], hipX=(2*i-1)*5.6;
    const dx=foot.x-(sway+hipX*cos-hipY*sin), dy=foot.y-(hipX*sin+hipY*cos);
    hipZ=Math.min(hipZ,1.8+foot.z+Math.sqrt(Math.max(0,30.94**2-dx*dx-dy*dy)));
  }
  for (let i=0;i<2;i++) {
    const side=i*2-1;
    const hipX=side*5.6;
    const baseX=sway+hipX*cos-hipY*sin,baseY=hipX*sin+hipY*cos;
    const ankle=p.feet?.[i];
    const footX=ankle?.x??side*7, footY=ankle?.y??(side*2.4+2.1);
    const footZ=ankle?.z??0;
    const leg=skeleton.legs[i];
    bend(leg,baseX,baseY,hipZ,
      mix(footX,side*7.3,tuck),mix(footY,2.5+side*5,tuck),1.8+footZ+tuck*9,
      15,16,side*.22+sin*.5,-1,-.06);
    leg.sole=(ankle?.angle??p.hip)+side*.09;

    // La cible de pose décrit le centre de prise. Le poignet se trouve sur le dernier os.
    const sx=side*(12.3+p.breath*.18), sy=-1+side*.3*sideLoad;
    const arm=skeleton.arms[i];
    const gx=side<0?p.lx:p.rx, gy=side<0?p.ly:p.ry;
    const extension=clamp((-gy-6)/15);
    const handZ=31+extension*9+p.dip*3;
    bend(arm,sx,sy,47,gx,gy,handZ,15.7,15.3,side*1.1,.98,-.58);
    arm.wrist??=point();
    place(arm.wrist,mix(arm.joint.x,arm.tip.x,.81),mix(arm.joint.y,arm.tip.y,.81),mix(arm.joint.z,arm.tip.z,.81));
    arm.handAngle=Math.atan2(arm.joint.x-arm.tip.x,arm.tip.y-arm.joint.y);
    arm.handScale=clamp(Math.hypot(arm.tip.x-arm.wrist.x,arm.tip.y-arm.wrist.y)/2.75,.65,1.10);
  }
  return skeleton;
}

function contact() {
  return {world:point(),from:point(),to:point(),local:point(),angle:0,startAngle:0,
    progress:1,air:false,support:false,span:.35};
}
export function createSupports() {
  const feet=[contact(),contact()];
  return {x:0,y:0,init:false,feet,local:feet.map(f=>f.local)};
}
function target(f,p,side,angle,lead,stride) {
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const x=side*8.2, y=-1.8+side*1.2;
  const heading=p.face+p.travel;
  return place(f.to,p.rootX+x*cos-y*sin+Math.cos(heading)*lead*stride,
    p.rootY+x*sin+y*cos+Math.sin(heading)*lead*stride,0);
}
function localSole(f,p,angle) {
  const dx=f.world.x-p.rootX,dy=f.world.y-p.rootY;
  place(f.local,dx*Math.cos(angle)+dy*Math.sin(angle),-dx*Math.sin(angle)+dy*Math.cos(angle),f.world.z);
  f.local.angle=angleDiff(f.angle,angle);
}
export function plantFeet(state,p,dt) {
  const angle=p.face+Math.PI/2, pelvisAngle=angle+p.hip;
  const period=p.running ? .56 : .86;
  const stride=(p.running?46:39)*p.speed, stance=p.running ? .44 : .54;
  const speed=stride/period, heading=p.face+p.travel;
  state.x+=Math.cos(heading)*speed*dt; state.y+=Math.sin(heading)*speed*dt;
  p.rootX=state.x; p.rootY=state.y;
  const feet=state.feet;
  for (let i=0;i<2;i++) {
    const f=feet[i],side=2*i-1;
    const phase=((p.cycle/TAU+.5*i)%1+1)%1;
    target(f,p,side,pelvisAngle,stance*.5,stride);
    const gait=p.speed>.16;
    const advancing=gait && phase>=stance;
    if (!state.init) {
      target(f,p,side,pelvisAngle,gait?stance*.5-Math.min(phase,stance):0,stride);
      place(f.world,f.to.x,f.to.y,0); f.angle=pelvisAngle;
      f.support=!advancing; f.air=advancing; f.progress=0;
      f.span=Math.max(.075,(1-phase)*period);
      place(f.from,f.world.x,f.world.y,0); f.startAngle=f.angle;
    }
    // Un appui est conservé en monde. Même à l'arrêt, un demi-tour se fait en deux reprises.
    const displaced=Math.hypot(f.world.x-f.to.x,f.world.y-f.to.y);
    const needsPivot=!gait && (displaced>3.1 || Math.abs(angleDiff(pelvisAngle,f.angle))>.54);
    if (!f.air && ((advancing && !f.wasAdvancing) || (needsPivot && !feet[1-i].air))) {
      f.air=true; f.support=false; f.startAngle=f.angle; f.progress=0;
      place(f.from,f.world.x,f.world.y,0);
      f.span=gait?Math.max(.075,(1-phase)*period):.19;
    }
    if (f.air) {
      f.progress=clamp(f.progress+dt/f.span);
      const u=f.progress, w=u*u*(3-2*u);
      target(f,p,side,pelvisAngle,stance*.5+(1-u)*f.span/period,stride);
      place(f.world,mix(f.from.x,f.to.x,w),mix(f.from.y,f.to.y,w),
        Math.sin(Math.PI*u)*(gait?2.8+p.speed*2.3:2));
      f.angle=f.startAngle+angleDiff(pelvisAngle,f.startAngle)*w;
      if (u>=1) {f.air=false; f.support=true; f.world.z=0;}
    }
    f.wasAdvancing=advancing;
    localSole(f,p,angle);
  }
  state.init=true; p.feet=state.local;
}

// Projection orthographique du maillage habillé et projection oblique du même maillage au sol.
import {presentationBody,weaponClips} from './gestes-armes.js';
import {accessoryFaces} from './accessoires.js';
import {createDrape,stepDrape,drapeFaces} from './drape.js';
import {costumeFaces} from './costume-volume.js';

const HZ=120, tint=new Map();
export const workshopCamera=Object.freeze({pitch:Math.PI/3,focusHeight:26});
function rgb(hex) {
  if(!tint.has(hex)) {
    const n=parseInt(hex.slice(1),16);
    tint.set(hex,[(n>>16)&255,(n>>8)&255,n&255]);
  }
  return tint.get(hex);
}
function history(id,travel,weapon,capeStyle) {
  let tick=id==='walk'||id==='run'||weaponClips[id]?.moving?-60:0;
  const cloth=capeStyle==='trois-pans'?createDrape({style:capeStyle}):createDrape(),frames=[];
  stepDrape(cloth,presentationBody(id,tick/HZ,travel,weapon),0);
  const save=()=>{if(tick>=0)frames[tick]=cloth.points.map(p=>p.slice());};
  save();
  return n=>{
    while(tick<n) {
      tick++;
      stepDrape(cloth,presentationBody(id,tick/HZ,travel,weapon),1/HZ);
      save();
    }
    return {points:frames[n],style:capeStyle};
  };
}
export function makeVolumeRenderer(parts) {
  const hair=parts.hair, source=hair.bitmap.getContext('2d').getImageData(0,0,hair.bitmap.width,hair.bitmap.height);
  const buffer=document.createElement('canvas'), ink=buffer.getContext('2d');
  const histories=new Map();
  let image,depth;
  function render(ctx,{id='idle',time=0,x=0,y=0,scale=1,face=0,travel=0,cape=true,shadow=true,
    centered=false, inspect=false, measure=false, only=null,weapon='none',capeStyle='carmin',camera='jeu'}={}) {
    const tick=Math.round(Math.max(0,time)*HZ), key=id+'/'+travel+'/'+weapon+'/'+capeStyle;
    if(!histories.has(key)) {
      if(histories.size>=6)histories.delete(histories.keys().next().value);
      histories.set(key,history(id,travel,weapon,capeStyle));
    }
    const cloth=histories.get(key)(tick), body=presentationBody(id,tick/HZ,travel,weapon);
    const co=Math.cos(face),si=Math.sin(face), root=body.root;
    const oblique=camera==='atelier',pitch=oblique?workshopCamera.pitch:0;
    const cosPitch=Math.cos(pitch),sinPitch=Math.sin(pitch),centerY=workshopCamera.focusHeight*sinPitch;
    const orient=p=>{
      const dx=p[0]-root[0],dy=p[1]-root[1],u=dx*co-dy*si,v=dx*si+dy*co;
      return oblique?[u,v*cosPitch-p[2]*sinPitch+centerY,v*sinPitch+p[2]*cosPitch]:[u,v,p[2]];
    };
    const faces=[];
    function collect(a,b,c,color,part,uv) {
      if(!only||only.includes(part))faces.push({a:orient(a),b:orient(b),c:orient(c),color:rgb(color),part,uv});
    }
    costumeFaces(body,collect);
    if(body.prop)accessoryFaces(body,collect);
    if(cape)drapeFaces(cloth,collect);
    const res=Math.min(12,Math.max(2,scale*1.35));
    const projectShadow=oblique?p=>{
      const v=p[1]-centerY,z=p[2]*cosPitch-v*sinPitch;
      const groundY=v*cosPitch+p[2]*sinPitch+z*.63;
      return [p[0]+z*.14,groundY*cosPitch+centerY,0];
    }:p=>[p[0]+p[2]*.14,p[1]+p[2]*.63,0];
    let x0=0,y0=0,x1=0,y1=0;
    function bound(p) {
      x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);
      x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);
    }
    for(const f of faces)for(const p of [f.a,f.b,f.c]) {
      bound(p); if(shadow)bound(projectShadow(p));
    }
    x0=Math.floor(x0)-2;y0=Math.floor(y0)-2;
    const w=Math.ceil((x1-x0+2)*res),h=Math.ceil((y1-y0+2)*res);
    if(buffer.width!==w||buffer.height!==h||!image) {
      buffer.width=w;buffer.height=h;image=ink.createImageData(w,h);depth=new Float32Array(w*h);
    }
    const data=image.data;
    data.fill(0);depth.fill(-Infinity);
    const ids=inspect?new Array(w*h):null;
    function triangle(f,cast=false) {
      const {uv,color}=f;
      const a=cast?projectShadow(f.a):f.a,b=cast?projectShadow(f.b):f.b,c=cast?projectShadow(f.c):f.c;
      const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],cx=c[0]-a[0],cy=c[1]-a[1],cz=c[2]-a[2];
      const nz=bx*cy-by*cx;
      if(Math.abs(nz)<1e-7)return;
      const nx=by*cz-bz*cy,ny=bz*cx-bx*cz, n=Math.hypot(nx,ny,nz)*Math.sign(nz);
      const shade=cast?1:.84+.26*Math.max(-.5,(-.118*nx-.530*ny+.840*nz)/n);
      const red=color[0]*shade,green=color[1]*shade,blue=color[2]*shade;
      const left=Math.max(0,Math.floor((Math.min(a[0],b[0],c[0])-x0)*res));
      const right=Math.min(w-1,Math.ceil((Math.max(a[0],b[0],c[0])-x0)*res));
      const top=Math.max(0,Math.floor((Math.min(a[1],b[1],c[1])-y0)*res));
      const bottom=Math.min(h-1,Math.ceil((Math.max(a[1],b[1],c[1])-y0)*res));
      const dx=x0+(left+.5)/res-a[0],du=cy/(nz*res),dv=-by/(nz*res);
      for(let py=top;py<=bottom;py++) {
        const dy=y0+(py+.5)/res-a[1];
        let u=(dx*cy-dy*cx)/nz,v=(bx*dy-by*dx)/nz;
        for(let px=left;px<=right;px++,u+=du,v+=dv) {
          if(u<-.00001||v<-.00001||u+v>1.00001)continue;
          const pixel=py*w+px,k=pixel*4;
          if(cast) {
            data[k]=54;data[k+1]=44;data[k+2]=55;data[k+3]=52;continue;
          }
          const z=a[2]+u*bz+v*cz;
          if(z<depth[pixel]-.00001)continue;
          depth[pixel]=z;
          if(ids)ids[pixel]=f.part;
          data[k]=red;data[k+1]=green;data[k+2]=blue;data[k+3]=255;
          if(uv) {
            const tx=uv[0][0]+u*(uv[1][0]-uv[0][0])+v*(uv[2][0]-uv[0][0]);
            const ty=uv[0][1]+u*(uv[1][1]-uv[0][1])+v*(uv[2][1]-uv[0][1]);
            const ix=Math.floor((tx-hair.x)*source.width/hair.w),iy=Math.floor((ty-hair.y)*source.height/hair.h);
            if(ix<0||ix>=source.width||iy<0||iy>=source.height)continue;
            const p=(iy*source.width+ix)*4,alpha=source.data[p+3]/255;
            for(let ch=0;ch<3;ch++)data[k+ch]=data[k+ch]*(1-alpha)+source.data[p+ch]*shade*alpha;
          }
        }
      }
    }
    if(shadow) {
      for(const f of faces)triangle(f,true);
      // Occlusion de contact sous l'avant et l'arrière de chaque semelle, d'après leur hauteur.
      for(const leg of body.legs)for(const along of [-4.2,-1,.5]) {
        const boot=leg.bootPoint(0,along,-2.65);
        if(boot[2]>3.0)continue;
        const p=orient(oblique?[boot[0],boot[1],0]:boot);
        const radius=3.7,weight=Math.max(0,1-Math.max(0,boot[2])/3);
        const cx=(p[0]-x0)*res,cy=(p[1]-y0)*res,r=radius*res;
        for(let j=Math.max(0,Math.floor(cy-r));j<Math.min(h,cy+r);j++)for(let i=Math.max(0,Math.floor(cx-r));i<Math.min(w,cx+r);i++) {
          const d=1-((i+.5-cx)**2+(j+.5-cy)**2)/(r*r);
          if(d<=0)continue;
          const k=4*(j*w+i);
          data[k]=48;data[k+1]=38;data[k+2]=48;data[k+3]=Math.max(data[k+3],120*weight*d);
        }
      }
    }
    for(const f of faces)triangle(f);
    ink.putImageData(image,0,0);
    const mx=centered?0:root[0]*co-root[1]*si,my=centered?0:(root[1]*co+root[0]*si)*cosPitch;
    ctx.drawImage(buffer,x+(mx+x0)*scale,y+(my+y0)*scale,w/res*scale,h/res*scale);
    if(measure)return {left:x0,top:y0,right:x0+w/res,bottom:y0+h/res};
    if(inspect) {
      const counts={};for(const part of ids)if(part)counts[part]=(counts[part]||0)+1;
      return {counts,root:[mx,my],yaw:face+body.yaw,hips:body.hipPoint(0,0,0),
        ankles:body.legs.map(l=>l.ankle),hem:cloth.points.slice(-8),shoulders:body.arms.map(a=>a.base)};
    }
  }
  return {render};
}

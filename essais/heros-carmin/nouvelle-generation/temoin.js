// Adaptation de présentation : les triangles, les poses et le drapé viennent du Carmine de l’atelier.
import * as T from '../../../assets/carmine-3d/web/moteur.js';
import {studyBody} from '../../../assets/heros-carmin/etudes-gestes.js';
import {costumeFaces} from '../../../assets/heros-carmin/costume-volume.js';
import {accessoryFaces} from '../../../assets/heros-carmin/accessoires.js';
import {createDrape,stepDrape,drapeFaces} from '../../../assets/heros-carmin/drape.js';
import {capeMaterial} from '../../../assets/heros-carmin/materiaux.js';
import {preparePieces} from '../../../assets/heros-carmin/rendu.js';

export const metre=1.76/58.5628;
const costume={refined:true,style:'fighter'},tints=new Map();
function linearColor(hex){
  if(!tints.has(hex))tints.set(hex,new T.Color(hex));
  return tints.get(hex);
}
export function prise(id) {
  if(id.endsWith('_bow'))return {id:id.replace('_bow',''),weapon:'bow'};
  return {id:id==='cape'?'cape-study':id,weapon:id==='bow'?'bow':id==='roll'?'none':'sword'};
}
export async function temoin(){
  const response=await fetch(new URL('../../../assets/heros-carmin/pieces.svg',import.meta.url));
  if(!response.ok)throw new Error('Le patron du Carmine actuel est indisponible.');
  const pieces=await preparePieces(await response.text(),8);
  const hair=pieces.hair,tile=256,atlas=document.createElement('canvas');
  atlas.width=tile*3;atlas.height=tile;
  const ink=atlas.getContext('2d'),baseColors=['#5d4137','#4f3934'];
  ink.fillStyle='#fff';ink.fillRect(0,0,atlas.width,tile);
  baseColors.forEach((color,i)=>{const x=(i+1)*tile;ink.fillStyle=color;ink.fillRect(x,0,tile,tile);ink.drawImage(hair.bitmap,x+2,2,tile-4,tile-4);});
  const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;
  const geom=new T.BufferGeometry();
  const mat=new T.MeshStandardMaterial({map:tex,vertexColors:true,side:T.DoubleSide,roughness:.86});
  const mesh=new T.Mesh(geom,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
  let capacity=0,n=0,points,colors,normals,uvs;
  function reserve(count){
    capacity=count;
    for(const [name,size] of [['position',3],['normal',3],['color',3],['uv',2]]){
      geom.setAttribute(name,new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage));
    }
    points=geom.attributes.position.array;normals=geom.attributes.normal.array;
    colors=geom.attributes.color.array;uvs=geom.attributes.uv.array;
  }
  reserve(24576);
  const clips=new Map(),main=new T.Vector3(),mainCorde=new T.Vector3();
  function display(id,second){
    const take=prise(id),tick=Math.max(0,Math.round(second*120));
    if(!clips.has(id))clips.set(id,{next:take.id==='walk'?-Math.round(4*.96*120):take.id==='run'?-Math.round(4*.6*120):0,cloth:createDrape(undefined,'six'),frames:[]});
    const cache=clips.get(id);
    for(;cache.next<=tick;cache.next++){
      const i=cache.next,b=studyBody(take.id,i/120,0,take.weapon,costume);
      stepDrape(cache.cloth,b,cache.cloth.points.length?1/120:0);
      if(i>=0)cache.frames[i]={points:cache.cloth.points.map(p=>p.slice())};
    }
    const body=studyBody(take.id,tick/120,0,take.weapon,costume),root=body.root;
    const grip=body.prop?.grip||body.arms[1].wrist;
    main.set(-(grip[0]-root[0])*metre,grip[2]*metre,-(grip[1]-root[1])*metre);
    const encoche=body.prop?.nock||body.arms[1].wrist;
    mainCorde.set(-(encoche[0]-root[0])*metre,encoche[2]*metre,-(encoche[1]-root[1])*metre);
    n=0;
    function face(a,b,c,hex,part,uv){
      const base=uv?baseColors.indexOf(hex)+1:0,rgb=linearColor(base?'#ffffff':hex);
      if(n+3>capacity)throw new Error('Le patron dépasse la capacité de présentation.');
      for(const [i,v] of [a,b,c].entries()){
        const j=n*3,jt=n*2;
        points[j]=-(v[0]-root[0])*metre;points[j+1]=v[2]*metre;points[j+2]=-(v[1]-root[1])*metre;
        colors[j]=rgb.r;colors[j+1]=rgb.g;colors[j+2]=rgb.b;
        uvs[jt]=base?(base*tile+2+(tile-4)*(uv[i][0]-hair.x)/hair.w)/atlas.width:.1;
        uvs[jt+1]=base?1-(2+(tile-4)*(uv[i][1]-hair.y)/hair.h)/tile:.5;
        n++;
      }
      const j=(n-3)*3,ax=points[j+3]-points[j],ay=points[j+4]-points[j+1],az=points[j+5]-points[j+2];
      const bx=points[j+6]-points[j],by=points[j+7]-points[j+1],bz=points[j+8]-points[j+2];
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,len=Math.hypot(x,y,z)||1;
      for(let k=j;k<j+9;k+=3){normals[k]=x/len;normals[k+1]=y/len;normals[k+2]=z/len;}
    }
    costumeFaces(body,face,costume);
    if(body.prop)accessoryFaces(body,face);
    drapeFaces(cache.frames[tick],(a,b,c,col,part)=>face(a,b,c,capeMaterial(col,costume),part),{foldedCollar:true});
    geom.setDrawRange(0,n);
    for(const attr of Object.values(geom.attributes)){attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;}
  }
  return {object:mesh,display,main,mainCorde,pieces,triangles:()=>n/3};
}

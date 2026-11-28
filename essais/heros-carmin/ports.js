// Les six silhouettes sont photographiées au même instant. Les deux rangées réutilisent ces pixels.
import {restPorts} from '../../assets/heros-carmin/gestes-armes.js';

export function mountPortGallery(renderer,gameScale) {
  const gallery=document.getElementById('planches-ports');
  const angle=document.getElementById('angle-ports');
  const studies=[
    ['Épée',['sword-low','sword-diagonal','sword-shoulder'],
      'À taille de jeu, la diagonale laisse lire toute la lame et sa garde devant la manche claire.'],
    ['Arc',['bow-side','bow-diagonal','bow-hip'],
      'Le port en biais devant les cuisses dégage les deux branches et la corde. La main reste visible au milieu de la courbe.'],
  ];
  const frames=[],scaleLabels=[];
  for(const [weapon,ids,note] of studies) {
    const section=document.createElement('section');
    section.className='port-group';
    const heading=document.createElement('h3');
    heading.textContent=weapon;
    const scales=document.createElement('p');
    scales.className='port-scale';
    scaleLabels.push(scales);
    const grid=document.createElement('div');
    grid.className='port-triptych';
    for(const id of ids) {
      const figure=document.createElement('figure'),caption=document.createElement('figcaption');
      const link=document.createElement('a');
      link.href='?animation='+id+'&t=0#lecteur';
      link.textContent=restPorts[id].name;
      caption.append(link);
      const small=document.createElement('canvas'),large=document.createElement('canvas');
      small.setAttribute('aria-label',link.textContent+' à taille de jeu');
      large.setAttribute('aria-label',link.textContent+' en détail');
      figure.append(caption,small,large);
      grid.append(figure);
      frames.push({id,small,large});
    }
    const observation=document.createElement('p');
    observation.className='port-reading';observation.textContent=note;
    section.append(heading,scales,grid,observation);
    gallery.append(section);
  }

  let previous='',scheduled=false,visible=false;
  function paint() {
    scheduled=false;
    if(!visible)return;
    const width=frames[0].small.clientWidth;
    const ratio=Math.min(2,devicePixelRatio||1),base=gameScale();
    const key=[width,ratio,base,angle.value].join('/');
    if(!width||previous===key)return;
    previous=key;
    const quality=Math.max(3,base*ratio*3),face=Number(angle.value)*Math.PI/180;
    const half=Math.ceil(64*quality);
    const snapshots=frames.map(({id})=>{
      const tile=document.createElement('canvas');
      tile.width=tile.height=2*half;
      const rect=renderer.render(tile.getContext('2d'),{id,time:0,x:half,y:half,scale:quality,face,centered:true,measure:true});
      return {tile,rect};
    });
    const left=Math.min(...snapshots.map(s=>s.rect.left)),right=Math.max(...snapshots.map(s=>s.rect.right));
    const top=Math.min(...snapshots.map(s=>s.rect.top)),bottom=Math.max(...snapshots.map(s=>s.rect.bottom));
    const zoom=Math.min(3,(width-8)/((right-left)*base));
    const format=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
    for(const caption of scaleLabels)caption.textContent='Taille de jeu en haut · agrandissement ×'+format.format(zoom)+' en bas';
    frames.forEach(({small,large},index)=>{
      const {tile}=snapshots[index];
      for(const [canvas,scale] of [[small,base],[large,base*zoom]]) {
        const height=Math.ceil((bottom-top)*scale+16);
        canvas.width=Math.round(width*ratio);
        canvas.height=Math.round(height*ratio);
        canvas.style.height=height+'px';
        const ctx=canvas.getContext('2d'),size=tile.width/quality*scale;
        ctx.scale(ratio,ratio);
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(tile,(width-(left+right)*scale-size)/2,(height-(top+bottom)*scale-size)/2,size,size);
      }
    });
  }
  function invalidate() {
    if(!scheduled){scheduled=true;requestAnimationFrame(paint);}
  }
  angle.addEventListener('input',()=>{
    document.getElementById('valeur-angle-ports').textContent=angle.value+'°';
    invalidate();
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)invalidate();},
    {rootMargin:'220px'}).observe(gallery);
  new ResizeObserver(invalidate).observe(gallery);
  window.addEventListener('resize',invalidate);
}

import {solvePose, angleDiff, clamp, mix, TAU} from '../../assets/heros-carmin/pose.js';
import {preparePieces, drawHero} from '../../assets/heros-carmin/rendu.js';
import {clips, backgrounds, motionSample, phaseLabel} from './sequences.js';

const $ = id => document.getElementById(id);
const rad = Math.PI/180;
const icons = {
  pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  play:'<path d="m7 4 12 8-12 8z" fill="currentColor" stroke="none"/>',
  restart:'<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>',
  step:'<path d="m5 5 10 7-10 7zM19 5v14"/>',
  loop:'<path d="M3 9c0-3 2-5 5-5h10l-3-3m3 3-3 3M21 15c0 3-2 5-5 5H6l3 3m-3-3 3-3"/>',
};
function icon(id,key) {
  $(id).innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const settings = {id:'idle', main:'sword', off:'', bg:backgrounds[0], multi:false,
  zoom:4, face:30, travel:0, auto:false, shadow:false, loop:true, playing:!reduced, rate:1};
let clock=0, age=0, autoTurn=0, dirty=true, previousTime=0, lastPaint=0;
let bodyAngle=30*rad, hemAngle=bodyAngle, motionAngle=bodyAngle;
let pose={}, transition=null, transitionAge=0, parts, targets=[], frameWidth=0;
const sprite=document.createElement('canvas'), ink=sprite.getContext('2d');
const basePixelScale=()=>clamp(Math.min(innerWidth/1150,innerHeight/760),.55,1.6);
const duration=()=>clips[settings.id].duration;
function syncPlay() {
  icon('play',settings.playing?'pause':'play');
  const label=settings.playing?'Pause':'Lecture';
  $('play').setAttribute('aria-label',label); $('play').title=label;
}
// La référence officielle est une capture native à l'arc. Présenter les deux costumes au repos.
const prior = new Image();
prior.src = document.getElementById('reference-incluse')?.textContent.trim() || 'reference-v1.png';
function drawReference() {
  if (!$('reference').open || !parts || !prior.naturalWidth) return;
  const dpr=Math.min(2,devicePixelRatio||1);
  const width=$('old').parentElement.clientWidth;
  const scale=Math.min(basePixelScale()*settings.zoom,width/95);
  const height=Math.ceil(72*scale);
  const angle=settings.face*rad;
  for (const id of ['old','new']) {
    const view=$(id); view.width=Math.round(width*dpr); view.height=Math.ceil(height*dpr);
    const c=view.getContext('2d'); c.fillStyle=settings.bg[1]; c.fillRect(0,0,view.width,view.height);
    c.setTransform(scale*dpr,0,0,scale*dpr,view.width/2,view.height/2);
    if(id==='old'){c.rotate(angle); c.drawImage(prior,-48,-48,96,96);}
    else drawHero(c,parts,solvePose(motionSample('idle',0,angle-Math.PI/2,angle-Math.PI/2,{main:'bow'})));
  }
}
$('reference').ontoggle=drawReference; prior.onload=drawReference;
function makeCells() {
  const grid=document.createElement('div'); grid.className='cells'+(settings.multi?' multi':'');
  targets=[];
  for (const [name,color] of (settings.multi?backgrounds:[settings.bg])) {
    const cell=document.createElement('div'); cell.className='cell'; cell.style.backgroundColor=color;
    const canvas=document.createElement('canvas'); cell.append(canvas);
    if (settings.multi) {
      const tag=document.createElement('span'); tag.className='nameplate'; tag.textContent=name; cell.append(tag);
    }
    grid.append(cell); targets.push(canvas.getContext('2d'));
  }
  $('stage').replaceChildren(grid);
  $('stage').setAttribute('aria-label',settings.multi?'Même pose sur neuf fonds unis':'Aventurier sur fond '+settings.bg[0].toLowerCase());
  resize();
}
function resize() {
  const dpr=Math.min(2,devicePixelRatio||1);
  const size=basePixelScale()*settings.zoom;
  // Cadrage fixe autour des deux mains et de la lance étendue.
  frameWidth=Math.ceil(122*size);
  // Borner les tampons sur les grands écrans Retina, surtout pour neuf vues à ×8.
  const pixels=Math.min(settings.multi?896:1792, Math.ceil(frameWidth*dpr));
  sprite.width=sprite.height=pixels;
  for (const c of targets) c.canvas.width=c.canvas.height=pixels;
  const stage=$('stage');
  stage.classList.toggle('comparison',settings.multi);
  stage.style.setProperty('--single-height',Math.ceil(116*size)+'px');
  stage.style.setProperty('--stamp',frameWidth+'px');
  stage.style.setProperty('--cell-min',frameWidth+'px');
  drawReference();
  dirty=true;
}
function selectBG(bg) {
  settings.bg=bg; $('colorName').textContent=bg[0]; $('colorCode').textContent=bg[1].toUpperCase();
  $('custom').value=bg[1];
  for(const b of $('swatches').children) b.setAttribute('aria-pressed',String(b.dataset.color.toLowerCase()===bg[1].toLowerCase()));
  if(settings.multi) setMulti(false); else makeCells();
}
let singleZoom=4, comparisonZoom=null;
function setMulti(flag) {
  if (flag !== settings.multi) {
    if (flag) {
      singleZoom=settings.zoom;
      const space=Math.min($('stage').clientWidth,$('stage').clientHeight)/3-2;
      settings.zoom=comparisonZoom ?? ([8,4,2,1].find(z=>z<=singleZoom && 122*z*basePixelScale()<=space)||1);
    } else {
      comparisonZoom=settings.zoom; settings.zoom=singleZoom;
    }
    $('zoom').value=settings.zoom;
  }
  settings.multi=flag; $('single').setAttribute('aria-pressed',String(!flag)); $('compare').setAttribute('aria-pressed',String(flag));
  makeCells();
}
function setOff() {
  const allowed=settings.id!=='heavy' && (settings.main==='sword'||settings.main==='none');
  $('shield').disabled=!allowed;
  $('shield').checked=allowed&&settings.off==='shield';
  settings.off=settings.main==='dagger'?'dagger':$('shield').checked?'shield':'';
}
function selectClip(id) {
  if (pose.weapon) {transition={...pose}; transitionAge=0;}
  settings.id=id; $('action').value=id; clock=0;
  if(id==='strafe' && settings.travel===0){settings.travel=90; $('travel').value=90; $('travelValue').textContent='90°';}
  const clip=clips[id];
  if(clip.weapon) settings.main=clip.weapon;
  if(clip.off) settings.off=clip.off;
  $('weapon').value=settings.main; setOff(); dirty=true;
}
function draw(dt=0, exact=false) {
  if(!parts) return;
  const facing=(settings.face+autoTurn)*rad;
  if(exact) bodyAngle=hemAngle=motionAngle=facing;
  const follow=(a,b,s)=>a+angleDiff(b,a)*(1-Math.exp(-s*dt));
  bodyAngle=follow(bodyAngle,facing,14); hemAngle=follow(hemAngle,bodyAngle,8);
  motionAngle=follow(motionAngle,facing,10);
  const strafe=settings.travel;
  const frame=motionSample(settings.id,clock,facing-Math.PI/2,motionAngle-Math.PI/2+strafe*rad,
    {main:settings.main,off:settings.off},age);
  frame.bodyFace=(frame.bodyFace??frame.face)+angleDiff(bodyAngle,facing);
  frame.hemSide=(frame.hemSide||0)+Math.sin(bodyAngle-hemAngle)*10;
  solvePose(frame,pose);
  if(transition && !exact) {
    // Laisser la transition se terminer même si la nouvelle prise est en pause.
    transitionAge+=dt; const u=clamp(transitionAge/.16); const w=u*u*(3-2*u);
    for(const k in pose) if(typeof pose[k]==='number'&&k!=='face'&&k!=='cycle'&&k!=='travel') {
      pose[k]=mix(transition[k],pose[k],w);
    }
    if(u===1) transition=null;
  }
  const px=sprite.width;
  ink.setTransform(1,0,0,1,0,0); ink.clearRect(0,0,px,px);
  const scale=px/frameWidth*basePixelScale()*settings.zoom;
  ink.setTransform(scale,0,0,scale,px/2,px/2);
  drawHero(ink,parts,pose,settings.shadow);
  for (const c of targets) {
    c.globalCompositeOperation='copy'; c.drawImage(sprite,0,0);
  }
  $('scrub').value=Math.round(clock/duration()*1000);
  $('time').textContent=clock.toFixed(2).replace('.',',')+' / '+duration().toFixed(2).replace('.',',')+' s';
  $('phase').textContent=phaseLabel(settings.id,clock);
  dirty=false;
}
function seek(t) {
  clock=clamp(t,0,duration()); age=clock; transition=null;
  settings.playing=false; syncPlay(); dirty=true; draw(0,true);
}
function tick(now) {
  const dt=previousTime?Math.min(.07,(now-previousTime)/1000):0; previousTime=now;
  if(settings.playing) {
    const advance=dt*settings.rate; clock+=advance; age+=advance;
    if(settings.auto) autoTurn=(autoTurn+advance*42)%360;
    if(clock>=duration()) {
      if(settings.loop) clock%=duration();
      else {clock=duration(); settings.playing=false; syncPlay();}
    }
    dirty=true;
  }
  const facing=(settings.face+autoTurn)*rad;
  if(dirty||transition||Math.abs(angleDiff(facing,hemAngle))>.0005) {
    draw(lastPaint?Math.min(.09,(now-lastPaint)/1000):dt); lastPaint=now;
  }
  requestAnimationFrame(tick);
}
for (const [id,clip] of Object.entries(clips)) $('action').add(new Option(clip.name,id));
for (const bg of backgrounds) {
  const b=document.createElement('button'); b.title=bg[0]+' · '+bg[1]; b.setAttribute('aria-label',bg[0]);
  b.dataset.color=bg[1]; b.style.setProperty('--swatch',bg[1]); b.onclick=()=>selectBG(bg);
  b.setAttribute('aria-pressed',String(bg===backgrounds[0])); $('swatches').append(b);
}
for(const id of ['restart','step','loop']) icon(id,id);
$('single').onclick=()=>setMulti(false); $('compare').onclick=()=>setMulti(true);
$('custom').oninput=e=>selectBG(backgrounds.find(b=>b[1].toLowerCase()===e.target.value.toLowerCase())||['Libre',e.target.value]);
$('zoom').onchange=e=>{settings.zoom=+e.target.value; resize();};
$('action').onchange=e=>selectClip(e.target.value);
$('weapon').onchange=e=>{
  settings.main=e.target.value;
  if(clips[settings.id].weapon && clips[settings.id].weapon!==settings.main) selectClip('idle');
  setOff(); dirty=true;
};
$('shield').onchange=e=>{settings.off=e.target.checked?'shield':''; setOff(); dirty=true;};
$('face').oninput=e=>{settings.face=+e.target.value; autoTurn=0; $('faceValue').textContent=settings.face+'°'; drawReference(); dirty=true;};
$('travel').oninput=e=>{settings.travel=+e.target.value; $('travelValue').textContent=settings.travel+'°'; dirty=true;};
$('auto').onchange=e=>{
  if(!e.target.checked){settings.face=Math.round((settings.face+autoTurn)%360); $('face').value=settings.face; $('faceValue').textContent=settings.face+'°'; autoTurn=0;}
  settings.auto=e.target.checked; dirty=true;
};
$('shadow').onchange=e=>{settings.shadow=e.target.checked; dirty=true;};
$('play').onclick=()=>{if(!settings.playing&&clock>=duration()){clock=0;age=0;} settings.playing=!settings.playing; syncPlay();};
$('restart').onclick=()=>{clock=age=0;transition=null;autoTurn=0;draw(0,true);dirty=true;};
$('step').onclick=()=>seek(clock>=duration()&&settings.loop?0:clock+1/60);
$('scrub').oninput=e=>seek(+e.target.value*duration()/1000);
$('rate').onchange=e=>{settings.rate=+e.target.value;};
$('loop').onclick=()=>{settings.loop=!settings.loop; $('loop').setAttribute('aria-pressed',String(settings.loop));};
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{previousTime=lastPaint=0;});
syncPlay(); makeCells();
try {
  const embedded=document.getElementById('dessin-inclus');
  let source=embedded?.textContent;
  if(!source) {
    const response=await fetch(new URL('../../assets/heros-carmin/pieces.svg',import.meta.url));
    if(!response.ok) throw new Error('Chargement du dessin impossible.');
    source=await response.text();
  }
  parts=await preparePieces(source);
  draw(0,true); drawReference(); document.body.dataset.ready='true'; requestAnimationFrame(tick);
} catch(error) {
  $('error').hidden=false; $('error').textContent='Le dessin du héros n’a pas pu être chargé. '+error.message;
  throw error;
}

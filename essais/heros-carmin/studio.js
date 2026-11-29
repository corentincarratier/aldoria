import {readTake,previousLabel} from './lectures.js';
import {studyClips,studyBody as sampleBody} from '../../assets/heros-carmin/etudes-gestes.js';
import {durations,rollKeys,takeRollStart,rollPhaseAt,studyDuration} from '../../assets/heros-carmin/locomotion.js';
import {mountPortGallery} from './ports.js';
import {weaponClips,weaponPhaseLabel,restPorts} from '../../assets/heros-carmin/gestes-armes.js';
import {makeVolumeRenderer} from '../../assets/heros-carmin/volume.js';
import {createTake, sampleTake} from './prise.js';
import {clamp} from '../../assets/heros-carmin/pose.js';
import {preparePieces, drawHero} from '../../assets/heros-carmin/rendu.js';
import {clips, backgrounds, phaseLabel} from './sequences.js';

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
const query=new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const settings = {id:'idle', main:'none', off:'', bg:backgrounds[0], multi:false, paired:false,
  refined:query.get('etude')==='1'||!query.has('animation'),style:'fighter',pace:1,charge:1,impact:'',gait:'',
  zoom:4, face:30, travel:0, auto:false, foldedCollar:false, shadow:true, cape:true, loop:true, playing:!reduced, rate:1};
let clock=0, age=0, autoTurn=0, dirty=true, previousTime=0;
let volume, take=createTake(), priorTake=createTake(), parts, targets=[], frameWidth=0, frameHeight=0;
const sprite=document.createElement('canvas'), ink=sprite.getContext('2d');
const basePixelScale=()=>clamp(Math.min(innerWidth/1150,innerHeight/760),.55,1.6);
const activeWeaponClip=()=>weaponClips[settings.id]||restPorts[settings.id];
const current=()=>readTake(settings,settings.refined);
const inVolume=()=>current().volume;
const duration=()=>settings.paired?Math.max(current().duration,readTake(settings,false).duration):current().duration;
let studyTrack=0;
function refreshTrack() {
  const id=settings.id, clip=studyClips[id]||weaponClips[id];
  studyTrack=0;
  if(!settings.refined||(!studyClips[id]&&!clip?.moving))return;
  const options=poseOptions();
  const body=sampleBody(id,clip.duration,settings.travel*rad,settings.main==='dagger'?'daggers':settings.main,options);
  const heading=settings.travel*rad;
  studyTrack=body.root[0]*Math.sin(heading)-body.root[1]*Math.cos(heading);
}
const trackLength=()=>['take','cape-study'].includes(settings.id)?184:studyTrack||(!settings.refined&&activeWeaponClip()?.moving?88.32:0);
function poseOptions() {
  return {refined:true,style:settings.style,pace:['walk','run'].includes(settings.id)?settings.pace:1,charge:settings.charge,
    impact:studyClips[settings.id]?.group==='reaction'?'':settings.impact,impactAt:current().duration*.43,
    gait:studyClips[settings.id]?.group==='spell'?(settings.gait||undefined):undefined,aim:-settings.travel*rad};
}
function fieldSize() {
  const distance=Math.abs(trackLength()),direction=(settings.face+settings.travel)*rad;
  const margin=activeWeaponClip()?.moving?146:distance?92:settings.paired&&['idle','walk','run','roll'].includes(settings.id)?84:122;
  return [margin+(distance+16)*(distance?(settings.auto?1:Math.abs(Math.sin(direction))):0),
    margin+(distance+16)*(distance?(settings.auto?1:Math.abs(Math.cos(direction))):0)];
}
const walkLabels=['Contact','Prise de poids','Passage','Poussée'];
const runLabels=['Réception','Compression','Poussée','Suspension'];
function volumeLabel(id,t) {
  if(studyClips[id])return studyClips[id].phases.filter(([start])=>t>=start).at(-1)?.[1]||studyClips[id].name;
  if(id==='roll'&&settings.refined)return rollPhaseAt(t,{refined:true});
  if(restPorts[id])return 'Repos · proposition';
  if(weaponClips[id])return weaponPhaseLabel(id,t);
  if(id==='walk'||id==='run'){
    const n=Math.min(7,Math.floor(t/current().duration*8));
    return (id==='walk'?walkLabels:runLabels)[n%4]+(n<4?' · gauche':' · droite');
  }
  if(id==='roll') {
    const labels=['Préparation','Impulsion','Enroulement','Appui sur l’épaule','Bascule sur le dos','Sortie sur la hanche','Réception','Redressement'];
    const next=rollKeys.findIndex((key,i)=>i>=2 && t<(rollKeys[i-1]+key)/2);
    return labels[next<0?labels.length-1:next-2];
  }
  if(id==='turn')t+=4.08;
  if(id==='take'||id==='turn'||id==='cape-study') {
    if(id==='cape-study'&&t>=6.16)return t<6.90?'Retombée de la cape':'Repos';
    const landing=takeRollStart+studyDuration('roll',{refined:settings.refined});
    if(id==='take'&&t>=takeRollStart&&t<landing)return volumeLabel('roll',t-takeRollStart);
    if(id==='take'&&settings.refined&&t>=landing)return t<landing+.22?'Premier pas après la réception':'Reprise de la marche';
    const marks=[[.82,'Repos'],[1.13,'Transfert du poids'],[3.05,'Marche'],[3.48,'Accélération'],[4.30,'Course'],[4.54,'Prise d’appui'],[4.96,'Pivot gauche'],[5.78,'Reprise'],[6.16,'Freinage'],[6.55,'Retombée de la cape'],[Infinity,'Repos']];
    return marks.find(([end])=>t<end)[1];
  }
  return phaseLabel(id,t);
}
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
    else {
      c.setTransform(1,0,0,1,0,0);
      volume.render(c,{id:'idle',weapon:'bow',scale:scale*dpr,x:view.width/2,y:view.height/2,
        face:angle,cape:true,shadow:false,centered:true});
    }
  }
}
$('reference').ontoggle=drawReference; prior.onload=drawReference;
function makeCells() {
  const grid=document.createElement('div'); grid.className='cells'+(settings.multi?' multi':settings.paired?' paired':'');
  targets=[];
  const cells=settings.paired?[[previousLabel(settings.id),settings.bg[1]],['Étude actuelle',settings.bg[1]]]:settings.multi?backgrounds:[settings.bg];
  for (const [name,color] of cells) {
    const cell=document.createElement('div'); cell.className='cell'; cell.style.backgroundColor=color;
    const canvas=document.createElement('canvas'); cell.append(canvas);
    if (settings.multi||settings.paired) {
      const tag=document.createElement('span'); tag.className='nameplate'; tag.textContent=name; cell.append(tag);
    }
    grid.append(cell); targets.push(canvas.getContext('2d'));
  }
  $('stage').replaceChildren(grid);
  $('stage').setAttribute('aria-label',settings.paired?'Comparaison des versions à horloge commune':settings.multi?'Même pose sur neuf fonds unis':'Aventurier sur fond '+settings.bg[0].toLowerCase());
  resize();
}
function resize() {
  const dpr=Math.min(2,devicePixelRatio||1);
  const size=basePixelScale()*settings.zoom;
  // Cadrage fixe autour des deux mains et de la lance étendue.
  const [width,height]=fieldSize();
  frameWidth=Math.ceil(width*size);frameHeight=Math.ceil(height*size);
  const density=Math.min(dpr,(settings.multi?896:1792)/Math.max(frameWidth,frameHeight));
  sprite.width=Math.ceil(frameWidth*density);sprite.height=Math.ceil(frameHeight*density);
  for (const c of targets) {c.canvas.width=sprite.width;c.canvas.height=sprite.height;}
  const stage=$('stage');
  stage.classList.toggle('comparison',settings.multi);stage.classList.toggle('duo',settings.paired);
  stage.style.setProperty('--single-height',Math.ceil(frameHeight-6*size)+'px');
  stage.style.setProperty('--stamp',frameWidth+'px');
  stage.style.setProperty('--stamp-h',frameHeight+'px');
  stage.style.setProperty('--cell-min',frameWidth+'px');
  stage.style.setProperty('--cell-h',frameHeight+'px');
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
  settings.paired=false;$('versions').setAttribute('aria-pressed','false');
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
  const allowed=!studyClips[settings.id]&&!restPorts[settings.id] && !['roll','take','cape-study','heavy','sword-walk'].includes(settings.id) && (settings.main==='sword'||settings.main==='none');
  $('shield').disabled=!allowed;
  $('shield').checked=allowed&&settings.off==='shield';
  settings.off=$('shield').checked?'shield':'';
}
function selectClip(id) {
  if (!settings.playing) take=createTake();
  settings.id=id;
  if(studyClips[id]||['daggers','daggers-walk','staff-walk'].includes(id))settings.refined=true;
  $('action').value=id; clock=age=0; previousTime=performance.now();
  if(id==='strafe' && settings.travel===0){settings.travel=90; $('travel').value=90; $('travelValue').textContent='90°';}
  if(id==='take'||id==='roll'){settings.main='none';settings.off='';}
  if(id==='cape-study'){settings.main='sword';settings.off='';}
  if(activeWeaponClip())settings.off='';
  const clip=activeWeaponClip()||studyClips[id]||clips[id]||{};
  if(clip.weapon) settings.main=clip.weapon==='daggers'?'dagger':clip.weapon;
  if(studyClips[id]){settings.main='none';settings.off='';}
  if(clip.off) settings.off=clip.off;
  $('weapon').value=settings.main; setOff();
  refreshTrack();
  if(trackLength()) {
    const [w,h]=fieldSize(),size=basePixelScale(), panes=settings.multi?3:1;
    settings.zoom=[8,4,2,1].find(z=>z<=settings.zoom && z*w*size*panes<=$('stage').clientWidth &&
      z*h*size*panes<=Math.min(innerHeight*.58,570))||1;
    $('zoom').value=settings.zoom;
  }
  syncStudy();
  if(settings.paired)makeCells();
  resize(); dirty=true;
}
function drawGround(x,y,heading,scale) {
  ink.save();ink.translate(x,y);ink.rotate(heading);ink.scale(scale,scale);
  ink.strokeStyle='rgba(124,114,111,.65)';ink.lineWidth=.55;
  ink.beginPath();
  for(let step=0;step<=4;step++)for(const side of [-1,1]) {
    const lateral=side*12.8,forward=-step*22.08;
    ink.moveTo(lateral-1.7,forward);ink.lineTo(lateral+1.7,forward);
    ink.moveTo(lateral,forward-1.7);ink.lineTo(lateral,forward+1.7);
  }
  ink.stroke();ink.restore();
}
function syncStudy() {
  const id=settings.id, physical=inVolume();
  $('refined').checked=settings.refined;
  $('adjustments').hidden=!settings.refined||!physical;
  $('pace-control').hidden=!['walk','run'].includes(id);
  $('gait-control').hidden=studyClips[id]?.group!=='spell';
  $('charge-control').hidden=!['bow','strafe'].includes(id);
  $('impact-control').hidden=studyClips[id]?.group==='reaction';
  $('ground-control').hidden=!activeWeaponClip()?.moving;
  $('col-control').hidden=!physical;
  $('col').disabled=!settings.cape;
  $('attaches-control').hidden=!physical||!settings.cape||!settings.foldedCollar;
}
function drawView(refined,previous=false) {
  const view=readTake(settings,refined), id=view.id;
  const facing=(settings.face+autoTurn)*rad-Math.PI/2,px=sprite.width;
  ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,px,sprite.height);
  const scale=px/frameWidth*basePixelScale()*settings.zoom;
  let t=Math.min(clock,view.duration);
  if(view.volume) {
    const angle=facing+Math.PI/2,travel=settings.travel*rad,heading=angle+travel;
    const center=trackLength()?trackLength()/2:id==='roll'?22:id==='turn'?5:0;
    const x=px/2-center*Math.sin(heading)*scale,y=sprite.height/2+center*Math.cos(heading)*scale;
    if(activeWeaponClip()?.moving&&$('ground').checked)drawGround(x,y,heading,scale);
    volume.render(ink,{id,time:t,scale,face:angle,travel,cape:settings.cape,shadow:settings.shadow,
      weapon:refined&&view.weapon==='dagger'?'daggers':view.weapon,x,y,centered:id==='walk'||id==='run',
      foldedCollar:settings.foldedCollar&&!previous,collarSupport:settings.collarSupport,...(refined?poseOptions():{})});
  } else {
    ink.setTransform(scale,0,0,scale,px/2,sprite.height/2);
    const gear={main:view.weapon==='daggers'?'dagger':view.weapon,off:view.weapon==='dagger'?'dagger':settings.off};
    const elapsed=previous?t:(view.id===settings.id?age:t);
    const pose=sampleTake(previous?priorTake:take,id,elapsed,facing,facing+settings.travel*rad,gear);
    drawHero(ink,parts,pose,settings.shadow,settings.cape);
  }
}
function copyView(c) {
  c.globalCompositeOperation='copy';c.drawImage(sprite,0,0);
}
function draw(exact=false) {
  if(!parts)return;
  if(exact){take=createTake();priorTake=createTake();}
  if(settings.paired){drawView(false,true);copyView(targets[0]);}
  drawView(settings.refined);
  for(const c of settings.paired?targets.slice(1):targets)copyView(c);
  $('scrub').value=Math.round(clock/duration()*1000);
  $('time').textContent=clock.toFixed(2).replace('.',',')+' / '+duration().toFixed(2).replace('.',',')+' s';
  $('phase').textContent=inVolume()?volumeLabel(settings.id,clock):phaseLabel(current().id,clock);
  dirty=false;
}
function seek(t) {
  clock=clamp(t,0,duration()); age=clock;
  settings.playing=false; syncPlay(); dirty=true; draw(true);
}
function tick(now) {
  // Le curseur suit le temps réel, même si le rendu d’une image prend plus longtemps.
  const dt=previousTime && !document.hidden ? Math.max(0,(now-previousTime)/1000) : 0;
  previousTime=now;
  if(settings.playing) {
    const advance=dt*settings.rate; clock+=advance; age+=advance;
    if(settings.auto) autoTurn=(autoTurn+advance*42)%360;
    if(clock>=duration()) {
      if(settings.loop) clock%=duration();
      else {age-=clock-duration(); clock=duration(); settings.playing=false; syncPlay();}
    }
    dirty=true;
  }
  if(dirty) draw();
  requestAnimationFrame(tick);
}
for(const [label,entries] of [
  ['Étude du corps',['idle','walk','run','turn','roll','take']],
  ['Propositions au repos',Object.keys(restPorts)],
  ['Épée et arc en volume',['cape-study','sword-walk','strafe','sword','heavy','bow']],
  ['Dagues et bâton',['daggers','daggers-walk','staff','staff-walk']],
  ['Gestes de magie',Object.keys(studyClips).filter(id=>studyClips[id].group==='spell')],
  ['Impacts et contrôles',Object.keys(studyClips).filter(id=>studyClips[id].group==='reaction')],
  ['Autres gestes',Object.keys(clips).filter(id=>!Object.hasOwn(durations,id)&&!Object.hasOwn(weaponClips,id))],
]) {
  const group=document.createElement('optgroup');group.label=label;
  for(const id of entries)group.append(new Option(studyClips[id]?.name||restPorts[id]?.name||weaponClips[id]?.name||clips[id]?.name||(id==='cape-study'?'Prise continue · épée et cape':'Prise continue · mains nues'),id));
  $('action').append(group);
}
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
  const action=activeWeaponClip()||clips[settings.id];
  if(studyClips[settings.id]||['take','roll','cape-study'].includes(settings.id)||(action?.weapon&&(action.weapon==='daggers'?'dagger':action.weapon)!==settings.main))selectClip('idle');
  setOff(); syncStudy(); dirty=true;
};
$('shield').onchange=e=>{settings.off=e.target.checked?'shield':''; setOff(); syncStudy(); dirty=true;};
$('face').oninput=e=>{settings.face=+e.target.value; autoTurn=0; if(!settings.playing){age=clock;take=createTake();} $('faceValue').textContent=settings.face+'°'; drawReference(); if(trackLength())resize(); dirty=true;};
$('travel').oninput=e=>{settings.travel=+e.target.value; refreshTrack(); if(!settings.playing){age=clock;take=createTake();} $('travelValue').textContent=settings.travel+'°'; if(trackLength())resize(); dirty=true;};
$('auto').onchange=e=>{
  if(!e.target.checked){settings.face=Math.round((settings.face+autoTurn)%360); $('face').value=settings.face; $('faceValue').textContent=settings.face+'°'; autoTurn=0;}
  settings.auto=e.target.checked; if(trackLength())resize(); dirty=true;
};
$('ground').onchange=()=>{dirty=true;};
$('cape').onchange=e=>{settings.cape=e.target.checked;syncStudy();dirty=true;};
for(const button of document.querySelectorAll('[data-clip]'))button.onclick=()=>{
  settings.main='none';settings.off='';settings.auto=false;autoTurn=0;$('auto').checked=false;
  settings.cape=$('cape').checked=true;settings.shadow=$('shadow').checked=true;
  if(settings.multi)setMulti(false);
  selectClip(button.dataset.clip);seek(+button.dataset.time);
};
$('shadow').onchange=e=>{settings.shadow=e.target.checked; dirty=true;};
$('play').onclick=()=>{if(!settings.playing&&clock>=duration()){clock=0;age=0;} settings.playing=!settings.playing; previousTime=performance.now(); syncPlay();};
$('restart').onclick=()=>{clock=age=0;autoTurn=0;previousTime=performance.now();draw(true);dirty=true;};
$('step').onclick=()=>seek(clock>=duration()&&settings.loop?0:clock+1/60);
$('scrub').oninput=e=>seek(+e.target.value*duration()/1000);
$('rate').onchange=e=>{settings.rate=+e.target.value;};
$('loop').onclick=()=>{settings.loop=!settings.loop; $('loop').setAttribute('aria-pressed',String(settings.loop));};
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{previousTime=document.hidden?0:performance.now();});
function setPaired(flag) {
  if(settings.multi)setMulti(false);
  settings.paired=flag;
  if(flag)settings.refined=true;
  $('versions').setAttribute('aria-pressed',String(flag));
  $('single').setAttribute('aria-pressed',String(!flag));
  syncStudy();refreshTrack();makeCells();
}
$('versions').onclick=()=>setPaired(!settings.paired);
$('refined').onchange=e=>{
  settings.refined=e.target.checked;
  if(!settings.refined&&settings.paired)setPaired(false);
  refreshTrack();syncStudy();clock=Math.min(clock,duration());age=clock;resize();
};
for(const key of ['style','pace','impact','gait']) {
  const input=$(key);
  if(query.has(key)&&Array.from(input.options).some(o=>o.value===query.get(key)))input.value=query.get(key);
  const read=()=>{settings[key]=key==='pace'?Number(input.value):input.value;};
  read();
  input.onchange=()=>{read();refreshTrack();clock=Math.min(clock,duration());age=clock;resize();};
}
function setCharge(value) {
  settings.charge=clamp(value,0,100)/100;$('charge').value=Math.round(settings.charge*100);
  $('charge-value').textContent=$('charge').value+' %';dirty=true;
}
if(query.has('charge')&&Number.isFinite(+query.get('charge')))setCharge(+query.get('charge'));
$('charge').oninput=e=>setCharge(+e.target.value);
if(query.has('face') && Number.isFinite(Number(query.get('face')))) {
  settings.face=clamp(Math.round(Number(query.get('face'))),0,360);
  $('face').value=settings.face;
  $('faceValue').textContent=settings.face+'°';
}
$('col').onchange=e=>{settings.foldedCollar=e.target.checked;syncStudy();dirty=true;};
settings.collarSupport=$('attaches').value=query.get('attaches')==='10'?'previous':'six';
$('attaches').onchange=e=>{settings.collarSupport=e.target.value;dirty=true;};
settings.foldedCollar=$('col').checked=(query.has('col')?query.get('col')==='plie':settings.refined);
const requested=query.get('animation');
if(Object.hasOwn(studyClips,requested)||Object.hasOwn(durations,requested)||Object.hasOwn(restPorts,requested)||Object.hasOwn(weaponClips,requested)||Object.hasOwn(clips,requested)) selectClip(requested);
// Les liens d’étude préparent les mêmes commandes que le lecteur manuel.
if(['idle','walk','run','turn'].includes(requested) && ['sword','bow','dagger','staff'].includes(query.get('weapon'))) {
  settings.main=query.get('weapon');$('weapon').value=settings.main;setOff();
}
if(query.has('travel')&&Number.isFinite(+query.get('travel'))){
  settings.travel=clamp(+query.get('travel'),-180,180);$('travel').value=settings.travel;$('travelValue').textContent=settings.travel+'°';
}
if(query.get('duo')==='1')setPaired(true);
for(const key of ['zoom','rate']) {
  const value=Number(query.get(key));
  const option=Array.from($(key).options).find(o=>Number(o.value)===value);
  if(option){settings[key]=value;$(key).value=option.value;}
}
syncPlay();refreshTrack();syncStudy();makeCells();
try {
  const embedded=document.getElementById('dessin-inclus');
  let source=embedded?.textContent;
  if(!source) {
    const response=await fetch(new URL('../../assets/heros-carmin/pieces.svg',import.meta.url));
    if(!response.ok) throw new Error('Chargement du dessin impossible.');
    source=await response.text();
  }
  parts=await preparePieces(source);
  volume=makeVolumeRenderer(parts);window.carminStudy=volume;
  mountPortGallery(makeVolumeRenderer(parts),basePixelScale);
  if(query.has('t')&&Number.isFinite(Number(query.get('t'))))seek(Number(query.get('t')));
  else draw(true);
  drawReference(); document.body.dataset.ready='true';
  previousTime=performance.now();requestAnimationFrame(tick);
} catch(error) {
  $('error').hidden=false; $('error').textContent='Le dessin du héros n’a pas pu être chargé. '+error.message;
  throw error;
}

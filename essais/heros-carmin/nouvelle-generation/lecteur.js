import * as T from '../../../assets/carmine-3d/web/moteur.js';
import {temoin,metre} from './temoin.js';
import {souffle,poidsVent} from '../../../assets/carmine-anime/vent.js';

const by=id=>document.getElementById(id),canvas=by('vue'),rad=Math.PI/180;
const takes={idle:2.65,walk:.96,run:.60,turn:2.48,roll:.58,sword:1.60,bow:1.26,cape:8,
  idle_bow:2.65,walk_bow:.96,run_bow:.60};
const porteArc=id=>id.endsWith('_bow');
const utiliseArc=id=>id==='bow'||porteArc(id);
const presets={dessus:[0,90,.90,2.24],face:[0,4,.89,2.10],dos:[180,4,.89,2.10],
  profil:[90,4,.89,2.10],trois:[28,12,.88,2.12],drape:[153,16,1.15,1.55],port:[68,36,.98,2.02],visage:[12,2,1.67,.57],habit:[-22,8,1.19,.89],mains:[-128,10,.91,.32],corde:[-52,15,1.40,.34]};
const query=new URLSearchParams(location.search),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const state={id:'idle',mode:'anime',paire:'origine-anime',view:'trois',clock:0,playing:!reduced,speed:1,
  orbit:false,game:false,yaw:28,pitch:12,focus:.88,height:2.12,vent:'variable',tempsAir:0};
const press=(element,yes)=>element.setAttribute('aria-pressed',String(yes));
const fr=s=>s.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const names={anime:'Carmine animé',nouveau:'Prototype détaillé',actuel:'Carmine d’origine'};
const pairs={'origine-anime':['actuel','anime'],'detail-anime':['nouveau','anime'],'origine-detail':['actuel','nouveau']};
const activeModes=()=>state.mode==='duo'?pairs[state.paire]:[state.mode];
const ticks=value=>(value%360+540)%360-180;
const models=new Map(),loading=new Map(),handFocus=new T.Vector3();
const epauleG=new T.Vector3(),epauleD=new T.Vector3();
let transitionAir;
function ventMonde(t){
  const vent=souffle(t,state.vent);
  if(!transitionAir)return vent;
  const u=Math.max(0,Math.min(1,(t-transitionAir.temps)/.65));
  const mix=u*u*(3-2*u);
  return vent.map((v,i)=>transitionAir.vent[i]+(v-transitionAir.vent[i])*mix);
}
function setWind(mode){
  if(!['calme','variable','ouest','est'].includes(mode))return;
  transitionAir=state.playing?{temps:state.tempsAir,vent:ventMonde(state.tempsAir)}:null;
  state.vent=mode;dirty=true;controls();
}
let renderer,scene,camera,plane,lights;
let dirty=true,previousTime,previousSize='',displayedRef='',width=0,height=0,booted=false;
function setView(key){
  if(!presets[key])return;
  [state.yaw,state.pitch,state.focus,state.height]=presets[key];
  state.view=key;state.game=false;state.orbit=false;
  if(key==='mains'){state.playing=false;if(utiliseArc(state.id)){state.yaw=-33;state.pitch=11;}}
  if(key==='corde'){state.id='bow';state.clock=.76;state.playing=false;}
  if(['visage','habit'].includes(key)){state.id='idle';state.clock=0;}
  if(key==='drape'){state.id='cape';state.clock=0;}
  if(key==='port'&&!activeModes().includes('nouveau')){state.id='idle_bow';state.clock=0;}
  dirty=true;controls();
}
function setClip(id){
  if(!takes[id])return;
  if(porteArc(id)&&activeModes().includes('nouveau'))return;
  state.id=id;state.clock=0;displayedRef='';dirty=true;controls();
}
function setMode(mode){
  if(!Object.hasOwn(names,mode)&&mode!=='duo')return;
  state.mode=mode;
  if(porteArc(state.id)&&activeModes().includes('nouveau')){
    state.id=state.id.replace('_bow','');state.clock=0;
  }
  dirty=true;controls();
  if(booted)loadSelection();
}
function gameScale(){
  setView('dessus');state.game=true;dirty=true;controls();
}
function controls(){
  for(const b of document.querySelectorAll('[data-view]'))press(b,state.view===b.dataset.view);
  for(const b of document.querySelectorAll('[data-mode]'))press(b,state.mode===b.dataset.mode);
  by('lecture').textContent=state.playing?'Pause':'Lecture';by('prise').value=state.id;
  press(by('jeu'),state.game);press(by('cadre'),!state.game);press(by('tour'),state.orbit);
  by('azimut').value=ticks(state.yaw);by('angle').textContent=Math.round(ticks(state.yaw))+'°';
  by('noms').classList.toggle('duo',state.mode==='duo');
  const modes=activeModes();
  for(const option of by('prise').options){
    if(porteArc(option.value))option.disabled=modes.includes('nouveau')||
      (modes.includes('anime')&&models.has('anime')&&!models.get('anime').clips.has(option.value));
  }
  by('choix-paire').hidden=state.mode!=='duo';by('paire').value=state.paire;
  document.querySelector('[data-view=port]').disabled=modes.includes('nouveau');
  by('reglage-vent').hidden=!modes.includes('anime');by('vent').value=state.vent;
  by('noms').children[0].textContent=names[modes[0]];
  by('noms').children[1].textContent=names[modes[1]]||'';
}
function setupRenderer(){
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setClearColor('#637c94',1);renderer.autoClear=false;
  scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.03,30);
  const env=new T.RoomEnvironment(),generator=new T.PMREMGenerator(renderer);
  scene.environment=generator.fromScene(env,.04).texture;scene.environmentIntensity=.45;
  env.dispose();generator.dispose();
  const sun=new T.DirectionalLight('#fff1df',2.25);sun.position.set(-2.7,5.7,3.8);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.008;
  Object.assign(sun.shadow.camera,{left:-1.65,right:1.65,top:1.85,bottom:-1.55,far:14});
  lights=new T.Group();lights.add(sun,new T.HemisphereLight('#f6faff','#92785e',1.25));
  const fill=new T.DirectionalLight('#cedfed',.85);fill.position.set(2.5,1.8,-3.2);lights.add(fill);scene.add(lights);
  plane=new T.Mesh(new T.PlaneGeometry(25,25),new T.ShadowMaterial({opacity:.24}));
  plane.rotation.x=-Math.PI/2;plane.position.y=-.008;plane.receiveShadow=true;scene.add(plane);
}
function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),s=w+','+h;
  if(s!==previousSize){previousSize=s;width=w;height=h;renderer.setSize(w,h,false);dirty=true;}
}
function lens(w,h){
  const horizontal=w/h;
  const fullBody=state.height>=2;
  let viewHeight=state.height,viewWidth=state.height*.69;
  if(fullBody&&state.id==='sword'){viewHeight=2.78;viewWidth=2.75;}
  if(fullBody&&utiliseArc(state.id)){viewHeight=2.36;viewWidth=1.90;}
  const span=state.game?h*metre:Math.max(viewHeight,viewWidth/horizontal);
  camera.left=-span*horizontal/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-camera.top;
  const a=state.yaw*rad,b=state.pitch*rad,target=new T.Vector3(0,state.focus,0);
  if(state.view==='mains'||state.view==='corde')target.copy(handFocus);
  if(state.pitch===90){
    camera.position.copy(target).y+=6;camera.up.set(Math.sin(a),0,Math.cos(a));
  }else{
    camera.position.set(Math.sin(a)*Math.cos(b)*6,Math.sin(b)*6,Math.cos(a)*Math.cos(b)*6).add(target);
    camera.up.set(0,1,0);
  }
  camera.lookAt(target);camera.updateProjectionMatrix();
}
function posePrototype(actor,sec,tempsAir){
  if(actor.applied!==state.id){
    actor.action?.stop();
    actor.action=actor.mixer.clipAction(actor.clips.get(state.id));
    actor.action.reset().setLoop(T.LoopOnce,1);actor.action.clampWhenFinished=true;actor.action.play();
    for(const {part,tag} of actor.weapons){
      if(tag==='sword')part.visible=state.id!=='roll'&&!utiliseArc(state.id);
      if(tag==='bow')part.visible=utiliseArc(state.id);
      if(tag==='arrow')part.visible=state.id==='bow';
    }
    actor.applied=state.id;
  }
  actor.action.paused=true;
  actor.action.time=sec/takes[state.id]*actor.action.getClip().duration;
  actor.mixer.update(0);
  actor.object.position.set(0,0,0);actor.object.updateMatrixWorld(true);
  const p=actor.root.getWorldPosition(actor.origin);
  actor.object.position.set(-p.x,0,-p.z);
  if(actor.pans.length){
    actor.epauleG.getWorldPosition(epauleG);actor.epauleD.getWorldPosition(epauleD);
    epauleG.sub(epauleD);epauleG.y=0;epauleG.normalize();
    const valeurs=poidsVent(tempsAir,ventMonde(tempsAir),epauleG.x,epauleG.z,state.id.replace('_bow',''));
    for(const {mesh,indices} of actor.pans){
      indices.forEach((index,k)=>{mesh.morphTargetInfluences[index]=valeurs[k];});
    }
  }
}
function draw(sec=state.clock,tempsAir=sec){
  resize();
  const modes=activeModes();
  if(modes.some(mode=>!models.has(mode)))return;
  for(const mode of modes){
    const actor=models.get(mode);
    if(mode==='actuel'){
      const key=state.id+':'+Math.round(sec*120);
      if(key!==displayedRef){actor.display(state.id,sec);displayedRef=key;}
    }else posePrototype(actor,sec,tempsAir);
  }
  if(state.view==='mains'||state.view==='corde'){
    const focus=models.get(modes[modes.length-1]);
    const grip=state.view==='corde'?focus.mainCorde:utiliseArc(state.id)&&focus.mainArc?focus.mainArc:focus.main;
    if(grip.isBone)grip.getWorldPosition(handFocus);else handFocus.copy(grip);
  }
  const half=Math.floor(width/2);
  renderer.setScissorTest(true);
  for(const [i,m] of modes.entries()){
    const x=i?half:0,w=modes.length===2?(i?width-half:half):width;
    for(const [key,actor] of models)actor.object.visible=key===m;
    lens(w,height);renderer.setViewport(x,0,w,height);renderer.setScissor(x,0,w,height);
    renderer.clear();renderer.render(scene,camera);
  }
  renderer.setScissorTest(false);
  by('temps').value=Math.round(1000*sec/takes[state.id]);by('horloge').textContent=fr(sec)+' s';
  dirty=false;
}
function tick(now){
  const dt=previousTime===undefined?0:Math.min(.15,(now-previousTime)/1000);previousTime=now;
  if(state.playing){const elapsed=dt*state.speed;state.clock=(state.clock+elapsed)%takes[state.id];state.tempsAir+=elapsed;dirty=true;}
  if(state.orbit){state.yaw=ticks(state.yaw+dt*32);dirty=true;controls();}
  if(dirty)draw(state.clock,state.tempsAir);requestAnimationFrame(tick);
}
function manualAngle(angle){
  state.yaw=ticks(angle);state.orbit=false;
  if(state.pitch!==90&&!['visage','habit','mains','corde'].includes(state.view))state.view='';controls();dirty=true;
}
function events(){
  for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
  by('paire').onchange=e=>{state.paire=e.target.value;setMode('duo');};
  by('vent').onchange=e=>setWind(e.target.value);
  by('azimut').oninput=e=>manualAngle(+e.target.value);
  by('tour').onclick=()=>{state.orbit=!state.orbit;controls();};
  by('cadre').onclick=()=>{if(state.game)setView(state.view||'trois');};
  by('jeu').onclick=gameScale;by('prise').onchange=e=>setClip(e.target.value);
  by('vitesse').onchange=e=>{state.speed=+e.target.value;};
  by('lecture').onclick=()=>{state.playing=!state.playing;controls();};
  by('temps').oninput=e=>{state.playing=false;state.clock=+e.target.value/1000*takes[state.id];state.tempsAir=state.clock;transitionAir=null;dirty=true;controls();};
  let drag;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
    if(dx||dy){state.pitch=Math.min(90,Math.max(-5,state.pitch+dy*.4));manualAngle(state.yaw-dx*.55);}};
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();manualAngle(state.yaw+(e.key==='ArrowLeft'?-5:5));}};
  new ResizeObserver(()=>{dirty=true;}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{previousTime=undefined;});
}
async function loadRig(mode){
  const path=mode==='anime'?'../../../assets/carmine-anime/Carmine-anime.glb':'../../../assets/carmine-3d/Carmine.glb';
  const file=await new T.GLTFLoader().loadAsync(new URL(path,import.meta.url).href);
  const object=file.scene,root=object.getObjectByName('Root'),main=object.getObjectByName('Sword');
  if(!root||!main)throw new Error('Squelette incomplet.');
  const clips=new Map(file.animations.map(a=>[a.name,a]));
  for(const id of Object.keys(takes)){
    if(!porteArc(id)&&!clips.has(id))throw new Error('Prise absente : '+id);
  }
  const weapons=[],pans=[];
  object.traverse(part=>{
    if(part.isMesh){part.frustumCulled=false;part.castShadow=true;part.receiveShadow=true;}
    const tag=part.userData.carmine_accessory||({Carmine_Sword:'sword',Carmine_Bow:'bow',Carmine_Arrow:'arrow'})[part.name];
    if(tag)weapons.push({part,tag});
    if(part.morphTargetDictionary){
      const indices=['VentGauche','VentDroite','PliA','PliB'].map(nom=>part.morphTargetDictionary[nom]);
      if(indices.every(Number.isInteger))pans.push({mesh:part,indices});
    }
  });
  return {object,root,main,mainArc:object.getObjectByName('Bow'),mainCorde:object.getObjectByName('Index3R'),clips,weapons,pans,epauleG:object.getObjectByName('UpperArmL'),
    epauleD:object.getObjectByName('UpperArmR'),mixer:new T.AnimationMixer(object),origin:new T.Vector3()};
}
function loadModel(mode){
  if(models.has(mode))return models.get(mode);
  if(!loading.has(mode)){
    const task=mode==='actuel'?temoin():loadRig(mode);
    loading.set(mode,task.then(actor=>{
      actor.object.visible=false;scene.add(actor.object);models.set(mode,actor);
      return actor;
    }).finally(()=>loading.delete(mode)));
  }
  return loading.get(mode);
}
function showFailure(error){
  console.error(error);
  const label=by('chargement');label.hidden=false;
  label.replaceChildren(document.createTextNode('Le modèle n’a pas pu être affiché. '));
  const link=document.createElement('a');link.href='carmine-anime.webp';link.textContent='Voir la planche de comparaison';label.append(link);
}
async function loadSelection(all=false){
  const chosen=activeModes();
  if(chosen.some(mode=>!models.has(mode))){
    by('chargement').hidden=false;by('chargement').textContent='Chargement du modèle…';
  }
  try{await Promise.all((all?Object.keys(names):chosen).map(loadModel));}
  catch(error){if(chosen.join()===activeModes().join())showFailure(error);return false;}
  if(activeModes().every(key=>models.has(key))){
    if(porteArc(state.id)&&activeModes().includes('anime')&&!models.get('anime').clips.has(state.id)){
      state.id=state.id.replace('_bow','');
    }
    controls();
    by('chargement').hidden=true;dirty=true;draw(state.clock,state.tempsAir);document.body.dataset.ready='true';
  }
  return true;
}
async function boot(){
  setupRenderer();
  if(!query.has('vue')&&(!query.has('mode')||query.get('mode')==='anime')&&!query.has('comparaison')){
    setView('dessus');setClip('cape');
  }
  if(presets[query.get('vue')])setView(query.get('vue'));
  if(takes[query.get('prise')])setClip(query.get('prise'));
  if(Object.hasOwn(names,query.get('mode')))setMode(query.get('mode'));
  const cmp=query.get('comparaison');
  if(cmp==='1'||Object.hasOwn(pairs,cmp)){state.paire=cmp==='1'?'origine-detail':cmp;setMode('duo');}
  if(query.get('echelle')==='jeu')gameScale();
  if(query.has('vent')){setWind(query.get('vent'));transitionAir=null;}
  const testing=query.has('verification');
  events();controls();booted=true;
  const loaded=await loadSelection(testing);
  requestAnimationFrame(tick);
  if(!loaded)return;
  if(testing){
    const detailed=models.get('nouveau'),reference=models.get('actuel');
    window.controleCarmine={state,draw,setClip,setView,setMode,setWind,gameScale,reference,renderer,scene,
      models,model:detailed.object,clips:detailed.clips,root:detailed.root,
      transparent(yes){renderer.setClearColor('#637c94',yes?0:1);plane.visible=!yes;dirty=true;},
      frame(mode='nouveau'){const actor=models.get(mode);return {width,height,triangles:renderer.info.render.triangles,appels:renderer.info.render.calls,
        os:actor.object.getObjectsByProperty('isBone',true).length,armes:actor.weapons.map(a=>[a.tag,a.part.visible]),
        visible:actor.object.visible,pointsDuTemoin:reference.triangles()};}};
  }
}
boot().catch(showFailure);

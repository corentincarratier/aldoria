import * as T from '../../../assets/carmine-3d/web/moteur.js';
import {temoin,metre} from './temoin.js';

const by=id=>document.getElementById(id),canvas=by('vue'),rad=Math.PI/180;
const takes={idle:2.65,walk:.96,run:.60,turn:2.48,roll:.58,sword:1.60,bow:1.26,cape:8};
const presets={dessus:[0,90,.90,2.24],face:[0,4,.89,2.10],dos:[180,4,.89,2.10],
  profil:[90,4,.89,2.10],trois:[28,12,.88,2.12],visage:[12,2,1.62,.43],habit:[-22,8,1.19,.89],mains:[30,14,.91,.32]};
const query=new URLSearchParams(location.search),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const state={id:'idle',mode:'nouveau',view:'trois',clock:0,playing:!reduced,speed:1,
  orbit:false,game:false,yaw:28,pitch:12,focus:.88,height:2.12};
const press=(element,yes)=>element.setAttribute('aria-pressed',String(yes));
const fr=s=>s.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const names={nouveau:'Prototype 3D',actuel:'Carmine actuel'};
const ticks=value=>(value%360+540)%360-180;
let renderer,reference,model,scene,camera,plane,lights,root,mixer,action,clips,focusBone,mainDroite;
let dirty=true,previousTime,previousSize='',applied='',displayedRef='',width=0,height=0;
const weaponParts=[];
function setView(key){
  if(!presets[key])return;
  [state.yaw,state.pitch,state.focus,state.height]=presets[key];
  state.view=key;state.game=false;state.orbit=false;
  if(key==='mains'){state.id='idle';state.clock=.05;state.playing=false;}
  if(['visage','habit'].includes(key)){state.id='idle';state.clock=0;}
  dirty=true;controls();
}
function setClip(id){
  if(!takes[id])return;
  state.id=id;state.clock=0;displayedRef='';dirty=true;controls();
}
function setMode(mode){
  if(!['nouveau','actuel','duo'].includes(mode))return;
  state.mode=mode;dirty=true;controls();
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
  by('noms').children[0].textContent=state.mode==='duo'?names.actuel:names[state.mode];
  by('noms').children[1].textContent=state.mode==='duo'?names.nouveau:'';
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
  const span=state.game?h*metre:Math.max(state.height,(state.height*.69)/horizontal);
  camera.left=-span*horizontal/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-camera.top;
  const a=state.yaw*rad,b=state.pitch*rad,target=new T.Vector3(0,state.focus,0);
  if(state.view==='mains'&&mainDroite)mainDroite.getWorldPosition(target);
  if(state.pitch===90){
    camera.position.copy(target).y+=6;camera.up.set(Math.sin(a),0,Math.cos(a));
  }else{
    camera.position.set(Math.sin(a)*Math.cos(b)*6,Math.sin(b)*6,Math.cos(a)*Math.cos(b)*6).add(target);
    camera.up.set(0,1,0);
  }
  camera.lookAt(target);camera.updateProjectionMatrix();
}
function posePrototype(sec){
  if(applied!==state.id){
    if(action)action.stop();
    const clip=clips.get(state.id);action=mixer.clipAction(clip);
    action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
    for(const {part,tag} of weaponParts)part.visible=tag==='sword'?!['roll','bow'].includes(state.id):state.id==='bow';
    applied=state.id;
  }
  action.paused=true;action.time=Math.min(action.getClip().duration,sec/takes[state.id]*action.getClip().duration);
  mixer.update(0);
  model.position.set(0,0,0);model.updateMatrixWorld(true);
  const point=root.getWorldPosition(focusBone);
  model.position.set(-point.x,0,-point.z);
}
function poseReference(sec){
  const key=state.id+':'+Math.round(sec*120);
  if(key!==displayedRef){reference.display(state.id,sec);displayedRef=key;}
}
function draw(sec=state.clock){
  resize();
  const modes=state.mode==='duo'?['actuel','nouveau']:[state.mode];
  const half=Math.floor(width/2);
  if(state.mode!=='actuel'||state.view==='mains')posePrototype(sec);
  renderer.setScissorTest(true);
  for(const [i,m] of modes.entries()){
    const x=i?half:0,w=modes.length===2?(i?width-half:half):width;
    reference.object.visible=m==='actuel';model.visible=m==='nouveau';
    if(reference.object.visible)poseReference(sec);
    lens(w,height);renderer.setViewport(x,0,w,height);renderer.setScissor(x,0,w,height);
    renderer.clear();renderer.render(scene,camera);
  }
  renderer.setScissorTest(false);
  by('temps').value=Math.round(1000*sec/takes[state.id]);by('horloge').textContent=fr(sec)+' s';
  dirty=false;
}
function tick(now){
  const dt=previousTime===undefined?0:Math.min(.15,(now-previousTime)/1000);previousTime=now;
  if(state.playing){state.clock=(state.clock+dt*state.speed)%takes[state.id];dirty=true;}
  if(state.orbit){state.yaw=ticks(state.yaw+dt*32);dirty=true;controls();}
  if(dirty)draw();requestAnimationFrame(tick);
}
function manualAngle(angle){
  state.yaw=ticks(angle);state.orbit=false;
  if(state.pitch!==90&&!['visage','habit','mains'].includes(state.view))state.view='';controls();dirty=true;
}
function events(){
  for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setMode(b.dataset.mode);
  by('azimut').oninput=e=>manualAngle(+e.target.value);
  by('tour').onclick=()=>{state.orbit=!state.orbit;controls();};
  by('cadre').onclick=()=>{if(state.game)setView(state.view||'trois');};
  by('jeu').onclick=gameScale;by('prise').onchange=e=>setClip(e.target.value);
  by('vitesse').onchange=e=>{state.speed=+e.target.value;};
  by('lecture').onclick=()=>{state.playing=!state.playing;controls();};
  by('temps').oninput=e=>{state.playing=false;state.clock=+e.target.value/1000*takes[state.id];dirty=true;controls();};
  let drag;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
    if(dx||dy){state.pitch=Math.min(90,Math.max(-5,state.pitch+dy*.4));manualAngle(state.yaw-dx*.55);}};
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();manualAngle(state.yaw+(e.key==='ArrowLeft'?-5:5));}};
  new ResizeObserver(()=>{dirty=true;}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{previousTime=undefined;});
}
async function boot(){
  setupRenderer();
  const asset=new URL('../../../assets/carmine-3d/Carmine.glb',import.meta.url);
  const [old,file]=await Promise.all([temoin(),new T.GLTFLoader().loadAsync(asset.href)]);
  reference=old;model=file.scene;scene.add(reference.object,model);root=model.getObjectByName('Root');
  if(!root)throw new Error('Le squelette ne contient pas sa racine.');
  model.traverse(p=>{if(p.isBone&&p.name==='Sword')mainDroite=p;});
  clips=new Map(file.animations.map(a=>[a.name,a]));
  for(const name of Object.keys(takes))if(!clips.has(name))throw new Error('Prise absente : '+name);
  mixer=new T.AnimationMixer(model);focusBone=new T.Vector3();
  model.traverse(part=>{
    if(part.isMesh){part.frustumCulled=false;part.castShadow=true;part.receiveShadow=true;}
    const tag=part.userData.carmine_accessory||({Carmine_Sword:'sword',Carmine_Bow:'bow',Carmine_Arrow:'arrow'})[part.name];
    if(tag)weaponParts.push({part,tag});
  });
  if(presets[query.get('vue')])setView(query.get('vue'));
  if(takes[query.get('prise')])setClip(query.get('prise'));
  if(query.get('comparaison')==='1')setMode('duo');
  if(query.get('echelle')==='jeu')gameScale();
  events();controls();draw();by('chargement').hidden=true;document.body.dataset.ready='true';
  if(query.has('verification')){
    window.controleCarmine={state,draw,setClip,setView,setMode,gameScale,reference,renderer,scene,model,clips,root,
      transparent(yes){renderer.setClearColor('#637c94',yes?0:1);plane.visible=!yes;dirty=true;},
      frame(){return {width,height,triangles:renderer.info.render.triangles,appels:renderer.info.render.calls,
        os:model.getObjectsByProperty('isBone',true).length,armes:weaponParts.map(a=>[a.tag,a.part.visible]),
        visible:model.visible,pointsDuTemoin:reference.triangles()};}};
  }
  requestAnimationFrame(tick);
}
boot().catch(error=>{
  console.error(error);const label=by('chargement');label.replaceChildren(document.createTextNode('Le lecteur 3D ne peut pas démarrer. '));
  const link=document.createElement('a');link.href='planche.webp';link.textContent='Ouvrir la planche des vues';label.append(link);
});

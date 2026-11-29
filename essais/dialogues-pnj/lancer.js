import {createCarminHero} from '../heros-carmin-bleu/personnage.js';

const panel=document.getElementById('chargement');
const status=document.getElementById('etat');
try{
  const missing=Engine.getMissingFeatures({threads:false});
  if(missing.length)throw new Error(missing.join(', '));
  const canvas=document.getElementById('canvas');
  if(navigator.vendor!=='Apple Computer, Inc.')canvas.dataset.portrait='true';
  const engine=new Engine({executable:'index',canvas,canvasResizePolicy:0,focusCanvas:true});
  const [hero]=await Promise.all([createCarminHero(),engine.init('index'),engine.preloadFile('index.pck','index.pck')]);
  window.herosCarmin=hero;
  const watch=new MutationObserver(()=>{
    if(!document.getElementById('aldoria-interface'))return;
    panel.hidden=true;
    watch.disconnect();
  });
  watch.observe(document.body,{childList:true});
  await engine.start({args:['--main-pack','index.pck','--','--dialogues-pnj']});
}catch(error){
  status.textContent='Chargement interrompu. '+error.message;
}

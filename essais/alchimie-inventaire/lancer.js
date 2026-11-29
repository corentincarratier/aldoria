import {createCarminHero} from '../heros-carmin-bleu/personnage.js';

const panel=document.getElementById('chargement');
const status=document.getElementById('etat');
try{
  const missing=Engine.getMissingFeatures({threads:false});
  if(missing.length)throw new Error(missing.join(', '));
  const canvas=document.getElementById('canvas');
  if(navigator.vendor!=='Apple Computer, Inc.')canvas.dataset.portrait='true';
  const base='../godot-v1/index';
  const engine=new Engine({executable:base,canvas,canvasResizePolicy:0,focusCanvas:true});
  const pack=fetch('alchimie.pck.gz').then(async response=>{
    if(!response.ok)throw new Error('Paquet alchimique indisponible ('+response.status+').');
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  });
  const [hero]=await Promise.all([createCarminHero(),engine.init(base),engine.preloadFile(base+'.pck','/aldoria-v1.pck'),pack.then(buffer=>engine.preloadFile(buffer,'alchimie.pck'))]);
  window.herosCarmin=hero;
  const watch=new MutationObserver(()=>{
    if(!document.getElementById('aldoria-interface'))return;
    panel.hidden=true;
    watch.disconnect();
  });
  watch.observe(document.body,{childList:true});
  window.aldoriaDialoguesError=message=>{panel.hidden=false;status.textContent=message};
  await engine.start({args:['--main-pack','alchimie.pck','--','--alchimie-inventaire']});
}catch(error){
  status.textContent='Chargement interrompu. '+error.message;
}

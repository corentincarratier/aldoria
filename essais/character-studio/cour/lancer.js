const panel = document.getElementById('chargement');
const status = document.getElementById('etat');
const retour = new URL('../', import.meta.url);
const profil = new URLSearchParams(location.search).get('profil');
if (profil && profil.length <= 8192) retour.searchParams.set('profil', profil);
window.aldoriaStudioRetour = retour.href;
panel.querySelector('a').href = retour.href;
try {
  const missing = Engine.getMissingFeatures({threads:false});
  if(missing.length)throw new Error('Fonctions manquantes : '+missing.join(', '));
  const base = '../../godot-brune/index';
  const canvas = document.getElementById('canvas');
  const engine = new Engine({executable:base,canvas,canvasResizePolicy:2,focusCanvas:false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  const version = new URL(import.meta.url).search;
  await Promise.all([engine.init(base),engine.preloadFile('brune.pck'+version,'brune.pck')]);
  const watch = new MutationObserver(() => {
    const frame=document.getElementById('aldoria-interface');
    if(!frame)return;
    frame.addEventListener('load',()=>{panel.hidden=true},{once:true});
    watch.disconnect();
  });
  watch.observe(document.body,{childList:true});
  await engine.start({args:['--main-pack','brune.pck']});
} catch(error) {
  status.textContent='Chargement interrompu. '+error.message;
}

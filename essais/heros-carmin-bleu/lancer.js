import {createCarminHero} from './personnage.js';

export async function lancerCarmin({pack, preparer, base = '../godot-v1/index', viseEnMouvement = false}) {
  const panel = document.getElementById('chargement');
  const status = document.getElementById('etat');
  window.erreurCarmin = message => { panel.hidden = false; status.textContent = message; };
  try {
    const missing = Engine.getMissingFeatures({threads:false});
    if (missing.length) throw new Error('Fonctions manquantes dans ce navigateur : ' + missing.join(', '));
    const canvas = document.getElementById('canvas');
    const engine = new Engine({executable:base,canvas,canvasResizePolicy:0,persistentPaths:[],focusCanvas:true});
    const [hero] = await Promise.all([createCarminHero({viseEnMouvement}), engine.init(base), preparer?.(),
      engine.preloadFile(base + '.pck', '/aldoria-v1.pck'), engine.preloadFile(pack, 'bleu.pck')]);
    window.herosCarmin = hero;
    await engine.start({args:['--main-pack','bleu.pck']});
    if (document.getElementById('aldoria-interface')) panel.hidden = true;
    else new MutationObserver((_,watch) => {
      if (document.getElementById('aldoria-interface')) { panel.hidden = true; watch.disconnect(); }
    }).observe(document.body,{childList:true});
  } catch (error) {
    window.erreurCarmin('Chargement interrompu. ' + error.message);
  }
}

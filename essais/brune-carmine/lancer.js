import {createCarminHero} from '../heros-carmin-bleu/personnage.js';

const panel = document.getElementById('chargement');
const status = document.getElementById('etat');
try {
  const missing = Engine.getMissingFeatures({threads:false});
  if (missing.length) throw new Error('Fonctions manquantes : ' + missing.join(', '));
  const base = '../godot-brune/index';
  const canvas = document.getElementById('canvas');
  if (navigator.vendor !== 'Apple Computer, Inc.') canvas.dataset.portrait = 'true';
  const engine = new Engine({executable:base, canvas, canvasResizePolicy:0, focusCanvas:true});
  const [hero] = await Promise.all([
    createCarminHero(), engine.init(base), engine.preloadFile('brune.pck', 'brune.pck')
  ]);
  window.herosCarmin = hero;
  const watch = new MutationObserver(() => {
    if (!document.getElementById('aldoria-interface')) return;
    panel.hidden = true;
    watch.disconnect();
  });
  watch.observe(document.body, {childList:true});
  await engine.start({args:['--main-pack','brune.pck']});
} catch (error) {
  status.textContent = 'Chargement interrompu. ' + error.message;
}

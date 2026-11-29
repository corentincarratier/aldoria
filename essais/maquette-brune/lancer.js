const panneau = document.getElementById('chargement');
const etat = document.getElementById('etat');
window.bruneErreur = message => {
  panneau.hidden = false;
  etat.textContent = message;
};

try {
  const manque = Engine.getMissingFeatures({threads:false});
  if (manque.length) throw new Error(manque.join(', '));
  const base = '../godot-v1/index';
  const canvas = document.getElementById('canvas');
  const moteur = new Engine({executable:base,canvas,canvasResizePolicy:2,focusCanvas:false});
  await Promise.all([
    moteur.init(base),
    moteur.preloadFile(base+'.pck','/aldoria-v1.pck'),
    moteur.preloadFile('maquette.pck','/maquette.pck')
  ]);
  const observation = new MutationObserver(() => {
    const jeu = document.getElementById('aldoria-interface');
    if (!jeu) return;
    jeu.addEventListener('load',()=>{panneau.hidden=true;},{once:true});
    observation.disconnect();
  });
  observation.observe(document.body,{childList:true});
  await moteur.start({args:['--main-pack','/maquette.pck']});
} catch (erreur) {
  window.bruneErreur('Chargement interrompu. '+erreur.message);
}

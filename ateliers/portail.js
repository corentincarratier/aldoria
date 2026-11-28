'use strict';
const portail = document.querySelector('#portail');
const choix = catalogueAteliers.find(entry => entry.id === new URLSearchParams(location.search).get('atelier'));
if (choix) {
  document.title = choix.label+' · Aldoria';
  portail.className = 'espace';
  portail.innerHTML = '<header><a href="./">← Espace concepteur</a><span></span></header>';
  portail.querySelector('span').textContent = choix.label;
  const frame = document.createElement('iframe');
  frame.title = choix.label;
  frame.allow = 'autoplay; fullscreen; gamepad';
  frame.allowFullscreen = true;
  frame.src = choix.url;
  portail.append(frame);
} else {
  monterAccueil(portail, {moderator:true, destinations:catalogueAteliers.map(entry => ({
    label:entry.label, href:'?atelier='+entry.id
  }))});
  const prefs = AldoriaPreferences;
  const panel = portail.querySelector('.graphics');
  const fps = portail.querySelector('#accueil-fps');
  const sound = portail.querySelector('#accueil-son');
  let graphics;
  function refresh() {
    const saved = prefs.read(prefs.graphicsKey, {});
    graphics = prefs.normalize(saved);
    prefs.render(panel, graphics);
    fps.checked = saved.showFrameRate === true;
    const historique = new URL('../essais/godot-v1/',location.href).pathname;
    const ancienneCle = 'aldoria-godot/'+historique+'/user://aldoria_officielle.json/aldoria-audio-muted';
    sound.checked = !prefs.read(prefs.soundKey, prefs.read(ancienneCle, prefs.read('aldoria-audio-muted',false)));
  }
  portail.addEventListener('reglages', refresh);
  window.addEventListener('storage', refresh);
  portail.addEventListener('change', ({target}) => {
    if (target === sound) { prefs.write(prefs.soundKey, !sound.checked); return; }
    if (target.dataset.graphics) prefs.change(graphics,target);
    else if (target !== fps) return;
    prefs.write(prefs.graphicsKey, {...graphics,showFrameRate:fps.checked});
    refresh();
  });
}

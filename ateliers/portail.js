'use strict';
const portail = document.querySelector('#portail');
const params = new URLSearchParams(location.search);
const choix = catalogueAteliers.find(entry => entry.id === params.get('atelier'));
if (choix) {
  document.title = choix.label+' · Aldoria';
  portail.className = 'espace';
  portail.innerHTML = '<header><a href="./">← Espace concepteur</a><span></span></header>';
  portail.querySelector('span').textContent = choix.label;
  const etudes = choix.etudes || [];
  const sujet = etudes.find(entry => entry.id === params.get('etude')) || etudes[0] || choix;
  if (etudes.length > 1) {
    const select = document.createElement('select');
    select.setAttribute('aria-label','Création graphique');
    for (const entry of etudes) select.add(new Option(entry.label,entry.id));
    select.value = sujet.id;
    select.onchange = () => {
      params.set('etude',select.value);
      location.search = params.toString();
    };
    portail.querySelector('header').append(select);
  }
  const frame = document.createElement('iframe');
  frame.title = sujet.label;
  frame.allow = 'autoplay; fullscreen; gamepad';
  frame.allowFullscreen = true;
  frame.src = sujet.url;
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
  let archives = {};
  // Une partie ancienne peut n'avoir conservé que les fichiers IDBFS de Godot.
  async function lireArchives() {
    return new Promise(resolve => {
      if (!window.indexedDB) { resolve({}); return; }
      const req = indexedDB.open('/userfs');
      req.onupgradeneeded = () => req.transaction.abort();
      req.onerror = req.onblocked = () => resolve({});
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('FILE_DATA')) { db.close(); resolve({}); return; }
        const tx = db.transaction('FILE_DATA', 'readonly');
        const store = tx.objectStore('FILE_DATA');
        const old = {};
        function readFile(name, decode) {
          const read = store.get('/userfs/aldoria-v1-godot/'+name);
          read.onsuccess = () => {
            const bytes = read.result?.contents;
            if (!bytes) return;
            try { decode(new TextDecoder().decode(bytes)); } catch {}
          };
        }
        readFile('graphismes.cfg', text => {
          const section = text.split(/^\[affichage\]\s*$/m)[1]?.split(/^\[/m)[0];
          const value = section?.match(/^options\s*=\s*(\{[^}]*\})/m)?.[1];
          if (value) old.graphics = JSON.parse(value);
        });
        readFile('aldoria_officielle.json', text => {
          const value = JSON.parse(text)['aldoria-audio-muted'];
          if (value != null) old.muted = String(value) === 'true';
        });
        tx.oncomplete = () => { db.close(); resolve(old); };
        tx.onabort = tx.onerror = () => { db.close(); resolve({}); };
      };
    });
  }
  function refresh() {
    const saved = prefs.read(prefs.graphicsKey, archives.graphics || {});
    graphics = prefs.normalize(saved);
    prefs.render(panel, graphics);
    fps.checked = saved.showFrameRate === true;
    const historique = new URL('../essais/godot-v1/',location.href).pathname;
    const ancienneCle = 'aldoria-godot/'+historique+'/user://aldoria_officielle.json/aldoria-audio-muted';
    sound.checked = !prefs.read(prefs.soundKey, prefs.read(ancienneCle, archives.muted ?? prefs.read('aldoria-audio-muted',false)));
  }
  let lecture;
  portail.addEventListener('reglages', () => {
    refresh();
    if (!lecture && (prefs.read(prefs.graphicsKey,null) === null || prefs.read(prefs.soundKey,null) === null)) {
      lecture = lireArchives().then(old => { archives = old; refresh(); }).catch(() => {});
    }
  });
  window.addEventListener('storage', refresh);
  portail.addEventListener('change', ({target}) => {
    if (target === sound) { prefs.write(prefs.soundKey, !sound.checked); return; }
    if (target.dataset.graphics) prefs.change(graphics,target);
    else if (target !== fps) return;
    prefs.write(prefs.graphicsKey, {...graphics,showFrameRate:fps.checked});
    refresh();
  });
}

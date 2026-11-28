'use strict';
const AldoriaPreferences = (() => {
  const graphicsKey = 'aldoria-graphismes-v1';
  const soundKey = 'aldoria-preferences/son-coupe';
  const profiles = {
    Faible: {scale: 0.65, fps: 30, dust: 1, shadows: 0},
    Normal: {scale: 0.85, fps: 60, dust: 2, shadows: 1},
    Élevé: {scale: 1, fps: 0, dust: 3, shadows: 1}
  };
  const fields = {
    scale: ['Résolution du jeu', [[0.65,'65 %'],[0.85,'85 %'],[1,'100 %']]],
    fps: ['Plafond du dessin', [[30,'30 FPS'],[60,'60 FPS'],[0,'Cadence du moteur']]],
    dust: ['Poussière de roulade', [[1,'Légère'],[2,'Moyenne'],[3,'Dense']]],
    shadows: ['Ombres de contact des personnages', [[0,'Masquées'],[1,'Visibles']]]
  };
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function normalize(saved) {
    const options = {...profiles.Élevé};
    for (const [key, [, values]] of Object.entries(fields)) {
      if (values.some(([n]) => n === saved?.[key])) options[key] = saved[key];
    }
    return options;
  }
  function render(panel, options) {
    const preset = Object.keys(profiles).find(name => Object.keys(fields).every(key => profiles[name][key] === options[key]));
    if (!panel.childElementCount) {
      const quality = [...Object.keys(profiles).map(name => [name,name]), ['custom','Personnalisée']];
      for (const [key, [title, values]] of Object.entries({preset: ['Qualité',quality], ...fields})) {
        const label = document.createElement('label');
        label.textContent = title;
        const select = document.createElement('select');
        select.dataset.graphics = key;
        for (const [value, caption] of values) {
          const option = new Option(caption, value);
          option.disabled = value === 'custom';
          select.add(option);
        }
        label.append(select);
        panel.append(label);
      }
    }
    for (const select of panel.querySelectorAll('select')) {
      const key = select.dataset.graphics;
      select.value = key === 'preset' ? (preset || 'custom') : options[key];
    }
  }
  function change(options, select) {
    const key = select.dataset.graphics;
    if (key === 'preset') Object.assign(options, profiles[select.value]);
    else if (key in fields) options[key] = Number(select.value);
  }
  return {graphicsKey, soundKey, read, write, normalize, render, change};
})();

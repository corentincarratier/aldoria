(() => {
  const url = new URL(window.location.href);
  const ancienneEntree = url.pathname.endsWith('/aldoria.html');
  if (ancienneEntree && (window !== window.top || url.searchParams.get('version') === 'html' ||
      url.hostname !== 'corentincarratier.github.io')) return;

  const ancienExport = /\/essais\/godot-v1\/(?:index\.html)?$/.test(url.pathname);
  if (ancienExport && (window !== window.top || url.searchParams.get('partie') !== 'officielle')) return;
  const jeu = new URL(ancienExport ? '../../godot-v1/' : 'godot-v1/', url);
  jeu.search = url.search;
  jeu.hash = url.hash;
  jeu.searchParams.delete('partie');
  window.location.replace(jeu.href);
})();

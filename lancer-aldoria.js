(() => {
  const url = new URL(window.location.href);
  // Les deux instantanés possèdent leur propre moteur et leur propre paquet.
  if (/\/essais\/stable-v1\/(?:index\.html)?$/.test(url.pathname)) {
    if (url.searchParams.get('partie') !== 'officielle') {
      url.searchParams.set('partie', 'officielle');
      history.replaceState(history.state, '', url);
    }
    return;
  }
  if (/\/essais\/preproduction\/(?:index\.html)?$/.test(url.pathname)) return;
  const ancienneEntree = url.pathname.endsWith('/aldoria.html');
  if (ancienneEntree && (window !== window.top || url.searchParams.get('version') === 'html' ||
      url.hostname !== 'corentincarratier.github.io')) return;

  const ancienExport = /\/essais\/godot-v1\/(?:index\.html)?$/.test(url.pathname);
  if (ancienExport && url.searchParams.get('partie') !== 'officielle') return;
  if (ancienExport && window !== window.top) {
    const stable = new URL('../stable-v1/', url);
    stable.search = url.search;
    stable.hash = url.hash;
    window.location.replace(stable.href);
    return;
  }
  const jeu = new URL(ancienExport ? '../../godot-v1/' : 'godot-v1/', url);
  jeu.search = url.search;
  jeu.hash = url.hash;
  jeu.searchParams.delete('partie');
  window.location.replace(jeu.href);
})();

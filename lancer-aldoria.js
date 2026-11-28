(() => {
  const url = new URL(window.location.href);
  const ancienneEntree = url.pathname.endsWith('/aldoria.html');
  if (ancienneEntree && (window !== window.top || url.searchParams.get('version') === 'html' ||
      url.hostname !== 'corentincarratier.github.io')) return;

  const jeu = new URL('essais/godot-v1/', url);
  jeu.search = url.search;
  jeu.hash = url.hash;
  jeu.searchParams.set('partie', 'officielle');
  window.location.replace(jeu.href);
})();

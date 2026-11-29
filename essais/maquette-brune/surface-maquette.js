(() => {
  const hote = window.AldoriaGodot;
  const montage = hote.mount;
  const adaptations = [
    ['</head>', `<style>
      :root,html,body,#scr-game {background:transparent}
      #brune-mesure {position:absolute;left:12px;bottom:12px;pointer-events:none;
        background:#13191de8;color:#f5eede;padding:6px 10px;border-radius:5px;font:13px system-ui}
      @media(max-width:650px){#brune-mesure{bottom:auto;top:88px}}
    </style></head>`],
    ['function pushOut(l,o,leap){', "function pushOut(l,o,leap){if(o.hero&&l.id==='2,6')essai.contact(o);"],
    ['for(const k of allRocks(l)){if(leap&&k.leap)', "for(const k of allRocks(l)){if(o.hero&&l.id==='2,6'&&(k.kind==='house'||k.kind==='spike'&&!k.edge))continue;if(leap&&k.leap)"],
    ["  const ml=Math.hypot(mx,my);", "  const ml=Math.hypot(mx,my);if(essai.actif())({x:mx,y:my}=essai.mouvement(mx,my));"],
    ['return{x:(mouse.x-G.viewX)/G.sc,y:(mouse.y-G.viewY)/G.sc}', 'return essai.actif()?essai.viser(mouse.x,mouse.y):{x:(mouse.x-G.viewX)/G.sc,y:(mouse.y-G.viewY)/G.sc}'],
    ['c.save();c.translate(G.ox,G.oy);c.scale(G.sc,G.sc);\n  const courDessinee', 'c.save();if(essai.actif())essai.projection(c);else{c.translate(G.ox,G.oy);c.scale(G.sc,G.sc);}\n  const courDessinee'],
    ['drawCharge(c);drawHero(c,p);', 'drawCharge(c);if(!essai.actif())drawHero(c,p);'],
    ['window.aldoriaHost.advance = function(dt) {', 'window.aldoriaHost.advance = (dt)=>essai.tick(simulationMaquette,dt);\nfunction simulationMaquette(dt) {']
  ];
  hote.mount = function(html,save) {
    for (const [source,cible] of adaptations) {
      if (!html.includes(source)) {
        window.bruneErreur('L’export V1 ne permet pas de charger la maquette.');
        return;
      }
      html=html.replace(source,cible);
    }
    return montage.call(this,html,save);
  };
})();

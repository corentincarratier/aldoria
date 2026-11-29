{
  const nouvellePartie = aldoriaEssai.nouvellePartie;
  const terrainCour = aldoriaEssai.terrain;
  const rencontre = aldoriaEssai.rencontre;
  aldoriaEssai.nouvellePartie = (partie, route) => {
    nouvellePartie(partie, route);
    partie.pos = {x:840,y:560};
    partie.slots = ['TE8','FE2','AI8',null];
    partie.weapon = 'C';
    partie.owned.add('C1');
    for(const id of partie.slots.filter(Boolean)){
      for(const parent of route(id).nodes)partie.owned.add(parent);
    }
  };
  aldoriaEssai.monde = () => {};
  aldoriaEssai.rencontre = zone => zone.id==='cour-brune' ? [
    {t:'garde',x:915,y:568,idx:501},
    {t:'garde',x:1030,y:440,idx:502},
    {t:'garde',x:1160,y:755,idx:503},
  ] : rencontre(zone);
  aldoriaEssai.terrain = (zone, terrain) => {
    if(!terrainCour(zone,terrain))return false;
    for(const [x,y,r] of [[190,715,24],[490,226,35],[1150,140,38],[1325,970,25],
      [100,440,25],[363,922,24],[1362,226,26],[1465,868,24],[320,113,26],[720,91,27],[560,126,59],[232,957,56]]){
      terrain.rocks.push({x,y,r,kind:'rock'});
    }
    return true;
  };
}

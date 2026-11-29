// Le masque du rendu délimite la terre détrempée. La frange à demi transparente
// est le raccord humide avec le sol sec. Les règles de vitesse viennent de la V1.
function creerBoueSentiers(pistes,placement,region) {
  const image = pistes[0].detrempe;
  const resolution = 4;
  const largeur = image.naturalWidth;
  const hauteur = image.naturalHeight;
  const w = largeur/resolution, h = hauteur/resolution;
  // Les deux rendus ont le même masque, avec le relief et les pigments propres à chaque sol.
  const empreintes = pistes.map(piste => ({
    x:placement.x-w/2,y:piste.y+placement.decalageY-h/2,image:piste.detrempe
  }));
  const support = document.createElement('canvas');
  support.width = largeur; support.height = hauteur;
  const ink = support.getContext('2d');
  ink.drawImage(image,0,0);
  const masque = ink.getImageData(0,0,largeur,hauteur).data;

  function estDetrempe({x,y}, acteur) {
    const u = Math.floor((acteur.x-x)*resolution);
    const v = Math.floor((acteur.y-y)*resolution);
    return u>=0 && v>=0 && u<largeur && v<hauteur && masque[(v*largeur+u)*4+3]>=128;
  }
  const terrainMeubleV1 = inMarsh;
  inMarsh = (zone,acteur) => terrainMeubleV1(zone,acteur) ||
    (zone.id===region && !(acteur.fly || acteur.d?.fly || acteur.c?.fly) &&
      empreintes.some(empreinte => estDetrempe(empreinte,acteur)));

  return (c,index) => {
    const {x,y,image} = empreintes[index];
    c.drawImage(image,x,y,w,h);
  };
}

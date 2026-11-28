// Cette fonction est exécutée dans le même contexte graphique que le jeu V1.
module.exports=function peindreCour(){
  const village=ZD['2,6'];
  const sol=document.createElement('canvas');
  sol.width=896;sol.height=560;
  const c=sol.getContext('2d');
  const zone={...village,_ground:null,plaza:{x:180,y:195,r:145},
    roads:[[[175,195],[260,420],[405,646],[410,750]],[[405,646],[770,620],[1070,695],[1488,995]]]};
  c.scale(sol.width/WW,sol.height/WH);
  c.fillStyle=zone.theme[0];c.fillRect(0,0,WW,WH);
  decor(c,zone,1,0,0);
  for(const [x,y,v] of [[833,506,'long'],[807,79,'cottage']]){
    c.save();c.translate(x*WW/896,y*WH/560);c.scale(2,2);
    drawHouse(c,houseObstacle(village.id,{x:0,y:0,v},0),village);c.restore();
  }
  const atlas=document.createElement('canvas');
  atlas.width=116*12;atlas.height=116*10;
  const eau=atlas.getContext('2d');
  const previous=G;
  try{
    for(let i=0;i<120;i++){
      eau.save();eau.translate((i%12)*116+58,Math.floor(i/12)*116+67);
      eau.scale(.85,.85);
      G={l:{...village,chest:null,fountain:{x:0,y:0}},t:i/30};
      drawWorldExtras(eau);eau.restore();
    }
  }finally{G=previous}
  return {'cour-textile':sol.toDataURL('image/webp',.96),'source-vivante':atlas.toDataURL('image/webp',.96)};
};

// Inclus dans la portée du jeu V1 par construire.py, avant son premier tick.
const carmin=window.parent.herosCarmin;
const drawStandardHero=drawHero;
const nativeFireShot=fireShot;
const nativeFrame=godotFrame;
// Le champ paused de ce paquet pilote uniquement le portrait V1 hors écran.
// Le monde, ses entrées et son horloge continuent de tourner dans les deux cas.
godotFrame=function(){
  const frame=nativeFrame();
  if(frame.active&&['C','R'].includes(weaponClass()))frame.paused=true;
  return frame;
};
let arrowsReleased=0, player=null, region=null, selected=null;
fireShot=function(kind,heavy){
  const release=kind==='rng'&&!!G.chg;
  nativeFireShot(kind,heavy);
  if(release)arrowsReleased++;
};
const weaponButtons=[['arme-epee','C'],['arme-arc','R']];
function showCarminWeapon(w){
  if(w===selected)return;
  for(const [id,code] of weaponButtons)document.getElementById(id).setAttribute('aria-pressed',String(w===code));
  selected=w;
}
for(const [id,code] of weaponButtons)document.getElementById(id).onclick=()=>{
  if(!G||G.paused||G.mapOpen||G.over)return;
  setWeapon(code); showCarminWeapon(weaponClass()); persist(); cv.focus({preventScroll:true});
};
drawHero=function(c,p){
  const w=weaponClass(); showCarminWeapon(w);
  if(p!==player||G.zid!==region){carmin.reset();player=p;region=G.zid;}
  if(w!=='C'&&w!=='R'){drawStandardHero(c,p);return;}
  carmin.draw(c,{x:p.x,y:p.y,time:G.t,face:p.face,weapon:w==='R'?'bow':'sword',sneak:p.sneak,
    aiming:!!G.chg,pull:G.chg?chargeInfo().fo:0,shot:arrowsReleased,strike:p.swing||0,swing:swingPhase(p),
    appui:essai?.appuisBoue?.(G.l),heavy:!!p.buffs.heavy,roll:p.roll?Math.min(1,p.roll.t/.22):0,paused:G.paused});
};

// Échantillons de teinture et de garniture de l'atelier. Le cuir et le lin
// gardent leur grain et leur valeur de lumière quelle que soit la teinture.
const studies={
  fighter:{lining:'#492b36',shadow:'#722a3b',light:'#b7505a',leather:'#80563f',metal:'#c6a16a',stone:'#954947'},
  druid:{lining:'#293b35',shadow:'#3b5543',light:'#82946a',leather:'#746248',metal:'#ac9266',stone:'#86a378'},
  archer:{lining:'#3b3243',shadow:'#5d4868',light:'#99839c',leather:'#735a4b',metal:'#ac9982',stone:'#9980a3'},
  mage:{lining:'#303342',shadow:'#485363',light:'#83919e',leather:'#67544d',metal:'#c2ae85',stone:'#71929b'}
};
const mul=(a,b,t)=>Math.round(a+(b-a)*t);
function channels(hex) {
  const n=parseInt(hex.slice(1),16);return [n>>>16,(n>>>8)&255,n&255];
}
function blend(a,b,t) {
  const x=channels(a),y=channels(b);
  return '#'+x.map((v,i)=>mul(v,y[i],t).toString(16).padStart(2,'0')).join('');
}
export const classStudy=style=>Object.hasOwn(studies,style)?studies[style]:studies.fighter;
const dyes=new Map();
export function capeMaterial(color,options) {
  if(!options?.refined)return color;
  const style=options.style??'fighter',key=style+color;
  if(dyes.has(key))return dyes.get(key);
  const [r,g,b]=channels(color);
  // Les fils sable et les décors de bord restent dans leur matière originale.
  if(r-g<19||b<g*.96)return color;
  const swatch=classStudy(style),t=Math.max(0,Math.min(1,(r-63)/151));
  const dye=t<.42?blend(swatch.lining,swatch.shadow,t/.42):blend(swatch.shadow,swatch.light,(t-.42)/.58);
  dyes.set(key,dye);return dye;
}
export function costumeMaterial(color,part,options) {
  if(!options?.refined||part==='tete'||part.startsWith('main'))return color;
  const palette=classStudy(options.style);
  if(color==='#80553f')return palette.leather;
  if(color==='#c5a36b')return palette.metal;
  if(color==='#79344a'||color==='#a04350')return capeMaterial(color,options);
  return color;
}

'use strict';
const hostSettings = window.aldoriaSettings;
const archer = document.createElement('canvas');
archer.width=96; archer.height=96;
const ink = archer.getContext('2d');
const costume = ink.createImageData(96,96);
const slots = hostSettings.saves;
// Le fichier Godot reste disponible sur bureau. Sur le Web, son
// écriture IndexedDB peut finir après le rechargement de la page.
const savedKeys=['aldoria-v2','aldoria-test','aldoria-audio-muted'];
let browserSlots=null,storagePrefix='';
if(hostSettings.webSlot){
  try{
    browserSlots=window.localStorage;
    const adresse=window.parent.location;
    let chemin=adresse.pathname.replace(/\/index\.html$/,'/');
    if(hostSettings.officielle && chemin.endsWith('/essais/stable-v1/'))chemin=new URL('../godot-v1/',adresse.href).pathname;
    storagePrefix='aldoria-godot/'+chemin+'/'+hostSettings.webSlot+'/';
    if(hostSettings.preproduction && !browserSlots.getItem(storagePrefix+'aldoria-test') && !slots['aldoria-test']){
      const ancien=new URL('../godot-v1/',adresse.href).pathname;
      const copies=['aldoria_officielle.json','aldoria_v1_godot.json'].map(fichier =>
        browserSlots.getItem('aldoria-godot/'+ancien+'/user://'+fichier+'/aldoria-test'));
      for(const copie of [...copies,hostSettings.ancienTest,browserSlots.getItem('aldoria-test')]){
        try{
          const partie=JSON.parse(copie);
          if(partie?.test===true && partie.zone && Array.isArray(partie.owned)){
            slots['aldoria-test']=copie;
            browserSlots.setItem(storagePrefix+'aldoria-test',copie);
            break;
          }
        }catch{/* Essayer le créneau suivant. */}
      }
    }
    for(const key of savedKeys){
      const copy=browserSlots.getItem(storagePrefix+key);
      if(copy!==null)slots[key]=copy;
      else if(hostSettings.officielle && key!=='aldoria-test' && slots[key]==null){
        const ancienneValeur=browserSlots.getItem(key);
        if(ancienneValeur!==null){
          slots[key]=ancienneValeur;
          browserSlots.setItem(storagePrefix+key,ancienneValeur);
        }
      }
    }
  }catch{browserSlots=null}
}
if(hostSettings.preproduction && !slots['aldoria-test'] && hostSettings.ancienTest)slots['aldoria-test']=hostSettings.ancienTest;
window.aldoriaHost = {
  archer, archerReady:false, clockActive:false, sol:null,
  moderator:hostSettings.moderator, regions:hostSettings.regions,
  storage:{
    getItem(key){ return slots[key] ?? null; },
    setItem(key,value){
      if(slots[key]===value)return;
      if(browserSlots&&savedKeys.includes(key)){
        try{browserSlots.setItem(storagePrefix+key,value)}catch{/* Le fichier Godot prend le relais. */}
      }
      slots[key]=value;
      const payload=JSON.stringify({type:'save',key,value});
      if(window.ipc)window.ipc.postMessage(payload);
      else window.parent.AldoriaGodot.save(payload);
    }
  },
  terrain(id,source,placement){
    const image=new Image();
    this.sol={id,image,placement};
    const replacement=AldoriaVisual.profile.grounds[id];
    if(replacement)image.onerror=()=>{image.onerror=null;image.src=source};
    image.src=replacement||source;
  },
  dessinerSol(ctx,zone){
    const sol=this.sol;
    if(sol?.id!==zone.id || !sol.image.complete || !sol.image.naturalWidth)return false;
    const [a,b,c,d,x,y,left,top,width,height]=sol.placement;
    ctx.save();
    ctx.transform(a,b,c,d,x,y);
    ctx.drawImage(sol.image,left,top,width,height);
    ctx.restore();
    return true;
  },
  copyPortrait(surface){
    // Remplacer aussi les pixels transparents de la pose précédente.
    ink.globalCompositeOperation='copy';
    try { ink.drawImage(surface,0,0); }
    catch { return false; }
    finally { ink.globalCompositeOperation='source-over'; }
    this.archerReady=true;
    return true;
  },
  outfit(base64){
    const bytes=atob(base64);
    if(bytes.length!==costume.data.length)return;
    for(let i=0;i<bytes.length;i++) costume.data[i]=bytes.charCodeAt(i);
    ink.putImageData(costume,0,0);
    this.archerReady=true;
  },
  tick(dt){return this.advance ? this.advance(dt) : {active:false};}
};

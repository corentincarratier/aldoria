// node comparer-rendu.cjs regions.json projet-avant projet-apres
// Utilise les inclusions du chargeur de chaque révision, avec et sans les planches.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');
const [settingsFile, before, after] = process.argv.slice(2);
const settings = JSON.parse(fs.readFileSync(settingsFile,'utf8'));

function fixture(project, sheets) {
  const read = file => fs.readFileSync(path.join(project,'v1',file),'utf8');
  const loader = fs.readFileSync(path.join(project,'jeu.gd'),'utf8');
  const files = JSON.parse(loader.match(/var includes := (\{.*\})/)[1]);
  const values = {
    PLANCHES:'window.aldoriaPlanches='+(sheets?read('planches.json'):'{}'),
    SETTINGS:'window.ipc={postMessage(){}};window.aldoriaSettings='+JSON.stringify({...settings,saves:{}}),
    SCENARIO:''
  };
  for(const [key,file] of Object.entries(files))values[key]=read(file);
  values.GAME=values.GAME.replace('window.__aldoria={','window.artProbe={drawHero,enemyIcon,drawHouse,drawTree,drawShot,drawSkillMotion};window.__aldoria={');
  return read('interface.html').replace(/\/\*ALDORIA_(\w+)\*\//g,(_,key)=>{
    assert.ok(Object.hasOwn(values,key),key);
    return values[key];
  });
}

async function capture(browser,project,sheets,profile) {
  const page=await browser.newPage();
  try {
    const html=fixture(project,sheets);
    await page.route('**/*',route=>route.request().isNavigationRequest()?route.fulfill({contentType:'text/html',body:html}):route.abort());
    await page.goto('http://aldoria.test/?habillage='+profile);
    return await page.evaluate(async()=>{
      await window.aldoriaIllustrations.ready;
      let seed=47011;
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
      const a=window.__aldoria,art=window.artProbe,frames={},shots=[];
      a.newGame('facile');
      const g=a.G;
      a.enterZone('1,6',{x:795,y:600});
      g.dlg=null;g.paused=false;g.god=true;
      function image(key,paint){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=260;
        const ctx=canvas.getContext('2d');paint(ctx);
        if(!ctx.getImageData(0,0,260,260).data.some((value,i)=>i%4===3&&value))throw Error(key+' vide');
        frames[key]=canvas.toDataURL();
      }
      for(const id of ['V1','C1','M1','R1','VL1'])a.S.owned.add(id);
      for(const weapon of ['C','V','L','S','R']){
        a.S.weapon=weapon;g.prof=a.heroProfile();
        for(const t of [.18,.12,.04,0]){
          g.p.swingT=t;
          image(weapon+'/'+t,ctx=>{ctx.translate(130-g.p.x,130-g.p.y);art.drawHero(ctx,g.p)});
        }
      }
      for(const id of ['loup','garde','lancier','bastion'])image(id,ctx=>art.enemyIcon(ctx,id,130,130,32));
      image('maison',ctx=>art.drawHouse(ctx,{x:130,y:150,r:45,v:'cottage'},g.l));
      image('arbre',ctx=>art.drawTree(ctx,'oak',130,150,4));
      for(const id of ['S4','FE2','R2','GL4','AI9','F2','G3']){
        g.slots[0]=id;g.cds[0]=0;
        a.cast(0,{x:g.p.x+180,y:g.p.y});
        const b=g.P.at(-1);
        if(b?.spell!==id)throw Error('Projectile absent '+id);
        image('tir/'+id,ctx=>{ctx.translate(130-b.x,130-b.y);art.drawShot(ctx,b)});
        shots.push([id,b.x,b.y,b.vx,b.vy,b.r,b.dmg,b.life,g.cds[0]]);
      }
      for(const id of ['C6','W4','TE8','D2','AI8','EA10','FO7','S4']){
        for(const k of [.2,.7])image('geste/'+id+'/'+k,ctx=>{
          art.drawSkillMotion(ctx,{id,x:130,y:130,endX:200,endY:155,angle:.4},k,{x:130,y:130});
        });
      }
      a.keys.add('ArrowLeft');
      for(let i=0;i<45;i++)a.update(1/60);
      window.dispatchEvent(new Event('pagehide'));
      return {frames,shots,seed,save:aldoriaHost.storage.getItem('aldoria-v2'),actors:g.E.map(e=>[e.t,e.x,e.y,e.hp,e.state])};
    });
  } finally {await page.close()}
}

(async()=>{
  const browser=await chromium.launch();
  try {
    for(const sheets of [true,false]){
      const reference=await capture(browser,before,sheets,'classique');
      const current=await capture(browser,after,sheets,'classique');
      const alternate=await capture(browser,after,sheets,'temoin');
      for(const key of Object.keys(reference.frames)){
        const digest=data=>createHash('sha256').update(data).digest('hex');
        assert.equal(digest(current.frames[key]),digest(reference.frames[key]),key);
      }
      assert.notEqual(alternate.frames['C/0.12'],current.frames['C/0.12']);
      assert.notEqual(alternate.frames['tir/S4'],current.frames['tir/S4']);
      assert.ok(JSON.parse(reference.save).hero);
      for(const field of ['shots','seed','save','actors']){
        assert.deepEqual(current[field],reference[field],field);
        assert.deepEqual(alternate[field],reference[field],field+' témoin');
      }
      console.log(sheets?'Planches chargées':'Dessins de secours',Object.keys(current.frames).length,'images identiques, tirs, acteurs, hasard et sauvegarde identiques.');
    }
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

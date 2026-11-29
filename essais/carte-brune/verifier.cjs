const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium, webkit} = require('playwright');

async function verifier() {
  const navigateur = await (process.env.WEBKIT ? webkit : chromium).launch(
    process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try {
    const page = await navigateur.newPage({viewport:{width:1280,height:800}});
    const erreurs = [];
    page.on('pageerror', erreur => { erreurs.push(erreur.message); console.error(erreur.message); });
    page.on('console', message => {
      if (/^(SCRIPT ERROR|ERROR):|invalid UID|Error calling method/.test(message.text())) erreurs.push(message.text());
    });
    const site = new URL(process.argv[2] || 'http://127.0.0.1:8793/');
    await page.goto(new URL('essais/',site).href);
    await page.getByRole('link',{name:/À l’ouest de Brune/}).click();
    const cadre = page.locator('#aldoria-interface');
    const ouvrirJeu = async () => (await cadre.elementHandle({timeout:30000})).contentFrame();
    const jeu = await ouvrirJeu();
    await jeu.waitForFunction(()=>window.__aldoria?.G?.zid==='2,6');
    const position = () => jeu.evaluate(()=>{
      const {G,S} = __aldoria;
      return {x:G.p.x,y:G.p.y,t:G.t,zone:G.zid,boue:G.p.inMarsh,eau:G.p.inWater,esquive:G.p.rollCd,test:S.test};
    });
    const camera = jeu.locator('#cv');
    await camera.focus();
    assert.equal((await position()).test,true);

    const marcher = async (touche, condition, parametre) => {
      await page.keyboard.down(touche);
      try { await jeu.waitForFunction(condition,parametre,{timeout:8000}); }
      finally { await page.keyboard.up(touche); }
    };
    await marcher('ArrowLeft',()=>__aldoria.G.zid==='1,6');
    assert.ok((await position()).x>1490);
    await marcher('ArrowRight',()=>__aldoria.G.zid==='2,6');
    await marcher('ArrowLeft',()=>__aldoria.G.zid==='1,6');

    await jeu.evaluate(()=>{
      const {G} = __aldoria;
      G.god = true;
      const dessiner = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image,...args) {
        if (this.canvas.id==='cv' && image instanceof HTMLCanvasElement && image.width===111 && image.height===111) {
          window.calqueTest = image;
        }
        return dessiner.call(this,image,...args);
      };
    });
    const poser = (x,y) => jeu.evaluate(([x,y])=>Object.assign(__aldoria.G.p,{x,y,rollCd:0}),[x,y]);
    const mesurer = async (x,y) => {
      await poser(x,y);
      await marcher('ArrowRight',x=>__aldoria.G.p.x>x+8,x);
      const debut = await position();
      await marcher('ArrowRight',t=>__aldoria.G.t>=t+.4,debut.t);
      const arrivee = await position();
      return {vitesse:(arrivee.x-debut.x)/(arrivee.t-debut.t),boue:arrivee.boue};
    };
    const sec = await mesurer(1030,560);
    await page.keyboard.press('Space');
    assert.ok((await position()).esquive>0);
    await jeu.waitForFunction(()=>!__aldoria.G.p.roll);
    const mouille = await mesurer(1030,716);
    assert.equal(sec.boue,false);
    assert.equal(mouille.boue,true);
    assert.ok(mouille.vitesse>45 && mouille.vitesse<sec.vitesse*.65,JSON.stringify({sec,mouille}));
    const empreintes = () => jeu.evaluate(()=>{
      const toile = window.calqueTest;
      const pixels = toile.getContext('2d').getImageData(0,0,toile.width,toile.height).data;
      return pixels.reduce((n,v,i)=>n+Number(i%4===3&&v>0),0);
    });
    if (process.env.CAPTURES) await page.screenshot({path:path.join(process.env.CAPTURES,'boue.png')});
    assert.deepEqual(erreurs,[]);
    const avant = await empreintes();
    assert.ok(avant>10);
    await page.keyboard.press('Space');
    assert.equal((await position()).esquive,0);

    const pont = await jeu.evaluate(()=>__aldoria.terrain(__aldoria.G.l).bridges[0]);
    await poser(pont.x+100,pont.y);
    await marcher('ArrowLeft',x=>__aldoria.G.p.x<x,pont.x-75);
    assert.equal((await position()).eau,false);
    if (process.env.CAPTURES) await page.screenshot({path:path.join(process.env.CAPTURES,'pont.png')});
    await marcher('ArrowLeft',()=>__aldoria.G.zid==='0,6');
    await marcher('ArrowRight',()=>__aldoria.G.zid==='1,6');
    assert.equal(await empreintes(),avant);

    await page.keyboard.press('m');
    await jeu.waitForFunction(()=>__aldoria.G.mapOpen);
    await page.keyboard.press('m');
    await jeu.waitForFunction(()=>!__aldoria.G.mapOpen);
    await page.keyboard.press('Escape');
    await jeu.getByRole('button',{name:'Mannequin · DPS'}).waitFor();
    assert.ok(await page.evaluate(()=>Object.keys(localStorage).some(
      cle=>cle.includes('/carte-brune/') && cle.endsWith('/aldoria_carte_brune.json/aldoria-test'))));
    await page.reload();
    const reprise = await ouvrirJeu();
    await reprise.waitForFunction(()=>window.__aldoria?.G?.zid==='1,6');
    assert.deepEqual(erreurs,[]);
    console.log(JSON.stringify({sec,mouille,pixelsEmpreintes:avant,parcours:'Hameau ↔ Plaine ↔ Marais, carte M et sauvegarde'}));
  } finally {
    await navigateur.close();
  }
}

verifier().catch(erreur=>{console.error(erreur);process.exitCode=1;});

const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');

const site = new URL(process.argv[2] || 'http://127.0.0.1:8785/');
const browserType = process.env.WEBKIT ? webkit : chromium;

async function tester(){
  const browser = await browserType.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try{
    const page = await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:2});
    const erreurs = [];
    page.on('pageerror',err=>erreurs.push(err.message));
    page.on('console',msg=>{if(msg.type()==='error'&&/ERROR:|SCRIPT ERROR/.test(msg.text()))erreurs.push(msg.text())});
    await page.goto(new URL('essais/paves-camera/?controle-camera',site).href);
    await page.waitForFunction(()=>window.bruneCameraGodot?.animation,null,{timeout:90000});
    const jeu = await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const cv = jeu.locator('#cv');
    const etat = ()=>jeu.evaluate(()=>{
      const {G,S,terrain}=__aldoria;
      return {x:G.p.x,y:G.p.y,limite:G.p.r,nom:G.l.n,moderateur:S.test,
        cibles:G.E.length,obstacles:terrain(G.l).rocks.length,orbite:bruneCamera.inspecter()};
    });
    const initial = await etat();
    assert.deepEqual([initial.nom,initial.orbite.angle,initial.moderateur,initial.cibles,initial.obstacles],
      ['Terrain pavé',65,true,0,0]);
    await jeu.waitForFunction(()=>__aldoria.G.t>3.25);
    if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE});

    const direction = ()=>page.evaluate(()=>window.bruneCameraGodot.direction);
    const proche = (a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<.03;
    const deplacerSouris = async (x,y)=>{
      const images = (await etat()).orbite.images;
      await page.mouse.move(x,y);
      await jeu.waitForFunction(n=>bruneCamera.inspecter().images>n+1,images);
    };
    const capInitial = await direction();
    await deplacerSouris(280,420);
    assert.ok(proche(await direction(),capInitial));

    const mesure = ()=>page.evaluate(async()=>{
      const debut=performance.now();
      const stats=()=>{const h=document.querySelector('#aldoria-interface');return h.contentWindow.bruneCamera.inspecter().images};
      const premiere=stats();
      const delais=[];
      let precedent=debut;
      while(precedent-debut<2000){
        const instant=await new Promise(requestAnimationFrame);
        if(instant>precedent)delais.push(instant-precedent);
        precedent=instant;
      }
      const fps=1000*(stats()-premiere)/(performance.now()-debut);
      delais.sort((a,b)=>a-b);
      const p95=delais[Math.floor(delais.length*.95)];
      return {fps:+fps.toFixed(1),p95:+p95.toFixed(1)};
    });

    const repos=await mesure();
    await cv.focus();
    await page.keyboard.down('d');
    const [marche]=await Promise.all([mesure(),page.waitForFunction(()=>window.bruneCameraGodot?.animation==='run')]);
    await page.keyboard.up('d');
    assert.ok((await etat()).x>initial.x+220);
    assert.ok(proche(await direction(),0),'Carmine doit regarder à droite malgré le curseur à gauche.');
    await deplacerSouris(300,560);
    assert.ok(proche(await direction(),0),'À l’arrêt, le curseur ne change pas le dernier cap.');

    await page.mouse.move(285,420);
    await page.mouse.down({button:'right'});
    await page.keyboard.down('q');
    const [rotation]=await Promise.all([mesure(),page.mouse.move(980,420,{steps:115})]);
    await page.keyboard.up('q');
    await page.mouse.up({button:'right'});
    const tourne=await etat();
    assert.ok(tourne.orbite.lacet>3.5);
    assert.equal(tourne.orbite.drag,false);
    assert.ok(Math.hypot(tourne.x-initial.x,tourne.y-initial.y)>25);
    assert.ok(await page.evaluate(()=>window.bruneCameraGodot.ecartRacine)<.001);

    await jeu.getByRole('button',{name:'Pause',exact:true}).click();
    await jeu.getByText('Caméra orthographique',{exact:true}).click();
    await jeu.getByRole('radio',{name:'70°',exact:true}).check();
    await page.waitForFunction(()=>window.bruneCameraGodot.angle===70);
    await jeu.getByRole('button',{name:'Réinitialiser la caméra',exact:true}).click();
    await page.waitForFunction(()=>window.bruneCameraGodot.angle===65);
    await jeu.getByRole('button',{name:'Reprendre',exact:true}).click();
    await cv.focus();

    await page.keyboard.down('z');
    await page.keyboard.down('d');
    await page.waitForFunction(()=>window.bruneCameraGodot.animation==='run'&&
      Math.abs(window.bruneCameraGodot.direction+Math.PI/4)<.03);
    await page.keyboard.up('d');
    await page.keyboard.up('z');

    await jeu.evaluate(()=>{__aldoria.G.p.x=1560;__aldoria.G.p.y=560});
    await page.keyboard.down('d');
    await jeu.waitForFunction(()=>__aldoria.G.p.x>=1600-__aldoria.G.p.r-.01);
    await page.keyboard.up('d');
    const bord=await etat();
    assert.ok(bord.x<=1600-bord.limite);
    assert.equal(await page.evaluate(()=>window.bruneCameraGodot.opacites.length),0);
    await jeu.getByRole('button',{name:'Pause',exact:true}).click();
    await jeu.getByRole('button',{name:'Mannequin · DPS'}).click();
    await jeu.waitForFunction(()=>__aldoria.G.E.some(e=>e.dummy));
    await cv.focus();
    await page.keyboard.press('1');
    await jeu.waitForFunction(()=>__aldoria.G.F.some(f=>f.type==='seisme'));
    const sauvegarde=await page.evaluate(()=>Object.keys(localStorage).some(cle=>cle.includes('aldoria_paves_camera.json')&&cle.endsWith('/aldoria-test')));
    assert.ok(sauvegarde);
    await page.goto(new URL('essais/',site).href);
    assert.equal(await page.getByRole('link',{name:'Version test nº 8 — Terrain pavé à 65°'}).getAttribute('href'),'paves-camera/');
    await page.goto(new URL('ateliers/?atelier=graphique&etude=paves-camera',site).href);
    const atelier=page.frameLocator('iframe[title="Version test nº 8 — Terrain pavé à 65°"]').frameLocator('#aldoria-interface');
    await atelier.getByRole('button',{name:'Pause',exact:true}).waitFor({timeout:90000});
    assert.deepEqual(erreurs,[]);
    console.log(JSON.stringify({repos,deplacement:marche,deplacementEtRotation:rotation}));
  } finally {await browser.close()}
}

tester().catch(e=>{console.error(e);process.exitCode=1});

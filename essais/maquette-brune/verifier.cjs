const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');

async function verifier() {
  const type = process.env.WEBKIT ? webkit : chromium;
  const navigateur = await type.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try {
    const page = await navigateur.newPage({viewport:{width:1280,height:800}});
    const erreurs = [];
    page.on('pageerror',e=>erreurs.push(e.message));
    page.on('console',m=>{
      if (/Error calling method|^(SCRIPT ERROR|ERROR):/.test(m.text()) && erreurs.length<8) erreurs.push(m.text());
    });
    const site = process.argv[2]||'http://127.0.0.1:8793/';
    await page.goto(new URL('essais/maquette-brune/',site).href);
    const cadre = page.locator('#aldoria-interface');
    const jeu = await (await cadre.elementHandle({timeout:30000})).contentFrame();
    await jeu.locator('#brune-mesure').waitFor();
    const etat = () => jeu.evaluate(()=>({x:__aldoria.G.p.x,y:__aldoria.G.p.y,
      zone:__aldoria.G.zid,test:__aldoria.S.test,arme:__aldoria.S.weapon}));
    assert.deepEqual(await etat(),{x:800,y:760,zone:'2,6',test:true,arme:'C'});
    const toile = jeu.locator('#cv');
    await toile.hover({position:{x:15,y:180}});
    await page.mouse.down();
    try {await jeu.waitForFunction(()=>__aldoria.G.p.swing>0,null,{timeout:5000});}
    finally {await page.mouse.up();}
    const marcher = async (touche,condition,argument) => {
      await page.keyboard.down(touche);
      try {await jeu.waitForFunction(condition,argument,{timeout:8000});}
      finally {await page.keyboard.up(touche);}
    };
    await marcher('ArrowUp',()=>__aldoria.G.p.y<679);
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(450);
    await page.keyboard.up('ArrowUp');
    const fontaine = await etat();
    assert.ok(fontaine.y>672 && fontaine.y<679,JSON.stringify(fontaine));
    await marcher('ArrowRight',()=>__aldoria.G.p.x>=1240);
    await marcher('ArrowDown',()=>__aldoria.G.p.y>=714);
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(450);
    await page.keyboard.up('ArrowDown');
    const forge = await etat();
    assert.ok(forge.y>715 && forge.y<726,JSON.stringify(forge));
    await marcher('ArrowUp',()=>__aldoria.G.p.y<=627);
    await marcher('ArrowRight',()=>__aldoria.G.zid==='3,6');
    await marcher('ArrowLeft',()=>__aldoria.G.zid==='2,6');

    await page.evaluate(()=>{
      const afficher=window.bruneAfficher;
      window.bruneAfficher=(...args)=>{
        if(args[0])window.controleCamera=args.slice(4);
        afficher(...args);
      };
    });
    await page.waitForFunction(()=>window.controleCamera?.length===3);
    const camera = () => page.evaluate(()=>window.controleCamera);
    const avant = await camera();
    await page.mouse.move(900,400);
    await page.mouse.wheel(0,-200);
    await page.waitForFunction(z=>window.controleCamera[2]<z,avant[2]);
    const zoom = (await camera())[2];
    await page.mouse.down({button:'right'});
    await page.mouse.move(1060,365,{steps:8});
    await page.mouse.up({button:'right'});
    await page.waitForFunction(y=>window.controleCamera[1]!==y,avant[1]);
    assert.equal((await camera())[2],zoom);
    await page.keyboard.press('v');
    await page.waitForFunction(()=>window.controleCamera[0]===Math.PI/2);
    await page.keyboard.press('m');
    await jeu.waitForFunction(()=>__aldoria.G.mapOpen);
    await page.keyboard.press('m');
    await jeu.waitForFunction(()=>!__aldoria.G.mapOpen);
    await page.keyboard.press('Escape');
    await jeu.getByRole('button',{name:'Mannequin · DPS'}).waitFor();
    assert.ok(await page.evaluate(()=>Object.keys(localStorage).some(
      cle=>cle.includes('/maquette-brune/')&&cle.endsWith('/aldoria_maquette_brune.json/aldoria-test'))));
    assert.deepEqual(erreurs,[]);
    console.log('MAQUETTE_WEB_OK',JSON.stringify({fontaine,forge,zoom}));
  } finally {
    await navigateur.close();
  }
}
verifier().catch(e=>{console.error(e);process.exitCode=1});

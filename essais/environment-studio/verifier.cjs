const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {tmpdir} = require('node:os');
const {chromium, webkit} = require('playwright');
const url = process.env.ALDORIA_URL || 'http://127.0.0.1:8792/';
const dossier = resolve(__dirname);
(async () => {
  const compat = process.argv.includes('--webkit');
  const browser = compat ? await webkit.launch() : await chromium.launch({
    executablePath: process.env.CHROME,
    args:['--enable-unsafe-swiftshader']
  });
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1440,height:940}, acceptDownloads:true});
    let atlasRequests = 0;
    page.on('request', request => {
      if (request.url().endsWith('/finition-brune-detail.png')) atlasRequests++;
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) console.log(m.text()); });
    const atlasBrune = page.waitForResponse(response => response.url().endsWith('/finition-brune-detail.png') && response.ok());
    await page.goto(url + 'ateliers/?atelier=environment-studio');
    const frame = page.frameLocator('iframe');
    await frame.locator('#nom-vue').getByText('Maison de Brune · Chêne et prune', {exact:true}).waitFor();
    for (const nom of ['Maison à colombages', 'Maison sans débords']) {
      assert.equal(await frame.locator('#cartes').getByRole('button', {name:nom,exact:true}).count(), 0);
    }
    const texture = await (await atlasBrune).body();
    assert.equal(texture.readUInt32BE(16), 2048);
    assert.equal(texture.readUInt32BE(20), 2048);
    await frame.locator('#etat:empty').waitFor({state:'attached'});
    await frame.locator('#compare').click();
    await frame.locator('#nom-comparaison').getByText('Maison de Brune · Noyer et ardoise', {exact:true}).waitFor();
    await frame.locator('#camera').selectOption('epaule');
    await frame.locator('#carmine').check();
    await frame.locator('canvas[data-carmine="true"]').waitFor();
    await frame.locator('#grille').uncheck();
    await frame.locator('#ajouter').click();
    await frame.getByRole('button', {name:'Remplacer la pièce'}).click();
    await frame.locator('#objets').getByText('Maison de Brune · Noyer et ardoise', {exact:true}).waitFor();
    await frame.locator('#supprimer').click();
    await frame.locator('#apercu').click();
    await frame.locator('#recherche').fill('façade sur rue');
    const facade = page.waitForResponse(response => response.url().includes('/facade.glb?v=bois-de-bout') && response.ok());
    await frame.locator('#cartes').getByRole('button', {name:'Façade sur rue',exact:true}).click();
    const model = await (await facade).body();
    const gltf = JSON.parse(model.subarray(20,20+model.readUInt32LE(12)));
    assert.equal(gltf.images[0].uri, 'finition-brune-detail.png');
    assert.ok(gltf.meshes[0].primitives[0].attributes.TEXCOORD_0 !== undefined);
    await frame.locator('#nom-vue').getByText('Façade sur rue', {exact:true}).waitFor();
    await frame.locator('#etat:empty').waitFor({state:'attached'});
    assert.equal(atlasRequests, 1, 'Maisons et pièces doivent partager le même atlas');
    await frame.locator('#recherche').fill('bois de chêne');
    await frame.locator('#cartes').getByRole('button', {name:'Bois de chêne',exact:true}).click();
    const sample = frame.locator('#echantillon img');
    await sample.waitFor();
    assert.ok(await sample.evaluate(async image => { await image.decode(); return image.naturalWidth > 10; }));
    assert.ok(await frame.locator('#ajouter').isDisabled());
    await frame.locator('#recherche').fill('poutre courte');
    const result = frame.locator('#cartes').getByRole('button',{name:'Poutre courte',exact:true});
    await frame.getByRole('button', {name:'Favori · Poutre courte'}).click();
    await frame.locator('#favoris').check();
    await result.click();
    await frame.locator('#ajouter').click();
    await frame.locator('#ajouter').click();
    await frame.getByRole('button',{name:'Raccorder',exact:true}).click();
    const x = frame.getByRole('spinbutton',{name:'Position · m X'});
    assert(Number(await x.inputValue()) > 1);
    await frame.locator('#miroir').click();
    assert.equal(await frame.getByRole('spinbutton',{name:'Échelle X'}).inputValue(), '-1');
    await frame.locator('#annuler').click();
    assert.equal(await frame.getByRole('spinbutton',{name:'Échelle X'}).inputValue(), '1');
    await frame.locator('#retablir').click();
    await frame.locator('#finition').selectOption('bois');
    await frame.locator('#nom-assemblage').fill('Poutre d’essai');
    await frame.locator('#sauver').click();
    await frame.locator('#cartes').getByRole('button',{name:'Poutre d’essai',exact:true}).waitFor();
    await frame.locator('#ajouter').click();
    const download = page.waitForEvent('download');
    await frame.locator('#export').click();
    const resultFile = await download;
    await resultFile.saveAs(join(tmpdir(), 'aldoria-env-' + (compat ? 'webkit' : 'chromium') + '.tscn'));
    await page.reload();
    await frame.locator('#assemblage').click();
    assert.equal(await frame.locator('#objets input').count(), 3);
    await frame.locator('#etat:empty').waitFor({state:'attached'});
    await page.goto(url + 'essais/environment-studio/?asset=maison-sans-debords');
    await page.locator('#nom-vue').getByText('Maison de Brune · Chêne et prune', {exact:true}).waitFor();
    await page.locator('canvas[data-rendu="1"]').waitFor();
    await page.evaluate(() => {
      const ancien = {asset:'maison', id:'ancienne', position:[8,0,0], rotation:[0,0,0], echelle:[1,1,1], matiere:null};
      localStorage.setItem('aldoria.environment.studio.v1', JSON.stringify({
        version:1, items:[ancien], favoris:['maison-sans-debords'], assemblages:[],
      }));
    });
    await page.reload();
    await page.locator('#assemblage').click();
    await page.locator('#objets').getByText('Maison de Brune · Chêne et prune', {exact:true}).waitFor();
    await page.locator('#objets input').check();
    assert.equal(await page.getByRole('spinbutton',{name:'Position · m X'}).inputValue(), '8');
    await page.goto(url + 'essais/environment-studio/?asset=forge');
    await page.locator('#nom-vue').getByText('Forge de Brom').waitFor();
    await page.locator('#etat:empty').waitFor({state:'attached'});
    await page.locator('canvas[data-rendu="1"]').waitFor();
    await page.screenshot({path:join(tmpdir(), 'aldoria-env-' + (compat ? 'webkit' : 'chromium') + '.png')});
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.goto(url + 'ateliers/?atelier=materiaux');
    await frame.getByRole('link', {name:'Tuiles des maisons',exact:true}).first().click();
    await frame.locator('#titre-vue').getByText('Tuiles des maisons', {exact:true}).waitFor();
    await frame.locator('#etudes img').nth(3).waitFor();
    assert.deepEqual(await frame.locator('#etudes img').evaluateAll(async images =>
      Promise.all(images.map(async image => { await image.decode(); return image.src.split('/').pop(); }))),
      ['tuile-prune-brune.png','ardoise-brune.png','mousse-brune.png','terre-cuite-brune.png']);
    assert.deepEqual(errors, []);
    const miniatures = process.argv.find(arg => arg === '--miniatures' || arg.startsWith('--miniatures='));
    if (miniatures) {
      const catalogue = JSON.parse(await fs.readFile(join(dossier, 'catalogue.json'),'utf8'));
      await fs.mkdir(join(dossier, 'miniatures'),{recursive:true});
      await page.setViewportSize({width:1220,height:600});
      for (const asset of catalogue.assets) {
        if (miniatures.endsWith('=brune') && !asset.url.endsWith('?v=bois-de-bout')) continue;
        if (miniatures.endsWith('=mobilier') && !asset.url.endsWith('?v=mobilier-brune')) continue;
        await page.goto(url + 'essais/environment-studio/?asset=' + asset.id);
        await page.locator('#nom-vue').getByText(asset.nom,{exact:true}).waitFor();
        await page.locator('#etat:empty').waitFor({state:'attached'});
        await page.locator('canvas[data-rendu="1"]').waitFor();
        const data = await page.locator('canvas').evaluate(canvas => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => {
          const image = document.createElement('canvas');
          image.width = 300; image.height = 202;
          const width = Math.min(canvas.width, Math.round(canvas.height * 300 / 202));
          image.getContext('2d').drawImage(canvas, (canvas.width-width)/2, 0, width, canvas.height, 0, 0, 300, 202);
          resolve(image.toDataURL('image/webp',.85).split(',')[1]);
        }))));
        await fs.writeFile(join(dossier, asset.miniature.split('?')[0]), Buffer.from(data, 'base64'));
        console.log(asset.id);
      }
    }
    console.log(compat ? 'WebKit OK' : 'Chromium OK');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

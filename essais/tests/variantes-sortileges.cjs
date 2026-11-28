const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  const page = await browser.newPage({viewport: {width: 1260, height: 770}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const url = new URL(process.env.ATELIER_URL || 'http://127.0.0.1:8090/essais/sortileges.html');
  url.searchParams.set('sort', 'TE3');

  // Ces quatre propositions existent uniquement dans les réponses HTTP du test.
  const all = [
    {id:'originale', number:1, name:'Originale'},
    {id:'essai-2', number:2, name:'Deuxième', parameters:{r:121}},
    {id:'essai-3', number:3, name:'Troisième', parameters:{r:133}},
    {id:'essai-4', number:4, name:'Quatrième', parameters:{r:144}}
  ];
  const entry = {lastNumber:4, official:null, versions:all};
  await page.route('**/variantes-sortileges.js*', async route => {
    const response = await route.fetch();
    const fixture = 'workshopSpellCatalogue.TE3 = ' + JSON.stringify(entry) + ';' +
      'for(const v of workshopSpellCatalogue.TE3.versions.filter(v=>v.parameters))' +
      'v.art={zone(ctx,z,front){window.testPaint=[v.id,z.r,front];SpellArt.draw(ctx,z,[],front)}};';
    await route.fulfill({response, body:(await response.text())+'\n'+fixture});
  });
  const scenes = () => page.locator('#studioScene iframe');
  async function drawings() {
    const result = [];
    for(const node of await scenes().elementHandles()) {
      const frame = await node.contentFrame();
      await frame.waitForFunction(() => window.testPaint);
      result.push(await frame.evaluate(() => window.testPaint));
    }
    return result;
  }
  try {
    await page.goto(url.href);
    assert.match(await page.locator('fieldset legend').innerText(), /En expérimentation/);
    assert.equal(await page.locator('#spellVersions input:checked').inputValue(), 'originale');
    assert.equal(await page.locator('#spellVersions input').count(), 4);
    assert.equal(await page.locator('#spellVersions .official-version').count(), 0);
    await page.getByLabel('Version 2 — Deuxième', {exact:true}).check();
    assert.deepEqual(await drawings(), [['essai-2',121,true]]);
    await page.getByLabel('Comparer avec').selectOption('essai-4');
    assert.deepEqual(await drawings(), [['essai-2',121,true], ['essai-4',144,true]]);
    const ages = await scenes().evaluateAll(nodes => nodes.map(n => n.contentWindow.__aldoria.G.scene.age));
    assert.ok(Math.abs(ages[0]-ages[1]) <= .08, 'Départs synchronisés');
    await page.getByRole('button', {name:'Rejouer'}).click();
    assert.deepEqual(await drawings(), [['essai-2',121,true], ['essai-4',144,true]]);
    await page.getByLabel('Version 4 — Quatrième', {exact:true}).check();
    assert.deepEqual(await drawings(), [['essai-4',144,true], ['essai-2',121,true]]);
    await page.setViewportSize({width:390,height:840});
    const bounds = await scenes().evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
    assert.ok(bounds[1].top >= bounds[0].bottom && bounds[1].right <= 390);
    await page.getByRole('button', {name:'Jouer en modérateur'}).click();
    const played = await page.evaluate(() => {
      const g = __aldoria.G;
      g.slots[0] = 'TE3'; g.cds[0] = 0;
      __aldoria.cast(0);
      document.querySelector('#studioReturn').click();
      const zone = g.Z.find(z => z.spell === 'TE3');
      return [zone.version.id, zone.r];
    });
    assert.deepEqual(played, ['essai-4',144]);
    await page.getByLabel('Version 2 — Deuxième', {exact:true}).check();
    assert.equal(await page.evaluate(() => __aldoria.G.Z.find(z => z.spell === 'TE3').version.id), 'essai-4');
    await page.getByLabel('Compétence ou statut').selectOption('AI8');
    const tornado = await page.evaluate(() => ({
      ids: SpellVersions.forSpell('AI8').versions.map(v => v.id),
      status: SpellVersions.status('AI8'),
      fallback: SpellVersions.resolve('AI8','ellipses').name
    }));
    assert.deepEqual(tornado, {ids:['originale'], status:'Officiel', fallback:'Entonnoir de poussière sombre'});
    assert.equal(await scenes().count(), 1);
    assert.equal(await page.locator('#spellVersions .official-version').innerText(), 'Officiel');

    entry.official = 'essai-4';
    entry.versions = all.filter(v => v.number !== 2);
    await page.goto(url.href);
    assert.equal(await page.locator('#spellVersions input:checked').inputValue(), 'essai-4');
    assert.match(await page.locator('#spellVersions label.choice').last().innerText(), /Version 4.*Officiel/s);
    await page.getByLabel('Version 3 — Troisième', {exact:true}).check();
    assert.equal(await page.evaluate(() => SpellVersions.forSpell('TE3').official), 'essai-4');
    url.searchParams.set('variante', 'essai-2');
    await page.goto(url.href);
    assert.equal(await page.locator('#spellVersions input:checked').inputValue(), 'essai-4');

    entry.versions = [all[3]];
    await page.goto(url.href);
    assert.match(await page.locator('#spellVersions').innerText(), /Version 4.*Officiel/s);
    assert.equal(await page.locator('#compareVersion').count(), 0);
    entry.official = null;
    entry.versions = [all[0]];
    await page.goto(url.href);
    assert.equal(await page.evaluate(() => SpellVersions.status('TE3')), 'Non validé');
    assert.ok(await page.locator('#spellVersions').isHidden());
    assert.equal(await page.evaluate(() => SpellVersions.forSpell('TE3').lastNumber), 4);
    assert.deepEqual(errors, []);
    console.log('Quatre versions, dessins et paramètres indépendants, comparaison sur mobile, validation et rejet vérifiés.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

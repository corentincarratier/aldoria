const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8796/';
const studio = new URL('essais/character-studio/', base);
const moteur = process.env.WEBKIT ? webkit : chromium;

async function verifier() {
  const navigateur = await moteur.launch(moteur === chromium && process.env.CHROME ? {
    executablePath: process.env.CHROME, args: ['--enable-unsafe-swiftshader'],
  } : {});
  try {
    const page = await navigateur.newPage({ viewport: { width: 1240, height: 840 } });
    const erreurs = [];
    const modeles = new Set();
    page.on('pageerror', error => erreurs.push(error.message));
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('.glb')) modeles.add(url.pathname);
    });
    await page.goto(studio.href);
    assert.equal(await page.getByRole('radio', { name: /Femme/ }).getAttribute('value'), 'femme');
    assert.equal(await page.getByRole('radio', { name: /Femme 1,60 m/ }).count(), 1);
    const cadre = page.locator('#vue');
    const habits = ['chemise', 'pantalon', 'veste', 'chaussures'].map(id => page.locator('#' + id));
    const chaussures = page.getByRole('checkbox', { name: /Chaussures/ });
    const combinaisons = 2 ** habits.length;
    const pret = () => page.waitForFunction(() => !document.getElementById('habits').disabled);
    const captures = new Set();
    for (const nom of ['Carmine', 'Homme', 'Femme']) {
      await page.getByRole('radio', { name: new RegExp(nom) }).check();
      await pret();
      assert.ok((await Promise.all(habits.map(habit => habit.isChecked()))).every(Boolean));
      const equipe = await cadre.screenshot();
      captures.add(equipe.toString('base64'));
      const costumes = new Set([equipe.toString('base64')]);
      for (let masque = 0; masque < combinaisons - 1; masque++) {
        for (const [i, habit] of habits.entries()) await habit.setChecked(Boolean(masque & (1 << i)));
        costumes.add((await cadre.screenshot()).toString('base64'));
      }
      assert.equal(costumes.size, combinaisons, `Toutes les combinaisons visibles pour ${nom}`);
      for (const habit of habits) await habit.check();
      assert.deepEqual(await cadre.screenshot(), equipe, `Tenue rétablie pour ${nom}`);
    }
    assert.equal(captures.size, 3, 'Les trois silhouettes sont distinctes');
    assert.equal(modeles.size, 3);
    assert.ok([...modeles].every(url => url.includes('/assets/character-studio/rpg/')));
    await chaussures.uncheck();
    await page.getByRole('radio', { name: /Carmine/ }).check();
    await pret();
    assert.ok(await chaussures.isChecked());
    await page.getByRole('radio', { name: /Femme/ }).check();
    await pret();
    assert.equal(await chaussures.isChecked(), false, 'La tenue est conservée au changement de mannequin');
    await chaussures.check();

    await page.locator('#prise').selectOption('Course');
    const depart = await cadre.screenshot();
    await page.waitForTimeout(170);
    assert.notDeepEqual(await cadre.screenshot(), depart, 'La course anime la tenue');
    await chaussures.uncheck();
    await chaussures.check();
    await page.locator('#prise').selectOption('');
    await page.locator('#angle').fill('64');
    assert.notDeepEqual(await cadre.screenshot(), depart);
    await page.locator('#echelle').click();
    assert.equal(await page.locator('#echelle').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(erreurs, []);
    if (process.env.ALDORIA_CAPTURE_TENUE) {
      await page.locator('#echelle').click();
      await page.locator('#angle').fill('18');
      await page.getByRole('radio', { name: /Carmine/ }).check();
      await pret();
      await page.screenshot({ path: process.env.ALDORIA_CAPTURE_TENUE });
    }
    console.log(`${moteur.name()} · Trois corps, seize états visibles par corps, essayage en course et rotation.`);
  } finally {
    await navigateur.close();
  }
}

verifier().catch(error => { console.error(error); process.exitCode = 1; });

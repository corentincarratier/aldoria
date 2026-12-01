const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium, webkit} = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8796/';
const studio = new URL('essais/character-studio/', base);
const moteur = process.env.WEBKIT ? webkit : chromium;
const catalogue = require('../../assets/character-studio/catalogue.json');
const captures = process.env.ALDORIA_CAPTURES;
const essais = [
  ['villageois', 'accueil'], ['forgeron', 'forge'], ['garde', 'veille'], ['mage', 'rituel'],
];

async function verifier() {
  const navigateur = await moteur.launch(process.env.CHROME ? {
    executablePath: process.env.CHROME, args: ['--enable-unsafe-swiftshader'],
  } : {});
  try {
    const page = await navigateur.newPage({viewport: {width: 1280, height: 800}});
    const erreurs = [];
    page.on('pageerror', error => erreurs.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && /SCRIPT ERROR|WebGL context lost/i.test(message.text())) {
        erreurs.push(message.text());
      }
    });
    const capture = nom => captures && page.screenshot({path: path.join(captures, nom + '.png')});
    const element = id => page.locator('#' + id);
    for (const [id, animation] of essais) {
      const profil = catalogue.profils[id];
      const lien = new URL('cour/?controle-camera=1', studio);
      lien.searchParams.set('profil', JSON.stringify({version: catalogue.version, ...profil}));
      await page.goto(lien.href);
      await page.waitForFunction(() => window.aldoriaStudioPose?.phase > .15, null, {timeout: 90000});
      const actif = await page.evaluate(() => window.aldoriaStudioPret);
      assert.equal(actif.geste, animation);
      for (const categorie of ['coiffure', 'barbe', 'vetement', 'accessoire']) {
        for (const piece of catalogue[categorie][profil[categorie]].objets) {
          assert.ok(actif.actifs.includes(piece), id + ' : ' + piece);
        }
      }
    }
    const url = new URL('cour/', studio);
    url.searchParams.set('profil', JSON.stringify({version: catalogue.version, ...catalogue.profils.forgeron}));
    url.searchParams.set('controle-camera', '1');
    await page.goto(url.href);
    await page.waitForFunction(() => window.aldoriaStudioPose && window.bruneCameraGodot?.animation,
      null, {timeout: 90000});
    const cadre = await (await element('aldoria-interface').elementHandle()).contentFrame();
    const cv = cadre.locator('#cv');
    const situation = () => cadre.evaluate(() => {
      const {G, S} = __aldoria;
      return {x: G.p.x, y: G.p.y, zone: G.zid, moderateur: S.test, niveau: S.lvl,
        mannequins: G.E.filter(e => e.dummy).length};
    });
    const pret = await page.evaluate(() => window.aldoriaStudioPret);
    assert.equal(pret.geste, 'forge');
    assert.ok(pret.actifs.includes('Studio_MarteauFer') && pret.actifs.includes('Studio_Tablier'));
    assert.ok(!pret.actifs.includes('Studio_Cape'));
    assert.ok(Math.abs(pret.echelle[0] - 1.17 * .73) < 1e-5);
    const depart = await situation();
    assert.deepEqual([depart.zone, depart.moderateur, depart.mannequins], ['cour-brune', true, 3]);
    const phase = await page.evaluate(() => window.aldoriaStudioPose.phase);
    await page.waitForFunction(p => Math.abs(window.aldoriaStudioPose.phase - p) > .12, phase);
    await capture('cour-70');

    await cadre.getByRole('button', {name: 'Pause', exact: true}).click();
    await cadre.getByText('Caméra orthographique', {exact: true}).click();
    await cadre.getByRole('radio', {name: '90°', exact: true}).check();
    await page.waitForFunction(() => window.bruneCameraGodot.angle === 90);
    await cadre.getByRole('button', {name: '+5 niveaux', exact: true}).click();
    assert.equal((await situation()).niveau, depart.niveau + 5);
    await cadre.getByRole('button', {name: 'Reprendre', exact: true}).click();
    await capture('cour-90');

    await cv.focus();
    await page.keyboard.down('ArrowLeft');
    try {
      await cadre.waitForFunction(x => __aldoria.G.p.x < x - 35, depart.x);
    } finally {
      await page.keyboard.up('ArrowLeft');
    }
    await page.keyboard.press('Space');
    await cadre.waitForFunction(() => __aldoria.G.p.rollCd > 0);
    await cadre.waitForFunction(() => !__aldoria.G.p.roll);
    const cible = await cadre.evaluate(() => {
      const {G} = __aldoria;
      const mannequin = G.E.find(e => e.dummy);
      Object.assign(G.p, {x: mannequin.x - 65, y: mannequin.y});
      return {x: mannequin.x, y: mannequin.y};
    });
    const visee = await cadre.evaluate(({x, y}) => bruneCamera.ecran(x, y), cible);
    const combat = await cv.boundingBox();
    await page.mouse.move(combat.x + visee.x, combat.y + visee.y);
    await page.mouse.down();
    try {
      await cadre.waitForFunction(() => __aldoria.G.E.some(e => e.dummyHits > 0));
    } finally {
      await page.mouse.up();
    }
    await cadre.getByRole('button', {name: 'Pause', exact: true}).click();
    await page.reload();
    await page.waitForFunction(() => window.aldoriaStudioPose, null, {timeout: 90000});
    const reprise = await (await element('aldoria-interface').elementHandle()).contentFrame();
    assert.equal(await reprise.evaluate(() => __aldoria.S.lvl), depart.niveau + 5);

    // Positionner le héros à portée des sorties afin de vérifier les interactions réelles.
    for (const destination of ['2,6', 'cour-brune']) {
      await reprise.evaluate(to => {
        const {G} = __aldoria;
        const p = G.l.portals.find(item => item.to === to);
        Object.assign(G.p, {x: p.x - 30, y: p.y});
        document.getElementById('cv').focus();
      }, destination);
      await page.keyboard.press('KeyF');
      await reprise.waitForFunction(z => __aldoria.G.zid === z, destination);
    }

    assert.deepEqual(erreurs, []);
    console.log('Cour Godot, profils, déplacements, combat, progression et reprise vérifiés.');
  } finally {
    await navigateur.close();
  }
}

verifier().catch(error => { console.error(error); process.exitCode = 1; });

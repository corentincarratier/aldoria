const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8796/';
const studio = new URL('essais/character-studio/', base).href;
const portail = new URL('ateliers/', base).href;

async function verifierCadre(frame) {
  const vue = frame.locator('#vue');
  await frame.waitForFunction(() => document.querySelector('#etat')?.textContent === '');
  await frame.waitForFunction(() => {
    const canvas = document.querySelector('#vue');
    return canvas.width === canvas.clientWidth * 2 && canvas.height === canvas.clientHeight * 2;
  });
  const tailles = await vue.evaluate(async canvas => {
    const mesures = [];
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame);
      mesures.push([canvas.clientWidth, canvas.clientHeight, document.documentElement.scrollHeight]);
    }
    return mesures;
  });
  const [largeur, hauteur] = tailles[0];
  assert.ok(largeur > 200 && hauteur >= 280 && hauteur < 900, JSON.stringify(tailles));
  for (const mesure of tailles) assert.deepEqual(mesure, tailles[0]);
  const commandes = await frame.locator('.vues').boundingBox();
  const image = await vue.boundingBox();
  assert.ok(Math.abs(commandes.y - image.y - image.height) <= 1);
}

async function verifier() {
  const moteur = process.env.WEBKIT ? webkit : chromium;
  const navigateur = await moteur.launch(moteur === chromium && process.env.CHROME ? {
    executablePath: process.env.CHROME, args: ['--enable-unsafe-swiftshader'],
  } : {});
  try {
    const bureau = {width: 1240, height: 840};
    const contexte = await navigateur.newContext({viewport: bureau, deviceScaleFactor: 2});
    // Safari suspend les rappels d’animation quand l’onglet s’ouvre en arrière-plan.
    const ongletMasque = await contexte.newPage();
    await ongletMasque.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await ongletMasque.goto(studio);
    await ongletMasque.locator('#cour[href*="profil="]').waitFor({state: 'attached'});
    assert.ok(await ongletMasque.locator('#vue').evaluate(canvas =>
      canvas.width === canvas.clientWidth * 2 && canvas.height === canvas.clientHeight * 2
    ), 'Le premier rendu doit précéder le premier rappel d’animation.');
    await ongletMasque.close();
    const page = await contexte.newPage();
    await page.goto(studio);
    await verifierCadre(page.mainFrame());
    await page.goto(portail);
    await page.getByRole('link', {name: 'Aldoria Character Studio', exact: true}).click();
    assert.equal(page.url(), portail + '?atelier=character-studio');
    const iframe = page.locator('iframe[title="Aldoria Character Studio"]');
    await iframe.waitFor();
    const frame = await (await iframe.elementHandle()).contentFrame();
    for (const taille of [bureau, {width: 390, height: 844}, bureau]) {
      await page.setViewportSize(taille);
      await verifierCadre(frame);
    }
    await frame.locator('#profil').selectOption('metier:forgeron');
    assert.equal(await frame.locator('#animation').inputValue(), 'forge');
    await frame.locator('#lecture').click();
    assert.equal(await frame.locator('#lecture').textContent(), 'Lecture');
    if (process.env.ALDORIA_CAPTURE_STUDIO) await page.screenshot({path: process.env.ALDORIA_CAPTURE_STUDIO});
    console.log(moteur.name() + ' · Accès direct et depuis le menu, aperçu Retina stable sur grand et petit écran.');
  } finally {
    await navigateur.close();
  }
}

verifier().catch(error => { console.error(error); process.exitCode = 1; });

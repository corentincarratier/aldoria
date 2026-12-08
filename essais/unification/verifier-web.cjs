const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const base = process.env.ALDORIA_URL || 'http://127.0.0.1:8090/';
  const output = process.env.RUNNER_TEMP || '.';
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXE || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', line => {
      if (/SCRIPT ERROR|Parse Error|Invalid call|Invalid get index/.test(line.text())) errors.push(line.text());
    });
    const go = route => page.goto(new URL(route, base).href);
    const frame = page.frameLocator('#aldoria-interface');
    const capture = name => page.screenshot({path: path.join(output, 'aldoria-'+name+'.png')});
    const game = async () => (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    await go('essais/stable-v1/?partie=officielle');
    await frame.locator('#scr-home.on #hNew').waitFor({ timeout: 90000 });
    await capture('accueil-public');
    const officialKey = 'aldoria-godot/'+new URL('essais/godot-v1/',base).pathname+'/user://aldoria_officielle.json/aldoria-v2';
    await page.evaluate(key=>localStorage.setItem(key,'controle-officiel'),officialKey);
    await go('essais/unification/');
    await frame.locator('#scr-home.on #hNew').waitFor({ timeout: 90000 });
    await capture('accueil-unification');
    await frame.getByRole('button',{name:'Jouer en mode modérateur'}).click();
    await frame.locator('#scr-game.on').waitFor();
    assert.deepEqual(await (await game()).evaluate(()=>[
      __aldoria.S.test, aldoriaSettings.webSlot
    ]), [true,'user://aldoria_unification.json']);
    await frame.locator('#pauseBtn').click();
    await frame.locator('[data-m="t-lvl"]').click();
    assert.equal(await (await game()).evaluate(()=>__aldoria.S.lvl),6);
    await capture('pause-unification');
    await go('ateliers/?atelier=sandbox');
    await page.locator('iframe[src*="mode=sandbox"]').waitFor();
    await go('essais/unification/?mode=sandbox');
    await frame.locator('#scr-game.on').waitFor({ timeout: 90000 });
    assert.deepEqual(await (await game()).evaluate(()=>[
      __aldoria.S.test, __aldoria.S.lvl, aldoriaSettings.webSlot
    ]), [true,1,'user://aldoria_sandbox.json']);
    for (const [index,zone] of ['1,6','3,6','0,6','2,6'].entries()) {
      await frame.locator('#pauseBtn').click();
      await frame.locator('[data-m="sandbox-'+index+'"]').click();
      assert.equal(await (await game()).evaluate(()=>__aldoria.G.zid),zone);
    }
    await frame.locator('#pauseBtn').click();
    await capture('pause-sandbox');
    await frame.locator('[data-m="t-dummy"]').click();
    assert.equal(await (await game()).evaluate(()=>__aldoria.G.E.some(enemy=>enemy.dummy)),true);
    await go('essais/unification/');
    await frame.locator('#scr-home.on #hNew').waitFor({ timeout: 90000 });
    await frame.getByRole('button',{name:'Jouer en mode modérateur'}).click();
    assert.equal(await (await game()).evaluate(()=>__aldoria.S.lvl),6);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),officialKey),'controle-officiel');
    assert.deepEqual(errors,[]);
    console.log('ALDORIA_UNIFICATION_WEB_OK');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});

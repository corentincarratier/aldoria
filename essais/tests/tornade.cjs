const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');

async function check(engine, options) {
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage();
    const url = new URL(process.env.ATELIER_URL || 'http://127.0.0.1:8090/essais/sortileges.html');
    url.searchParams.set('sort', 'AI8');
    await page.goto(url.href);
    await page.locator('#spellVersions .official-version').waitFor();
    const scene = await (await page.locator('#studioScene iframe').elementHandle()).contentFrame();
    await scene.waitForFunction(() => window.__aldoria?.G?.scene);
    const green = await scene.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 240; canvas.height = 180;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#293b40';
      ctx.fillRect(0, 0, 240, 180);
      const zone = {spell:'AI8', x:120, y:140, r:80, t:1.08, dur:5};
      for (const front of [false, true]) SpellArt.draw(ctx, zone, [], front);
      const {data} = ctx.getImageData(70, 62, 106, 38);
      let sum = 0;
      for (let i=1; i<data.length; i+=4) sum += data[i];
      return sum / (data.length / 4);
    });
    // Dans la bouche du nuage, la référence historique vaut 88 et le rendu pâle 152.
    assert.ok(Math.abs(green - 88) < 8, engine.name()+' : '+green);
    console.log(engine.name(), green);
  } finally { await browser.close(); }
}
(async () => {
  await check(chromium, {channel:'chrome'});
  await check(webkit);
})().catch(e => {console.error(e); process.exitCode=1});

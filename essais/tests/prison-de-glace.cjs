const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1300, height: 770 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = new URL(process.env.ATELIER_URL || 'http://127.0.0.1:8090/essais/sortileges.html');
  const output = process.env.RUNNER_TEMP || require('node:os').tmpdir();

  async function scene() {
    const nodes = await page.locator('#studioScene iframe').elementHandles();
    assert.equal(nodes.length, 1);
    const frame = await nodes[0].contentFrame();
    await frame.waitForLoadState();
    return frame;
  }
  async function sample(frame) {
    return frame.evaluate(() => {
      const g = __aldoria.G, zone = g.Z.find(z => z.spell === 'GL6');
      return {age: zone?.t || 0, done: !!zone?.done,
        enemies: g.E.map(e => [Math.hypot(e.x-g.scene.aim.x, e.y-g.scene.aim.y), e.freeze])};
    });
  }
  try {
    url.searchParams.set('sort', 'GL6');
    await page.clock.install({ time: new Date('2026-01-05T12:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-05T12:00:02Z'));
    await page.goto(url.href);
    const catalogue = await page.evaluate(() => Object.entries(workshopSpellCatalogue).map(([id, entry]) => ({
      id, last:entry.lastNumber, official:entry.official,
      versions:entry.versions.map(v => ({id:v.id, number:v.number, name:v.name}))
    })));
    for (const entry of catalogue) {
      const {versions} = entry;
      assert.ok(versions.length > 0 && Number.isInteger(entry.last), entry.id);
      assert.equal(new Set(versions.map(v => v.id)).size, versions.length, entry.id);
      assert.ok(entry.official === null || versions.some(v => v.id === entry.official), entry.id);
      for (const [i,v] of versions.entries()) {
        assert.ok(v.id && v.name && Number.isInteger(v.number) && v.number <= entry.last, entry.id);
        assert.ok(v.number > (versions[i-1]?.number || 0), entry.id);
      }
    }
    assert.equal(await page.locator('#spellChoice').inputValue(), 'GL6');
    assert.match(await page.locator('#spellVersions').innerText(), /Version 2 — Glace qui fend le sol/);
    assert.equal(await page.locator('#spellVersions .official-version').innerText(), 'Officiel');
    assert.equal(await page.locator('#compareVersion').count(), 0);
    assert.doesNotMatch(await page.locator('#spellStudio').innerText(), /pics? d[’']origine/i);
    const frame = await scene();
    assert.equal(new URL(frame.url()).searchParams.get('variante'), 'sillage');
    await frame.evaluate(() => {
      window.passes = [0, 0];
      window.actorKinds = new Set();
      const actor = CorpsBrune.draw, wake = IceWake.draw;
      CorpsBrune.draw = (ctx, pose, kind) => {
        actorKinds.add(kind);
        return actor(ctx, pose, kind);
      };
      IceWake.draw = (ctx, zone, front) => {
        passes[front ? 1 : 0]++;
        return wake(ctx, zone, front);
      };
    });
    await page.clock.runFor(160);
    const start = await sample(frame);
    await page.clock.runFor(880);
    const outer = await sample(frame);
    await page.clock.runFor(320);
    const middle = await sample(frame);
    await page.screenshot({path: path.join(output, 'prison-traversee.png')});
    await page.clock.runFor(540);
    const centre = await sample(frame);
    assert.ok(outer.age > 0 && outer.age < middle.age);
    assert.equal(middle.done, false);
    assert.equal(centre.done, true);
    assert.equal(centre.enemies.length, 3);
    assert.ok(centre.enemies.every(([d,freeze],i) => d + 35 < start.enemies[i][0] && freeze > 1.3));
    assert.deepEqual(await frame.evaluate(() => [...actorKinds].sort()), [0, 1]);
    assert.ok(await frame.evaluate(() => passes.every(n => n > 0)));
    await page.clock.runFor(2300);
    assert.ok((await sample(frame)).enemies.every(([,freeze]) => freeze <= 0));
    await page.getByRole('button', {name:'Rejouer'}).click();
    const replay = await scene();
    await page.clock.runFor(160);
    assert.equal(await replay.evaluate(() => __aldoria.G.scene.cast), false);

    // Un ancien favori doit lancer la référence officielle, même en scène seule.
    url.searchParams.set('scene', 'GL6');
    url.searchParams.set('variante', 'origine');
    await page.goto(url.href);
    await page.clock.runFor(1800);
    assert.equal(await page.evaluate(() => __aldoria.G.Z.find(z => z.prison)?.done), true);
    assert.equal(await page.evaluate(() => SpellVersions.resolve('GL6', 'origine').id), 'sillage');
    assert.deepEqual(errors, []);
    console.log('GL6 officielle, deux passes, rabattement, gel, dégel, relecture et ancien favori vérifiés.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });

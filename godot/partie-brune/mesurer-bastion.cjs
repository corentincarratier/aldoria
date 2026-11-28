const assert = require('node:assert/strict');
const {chromium} = require('playwright');

function stats(intervals) {
  assert.ok(intervals.length > 0, 'Aucun dessin dans la période mesurée');
  const sorted = [...intervals].sort((a,b) => a-b);
  const mean = intervals.reduce((a,b) => a+b,0) / intervals.length;
  return {images:intervals.length, fps:+(1000/mean).toFixed(1), p95ms:+sorted[Math.ceil(sorted.length*.95)-1].toFixed(1), maxMs:+sorted.at(-1).toFixed(1)};
}

(async () => {
  const url = new URL(process.env.ALDORIA_BRUNE_URL || 'http://127.0.0.1:8090/essais/godot-brune/');
  url.searchParams.set('monstres','1');
  url.searchParams.set('profil','bastion');
  const args = process.argv.includes('--logiciel') ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({args});
  try {
    const page = await browser.newPage({viewport:{width:1000,height:720}});
    await page.goto(url.href);
    const ui = page.frameLocator('#aldoria-interface');
    const form = ui.locator('#balance-form');
    await form.locator('button[type=submit]').click({timeout:90000});
    await ui.locator('#pauseBtn').click();
    await ui.locator('#mbox summary').filter({hasText:'Graphismes'}).click();
    await ui.locator('#mbox [data-graphics=preset]').selectOption('Élevé');
    await ui.locator('[data-m=resume]').click();
    const cv = ui.locator('#cv');
    await cv.focus();
    await page.keyboard.down('ArrowRight');
    const frame = await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    await frame.waitForFunction(() => {
      const {p,E} = __aldoria.G;
      return Math.hypot(p.x-E[0].x,p.y-E[0].y)<70;
    });
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(1000);
    const sample = await cv.evaluate(async c => {
      const g = __aldoria.G, tank = g.E[0];
      const idle = [], combat = [], impacts = [], ripostes = [];
      const ctx = c.getContext('2d'), clear = ctx.clearRect;
      let previous = 0, lastHp = tank.hp, hits = 0, exposedHits = 0;
      let striking = false, previousImpact = false, previousCounter = false;
      ctx.clearRect = function(...args) {
        const now = performance.now();
        if(previous) {
          (striking ? combat : idle).push(now-previous);
          if(striking && previousImpact)impacts.push(now-previous);
          if(striking && previousCounter)ripostes.push(now-previous);
        }
        previous = now;
        previousImpact = tank.impact && g.t-tank.impact.time < .13;
        previousCounter = g.p.impact && g.t-g.p.impact.time < .13;
        if(tank.hp < lastHp) {
          hits++;
          if(previousImpact)exposedHits++;
        }
        lastHp = tank.hp;
        return clear.apply(this,args);
      };
      try {
        await new Promise(r=>setTimeout(r,3500));
        striking=true;
        previous=0;
        g.mdown=true;
        await new Promise(r=>setTimeout(r,7200));
      } finally {
        g.mdown=false;
        ctx.clearRect=clear;
      }
      return {idle,combat,impacts,ripostes,hits,exposedHits};
    });
    assert.ok(sample.hits>sample.exposedHits && sample.exposedHits>0, 'Le duel doit comprendre un coup sur le bouclier et une touche pendant la riposte');
    console.log('CADENCE_BASTION_ELEVE', JSON.stringify({repos:stats(sample.idle),combat:stats(sample.combat),
      impacts:stats(sample.impacts),ripostes:stats(sample.ripostes),coups:sample.hits,touchesPendantRiposte:sample.exposedHits}));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

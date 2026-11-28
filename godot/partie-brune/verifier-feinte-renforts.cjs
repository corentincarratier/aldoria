const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = new URL(process.env.ALDORIA_BRUNE_URL || 'http://127.0.0.1:8090/essais/godot-brune/');
url.searchParams.set('monstres', '1');

(async () => {
  const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const ui = page.frameLocator('#aldoria-interface');
    const form = ui.locator('#balance-form');
    await page.goto(url.href);
    await form.waitFor({timeout:90000});
    await form.locator('[data-base]').selectOption('archere');
    await form.getByText('Comportements', {exact:true}).click();
    const feint = form.getByLabel('Feinte', {exact:true});
    assert.equal(await feint.isChecked(), false);
    await feint.check();
    await form.getByText('Bibliothèque d’attaques', {exact:true}).click();
    for (const box of await form.locator('[data-set="moves"]').all()) {
      await box.setChecked(await box.getAttribute('value') === 'aimedShot');
    }
    await form.getByText('Régler une attaque', {exact:true}).click();
    await form.locator('[data-rule-move]').selectOption('aimedShot');
    await form.locator('[data-rule="cooldown"]').fill('4');
    await form.locator('[data-edit="save"]').click();
    await form.locator('[data-edit="load"]').click();
    assert.equal(await feint.isChecked(), true);
    const game = await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const shots = await game.evaluate(() => {
      document.querySelector('#balance-form').requestSubmit();
      const {G:g,update} = __aldoria, archer = g.E[0];
      g.god = true;
      // Immobiliser le tireur conserve la même ligne de tir pendant les deux préparations.
      archer.x = g.p.x + 205;
      archer.y = g.p.y;
      archer.root = 60;
      const phases = [], projectiles = new Set();
      let fakeReleased = false, realReleased = false, fakeShots = null;
      for (let i=0; i<2700 && !realReleased; i++) {
        update(1/60);
        const a = archer.act;
        if (a?.m !== 'aimedShot') continue;
        const phase = (a.withdrawAt ? 'feinte-' : 'tir-') + a.ph;
        if (phases.at(-1) !== phase) phases.push(phase);
        for (const p of g.P) if (p.owner === archer) projectiles.add(p);
        if (!fakeReleased && phase === 'feinte-rec') {
          fakeReleased = true;
          fakeShots = projectiles.size;
        }
        realReleased = fakeReleased && phase === 'tir-rec' && projectiles.size > 0;
      }
      return {zone:g.zid, phases, fakeShots, realReleased};
    });
    assert.equal(shots.zone, 'cour-brune');
    assert.deepEqual(shots.phases.slice(0,4), ['feinte-tell','feinte-rec','tir-tell','tir-rec']);
    assert.equal(shots.fakeShots, 0);
    assert.ok(shots.realReleased);

    await page.reload();
    await form.waitFor({timeout:90000});
    await form.getByText('Comportements', {exact:true}).click();
    await form.getByLabel('Appel de renforts', {exact:true}).check();
    await form.locator('[data-edit="add"]').click();
    await form.locator('[data-base]').selectOption('brute');
    await form.locator('[data-edit="save"]').click();
    await form.locator('[data-edit="load"]').click();
    const secondGame = await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const trials = await secondGame.evaluate(() => {
      const outcomes = [];
      for (const trial of ['appel','interruption','autre faction','aucun module']) {
        const editor = document.querySelector('#balance-form');
        if (trial === 'aucun module') editor.querySelector('[data-set="modules"][value="rally"]').click();
        editor.requestSubmit();
        const {G:g,update} = __aldoria, [caller,ally] = g.E;
        if (trial === 'autre faction') ally.team = 'autre';
        g.god = true;
        const initialDistance = Math.hypot(ally.x-caller.x,ally.y-caller.y);
        let started=false, searchPoint=null, callPoint=null, joined=false, nearest=initialDistance;
        for (let i=0;i<(trial==='appel'?2100:720);i++) {
          update(1/60);
          if (caller.act?.m==='rally' && caller.act.ph==='tell') {
            started=true;
            if (trial==='interruption') caller.stun=.5;
            if (!searchPoint) callPoint={x:caller.x,y:caller.y};
          }
          if (ally.ralliedUntil && !searchPoint && ally.last) searchPoint={...ally.last};
          if (searchPoint && ally.state==='hunt') joined=true;
          nearest=Math.min(nearest,Math.hypot(ally.x-caller.x,ally.y-caller.y));
          if (joined) break;
        }
        outcomes.push({trial,started,joined,initialDistance,nearest,searchPoint,callPoint,
          actors:g.E.length,answer:ally.lastTactic,state:ally.state,position:[ally.x,ally.y],speed:ally.d.spd});
        document.querySelector('#pauseBtn').click();
        document.querySelector('[data-m="workshop"]').click();
      }
      return outcomes;
    });
    const [call, interrupted, foreign, disabled] = trials;
    assert.ok(call.started && call.joined && call.initialDistance-call.nearest>150, JSON.stringify(call));
    assert.deepEqual(call.searchPoint,call.callPoint);
    assert.match(call.answer,/Rejoint/);
    assert.equal(call.actors,2);
    assert.ok(interrupted.started && !interrupted.searchPoint);
    assert.ok(!foreign.started && !foreign.searchPoint);
    assert.ok(!disabled.started && !disabled.searchPoint);
    assert.deepEqual(errors,[]);
    console.log('BRUNE_FEINTE_RENFORTS_OK', JSON.stringify({shots,trials}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});

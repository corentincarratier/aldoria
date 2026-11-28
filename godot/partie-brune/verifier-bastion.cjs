const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL(process.env.ALDORIA_BRUNE_URL || 'http://127.0.0.1:8090/essais/godot-brune/');
url.searchParams.set('monstres', '1');
url.searchParams.set('profil', 'bastion');

(async () => {
  const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1000,height:720}});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await page.goto(url.href);
    const ui = page.frameLocator('#aldoria-interface'), form = ui.locator('#balance-form');
    await form.waitFor({timeout:90000});
    assert.equal(await form.locator('[data-base]').inputValue(), 'bastion');
    assert.equal(await form.locator('[name=role]').inputValue(), 'C');
    await form.locator('[data-edit=save]').click();
    await form.locator('[data-base]').selectOption('loup');
    await form.locator('[data-edit=load]').click();
    assert.equal(await form.locator('[data-field=skin]').inputValue(), 'bastion');

    const game = await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const duel = await game.evaluate(() => {
      document.querySelector('#balance-form').requestSubmit();
      const {G:g,keys,update} = __aldoria, tank = g.E[0], hero = g.p;
      const tick = () => update(1/60);
      const canStrike = () => g.atkCd <= 0 && !(hero.stun>0);
      function strike() {
        const hp=tank.hp;
        g.mdown=true;tick();g.mdown=false;
        return hp-tank.hp;
      }
      const initialX=tank.x, initialY=tank.y, hp=hero.hp;
      let unsolicited=false;
      keys.add('ArrowRight');
      for(let i=0;i<120 && Math.hypot(hero.x-tank.x,hero.y-tank.y)>68;i++)tick();
      keys.delete('ArrowRight');
      for(let i=0;i<300;i++){tick();if(tank.act)unsolicited=true}
      const quiet=!unsolicited && hp===hero.hp && Math.hypot(initialX-tank.x,initialY-tank.y)<2;
      const guarded=strike(), baitTime=g.t;
      for(let i=0;i<120 && !tank.act?.shieldCounter;i++)tick();
      const opens=g.t, windup=tank.act?.T;
      while (!canStrike() && g.t-baitTime<3)tick();
      const secondAt=g.t-baitTime, before=tank.act?.ph, exposed=strike(), after=tank.act?.ph;
      const heroBefore=hero.hp+hero.arm;
      for(let i=0;i<120 && tank.act?.ph==='tell';i++)tick();
      const impact=g.t, recovery=tank.act?.ph, hammerDamage=heroBefore-hero.hp-hero.arm;
      while (!canStrike() && g.t-impact<3)tick();
      const guardedAgain=strike();
      return {zone:g.zid,quiet,guarded,exposed,guardedAgain,before,after,recovery,hammerDamage,windup,
        opens:opens-baitTime,impact:impact-baitTime,window:impact-opens,secondAt};
    });
    console.log('DUEL_BASTION',JSON.stringify(duel));
    assert.equal(duel.zone,'cour-brune');
    assert.ok(duel.quiet);
    assert.ok(duel.guarded>0 && duel.exposed>=duel.guarded*17);
    assert.deepEqual([duel.before,duel.after,duel.recovery],['tell','tell','rec']);
    assert.ok(duel.hammerDamage>0);
    assert.ok(duel.guardedAgain>0 && duel.guardedAgain<=duel.exposed*.07);
    assert.ok(duel.opens<duel.secondAt && duel.secondAt<duel.impact);
    assert.ok(Math.abs(duel.window-duel.windup)<.025);
    const late = await game.evaluate(() => {
      document.querySelector('#pauseBtn').click();
      document.querySelector('[data-m=workshop]').click();
      document.querySelector('#balance-form').requestSubmit();
      const {G:g,keys,update}=__aldoria, tank=g.E[0];
      const tick=()=>update(1/60);
      keys.add('ArrowRight');
      for(let i=0;i<120 && Math.hypot(g.p.x-tank.x,g.p.y-tank.y)>68;i++)tick();
      keys.delete('ArrowRight');
      g.mdown=true;tick();g.mdown=false;
      for(let i=0;i<120 && !(tank.act?.shieldCounter && tank.act.t>=tank.act.T-.25);i++)tick();
      // Rouler au-delà du marteau permet de retenter le coup dès la première image après l’impact.
      document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
      document.body.dispatchEvent(new KeyboardEvent('keyup',{code:'Space',bubbles:true}));
      const rolled=!!g.p.roll;
      for(let i=0;i<70 && tank.act?.ph==='tell';i++)tick();
      const phase=tank.act?.ph, hp=tank.hp;
      g.mdown=true;tick();g.mdown=false;
      return {rolled,phase,damage:hp-tank.hp,afterImpact:tank.act?.t};
    });
    console.log('GARDE_APRES_IMPACT',JSON.stringify(late));
    assert.ok(late.rolled && late.phase==='rec' && late.damage>0 && late.damage<=duel.guarded*1.01);
    assert.ok(late.afterImpact<=1/60+.001);
    assert.deepEqual(errors,[]);
    console.log('BRUNE_BASTION_RIPOSTE_OK');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

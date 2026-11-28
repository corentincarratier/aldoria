const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = new URL(process.env.ALDORIA_BRUNE_URL || 'http://127.0.0.1:8090/essais/godot-brune/');
url.searchParams.set('equilibrage', '1');

(async () => {
  const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try {
    const page = await browser.newPage({viewport:{width:1000,height:700}});
    const errors = [];
    page.on('pageerror', error => {errors.push(error.message);console.error(error.message)});
    page.on('console', message => {
      if (/SCRIPT ERROR|Parse Error|Invalid (call|access)/.test(message.text())) errors.push(message.text());
    });
    await page.goto(url.toString());
    const game = page.frameLocator('#aldoria-interface');
    const form = game.locator('#balance-form');
    await form.waitFor({timeout:85000});
    const submit = form.locator('button[type=submit]');
    await form.locator('[name=enemyHp]').fill('1');
    await form.locator('[name=enemyXp]').fill('5');
    await form.locator('[name=enemyStars]').fill('2');
    await form.locator('[name=heroHp]').fill('230');
    await form.locator('[name=enemyDamage]').fill('0');
    await form.locator('[name=spellPower]').fill('1.5');
    await submit.click();
    assert.deepEqual(await game.locator('#cv').evaluate(() => {
      const {G,S} = __aldoria;
      return {zone:G.zid, foes:G.E.map(e=>[e.t,e.hp,e.d.dmg]), hp:G.p.hp, lvl:S.lvl, weapon:S.weapon, mod:S.test};
    }), {zone:'cour-brune',foes:[['brute',1,0]],hp:230,lvl:10,weapon:'R',mod:true});
    await page.waitForFunction(() => document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria?.G?.t>.05,null,{timeout:10000});
    const aim = await game.locator('#cv').evaluate(() => {
      const {G:g} = __aldoria, e = g.E[0];
      return {x:g.ox+e.x*g.sc,y:g.oy+e.y*g.sc};
    });
    const canvas = await game.locator('#cv').boundingBox();
    await page.mouse.move(canvas.x+aim.x,canvas.y+aim.y);
    await page.keyboard.down('1');
    await page.waitForFunction(() => document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria?.G?.skillAim?.id === 'R2',null,{timeout:10000});
    await page.keyboard.up('1');
    await game.getByRole('cell', {name:'Victoire',exact:true}).waitFor({timeout:12000});
    assert.match(await game.locator('.balance-results tbody').innerText(), /5 XP · 2 ★/);
    for (const [role,weapon,spell,hp] of [['C','C','C2',250],['M','S','FE2',230]]) {
      await form.locator('[name=role]').selectOption(role);
      await submit.click();
      assert.deepEqual(await game.locator('#cv').evaluate(() => {
        const {G,S} = __aldoria;
        return {weapon:S.weapon,spell:G.slots[0],hp:G.p.hp,stars:S.pts,cds:G.cds};
      }), {weapon,spell,hp,stars:10,cds:[0,0,0,0]});
      await page.keyboard.press('Escape');
      await game.getByRole('button',{name:'Atelier d’équilibrage'}).click();
      await form.waitFor();
    }
    const keys = await page.evaluate(() => Object.keys(localStorage));
    assert.ok(!keys.some(key => key.endsWith('/aldoria-test') || key.endsWith('/aldoria-v2') || key==='aldoria-test' || key==='aldoria-v2'));
    assert.deepEqual(errors,[]);
    if(process.env.RUNNER_TEMP)await page.screenshot({path:process.env.RUNNER_TEMP+'/brune-equilibrage.png'});
    console.log('BRUNE_EQUILIBRAGE_DUEL_CLASSES_RECOMPENSES_SESSION_OK');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

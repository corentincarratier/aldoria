// Usage : node verifier.cjs http://localhost:8000/essais/heros-carmin-bleu/
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = new URL(process.argv[2] || process.env.ALDORIA_URL || 'http://127.0.0.1:8000/essais/heros-carmin-bleu/');
const previousKeys = ['aldoria-v2', 'aldoria-test', 'aldoria-audio-muted'];
for (const [directory, file] of [
  ['godot-v1', 'aldoria_officielle'], ['godot-v1', 'aldoria_v1_godot'],
  ['preproduction', 'aldoria_preproduction'], ['stable-v1', 'aldoria_officielle'],
]) {
  const path = new URL('../' + directory + '/', url).pathname;
  previousKeys.push(...['aldoria-v2', 'aldoria-test'].map(key => 'aldoria-godot/' + path + '/user://' + file + '.json/' + key));
}
const markers = previousKeys.map((name, i) => ({name, value:JSON.stringify({foreign:i, test:true, zone:'temoin', owned:[]})}));

async function gameFrame(page) {
  const embedded = page.locator('#aldoria-interface');
  await embedded.waitFor({timeout:90000});
  const game = await (await embedded.elementHandle()).contentFrame();
  await game.waitForFunction(() => window.__aldoria?.G?.t > 0 && window.aldoriaHost?.clockActive, null, {timeout:90000});
  return game;
}

async function assertPreserved(page) {
  const actual = await page.evaluate(keys => keys.map(({name}) => localStorage.getItem(name)), markers);
  assert.deepEqual(actual, markers.map(({value}) => value), 'Les créneaux de test, officiel et de préproduction doivent être intacts.');

  // Le fichier local du moteur subsiste dans IndexedDB indépendamment des
  // créneaux localStorage. Un essai qui modifie l'un des deux est mal isolé.
  const paths = await page.evaluate(async () => {
    const result = [];
    for (const {name} of await indexedDB.databases()) {
      if (!name) continue;
      const db = await new Promise((ok, fail) => {
        const req = indexedDB.open(name);
        req.onsuccess = () => ok(req.result);
        req.onerror = () => fail(req.error);
      });
      try {
        if (!db.objectStoreNames.contains('FILE_DATA')) continue;
        const keys = await new Promise((ok, fail) => {
          const req = db.transaction('FILE_DATA').objectStore('FILE_DATA').getAllKeys();
          req.onsuccess = () => ok(req.result);
          req.onerror = () => fail(req.error);
        });
        result.push(...keys.map(String));
      } finally { db.close(); }
    }
    return result;
  });
  assert(!paths.some(key => /\/(?:aldoria_v1_godot|aldoria_officielle|aldoria_preproduction)\.json(?:\.tmp)?$/.test(key)), 'Un fichier Godot d’une autre version a été écrit.');
}

async function scenePixels(game) {
  return game.locator('#cv').evaluate(canvas => {
    const g = window.__aldoria.G;
    const ctx = canvas.getContext('2d');
    const {width:w, height:h} = canvas;
    const data = ctx.getImageData(0,0,w,h).data;
    const key = offset => (data[offset] << 16) + (data[offset + 1] << 8) + data[offset + 2];
    const histogram = new Map();
    for (let i = 0; i < data.length; i += 24) if (data[i + 3] === 255) {
      const rgb = key(i);
      histogram.set(rgb, (histogram.get(rgb) || 0) + 1);
    }
    const [color, count] = [...histogram].reduce((best, row) => row[1] > best[1] ? row : best, [0,0]);
    const sx = w/g.vw, sy = h/g.vh;
    const x = (g.ox + g.p.x*g.sc)*sx, y = (g.oy + g.p.y*g.sc)*sy;
    const span = Math.ceil(45*g.sc*Math.max(sx,sy));
    let opaqueHero = 0, redCloth = 0;
    for (let j=Math.max(0,Math.floor(y-span)); j<Math.min(h,y+span); j++) {
      for (let i=Math.max(0,Math.floor(x-span)); i<Math.min(w,x+span); i++) {
        const k = 4*(w*j+i), r=data[k], green=data[k+1], b=data[k+2];
        if (key(k)!==color && data[k+3]===255) {
          opaqueHero++;
          if (r>green*1.25 && r>b*1.22 && green<130) redCloth++;
        }
      }
    }
    return {rgb:[color>>16, (color>>8)&255, color&255], flat:count*24/data.length, opaqueHero, redCloth};
  });
}

async function selectWeapon(game, id, code) {
  const button = game.locator(id);
  if (await button.getAttribute('aria-pressed') !== 'true') await button.click();
  await game.waitForFunction(([selector,value]) => __aldoria.S.weapon===value &&
    document.querySelector(selector).getAttribute('aria-pressed')==='true', [id,code]);
}

// Marcher jusqu'à une interaction de la V1 à partir de la position sauvegardée.
async function walkToPortal(page,game,target) {
  const goal = await game.evaluate(id => {
    const p=__aldoria.G.l.portals.find(item=>item.to===id);
    return {x:p.x,y:p.y};
  },target);
  for (const [axis,left,right] of [['x','ArrowLeft','ArrowRight'],['y','ArrowUp','ArrowDown']]) {
    const from=await game.evaluate(k=>__aldoria.G.p[k],axis);
    if(Math.abs(goal[axis]-from)<18)continue;
    const sign=Math.sign(goal[axis]-from),key=sign>0?right:left;
    await page.keyboard.down(key);
    try {
      await game.waitForFunction(([k,end,dir]) => dir*(end-__aldoria.G.p[k])<12,
        [axis,goal[axis],sign],{timeout:9000});
    } finally { await page.keyboard.up(key); }
  }
  await page.keyboard.press('f');
  await game.waitForFunction(id=>__aldoria.G.zid===id,target,{timeout:4000});
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const context = await browser.newContext({viewport:{width:1000,height:700}, deviceScaleFactor:1,
      storageState:{cookies:[],origins:[{origin:url.origin, localStorage:markers}]}});
    const page = await context.newPage(), errors = [], loaded = new Set();
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', response => {
      const path = new URL(response.url()).pathname;
      if (response.ok() && /\.(wasm|pck)$/.test(path)) loaded.add(path.split('.').at(-1));
    });
    await page.goto(url.href);
    let game = await gameFrame(page);
    const session = await game.evaluate(() => ({
      mod:aldoriaHost.moderator, test:__aldoria.S.test, active:aldoriaHost.clockActive,
      region:__aldoria.G.zid, slot:aldoriaSettings.webSlot, native:typeof parent.AldoriaGodot?.tick,
      monsters:__aldoria.G.E.length, villagers:__aldoria.G.V.length,
    }));
    assert.deepEqual([...loaded].sort(), ['pck','wasm']);
    assert(session.mod && session.test && session.active && session.native==='function' && session.slot);
    assert.equal(session.slot,'user://aldoria_carmin_bleu.json');assert.equal(session.region,'carmin');
    assert.equal(session.monsters,0); assert.equal(session.villagers,0);
    const hero=await page.evaluate(()=>window.herosCarmin.inspect());
    assert.equal(hero.anchors,6);assert(hero.frames>0 && hero.points>100 && hero.hem.every(Number.isFinite));
    await game.waitForFunction(() => __aldoria.G.t > .3);
    const pixels = await scenePixels(game);
    assert.deepEqual(pixels.rgb, [99,124,148], 'Le fond est le bleu de la scène carmin.');
    assert(pixels.flat>.92, 'Le fond bleu uni doit couvrir la scène.');
    assert(pixels.redCloth>8 && pixels.opaqueHero>50, 'Le héros carmin doit être dessiné à sa position de jeu.');

    const canvas = game.locator('#cv');
    const canvasRect = await canvas.boundingBox();
    for (const [dx,dy] of [[135,0],[0,135],[-135,4],[-135,-4],[0,-135]]) {
      const cursor = await game.evaluate(({dx,dy}) => {
        const g = __aldoria.G;
        return {x:g.ox+g.p.x*g.sc+dx,y:g.oy+g.p.y*g.sc+dy};
      },{dx,dy});
      await page.mouse.move(canvasRect.x+cursor.x,canvasRect.y+cursor.y);
      await game.waitForFunction(({x,y}) => {
        const g = __aldoria.G;
        const direction = Math.atan2(y-g.oy-g.p.y*g.sc,x-g.ox-g.p.x*g.sc);
        const {headDirection,action} = parent.herosCarmin.inspect();
        return action==='idle' && Math.cos(headDirection-direction)>.99;
      },cursor,{timeout:3000});
    }
    const start = await game.evaluate(() => __aldoria.G.p.x);
    await page.keyboard.down('ArrowRight');
    await game.waitForFunction(x => __aldoria.G.p.x > x+25 && parent.herosCarmin.inspect().action==='run', start, {timeout:5000});
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('Space');
    await game.waitForFunction(() => __aldoria.G.p.rollCd>0 && parent.herosCarmin.inspect().action==='roll', null, {timeout:3000});
    await game.waitForFunction(() => !__aldoria.G.p.roll);

    await selectWeapon(game,'#arme-epee','C');
    const rect = await canvas.boundingBox();
    const aim = {x:rect.x+rect.width*.72, y:rect.y+rect.height*.58};
    await page.mouse.move(aim.x,aim.y);
    const swing = await game.evaluate(() => __aldoria.G.p.swing || 0);
    await page.mouse.down();
    await game.waitForFunction(value => (__aldoria.G.p.swing||0) > value && parent.herosCarmin.inspect().action==='sword', swing, {timeout:5000});
    await page.mouse.up();

    await selectWeapon(game,'#arme-arc','R');
    await page.mouse.move(aim.x,aim.y); await page.mouse.down();
    await game.waitForFunction(() => {
      const hero=parent.herosCarmin.inspect();
      return __aldoria.G.chg?.t > .28 && hero.action==='charge' && hero.arrowInHand && hero.bowDraw>0;
    }, null, {timeout:5000});
    await page.mouse.up();
    await game.waitForFunction(() => __aldoria.G.P.some(p => p.from==='p' && p.basic && p.arrow && Math.hypot(p.vx,p.vy)>0)
      && parent.herosCarmin.inspect().action==='release' && !parent.herosCarmin.inspect().arrowInHand,
      null, {timeout:3000});
    await game.locator('#pauseBtn').click();
    const saved = await game.evaluate(() => {
      const save = JSON.parse(aldoriaHost.storage.getItem('aldoria-test'));
      return {x:save.pos.x, y:save.pos.y, weapon:save.weapon, zone:save.zone};
    });
    assert.equal(saved.weapon,'R');
    await assertPreserved(page);
    await page.reload();
    game = await gameFrame(page);
    const resumed = await game.evaluate(() => ({x:Math.round(__aldoria.G.p.x), y:Math.round(__aldoria.G.p.y),
      weapon:__aldoria.S.weapon, zone:__aldoria.G.zid}));
    assert.deepEqual(resumed,saved,'La V1 doit retrouver la partie bleue après rechargement.');
    await walkToPortal(page,game,'2,6');
    assert(await game.evaluate(()=>__aldoria.G.V.length>0), 'Le hameau V1 doit retrouver ses habitants.');
    assert.equal(await game.evaluate(()=>__aldoria.S.weapon),'R');
    await walkToPortal(page,game,'carmin');
    await game.waitForFunction(()=>parent.herosCarmin.inspect().frames>0);
    assert.deepEqual((await scenePixels(game)).rgb,pixels.rgb,'Le plateau bleu doit réapparaître au retour.');
    await assertPreserved(page);
    assert.deepEqual(errors,[]);
    console.log('Moteur Godot V1, modérateur actif, fond bleu, déplacement, roulade, coup d’épée, tir à l’arc et retour du hameau avec sauvegarde isolée vérifiés.', {session,pixels});
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode=1; });

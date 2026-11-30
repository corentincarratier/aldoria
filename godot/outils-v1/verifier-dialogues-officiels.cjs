const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');

const base = process.env.ALDORIA_URL || 'http://127.0.0.1:8090/';
const engine = process.argv[2] === 'webkit' ? webkit : chromium;
const officialSlot = '/essais/godot-v1//user://aldoria_officielle.json/aldoria-v2';
const previousSave = {
  world:3, progressVersion:2, zone:'2,6', pos:{x:800,y:760},
  mode:'facile', lvl:12, xp:5, pts:18, owned:['root','M1'],
  weapon:'S', seen:{loup:1}, items:{torch:1}, opened:{'ancienne-cache':1},
  spawn:{z:'2,6',x:800,y:660}
};

(async()=>{
  const browser = await engine.launch(engine === chromium ? {
    executablePath: process.env.CHROME_EXE || undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  } : {});
  try {
    const page = await browser.newPage({viewport:{width:1100,height:760}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => {
      if (/SCRIPT ERROR|Parse Error|Invalid call|Invalid get index/.test(msg.text())) errors.push(msg.text());
    });
    await page.addInitScript(({save,suffix,base})=>{
      if(window !== window.top)return;
      const prefix = new URL(base, location.origin).pathname.replace(/\/$/, '');
      const key = 'aldoria-godot/' + prefix + suffix;
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
    }, {save:previousSave,suffix:officialSlot,base});

    await page.goto(base);
    const ui = page.frameLocator('#jeu').frameLocator('#aldoria-interface');
    const canvas = ui.locator('#cv');
    const game = fn => canvas.evaluate((node, source) =>
      node.ownerDocument.defaultView.eval(source)(), fn.toString());
    await ui.locator('#hContinue').click({timeout:90000});
    await ui.locator('#scr-game.on').waitFor();
    assert.deepEqual(await game(()=>({
      level:__aldoria.S.lvl,xp:__aldoria.S.xp,points:__aldoria.S.pts,weapon:__aldoria.S.weapon,
      torch:__aldoria.S.items.torch,oldChest:__aldoria.S.opened['ancienne-cache'],
      moderator:aldoriaHost.moderator,test:__aldoria.S.test,alchemy:aldoriaSettings.alchemy
    })),{level:12,xp:5,points:18,weapon:'S',torch:1,oldChest:1,moderator:false,test:false,alchemy:false});

    // Positionner le héros près de Brom, puis utiliser les vraies commandes et l’interface.
    await game(()=>{
      const g=__aldoria.G;
      const smith=g.V.find(v=>v.id==='brom');
      g.p.x=smith.x;
      g.p.y=smith.y+24;
      const wanderer=g.V.find(v=>v.id==='vieux-fou');
      wanderer.x=smith.x;
      wanderer.y=smith.y+68;
    });
    await canvas.click({button:'right'});
    await page.keyboard.press('KeyF');
    await ui.locator('#conversation.free-conversation').waitFor();
    assert.equal(await game(()=>__aldoria.G.conversation.npc.id),'brom');
    await ui.locator('#conversation-choices button').filter({hasText:/armes/i}).click();
    await ui.locator('[data-m="arm-S"]').waitFor();
    await page.keyboard.press('KeyE');
    await ui.locator('#modal').waitFor({state:'hidden'});

    await page.keyboard.press('KeyM');
    await ui.locator('#scr-game.map-open').waitFor();
    await page.keyboard.press('KeyM');
    await ui.locator('#scr-game:not(.map-open)').waitFor();
    const before = await game(()=>({zone:__aldoria.G.zid,x:__aldoria.G.p.x,y:__aldoria.G.p.y}));
    await page.keyboard.press('KeyC');
    await page.keyboard.press('KeyR');
    assert.deepEqual(await game(()=>({zone:__aldoria.G.zid,x:__aldoria.G.p.x,y:__aldoria.G.p.y})),before);
    assert.ok(await game(()=>__aldoria.G.p.parryReady>__aldoria.G.t));

    await game(()=>{
      const g=__aldoria.G;
      g.p.x=g.l.fountain.x;
      g.p.y=g.l.fountain.y+45;
    });
    await page.keyboard.press('KeyT');
    await ui.locator('#scr-tree.on').waitFor();
    await ui.locator('#backGame').click();
    await page.keyboard.press('Escape');
    await ui.getByRole('heading',{name:'Pause'}).waitFor();
    assert.equal(await ui.locator('[data-m="dialogue-tools"], [data-m="alchemy-tools"], [data-m="t-reset"]').count(),0);

    await page.reload();
    await ui.locator('#hContinue').click({timeout:90000});
    await ui.locator('#scr-game.on').waitFor();
    assert.equal(await game(()=>__aldoria.S.dialogues.seen['brom.depart']),true);
    if (process.env.ALDORIA_PREPRODUCTION === '1') {
      await canvas.click({button:'right'});
      await page.keyboard.press('Escape');
      await ui.getByRole('heading',{name:'Pause'}).waitFor();
      const officialKey = await page.evaluate(suffix =>
        Object.keys(localStorage).find(key => key.endsWith(suffix)), officialSlot);
      const officialBefore = await page.evaluate(key => localStorage.getItem(key), officialKey);
      await page.goto(new URL('essais/preproduction/',base).href);
      const preview = page.frameLocator('#aldoria-interface');
      const previewCanvas = preview.locator('#cv');
      await preview.locator('#scr-game.on').waitFor({timeout:90000});
      assert.deepEqual(await previewCanvas.evaluate(node=>{
        const win = node.ownerDocument.defaultView;
        return [win.__aldoria.S.test,win.aldoriaSettings.freeConversation,win.aldoriaSettings.webSlot];
      }),[true,true,'user://aldoria_preproduction.json']);
      await previewCanvas.click({button:'right'});
      await page.keyboard.press('Escape');
      await preview.locator('[data-m="dialogue-tools"]').waitFor();
      assert.equal(await page.evaluate(key => localStorage.getItem(key), officialKey),officialBefore);
      console.log('Instantané de préproduction : profil indépendant et sauvegarde officielle préservée.');
    }
    assert.deepEqual(errors,[]);
    console.log('Jeu complet : sauvegarde V1 reprise, dialogue libre, choix mémorisé, armurerie, M/T/R et accès joueur vérifiés.');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});

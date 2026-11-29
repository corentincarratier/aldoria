// NODE_PATH=... node essais/brune-carmine/verifier.cjs http://127.0.0.1:8000/
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {join} = require('node:path');

const root = new URL(process.argv[2] || 'http://127.0.0.1:8000/');
const url = new URL('essais/brune-carmine/', root);
const options = process.env.CHROME ? {executablePath:process.env.CHROME} : {};
const browserType = process.env.WEBKIT ? webkit : chromium;
const out = process.env.ALDORIA_CAPTURES;
const snapshot = (page, name) => out && page.screenshot({path:join(out, name + '.png')});

async function gameFrame(page) {
  await page.waitForFunction(() => document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria?.G?.t > 0,
    null, {timeout:90000});
  return (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
}

async function verify() {
  const browser = await browserType.launch(options);
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (/SCRIPT ERROR|Parse Error|^ERROR:/.test(msg.text())) errors.push(msg.text()); });
    await page.addInitScript(() => {
      localStorage.setItem('aldoria-test','temoin');
      for (const path of ['/essais/godot-v1/user://aldoria_officielle.json/aldoria-v2',
        '/essais/preproduction/user://aldoria_preproduction.json/aldoria-test']) {
        localStorage.setItem('aldoria-godot' + path, 'temoin');
      }
    });
    await page.goto(url.href);
    let game = await gameFrame(page).catch(async error => {
      console.error(await page.locator('#etat').textContent(), errors);
      throw error;
    });
    const controls = game.locator('#cv');
    const hero = game => game.evaluate(() => parent.herosCarmin.inspect());
    const state = await game.evaluate(() => {
      const {G:g,S,ZD} = __aldoria;
      return {zone:g.zid, slots:g.slots, weapon:S.weapon, moderator:S.test,
        foes:g.E.map(e => e.t), regions:Object.keys(ZD).length};
    });
    assert.deepEqual(state, {zone:'cour-brune', slots:['TE8','AI8','R2','GL6'], weapon:'C',
      moderator:true, foes:['garde','garde_lance'], regions:39});
    await game.waitForFunction(() => parent.herosCarmin.inspect().frames > 3);
    assert.equal((await hero(game)).anchors, 6);
    await snapshot(page, 'cour');

    await controls.focus();
    await page.keyboard.down('ArrowRight');
    await game.waitForFunction(() => parent.herosCarmin.inspect().action === 'run' && __aldoria.G.p.x > 660);
    await page.keyboard.up('ArrowRight');
    const cam = await game.evaluate(() => ({hero:__aldoria.G.p.x, camera:__aldoria.G.cam.x}));
    assert.ok(cam.camera > 560 && Math.abs(cam.camera-cam.hero) < 130, JSON.stringify(cam));
    await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowLeft');
    await game.waitForFunction(() => parent.herosCarmin.inspect().action === 'walk');
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('Shift');
    await game.waitForFunction(() => parent.herosCarmin.inspect().action === 'idle');
    const before = await game.evaluate(() => __aldoria.G.p.x);
    await page.keyboard.down('ArrowRight');
    await page.keyboard.press('Space');
    await game.waitForFunction(() => parent.herosCarmin.inspect().action === 'roll');
    await page.keyboard.up('ArrowRight');
    await game.waitForFunction(x => !__aldoria.G.p.roll && __aldoria.G.p.x > x+80, before);

    // Positionner le héros à portée de la source, puis vérifier au clavier
    // l'arrêt sur son obstacle et le blocage d'une roulade dans sa direction.
    const limit = await game.evaluate(() => {
      const {G:g,terrain} = __aldoria;
      const rock = terrain(g.l).rocks[0];
      g.p.x = rock.x+rock.r+g.p.r+55; g.p.y=rock.y; g.p.rollCd=0; g.god=true;
      return rock.x+rock.r+g.p.r;
    });
    await page.keyboard.down('ArrowLeft');
    await game.waitForFunction(x => __aldoria.G.p.x <= x+1, limit);
    await page.keyboard.press('Space');
    await game.waitForFunction(() => __aldoria.G.p.rollCd > 0 && !__aldoria.G.p.roll);
    await page.keyboard.up('ArrowLeft');
    assert.ok(Math.abs(await game.evaluate(() => __aldoria.G.p.x)-limit) < 2);
    console.log('COUR, CAMÉRA, MARCHE, COURSE, ROULADE ET COLLISIONS OK');

    // Comparer le jet et les deux retombées dans le rendu de l'export.
    const water = await game.evaluate(() => {
      function capture(t) {
        const cv = document.createElement('canvas');
        cv.width = 160; cv.height = 158;
        const ctx = cv.getContext('2d');
        ctx.translate(-95,-116);
        if (!aldoriaEssai.dessinerCour(ctx,__aldoria.G.l,t)) throw Error('Cour indisponible');
        return ctx.getImageData(0,0,cv.width,cv.height);
      }
      const a = capture(.25), b = capture(.95);
      function changed(left,top,width,height) {
        let count = 0;
        for (let y=top;y<top+height;y++) for (let x=left;x<left+width;x++) {
          const i=(y*a.width+x)*4;
          if (Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])>12) count++;
        }
        return count;
      }
      return [changed(70,16,19,45),changed(33,80,25,28),changed(100,78,25,28),changed(0,0,16,16)];
    });
    assert.ok(water.slice(0,3).every(n => n>8) && water[3]===0, JSON.stringify(water));
    await page.keyboard.press('t');
    await game.locator('#scr-tree.on').waitFor();
    await game.locator('#backGame').click();
    await controls.focus();
    await game.evaluate(() => {
      const g=__aldoria.G, f=g.l.fountain;
      g.p.x=f.x; g.p.y=f.y+34; g.p.hp=1;
    });
    await game.getByText('Se reposer à la fontaine', {exact:false}).first().waitFor();
    await page.keyboard.press('f');
    await game.waitForFunction(() => __aldoria.G.p.hp===__aldoria.G.st.hpMax);
    console.log('FONTAINE, JET, DÉVERSOIRS, REPOS ET ACCÈS À L’ARBRE OK');

    // Comparer les modèles livrés aux pixels du paquet réellement chargé.
    // Une ancienne cour peut encore avoir un toit bleu et réussir le test de collision.
    const buildings = await game.evaluate(async assetRoot => {
      const canvas = document.createElement('canvas');
      canvas.width=1792; canvas.height=1120;
      const ctx=canvas.getContext('2d');
      ctx.scale(1792/1600,1120/1100);
      if (!aldoriaEssai.dessinerCour(ctx,__aldoria.G.l,0)) throw Error('Cour indisponible');
      // Ces points traversaient le filet d'eau, à l'est du bassin.
      for (const [x,y] of [[195,87],[224,75],[258,71],[287,72],[311,66]]) {
        const [r,g,b]=ctx.getImageData(2*x,2*y,1,1).data;
        if (b>r+14 && g>r+18) throw Error('Ancienne rigole visible près du potager');
      }
      const scores=[];
      for (const [name,x,y,w,h] of [['maison',744,13,124,124],['halle',766,444,129,105]]) {
        const sprite=new Image();
        sprite.src=new URL(name+'.webp',assetRoot).href;
        await sprite.decode();
        const ref=document.createElement('canvas');
        ref.width=w*2; ref.height=h*2;
        const refCtx=ref.getContext('2d');
        refCtx.drawImage(sprite,0,0,ref.width,ref.height);
        const expected=refCtx.getImageData(0,0,ref.width,ref.height).data;
        const actual=ctx.getImageData(x*2,y*2,ref.width,ref.height).data;
        const contact=new Image();
        contact.src=new URL('assise-'+name+'.png',assetRoot).href;
        await contact.decode();
        const pad=(contact.naturalWidth-248)/2;
        refCtx.drawImage(contact,pad,pad,248,contact.naturalHeight-2*pad,0,0,ref.width,ref.height);
        const height=refCtx.getImageData(0,0,ref.width,ref.height).data;
        let surfaceError=0, surfaceCount=0, footingError=0, footingCount=0;
        for(let i=0;i<expected.length;i+=4) {
          if(expected[i+3]<252) continue;
          const difference=(Math.abs(expected[i]-actual[i])+Math.abs(expected[i+1]-actual[i+1])
            +Math.abs(expected[i+2]-actual[i+2]))/3;
          if (height[i+1]<10) {surfaceError+=difference; surfaceCount++;}
          if (height[i+1]>220) {footingError+=difference; footingCount++;}
        }
        scores.push({name,surfaceCount,footingCount,surface:surfaceError/surfaceCount,
          footing:footingError/footingCount});
      }
      return scores;
    },new URL('assets/brune-carmine/',root).href);
    assert.ok(buildings.every(b=>b.surfaceCount>10000 && b.surface<9 &&
      b.footingCount>80 && b.footing>b.surface+5),JSON.stringify(buildings));
    console.log('SOL SEC DU POTAGER, ASSISES DU FOURNIL ET DE LA HALLE OK');

    const targets = (first, second) => game.evaluate(([first,second]) => {
      const g=__aldoria.G;
      g.p.x=650;g.p.y=670;g.p.hp=g.st.hpMax;g.p.stun=0;
      g.p.rollCd=0;g.god=true;
      for(const [i,e] of g.E.entries()) {
        e.x=g.p.x+(i?second:first);e.y=g.p.y;e.hp=e.hpMax;
        e.freeze=20;e.stun=0;e.guard=0;e.shield=0;e.face=0;
      }
      return g.E.map(e=>e.hp);
    }, [first,second]);
    const aim = async dx => {
      const rect = await game.locator('#cv').boundingBox();
      const point = await game.evaluate(dx => {
        const g=__aldoria.G;
        return {x:g.ox+(g.p.x+dx)*g.sc, y:g.oy+g.p.y*g.sc};
      },dx);
      await page.mouse.move(rect.x+point.x,rect.y+point.y);
    };
    const skill = async (key,id) => {
      await page.keyboard.down(key);
      await game.waitForFunction(id => __aldoria.G.skillAim?.id===id, id);
      await page.keyboard.up(key);
    };

    const hpSword = (await targets(52,370))[0];
    await page.waitForTimeout(350);
    await aim(52);
    await page.mouse.down();
    await game.waitForFunction(hp => __aldoria.G.E[0].hp<hp &&
      parent.herosCarmin.inspect().action==='sword', hpSword);
    await page.mouse.up();
    await snapshot(page, 'epee');

    const hpBow = (await targets(275,410))[0];
    await game.locator('#arme-arc').click();
    await game.waitForFunction(() => __aldoria.S.weapon === 'R' && __aldoria.G.atkCd<=0);
    await aim(275);
    await page.mouse.down();
    await game.waitForFunction(() => parent.herosCarmin.inspect().bowDraw>.8);
    await snapshot(page, 'arc');
    await aim(275);
    await page.mouse.up();
    await game.waitForFunction(() => __aldoria.G.P.some(p => p.arrow) &&
      parent.herosCarmin.inspect().action==='release' && !parent.herosCarmin.inspect().arrowInHand);
    await game.waitForFunction(hp => __aldoria.G.E[0].hp<hp, hpBow);
    console.log('ÉPÉE, CHARGE, LÂCHER DE CORDE, VOL ET DÉGÂTS DE LA FLÈCHE OK');

    const hpQuake = await targets(90,410);
    await aim(90);
    await skill('1','TE8');
    await game.waitForFunction(() => __aldoria.G.p.chan?.i===0 &&
      parent.herosCarmin.inspect().action==='spell-quake');
    await game.waitForFunction(hp => {
      const g=__aldoria.G;
      return g.F.some(f => f.type==='seisme' && f.t>.25) && g.E[0].hp<hp && g.E[0].stun>0;
    }, hpQuake[0]);
    await snapshot(page, 'seisme');
    assert.equal(await game.evaluate(() => __aldoria.G.E[1].hp), hpQuake[1]);

    const hpTornado = (await targets(390,205))[1];
    await aim(205);
    await skill('2','AI8');
    await game.waitForFunction(() => __aldoria.G.Z.some(z => z.tornado && z.x>660) &&
      parent.herosCarmin.inspect().action==='spell-tornado');
    await game.waitForFunction(() => __aldoria.G.Z.some(z => z.tornado && z.t>.5));
    await snapshot(page, 'tornade');
    await game.waitForFunction(hp => {
      const e=__aldoria.G.E[1];
      return e.hp<hp && e.slow.v===.6 && e.slow.t>0;
    },hpTornado);
    const firstTick = await game.evaluate(() => __aldoria.G.E[1].hp);
    await game.waitForFunction(hp => __aldoria.G.E[1].hp<hp, firstTick);
    console.log('SÉISME ET TORNADE, GESTES ET EFFETS DE COMBAT OK');

    await page.keyboard.press('e');
    await game.waitForFunction(() => __aldoria.G.journal==='Profil');
    await page.keyboard.press('Escape');
    await page.keyboard.press('m');
    await game.waitForFunction(() => __aldoria.G.mapOpen);
    await page.keyboard.press('m');
    const cross = async zone => {
      await game.evaluate(dest => {
        const g=__aldoria.G, door=g.l.portals.find(p=>p.to===dest);
        g.p.x=door.x;g.p.y=door.y;
      },zone);
      await page.keyboard.press('f');
      await game.waitForFunction(dest => __aldoria.G.zid===dest,zone);
    };
    await cross('2,6');
    await cross('cour-brune');
    await page.keyboard.press('Escape');
    await game.waitForFunction(() => __aldoria.G.pauseMenu);
    await game.locator('[data-m="t-dummy"]').waitFor();
    await page.reload();
    game = await gameFrame(page);
    assert.equal(await game.evaluate(() => __aldoria.S.weapon), 'R');
    assert.equal(await game.evaluate(() => __aldoria.G.zid), 'cour-brune');
    const saves = await page.evaluate(() => Object.entries(localStorage).filter(([key]) =>
      key === 'aldoria-test' || key.includes('aldoria_officielle') ||
      key.includes('aldoria_preproduction') || key.includes('aldoria_brune_carmine')));
    assert.ok(saves.some(([key,value]) => key.endsWith('aldoria_brune_carmine.json/aldoria-test') &&
      JSON.parse(value).zone === 'cour-brune'));
    assert.equal(saves.filter(([,value]) => value==='temoin').length,3);
    console.log('MENUS, MODÉRATION, ALLER-RETOUR HAMEAU ET SAUVEGARDE ISOLÉE OK');

    const reused = await page.request.get(new URL('essais/',root).href);
    assert.match(await reused.text(), /href="brune-carmine\/">Version test 5 — Cour de Brune : Carmine/);
    await page.goto(new URL('ateliers/?atelier=graphique&etude=brune-bibliotheque',root).href);
    assert.match(await page.locator('iframe').getAttribute('src'), /brune-carmine\/$/);
    const study = page.frameLocator('iframe[title="Cour de Brune — Bibliothèque graphique"]');
    await study.frameLocator('#aldoria-interface').locator('#arme-arc').waitFor({timeout:90000});
    await page.locator('select').selectOption('heros-carmin');
    await page.frameLocator('iframe[title="L’aventurier carmin"]').locator('#mouvements').waitFor({state:'attached'});
    assert.deepEqual(errors, []);
    console.log('CATALOGUE, ÉTUDE JOUABLE ET STUDIO CARMIN OK');
  } finally {
    await browser.close();
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; });

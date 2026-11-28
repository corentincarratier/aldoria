const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const url = process.env.JEU_URL || 'http://127.0.0.1:8090/aldoria.html';
  try {
    for (const moderator of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 1100, height: 720 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url);
      if (moderator) await page.locator('#hTest').click();
      else {
        await page.locator('#hNew').click();
        await page.locator('[data-m=new-facile]').click();
        await page.locator('[data-m=tuto-skip]').click();
      }
      await page.evaluate(() => {
        const a = __aldoria, g = a.G;
        a.enterZone('1,6', {x:800,y:600});
        g.paused=false; g.dlg=null; g.god=true;
        const terrain = a.terrain(g.l);
        let spot;
        for (let y=350; y<=750 && !spot; y+=32)
          for (let x=450; x<=1100 && !spot; x+=32)
            if (terrain.rocks.every(r=>Math.hypot(x-r.x,y-r.y)>r.r+160)) spot={x,y};
        if (!spot) throw Error('Aucun terrain libre pour le lancer');
        Object.assign(g.p,spot); Object.assign(g.cam,spot);
        a.S.owned.add('GL6'); a.S.slots[0]=g.slots[0]='GL6'; g.cds[0]=0;
        g.E=g.E.filter(e=>!e.d.boss).slice(0,2);
        if(g.E.length!==2) throw Error('Deux adversaires attendus');
        g.A=[]; g.TG=[]; g.P=[];
        for(const [i,e] of g.E.entries()){
          Object.assign(e,{x:spot.x+(i?215:82),y:spot.y,hp:800,hpMax:800,stun:12,shield:0,guard:0,freeze:0,act:null});
          e.d={...e.d,parry:0};
        }
        const draw=IceWake.draw;
        window.glaceDessinee=[0,0];
        IceWake.draw=(ctx,z,front)=>{window.glaceDessinee[front?1:0]++;return draw(ctx,z,front)};
      });
      await page.waitForTimeout(250);
      const target=await page.evaluate(()=>{const g=__aldoria.G;return {x:g.ox+g.p.x*g.sc,y:g.oy+g.p.y*g.sc}});
      const canvas=await page.locator('#cv').boundingBox();
      await page.mouse.move(canvas.x+target.x,canvas.y+target.y);
      await page.keyboard.down('1');
      await page.waitForFunction(()=>__aldoria.G.skillAim?.id==='GL6');
      assert.equal(await page.evaluate(()=>__aldoria.G.cds[0]),0);
      await page.keyboard.up('1');
      await page.waitForFunction(()=>__aldoria.G.p.chan?.dur===0.4);
      await page.waitForFunction(()=>__aldoria.G.Z.some(z=>z.prison && z.t>.32 && !z.done));
      const before=await page.evaluate(()=>{const g=__aldoria.G,z=g.Z.find(z=>z.prison);
        return [g.E[0].hp,g.E[0].freeze,Math.hypot(g.E[0].x-z.x,g.E[0].y-z.y)]});
      if(!moderator)console.log('PRISON_EN_JEU '+(await page.screenshot({type:'jpeg',quality:50,clip:{x:320,y:140,width:440,height:360}})).toString('base64'));
      assert.equal(before[0],800); assert.ok(before[1]<=0);
      await page.screenshot({path:path.join(process.env.RUNNER_TEMP||os.tmpdir(),'prison-combat-'+(moderator?'moderateur':'joueur')+'.png')});
      await page.waitForFunction(()=>__aldoria.G.Z.some(z=>z.prison && z.done) && __aldoria.G.E[0].freeze>0);
      const result=await page.evaluate(()=>{
        const g=__aldoria.G,z=g.Z.find(z=>z.prison),[caught,outside]=g.E;
        return {moderator:!!__aldoria.S.test,distance:Math.hypot(caught.x-z.x,caught.y-z.y),
          hp:caught.hp,outHp:outside.hp,outFreeze:outside.freeze,cooldown:g.cds[0],passes:window.glaceDessinee};
      });
      assert.equal(result.moderator,moderator); assert.ok(result.hp<800);
      assert.ok(result.distance < before[2]-10 && result.distance<37);
      assert.equal(result.outHp,800); assert.ok(result.outFreeze<=0);
      assert.ok(result.cooldown>13 && result.cooldown<=16);
      assert.ok(result.passes.every(n=>n>0));
      await page.waitForFunction(()=>__aldoria.G.E[0].freeze<=0);
      assert.deepEqual(errors,[]);
      console.log(moderator?'Modérateur':'Partie normale',result);
      await page.close();
    }
    const scene=await browser.newPage({viewport:{width:1000,height:700}});
    await scene.goto(process.env.COUR_URL);
    await scene.waitForFunction(()=>document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria?.G?.t>0,null,{timeout:95000});
    const frame=await (await scene.locator('#aldoria-interface').elementHandle()).contentFrame();
    await frame.locator('#cv').focus();
    await frame.evaluate(()=>{const g=__aldoria.G;g.god=true;for(const e of g.E){e.x=g.p.x+45;e.y=g.p.y;e.stun=18;e.guard=0;e.shield=0;e.d={...e.d,parry:0}}});
    const pos=await frame.evaluate(()=>{const g=__aldoria.G;return {x:g.ox+(g.p.x+48)*g.sc,y:g.oy+g.p.y*g.sc}});
    const rect=await frame.locator('#cv').boundingBox();await scene.mouse.move(rect.x+pos.x,rect.y+pos.y);
    await scene.keyboard.down('2');await frame.waitForFunction(()=>__aldoria.G.skillAim?.id==='GL6');
    await scene.keyboard.up('2');await frame.waitForFunction(()=>typeof IceWake!=='undefined'&&__aldoria.G.Z.some(z=>z.spell==='GL6'&&z.done)&&__aldoria.G.E.some(e=>e.freeze>0));
    console.log('BRUNE_PUBLIQUE_SILLAGE_EN_COMBAT');
    await scene.close();
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

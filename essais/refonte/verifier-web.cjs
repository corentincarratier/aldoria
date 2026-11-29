const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1100,height:760}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',line=>{
      if(/SCRIPT ERROR|Parse Error|Invalid call|Invalid get index/.test(line.text()))errors.push(line.text());
    });
    await page.goto(process.env.ALDORIA_URL || 'http://127.0.0.1:8090/essais/refonte/');
    const frame=page.frameLocator('#aldoria-interface');
    await frame.locator('#scr-game.on').waitFor({timeout:90000});
    const game=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    assert.equal(await game.evaluate(()=>__aldoria.S.test),true);
    assert.match(await game.evaluate(()=>aldoriaSettings.webSlot),/aldoria_refonte_test9/);
    await page.keyboard.press('KeyE');
    await frame.locator('.backpack button').last().waitFor();
    assert.equal(await frame.locator('.backpack button').count(),12);
    assert.equal(await frame.locator('.belt button').count(),4);
    assert.equal(await frame.locator('.parchment nav button').count(),4);
    const capture=name=>page.screenshot({path:path.join(process.env.RUNNER_TEMP||'.','aldoria-'+name+'.png')});
    await capture('inventaire');
    await frame.getByRole('button',{name:'Bestiaire',exact:true}).click();
    await frame.locator('.bestiary').waitFor();
    await capture('bestiaire');
    await frame.getByRole('button',{name:'Carte',exact:true}).click();
    await frame.locator('#scr-game.map-open').waitFor();
    await page.keyboard.press('KeyM');
    await frame.locator('#scr-game:not(.map-open)').waitFor();
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});

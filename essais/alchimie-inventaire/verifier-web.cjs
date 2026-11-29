const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_EXE || undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:760}});
  page.on('pageerror',e=>console.error(e));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  await page.goto(process.env.ALDORIA_URL || 'http://127.0.0.1:8090/essais/alchimie-inventaire/');
  const frame=page.frameLocator('#aldoria-interface');
  await frame.locator('#scr-game.on').waitFor({timeout:45000});
  const game=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
  assert.equal(await game.evaluate(()=>__aldoria.S.test),true);
  await page.keyboard.press('KeyF');
  await frame.locator('#conversation-choices button').first().click();
  await frame.locator('#conversation-text').filter({hasText:'nous avons du travail'}).waitFor();
  await frame.getByRole('button',{name:'Quitter le dialogue'}).click();
  await frame.locator('#conversation').waitFor({state:'hidden'});
  await page.keyboard.press('KeyE');
  await frame.locator('[data-area=bag]').nth(11).waitFor();
  assert.equal(await frame.locator('[data-area=bag]').count(),12);
  assert.equal(await frame.locator('[data-area=belt]').count(),4);
  await page.keyboard.press('KeyE');
  const warp=async action=>{
    await page.keyboard.press('Escape');
    await frame.locator('[data-m=alchemy-tools]').click();
    await frame.locator('[data-m=alchemy-'+action+']').click();
  };
  for(const id of [1,2]){
    await warp('site-'+id);
    await frame.locator('#hint').filter({hasText:'Récolter'}).waitFor();
    await page.keyboard.press('KeyF');
  }
  await warp('house');
  await frame.locator('#hint').filter({hasText:'Maison de l’alchimiste'}).waitFor();
  await page.keyboard.press('KeyF');
  for(const id of [0,1]){
    await frame.locator('[data-area=bag]').nth(id).click();
    await frame.locator('[data-alchemy=ingredient-'+id+']').click();
  }
  await frame.locator('[data-alchemy=brew]').click();
  await frame.locator('#alchemy-status').filter({hasText:'Potion de soin préparée'}).waitFor();
  await page.keyboard.press('KeyE');
  await page.keyboard.press('KeyE');
  await frame.locator('[data-area=bag]').first().click();
  await frame.locator('[data-area=belt]').first().click();
  await page.keyboard.press('KeyE');
  await page.keyboard.press('KeyA');
  await frame.locator('[data-alchemy-belt="0"]').filter({hasText:'Potion de soin'}).waitFor();
  await page.keyboard.down('Digit1');
  assert.equal(await game.evaluate(()=>__aldoria.S.alchemy.belt[0].type),1);
  await page.keyboard.up('Digit1');
  await game.waitForFunction(()=>__aldoria.S.alchemy.belt[0]===null);
  await game.waitForFunction(()=>__aldoria.G.alchemyThrows?.length===0);
  console.log('Récolte, fabrication, ceinture, visée et lancer vérifiés dans Chromium.');
  await page.setViewportSize({width:390,height:720});
  await page.keyboard.press('KeyE');
  await frame.locator('[data-area=bag]').first().waitFor();
  const grid=await frame.locator('.alchemy-grid').first().boundingBox();
  assert.ok(grid.x>=0&&grid.x+grid.width<=390);
  await page.keyboard.press('KeyE');
  await page.reload();
  await frame.locator('#scr-game.on').waitFor({timeout:90000});
  const reloaded=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
  assert.equal(await reloaded.evaluate(()=>__aldoria.S.alchemy.belt[0]),null);
  assert.equal(await reloaded.evaluate(()=>__aldoria.S.alchemy.recipes.includes(1)),true);
  console.log('Paquet Godot, modérateur, dialogue automatique, sortie, 12 + 4 cases vérifiés.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

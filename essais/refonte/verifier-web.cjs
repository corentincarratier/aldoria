const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_EXE||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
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
    const capture=async name=>{
      await game.evaluate(()=>{document.querySelector('#mbox').scrollTop=0});
      await page.screenshot({path:path.join(process.env.RUNNER_TEMP||'.','aldoria-'+name+'.png')});
    };
    await capture('inventaire');
    await game.evaluate(()=>{__aldoria.S.seen.loup=1;__aldoria.S.seen.ours=1});
    await frame.getByRole('button',{name:'Bestiaire',exact:true}).click();
    await frame.locator('.bestiary').waitFor();
    await frame.getByRole('button',{name:'Observer en mouvement'}).first().click();
    await frame.locator('.bestiary canvas').waitFor();
    await game.waitForFunction(()=>{const c=document.querySelector('.bestiary canvas');return c?.getContext('2d').getImageData(0,0,c.width,c.height).data.some((value,i)=>i%4===3&&value>0)});
    await capture('bestiaire');
    await frame.getByRole('button',{name:'Carte',exact:true}).click();
    await frame.locator('#scr-game.map-open').waitFor();
    await page.keyboard.press('KeyM');
    await frame.locator('#scr-game:not(.map-open)').waitFor();
    await game.evaluate(()=>{
      const g=__aldoria.G;
      const npc=g.V.find(entry=>entry.id==='brom');
      __aldoria.beginConversation(npc);
      __aldoria.conversationLine(npc,'Un instant.',[['Je t’écoute.','Très bien.']]);
      g.p.arm=100;
      const hp=g.p.hp;
      __aldoria.absorb(5,'mel');
      if(g.conversation||g.p.hp!==hp)throw Error('Impact absorbé');
      __aldoria.beginConversation(npc);
      __aldoria.conversationLine(npc,'Un instant.');
      __aldoria.hurtV(npc,1,false);
      if(g.conversation)throw Error('Impact reçu par le PNJ');
      __aldoria.beginConversation(npc);
      __aldoria.conversationLine(npc,'Un instant.');
      __aldoria.enterZone(g.zid,{x:g.p.x,y:g.p.y});
      if(g.conversation)throw Error('Transition pendant la conversation');
      __aldoria.openAlchemyMenu('table');
    });
    await frame.getByRole('heading',{name:'Maison de l’alchimiste',exact:true}).waitFor();
    const slotRows=await frame.locator('.alchemy-table button').evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().top));
    assert.equal(new Set(slotRows).size,1);
    await capture('alchimie');
    await frame.getByRole('button',{name:'Fermer',exact:true}).click();
    await game.evaluate(()=>{
      const npc=__aldoria.G.V.find(entry=>entry.id==='brom');
      __aldoria.openArmory(npc);
      const inventory=__aldoria.alchemyInventory(__aldoria.S);
      for(const type of [11,3,6])__aldoria.alchemyCollect(inventory,type,'controle-web-'+type);
      __aldoria.renderAlchemyMenu();
    });
    await frame.getByRole('heading',{name:'Forge',exact:true}).waitFor();
    for(const [index,name] of ['Métal de golem','Soufre','Écaille draconique'].entries()){
      await frame.locator('.backpack button').filter({hasText:name}).click();
      await frame.locator('[data-alchemy="ingredient-'+(2-index)+'"]').click();
    }
    await capture('forge');
    await frame.getByRole('button',{name:'Préparer',exact:true}).click();
    await frame.locator('.alchemy-result').filter({hasText:'Armure draconique'}).click();
    await frame.locator('.backpack button').filter({hasText:'Armure draconique'}).click();
    await frame.getByRole('button',{name:'Équiper',exact:true}).click();
    await frame.getByRole('button',{name:'Fermer',exact:true}).click();
    await page.keyboard.press('KeyE');
    await frame.getByText('Tenue · Armure draconique').waitFor();
    await capture('armure-draconique');
    await page.reload();
    await frame.locator('#scr-game.on').waitFor({timeout:90000});
    await page.keyboard.press('KeyE');
    await frame.getByText('Tenue · Armure draconique',{exact:true}).waitFor();
    await page.setViewportSize({width:390,height:720});
    assert.equal(await frame.locator('.backpack button').count(),12);
    await frame.getByRole('button',{name:'Bestiaire',exact:true}).click();
    await frame.getByRole('heading',{name:'Bestiaire',exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Chromium : inventaire, carnet, carte, impacts, changement de région, alchimie, forge, armure et sauvegarde vérifiés.');
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});

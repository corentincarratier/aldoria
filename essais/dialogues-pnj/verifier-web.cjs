const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const atelier = process.env.ALDORIA_URL || 'http://127.0.0.1:8090/essais/';
(async ()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME_EXE || undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  try{
    const page=await browser.newPage({viewport:{width:1100,height:760}});
    page.setDefaultTimeout(15000);
    console.log('Ouverture de '+atelier);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',line=>{
      if(/SCRIPT ERROR|Parse Error|Invalid call|Invalid get index/.test(line.text()))errors.push(line.text());
    });
    await page.goto(atelier);
    await page.getByRole('link',{name:'Version test 6 — Dialogues et interactions avec les PNJ'}).click();
    const frame=page.frameLocator('#aldoria-interface');
    await frame.locator('#scr-game.on').waitFor({timeout:90000});
    console.log('Jeu monté');
    let game=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const press=key=>page.keyboard.press(key);
    const continueLine=()=>press('KeyF');
    const choices=()=>frame.locator('#conversation-choices button');
    const line=()=>frame.locator('#conversation-text').innerText();
    const answer=async index=>{
      await choices().nth(index-1).waitFor();
      await press('Digit'+index);
      await continueLine();
      await continueLine();
    };
    const moderator=async ()=>{
      await press('Escape');
      await frame.getByRole('button',{name:'Tester les dialogues',exact:true}).click();
    };

    assert.equal(await game.evaluate(()=>__aldoria.S.test),true);
    assert.match(await game.evaluate(()=>aldoriaSettings.webSlot),/aldoria_dialogues_pnj/);
    await frame.locator('#hint').filter({hasText:'Parler à Brom'}).waitFor();
    await continueLine();
    await choices().first().waitFor();
    const before=await game.evaluate(()=>{
      const {t,p,V}=__aldoria.G;
      return {t,x:p.x,y:p.y,walk:V.reduce((total,v)=>total+(v.walk||0),0)};
    });
    await page.keyboard.down('KeyD');
    await game.waitForFunction(t=>__aldoria.G.t>t+.8,before.t);
    await page.keyboard.up('KeyD');
    const during=await game.evaluate(()=>{
      const {t,p,V,swingT}=__aldoria.G;
      return {t,x:p.x,y:p.y,walk:V.reduce((total,v)=>total+(v.walk||0),0),swingT};
    });
    assert.equal(during.x,before.x);
    assert.equal(during.y,before.y);
    assert.ok(during.walk>before.walk,'Les autres habitants continuent de marcher');
    console.log('Dialogue en temps réel');
    await choices().first().click();
    assert.match(await line(),/besoin de ton aide/);
    await continueLine();
    assert.match(await line(),/nous avons du travail/);
    await continueLine();
    await answer(1);
    await page.keyboard.down('KeyD');
    await game.waitForFunction(()=>__aldoria.S.dialogues.brom?.includes('deplacement'));
    await page.keyboard.up('KeyD');
    await moderator();
    await frame.getByRole('button',{name:'Retour à Brune',exact:true}).click();
    await continueLine();
    await choices().nth(1).click();
    await continueLine();
    await frame.getByRole('button',{name:'Fermer (F)',exact:true}).waitFor();
    await continueLine();
    await continueLine();
    await choices().first().waitFor();
    await game.evaluate(()=>{__aldoria.G.p.dot.push({t:.2,dps:12})});
    await frame.locator('#conversation').waitFor({state:'hidden'});

    console.log('Brom, déplacement et danger');
    await moderator();
    await frame.getByRole('button',{name:'Katniss · rencontre',exact:true}).click();
    await choices().first().waitFor();
    await press('Escape');
    await choices().first().waitFor();
    assert.match(await line(),/étranger/);
    for(const choice of [1,4,4,1,3,2,1])await answer(choice);
    await game.waitForFunction(()=>__aldoria.S.dialogues.katniss==='allied');
    await continueLine();
    await continueLine();

    console.log('Katniss recrutée');
    const routes=[
      ['combat',[1],()=>__aldoria.S.witch==='hostile'],
      ['départ',[3,1,2,2,3,1,1],()=>!__aldoria.S.witch&&!__aldoria.S.dialogues.witchPotion&&!__aldoria.S.items.phoenix],
      ['potion',[3,4,1,2,3,1,1],()=>__aldoria.S.dialogues.witchPotion],
      ['collier',[3,4,1,1,4,3,3],()=>__aldoria.S.items.phoenix&&!__aldoria.S.dialogues.witchAlly],
      ['alliance',[3,4,1,3,4,3,4],()=>__aldoria.S.items.phoenix&&__aldoria.S.dialogues.witchAlly]
    ];
    for(const [name,route,condition] of routes){
      console.log('Sorcière — '+name);
      await moderator();
      await frame.getByText('Issues de la Sorcière',{exact:true}).click();
      await frame.getByRole('button',{name,exact:true}).click();
      await continueLine();
      for(const choice of route)await answer(choice);
      await game.waitForFunction(condition);
      for(let step=0;step<3&&await frame.locator('#conversation').isVisible();step++)await continueLine();
      await frame.locator('#conversation').waitFor({state:'hidden'});
    }

    for(let mask=0;mask<8;mask++){
      console.log('Gorvan — configuration '+mask);
      const labels=[mask&1?'Katniss':'',mask&2?'Sorcière':'',mask&4?'Dragon':''].filter(Boolean);
      await moderator();
      await frame.getByText('Configurations contre Gorvan',{exact:true}).click();
      await frame.getByRole('button',{name:labels.join(' + ')||'Aaron seul',exact:true}).click();
      await game.waitForFunction(expected=>{
        const {E,A}=__aldoria.G;
        const bits=(A.some(a=>a.id==='katniss')?1:0)|(A.some(a=>a.id==='sorciere-ouest')?2:0)|(A.some(a=>a.id==='YD')?4:0);
        return bits===expected&&E.some(e=>e.t==='maitre'&&e.state==='hunt');
      },mask);
    }
    await moderator();
    await frame.getByRole('button',{name:'Retour à Brune',exact:true}).click();
    await game.waitForFunction(()=>__aldoria.S.zone==='2,6');
    await page.reload();
    await frame.locator('#scr-game.on').waitFor({timeout:90000});
    game=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    await game.waitForFunction(()=>__aldoria.S.dialogues.witchAlly&&__aldoria.S.dialogues.katniss==='allied'&&__aldoria.S.dialogues.brom.includes('deplacement'));
    assert.deepEqual(errors,[]);
    console.log('Navigateur : atelier, modérateur, dialogue sans pause, Brom, armurerie, danger, Katniss, cinq issues de la Sorcière, huit confrontations Gorvan et rechargement.');
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});

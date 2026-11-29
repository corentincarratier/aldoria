// Usage : node verifier.cjs http://localhost:8000/essais/heros-carmin/
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
async function verify() {
  const url = process.argv[2];
  if (!url) throw new Error('Fournir l’URL du studio servi depuis le dépôt.');
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url); await page.waitForSelector('[data-ready="true"]');
    const seek=u=>page.locator('#scrub').evaluate((e,u)=>{
      e.value=u; e.dispatchEvent(new Event('input',{bubbles:true}));
    },u);
    const capture=()=>page.locator('#stage canvas').first().evaluate(c=>c.toDataURL());
    assert.equal(await page.textContent('#colorCode'),'#FFFFFF');
    assert.equal(await page.locator('#weapon').inputValue(),'none');
    assert(await page.locator('#cape').isChecked() && await page.locator('#shadow').isChecked());
    assert.equal(await page.locator('#cape-style').inputValue(),'trois-pans');
    const costumeFrame=async(style,camera)=>{
      await page.selectOption('#cape-style',style);
      await page.selectOption('#camera',camera);
      await seek(150);
      return capture();
    };
    const longTop=await costumeFrame('trois-pans','jeu');
    const shortTop=await costumeFrame('carmin','jeu');
    const shortBack=await costumeFrame('carmin','atelier');
    const longBack=await costumeFrame('trois-pans','atelier');
    assert.equal(new Set([longTop,shortTop,shortBack,longBack]).size,4);
    assert.equal(longTop,await costumeFrame('trois-pans','jeu'));
    await page.selectOption('#weapon','spear');
    assert(await page.locator('#costume-volume').isHidden());
    await page.selectOption('#weapon','none');
    assert(await page.locator('#costume-volume').isVisible());
    const clips=await page.locator('#action option').evaluateAll(options=>options.map(o=>o.value));
    for(const clip of clips) {
      await page.selectOption('#action',clip);
      const samples=new Set();
      for(const t of [50,280,540,770,940]) {await seek(t);samples.add(await capture());}
      assert(samples.size>=3,'Pose immobile : '+clip);
    }
    await page.click('#compare');await seek(310);
    assert(await page.locator('#stage canvas').evaluateAll(cs=>
      cs.length===9 && new Set(cs.map(c=>c.toDataURL())).size===1));
    await page.click('#single');await page.selectOption('#action','walk');
    for(const control of ['face','travel']) {
      const samples=new Set();
      for(let i=0;i<8;i++) {
        await page.locator('#'+control).evaluate((el,x)=>{
          el.value=x;el.dispatchEvent(new Event('input',{bubbles:true}));
        },i*45+(control==='travel'?-180:0));
        await seek(300); samples.add(await capture());
      }
      assert.equal(samples.size,8,control);
    }
    await page.selectOption('#action','idle');
    const before=await capture();await page.selectOption('#weapon','none');await seek(300);
    assert.notEqual(before,await capture());
    await page.click('#reference summary');
    assert(await page.locator('#old').evaluate(c=>c.width>0&&c.height>0));
    await page.click('#script-cape summary');
    assert(await page.getByText('Première foulée.',{exact:true}).isVisible());
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator('#ports').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('.port-triptych canvas')?.style.height);
    const boards=page.locator('.port-triptych canvas');
    assert.equal(await boards.count(),12);
    const images=()=>boards.evaluateAll(cs=>cs.map(c=>c.toDataURL()));
    const original=await images();
    assert.equal(new Set(original).size,12);
    await page.locator('#angle-ports').evaluate(e=>{e.value=210;e.dispatchEvent(new Event('input'));});
    await page.waitForFunction(()=>document.querySelector('#valeur-angle-ports').textContent==='210°');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert((await images()).every((image,i)=>image!==original[i]));
    const portLink=page.locator('.port-triptych a').last();
    const portId=new URL(await portLink.getAttribute('href'),url).searchParams.get('animation');
    await portLink.click();await page.waitForSelector('[data-ready="true"]');
    assert.equal(await page.locator('#action').inputValue(),portId);
    assert.equal(await page.locator('#weapon').inputValue(),'bow');
    await page.selectOption('#action','roll');
    await seek(500);
    assert.equal(await page.locator('#weapon').inputValue(),'none');
    assert((await page.locator('#time').textContent()).endsWith('/ 0,70 s'));
    for(const section of ['frappe','cape-vive']) {
      const film=page.locator('#'+section+' video');
      await film.scrollIntoViewIfNeeded();
      await film.evaluate(async video=>{
        video.muted=true;
        await video.play();
        video.pause();
      });
      assert(await film.evaluate(v=>v.duration>3 && v.videoWidth>0));
      if(section==='cape-vive') {
        const comparison=page.getByRole('link',{name:'Comparer les deux largeurs'});
        const cue=new URL(await comparison.getAttribute('href'),url);
        assert.equal(cue.hash,'#t=24');
        assert(await film.evaluate((video,clip)=>video.currentSrc===clip && video.duration>=30-1/60,cue.href.split('#')[0]));
      }
    }
    const studies=[
      ['Trajet à taille de jeu','cape-study','sword','1','1'],
      ['Voir l’attache au repos','idle','none','4','1'],
      ['Suivre le col en course','run','sword','4','.5'],
      ['Demi-tour et freinage au ralenti','cape-study','sword','1','.5'],
      ['Pendant la marche','walk','sword','1','1'],
      ['Frappe à taille de jeu','sword','sword','1','1'],
      ['Frappe agrandie au ralenti','sword','sword','4','.5'],
      ['Arrêt sur le retour haut','sword','sword','4','1'],
      ['Épée au flanc','idle','sword','1','1'],
      ['Arc au flanc','idle','bow','1','1'],
    ];
    const plate=page.locator('.cape-planche');
    await plate.scrollIntoViewIfNeeded();
    assert(await plate.evaluate(async image=>{await image.decode();return image.naturalWidth>0;}));
    await page.getByRole('link',{name:'Examiner le dos en trois quarts'}).click();
    await page.waitForSelector('[data-ready="true"]');
    assert.equal(await page.locator('#camera').inputValue(),'atelier');
    assert.equal(await page.locator('#cape-style').inputValue(),'trois-pans');
    assert.equal(await page.locator('#play').getAttribute('aria-label'),'Lecture');
    for(const [label,id,gear,zoom,rate] of studies) {
      await page.getByRole('link',{name:label,exact:true}).click();
      await page.waitForSelector('[data-ready="true"]');
      for(const [control,value] of [['action',id],['weapon',gear],['zoom',zoom],['rate',rate]])
        assert.equal(await page.locator('#'+control).inputValue(),value,label+' '+control);
      if(label==='Suivre le col en course')assert.equal(await page.locator('#face').inputValue(),'0');
      assert.equal(await page.locator('#cape-style').inputValue(),'carmin');
      if(id==='cape-study'){
        await seek(940);
        assert.equal(await page.locator('#phase').textContent(),'Repos');
        assert((await page.locator('#time').textContent()).endsWith('/ 8,00 s'));
        assert(await page.locator('#shield').isDisabled());
      }
      if(label.includes('Arrêt')) {
        assert((await page.locator('#time').textContent()).startsWith('1,16 /'));
        assert.equal(await page.locator('#play').getAttribute('aria-label'),'Lecture');
      }
    }
    await page.getByRole('link',{name:'Guide des capes',exact:true}).click();
    assert.equal(await page.locator('h1').textContent(),'Confectionner une cape');
    assert(await page.locator('#porteurs tbody tr').count()===3);
    const figures=page.locator('figure img');
    assert.equal(await figures.count(),2);
    assert(await figures.evaluateAll(async imgs=>{
      await Promise.all(imgs.map(img=>img.decode()));
      return imgs.every(img=>img.naturalWidth>0);
    }));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.getByRole('link',{name:'Col au repos',exact:true}).click();
    await page.waitForSelector('[data-ready="true"]');
    assert.equal(await page.locator('#action').inputValue(),'idle');
    assert.deepEqual(errors,[]);
    console.log(clips.length+' séquences, 8 visées, 8 directions de pas et 9 fonds synchronisés.');
  } finally {await browser.close();}
}
verify().catch(err=>{console.error(err.message);process.exitCode=1;});

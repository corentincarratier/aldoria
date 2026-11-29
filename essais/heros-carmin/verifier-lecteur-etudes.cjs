// Usage : node verifier-lecteur-etudes.cjs http://localhost:8000/essais/heros-carmin/
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function verify(base) {
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try {
    const page=await browser.newPage({viewport:{width:1150,height:760},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    async function open(search) {
      await page.goto(new URL(search,base).href);
      await page.waitForSelector('[data-ready="true"]');
    }
    const value=id=>page.locator('#'+id).inputValue();
    const frame=()=>page.locator('#stage canvas').evaluateAll(nodes=>nodes.map(c=>c.toDataURL()));
    async function seek(fraction) {
      await page.locator('#scrub').evaluate((e,u)=>{
        e.value=Math.round(u*1000);e.dispatchEvent(new Event('input'));
      },fraction);
    }
    await open('?etude=1&animation=roll&duo=1&zoom=1&t=0.20');
    assert.equal(await page.locator('#stage canvas').count(),2);
    assert.match(await page.textContent('#time'),/0,20 \/ 0,70/);
    let frames=await frame();assert.notEqual(frames[0],frames[1]);
    await page.click('#single');await seek(1);assert.match(await page.textContent('#time'),/0,58 \/ 0,58/);
    await open('?animation=idle&face=0&zoom=4&t=0');
    const baseline=(await frame())[0];
    await page.check('#col');await seek(0);
    assert.notEqual((await frame())[0],baseline);
    await page.uncheck('#col');await seek(0);assert.equal((await frame())[0],baseline);

    await open('?etude=1&animation=run&pace=1.25&col=plie&zoom=1&face=180&t=0.1');
    assert.match(await page.textContent('#time'),/0,48 s$/);
    const uniforms=new Set();
    for(const name of ['fighter','archer','druid','mage']){
      await page.selectOption('#style',name);await seek(.4);uniforms.add((await frame())[0]);
    }
    assert.equal(uniforms.size,4);
    await open('?etude=1&animation=strafe&travel=-72&charge=25&zoom=1&t=1.1');
    assert.equal(await value('travel'),'-72');assert.equal(await value('charge'),'25');
    const pulls=new Set();
    for(const n of [0,35,100]){
      await page.locator('#charge').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'));},n);
      await seek(.54);pulls.add((await frame())[0]);
    }
    assert.equal(pulls.size,3);
    await page.selectOption('#action','spell-wave');await page.selectOption('#gait','walk');
    const impacts=new Set();
    for(const reaction of ['','light','heavy']){
      await page.selectOption('#impact',reaction);await seek(.53);impacts.add((await frame())[0]);
    }
    assert.equal(impacts.size,3);
    await page.click('#versions');
    assert.match(await page.locator('#stage').innerText(),/lancer générique/);
    await page.selectOption('#action','death');await seek(.91);
    assert.match(await page.locator('#stage').innerText(),/impact générique/);
    assert.equal(await page.textContent('#phase'),'Corps au sol');
    await page.click('#compare');assert.equal(await page.locator('#stage canvas').count(),9);
    await page.click('#single');assert.equal(await page.locator('#stage canvas').count(),1);
    await page.setViewportSize({width:390,height:844});
    await open('?etude=1&animation=idle&col=plie&duo=1&zoom=4&t=0');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const links=await page.locator('#etudes a[href*="animation="]').evaluateAll(a=>a.map(l=>l.href));
    for(const link of links){
      await open(link);
      assert.equal(await value('action'),new URL(link).searchParams.get('animation'));
    }
    const media=page.locator('#etudes .etude-media');
    await media.scrollIntoViewIfNeeded();
    assert.equal(await media.locator('img').evaluateAll(async imgs=>{
      await Promise.all(imgs.map(img=>img.decode()));return imgs.filter(img=>img.naturalWidth>0).length;
    }),3);
    const video=media.locator('video');
    await video.evaluate(async v=>{v.muted=true;await v.play();v.pause();});
    assert(await video.evaluate(v=>v.duration>18&&v.duration<19&&v.videoWidth===820&&v.videoHeight===500));
    assert.deepEqual(errors,[]);
    console.log('Comparaison synchronisée, pli réversible, quatre costumes, trois tensions, trois impacts, mobile et liens vérifiés.');
  } finally {await browser.close();}
}
verify(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1;});

const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = new URL(process.env.ALDORIA_BRUNE_URL || 'http://127.0.0.1:8090/essais/godot-brune/');
url.searchParams.set('monstres','1');
url.searchParams.set('profil','lancier');

(async () => {
  const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1000,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Garder les mêmes recharges initiales et choix pondérés sur les machines de test.
    await page.addInitScript(()=>{
      let seed=1703;
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    });
    await page.goto(url.href);
    const ui=page.frameLocator('#aldoria-interface'), form=ui.locator('#balance-form');
    await form.waitFor({timeout:90000});
    assert.equal(await form.locator('[data-base]').inputValue(),'lancier');
    assert.equal(await form.locator('[name=role]').inputValue(),'C');
    await form.locator('[data-edit=save]').click();
    await form.locator('[data-base]').selectOption('loup');
    await form.locator('[data-edit=load]').click();
    assert.equal(await form.locator('[data-field=skin]').inputValue(),'lancier');
    const frame=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const results=await frame.evaluate(()=>{
      const form=()=>document.querySelector('#balance-form');
      const tick=()=>__aldoria.update(1/60);
      function reopen(){
        document.querySelector('#pauseBtn').click();
        document.querySelector('[data-m=workshop]').click();
      }
      function equip(move){
        for(const box of form().querySelectorAll('[data-set=moves]')){
          if(box.checked!==(box.value===move))box.click();
        }
      }
      form().requestSubmit();
      const first=__aldoria.G.E[0], stats=first.d;
      const preset={base:first.t,skin:first.profile.skin,moves:first.profile.moves,modules:first.behaviors,
        hp:stats.hp,dmg:stats.dmg,armor:stats.armor,preferred:stats.pref,rules:first.attackRules};
      for(let i=0;i<360 && !first.act;i++)tick();
      const normalMove=first.act?.m;
      function doubleThrust(flank){
        reopen();equip('doubleThrust');form().requestSubmit();
        const {G:g,keys}=__aldoria,lancer=g.E[0],p=g.p;
        for(let i=0;i<900 && !lancer.act;i++)tick();
        const a=lancer.act;
        if(a?.m!=='doubleThrust')throw Error('Double estoc absent');
        const axis=a.ang, ux=Math.cos(axis),uy=Math.sin(axis);
        const startHits=g.duel.hits;
        let firstAt,secondAt,firstAng,secondAng;
        function stepAside(){
          // Quitter d’abord le couloir annoncé, puis longer la lance pour atteindre le flanc.
          const offset=(p.x-a.origin.x)*uy-(p.y-a.origin.y)*ux;
          const dx=offset<52?uy*80:a.origin.x+66*uy-p.x;
          const dy=offset<52?-ux*80:a.origin.y-66*ux-p.y;
          keys.clear();
          if(Math.abs(dx)>3)keys.add(dx>0?'ArrowRight':'ArrowLeft');
          if(Math.abs(dy)>3)keys.add(dy>0?'ArrowDown':'ArrowUp');
        }
        for(let i=0;i<120 && a.ph==='tell';i++){
          if(flank)stepAside();
          tick();
          if(a.second && firstAt===undefined){firstAt=g.t;firstAng=a.ang}
          if(a.ph==='rec'){secondAt=g.t;secondAng=a.ang}
        }
        keys.clear();
        const hits=g.duel.hits-startHits,recovery=a.T;
        let retaliation=0;
        if(flank){
          for(let i=0;i<24 && Math.hypot(lancer.x-p.x,lancer.y-p.y)>72;i++){stepAside();tick()}
          keys.clear();
          if(lancer.act!==a||a.ph!=='rec')throw Error('La récupération est terminée');
          const canvas=document.querySelector('#cv'),rect=canvas.getBoundingClientRect();
          canvas.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',
            clientX:rect.left+g.ox+lancer.x*g.sc,clientY:rect.top+g.oy+lancer.y*g.sc}));
          const hp=lancer.hp;
          g.mdown=true;tick();g.mdown=false;retaliation=hp-lancer.hp;
        }
        return {hits,interval:secondAt-firstAt,recovery,locked:axis===firstAng&&axis===secondAng,retaliation};
      }
      const face=doubleThrust(false),flank=doubleThrust(true);
      function opening(enabled){
        reopen();equip('thrust');
        const opp=form().querySelector('[data-set=modules][value=opportunist]');
        if(opp.checked!==enabled)opp.click();
        const move=form().querySelector('[data-rule-move]');move.value='thrust';move.dispatchEvent(new Event('change',{bubbles:true}));
        const cond=form().querySelector('[data-rule=when]');cond.value='opening';cond.dispatchEvent(new Event('input',{bubbles:true}));
        form().requestSubmit();
        const g=__aldoria.G,actor=g.E[0];
        // Fixer la distance pour comparer la même attaque à vide avec et sans la case.
        actor.root=30;
        let unsolicited=false;
        for(let i=0;i<240;i++){tick();if(actor.act)unsolicited=true}
        const hp=actor.hp;
        g.mdown=true;
        for(let i=0;i<360&&!actor.act;i++)tick();
        g.mdown=false;
        return {unsolicited,meleeSeen:actor.observations?.some(e=>e.kind==='melee'),unhurt:actor.hp===hp,reason:actor.attackReason,move:actor.act?.m||null};
      }
      return {preset,normalMove,face,flank,withOpening:opening(true),withoutOpening:opening(false)};
    });
    console.log('DUELS_LANCIER',JSON.stringify(results));
    const {preset,face,flank,withOpening,withoutOpening}=results;
    assert.deepEqual([preset.base,preset.skin,preset.hp,preset.dmg,preset.armor],['lancier','lancier',210,14,.05]);
    assert.deepEqual(preset.preferred,[110,170]);
    assert.deepEqual(preset.modules,['defensive','opportunist','spacing','counter']);
    assert.deepEqual(preset.moves,['thrust','shove','doubleThrust']);
    assert.ok(preset.moves.includes(results.normalMove));
    assert.deepEqual([preset.rules.thrust.weight,preset.rules.shove.power,preset.rules.shove.cooldown],[2,.7,1.5]);
    assert.equal(face.hits,2);assert.equal(flank.hits,0);assert.ok(flank.retaliation>0);
    for(const trial of [face,flank]){
      assert.ok(trial.locked && Math.abs(trial.interval-.3)<.018);
      assert.equal(trial.recovery,.7);
    }
    for(const trial of [withOpening,withoutOpening])assert.ok(!trial.unsolicited&&trial.meleeSeen&&trial.unhurt);
    assert.equal(withOpening.move,'thrust');assert.match(withOpening.reason,/engagé/);assert.equal(withoutOpening.move,null);
    assert.deepEqual(errors,[]);
    console.log('BRUNE_LANCIER_OK');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});

const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function replay(browser, profile, fps) {
  const page = await browser.newPage({viewport:{width:1000,height:700}});
  try {
    await page.addInitScript(fps => {
      localStorage.setItem('aldoria-graphismes-v1', JSON.stringify({
        scale:fps ? .65 : 1, fps, dust:fps ? 1 : 3, shadows:fps ? 0 : 1
      }));
    }, fps);
    const base = process.env.ALDORIA_URL || 'http://127.0.0.1:8090/';
    await page.goto(new URL('?habillage='+profile, base).href);
    const game = page.frameLocator('#jeu').frameLocator('#aldoria-interface');
    await game.locator('#hNew').waitFor({timeout:90000});
    await page.waitForFunction(()=>document.querySelector('#jeu')?.contentDocument
      ?.querySelector('#aldoria-interface')?.contentWindow?.__aldoria,undefined,{timeout:15000});
    return await game.locator('#cv').evaluate(canvas => {
      const a=window.__aldoria, host=window.aldoriaHost;
      let seed=123456789, clock=1000, paints=0;
      Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
      performance.now=()=>clock;
      const ctx=canvas.getContext('2d'), clear=ctx.clearRect.bind(ctx);
      ctx.clearRect=(...args)=>{paints++;return clear(...args)};
      a.newGame('facile');
      const g=a.G;
      g.afterTuto=null;
      a.enterZone('1,6',{x:795,y:600});
      g.god=true;
      a.S.owned.add('GL6');
      a.S.slots[0]=g.slots[0]='GL6';
      const target=g.E[0], outside=g.E[1];
      for(const [i,e] of [target,outside].entries()){
        Object.assign(e,{x:g.p.x+(i?260:82),y:g.p.y,hp:800,hpMax:800,stun:10,shield:0,guard:0});
        e.d={...e.d,parry:0};
      }
      a.cast(0,{x:g.p.x,y:g.p.y});
      const terrain = Object.fromEntries(Object.entries(a.ZD).map(([id,zone])=>{
        const model=a.terrain(zone);
        return [id,{
          obstacles:model.rocks.map(({kind,x,y,r})=>[kind,x,y,r]),
          bridges:model.bridges, rivers:model.rivers
        }];
      }));
      const states=[];
      for(let tick=0;tick<120;tick++){
        // À 30 Hz le deuxième tick ne dessine rien. La recharge doit quand même annuler la visée.
        if(tick===1)g.skillAim={i:0,id:'GL6',owner:'test'};
        if(tick===4){
          a.keys.add('ArrowLeft');
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}));
        }
        if(tick===35)a.keys.clear();
        clock+=1000/60;
        host.tick(1/60);
        states.push([g.p.x,g.p.y,g.p.hp,g.p.rollCd,g.cds[0],g.skillAim?.id,
          g.E.map(e=>[e.t,e.x,e.y,e.hp,e.state,e.act?.m,e.freeze]),
          g.Z.map(z=>[z.spell,z.t,z.r,z.done])]);
      }
      window.dispatchEvent(new Event('pagehide'));
      // Dessiner le même instant isole la différence de profil de celle de résolution.
      const sample=document.createElement('canvas');sample.width=300;sample.height=300;
      const ink=sample.getContext('2d'),zone=Object.freeze({x:150,y:150,r:100,t:.3,dur:2.76});
      IceWake.draw(ink,zone,false);IceWake.draw(ink,zone,true);
      return {states,terrain,save:host.storage.getItem('aldoria-v2'),paints,seed,pixels:sample.toDataURL(),
        tint:AldoriaVisual.profile.heroTint,hp:target.hp,outside:outside.hp};
    });
  } finally {await page.close()}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const classic=await replay(browser,'classique',0);
    const alternate=await replay(browser,'temoin',30);
    assert.notEqual(classic.tint,alternate.tint);
    assert.notEqual(classic.pixels,alternate.pixels);
    assert.ok(classic.paints>alternate.paints && alternate.paints>0);
    assert.ok(classic.hp<800 && classic.outside===800);
    assert.equal(classic.states[1][5],undefined);
    assert.ok(classic.states.some(s=>s[3]>0),'La roulade doit être exécutée');
    assert.equal(Object.keys(classic.terrain).length,38);
    assert.deepEqual(alternate.terrain,classic.terrain);
    assert.deepEqual(alternate.states,classic.states);
    assert.equal(alternate.seed,classic.seed);
    assert.ok(JSON.parse(classic.save).owned.includes('GL6'));
    assert.equal(alternate.save,classic.save);
    console.log('Parité sur 120 ticks, dessins',classic.paints,alternate.paints,
      'PV',classic.hp,classic.outside,'sauvegarde',Buffer.byteLength(classic.save),'octets');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

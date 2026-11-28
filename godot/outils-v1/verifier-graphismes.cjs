const {chromium}=require('playwright');
const assert=require('node:assert/strict');

// Intervalle entre le dessin où le coup est visible et le dessin suivant.
// Le temps de simulation est plafonné par Godot et masquerait les saccades.
async function mesurerImpacts(frame,cv,armes){
  await cv.evaluate(c=>{
    const a=window.__aldoria,g=a.G;
    a.enterZone('1,6',{x:795,y:600});
    g.dlg=null;g.paused=false;g.god=true;g.A=[];
    const cible=g.E.find(e=>e.t==='chien');
    g.E=[cible];cible.hp=cible.hpMax=100000;cible.stun=10000;cible.state='idle';g.mdown=false;
    for(const id of ['W1','R1','M1','V1','VL1'])a.S.owned.add(id);
    const mesure=window.mesureImpacts={coups:0,images:[],intervalles:[],actif:false,premierCoup:null,dernierDessin:null};
    const host=window.aldoriaHost,advance=host.advance.bind(host);
    host.advance=dt=>{
      if(mesure.actif){
        cible.x=g.p.x+45;cible.y=g.p.y;
        const tir=['R','S'].includes(a.S.weapon);
        g.mdown=!tir||!g.chg||g.chg.t<.45;
      }
      const pv=cible.hp,debut=performance.now();
      const resultat=advance(dt);
      if(cible.hp<pv){
        mesure.coups++;
        mesure.premierCoup??=debut;
      }
      return resultat;
    };
    const ctx=c.getContext('2d'),clear=ctx.clearRect.bind(ctx);
    let impactPrecedent=false;
    ctx.clearRect=(...args)=>{
      const t=performance.now();
      mesure.dernierDessin=t;
      if(mesure.actif){
        if(impactPrecedent&&mesure.images.length)mesure.intervalles.push(t-mesure.images.at(-1));
        mesure.images.push(t);
        impactPrecedent=g.t-g.E[0].impact?.time<.13;
      }
      return clear(...args);
    };
  });
  await frame.locator('#scr-game .hud.at-rest').waitFor();
  for(const arme of armes){
    await cv.evaluate((c,arme)=>{
      const m=window.mesureImpacts,g=__aldoria.G;
      __aldoria.S.weapon=arme;g.atkCd=0;g.mdown=false;g.chg=null;
      m.coups=0;m.images=m.dernierDessin===null?[]:[m.dernierDessin];m.intervalles=[];m.premierCoup=null;m.actif=true;
      const rect=c.getBoundingClientRect();
      c.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:rect.left+g.ox+(g.p.x+100)*g.sc,clientY:rect.top+g.oy+g.p.y*g.sc}));
    },arme);
    await cv.page().waitForTimeout(4000);
    const stats=await cv.evaluate(()=>{
      const m=window.mesureImpacts;
      m.actif=false;__aldoria.G.mdown=false;
      const t=m.intervalles.sort((a,b)=>a-b);

      // Inclure le dessin qui encadre le premier dégât et le changement
      // du panneau de vie, que le HUD actualise toutes les 100 ms.
      const debut=m.premierCoup;
      const premiere=m.images.slice(1).flatMap((fin,i)=>
        debut!==null&&fin>=debut&&m.images[i]<debut+300?[fin-m.images[i]]:[]
      );
      return {pireDebut:Math.max(...premiere),coups:m.coups,images:t.length,fps:1000*(m.images.length-1)/(m.images.at(-1)-m.images[0]),p95:t[Math.floor(t.length*.95)]};
    });
    assert.ok(stats.coups>0 && stats.images>0,'Aucun impact mesuré pour '+arme);
    assert.ok(Number.isFinite(stats.pireDebut));
    await frame.locator('#scr-game .hud:not(.at-rest)').waitFor();
    console.log(`Pic à la première touche de l’arme ${arme} (300 ms) ${stats.pireDebut.toFixed(1)} ms`);
    console.log(`Arme ${arme}, ${stats.coups} coups, ${stats.fps.toFixed(1)} FPS, P95 sur ${stats.images} images d’impact ${stats.p95.toFixed(1)} ms`);
  }
}

(async()=>{
  const brune=process.argv[2]==='brune';
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const [profile,scale] of [['Faible',.65],['Normal',.85],['Élevé',1]]){
      const page=await browser.newPage({viewport:{width:1000,height:700}});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto('http://127.0.0.1:8090/'+(brune?'essais/godot-brune/':''));
      const moteur=brune?page:page.frameLocator('#jeu');
      const frame=moteur.frameLocator('#aldoria-interface');
      if(!brune){
        await frame.locator('#hNew').click({timeout:90000});
        await frame.locator('[data-m=new-facile]').click();
        await frame.locator('[data-m=tuto-skip]').click();
      }
      const cv=frame.locator('#cv');
      await cv.waitFor({timeout:90000});
      // Même région, même point de départ et mêmes entrées pour les six essais.
      await cv.evaluate(()=>{
        const a=window.__aldoria;
        a.enterZone('1,6',{x:795,y:600});
        a.G.dlg=null;a.G.paused=false;a.G.god=true;
      });
      // Lecture réservée au banc Chromium. Safari peut demander une autorisation
      // native quand une page relit les pixels d’un canevas.
      await cv.evaluate(async()=>{
        const host=window.aldoriaHost;
        for(let i=0;i<200 && !host.archerReady;i++)await new Promise(r=>setTimeout(r,50));
        const pixels=host.archer.getContext('2d').getImageData(0,0,96,96).data;
        if(pixels[3]!==0 || !pixels.some((v,i)=>i%4===3 && v>192))throw Error('Portrait transparent ou opaque');
      });
      await cv.focus();
      await page.keyboard.press('Escape');
      await frame.locator('#mbox summary').filter({hasText:'Graphismes'}).click();
      const options=frame.locator('#mbox .graphics');
      await options.locator('[data-graphics=preset]').selectOption(profile);
      if(brune)await frame.locator('#showFrameRate').check();
      else assert.equal(await frame.locator('#showFrameRate').count(),0);
      assert.deepEqual(await moteur.locator('#canvas').evaluate(c=>[c.width,c.height]),[96,96]);
      assert.equal(await cv.evaluate(c=>c.width),Math.round(await cv.evaluate(c=>c.getBoundingClientRect().width*devicePixelRatio)*scale));
      await frame.locator('[data-m=resume]').click();
      const before=await cv.evaluate(c=>{
        const stamps=window.paintStamps=[];
        const ctx=c.getContext('2d'), clear=ctx.clearRect.bind(ctx);
        ctx.clearRect=(...args)=>{stamps.push(performance.now());return clear(...args)};
        return __aldoria.G.p.x;
      });
      await cv.focus();
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(180);
      await page.keyboard.press('Space');
      await page.keyboard.up('ArrowRight');
      await page.waitForTimeout(1800);
      const sample=await cv.evaluate(()=>({x:__aldoria.G.p.x,stamps:window.paintStamps}));
      assert.ok(sample.x>before);
      assert.ok(sample.stamps.length>2);
      const ms=(sample.stamps.at(-1)-sample.stamps[0])/(sample.stamps.length-1);
      console.log(`${brune?'Brune':'Officiel'} ${profile}: ${(1000/ms).toFixed(1)} FPS, ${ms.toFixed(1)} ms entre dessins`);
      if(brune)assert.match(await frame.locator('#frameMeter').innerText(),/FPS · [\d.]+ ms/);
      if(profile==='Faible'){
        // Échantillon prolongé, avec déplacement dans les deux sens puis retour au repos.
        await cv.evaluate(()=>{window.paintStamps.length=0});
        for(const key of ['ArrowLeft','ArrowRight','ArrowLeft','ArrowRight']){
          await page.keyboard.down(key);await page.waitForTimeout(1000);await page.keyboard.up(key);
          await page.keyboard.press('Space');
        }
        await page.waitForTimeout(6000);
        const stamps=await cv.evaluate(()=>window.paintStamps);
        const intervals=stamps.slice(1).map((v,i)=>v-stamps[i]).sort((a,b)=>a-b);
        assert.ok(intervals.length>2);
        const mean=(stamps.at(-1)-stamps[0])/intervals.length;
        console.log(`Faible prolongé: ${(1000/mean).toFixed(1)} FPS; médiane ${intervals[Math.floor(intervals.length*.5)].toFixed(1)} ms; P95 ${intervals[Math.floor(intervals.length*.95)].toFixed(1)} ms`);
      }
      await mesurerImpacts(frame,cv,profile==='Faible'?['C','V','L','R','S']:['C']);
      await page.reload();
      const saved=frame.locator('#scr-home [data-graphics=preset]');
      await saved.waitFor({state:'attached',timeout:90000});
      assert.equal(await saved.inputValue(),profile);
      if(brune)await frame.locator('#frameMeter').filter({hasText:'FPS'}).waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

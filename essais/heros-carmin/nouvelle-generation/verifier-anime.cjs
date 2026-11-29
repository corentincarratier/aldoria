// Usage : node verifier-anime.cjs URL [dossier de captures]. ALDORIA_WEBKIT=1 teste WebKit.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:8517/essais/heros-carmin/nouvelle-generation/');
const out=process.argv[3];
if(out)fs.mkdirSync(out,{recursive:true});

(async()=>{
  const browser=process.env.ALDORIA_WEBKIT==='1'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:820},deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors=[],requests=new Set();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.ok())requests.add(new URL(r.url()).pathname.split('/').at(-1));});
    const ready=()=>page.locator('body[data-ready="true"]').waitFor({timeout:90000});
    await page.goto(base.href);await ready();
    assert.equal(await page.locator('[data-mode=anime]').getAttribute('aria-pressed'),'true');
    assert(requests.has('Carmine-anime.glb')&&!requests.has('Carmine.glb'),'Une vue seule doit charger une seule ressource GLB.');
    await page.locator('[data-mode=duo]').click();await page.locator('#chargement').waitFor({state:'hidden'});
    assert.deepEqual(await page.locator('#noms span').allTextContents(),['Carmine d’origine','Carmine animé']);
    await page.locator('#paire').selectOption('detail-anime');await page.locator('#chargement').waitFor({state:'hidden'});
    assert(requests.has('Carmine.glb'));
    await page.goto(new URL('?verification=1&comparaison=origine-anime',base).href);await ready();
    await page.locator('#jeu').click();
    const report=await page.evaluate(async()=>{
      const a=controleCarmine,actor=a.models.get('anime'),view=document.getElementById('vue');
      const names=[...actor.clips.keys()].sort();
      const frameReport={};
      for(const id of names){
        a.setMode('anime');a.setClip(id);
        const poses=[];
        for(const t of [.20,.63]){
          a.draw(t*actor.clips.get(id).duration);actor.object.updateMatrixWorld(true);
          poses.push(actor.object.getObjectsByProperty('isBone',true).flatMap(b=>b.matrixWorld.toArray()));
        }
        const delta=Math.max(...poses[0].map((n,k)=>Math.abs(n-poses[1][k])));
        const arms=a.frame('anime').armes.filter(([,v])=>v).map(([tag])=>tag).sort();
        const grip=id==='bow'||id.endsWith('_bow')?actor.mainArc:actor.main;
        frameReport[id]={delta,arms,echellePoignee:Math.hypot(...grip.matrixWorld.toArray().slice(0,3))};
      }
      const pixels={};const tex=document.createElement('canvas');tex.width=view.width;tex.height=view.height;
      const c=tex.getContext('2d',{willReadFrequently:true});a.transparent(true);a.gameScale();
      for(const mode of ['actuel','anime','nouveau']){
        a.setMode(mode);a.setClip('run');a.draw(.15);c.clearRect(0,0,tex.width,tex.height);c.drawImage(view,0,0);
        const rgba=c.getImageData(0,0,tex.width,tex.height).data;
        let left=tex.width,right=-1,top=tex.height,bottom=-1,area=0,red=0;
        for(let k=0;k<rgba.length;k+=4){
          if(rgba[k+3]<128)continue;
          const x=k/4%tex.width,y=Math.floor(k/4/tex.width);area++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
          if(rgba[k]>rgba[k+1]*1.45&&rgba[k]>rgba[k+2]*1.2)red++;
        }
        pixels[mode]={largeur:right-left+1,profondeur:bottom-top+1,area,red};
      }
      a.transparent(false);
      return {names,frameReport,pixels,bones:a.frame('anime').os};
    });
    assert.deepEqual(report.names,['bow','cape','idle','idle_bow','roll','run','run_bow','sword','turn','walk','walk_bow']);
    assert.equal(report.bones,64);
    for(const [id,frame] of Object.entries(report.frameReport)){
      assert(frame.delta>.0001,id+' figé');
      if(id!=='roll')assert(frame.echellePoignee>.8,id+' : poignée rétractée');
      assert.deepEqual(frame.arms,id==='bow'?['arrow','bow']:id.endsWith('_bow')?['bow']:id==='roll'?[]:['sword']);
    }
    assert(report.pixels.anime.area>100&&report.pixels.anime.red>8,'Silhouette ou cape absente à taille de jeu');
    await page.locator('[data-mode=anime]').click();
    await page.locator('[data-view=port]').click();
    assert.equal(await page.locator('#prise').inputValue(),'idle_bow');
    await page.locator('[data-view=corde]').click();
    assert.equal(await page.locator('#prise').inputValue(),'bow');
    assert.equal(await page.evaluate(()=>controleCarmine.state.playing),false);
    await page.locator('[data-mode=nouveau]').click();
    assert(await page.locator('#prise option[value=idle_bow]').isDisabled());
    await page.locator('[data-mode=anime]').click();
    if(out){
      await page.addStyleTag({content:'#scene{width:520px!important;height:520px!important}.atelier{display:block}aside{display:none}'});
      for(const mode of ['actuel','anime','nouveau']){
        for(const [view,id,time] of [['trois','idle',.16],['jeu','run',.15],['dos','cape',4.15],['action','sword',.67],['visage','idle',.16],['tir','bow',.79],['poignee','idle',.20],['prise-frappe','sword',.70],['arc-port','idle_bow',.3],['arc-profil','idle_bow',.3],['arc-dessus','idle_bow',.3],['arc-main','idle_bow',.3]]){
          if(mode!=='anime'&&['action','visage','tir','poignee','prise-frappe','arc-port','arc-profil','arc-dessus','arc-main'].includes(view))continue;
          const png=await page.evaluate(({mode,view,id,time})=>{
            const a=controleCarmine;a.setMode(mode);a.setView(view==='jeu'?'dessus':view==='action'||view==='tir'?'trois':view);
            if(view==='jeu')a.gameScale();
            const arcViews={'arc-port':'port','arc-profil':'profil','arc-dessus':'dessus','arc-main':'mains'};
            if(arcViews[view]){a.setView(arcViews[view]);if(view==='arc-main'){a.state.yaw=-33;a.state.pitch=11;}}
            if(view==='poignee'||view==='prise-frappe'){a.setView('mains');a.state.yaw=view==='poignee'?-128:-58;a.state.pitch=view==='poignee'?10:6;}
            a.setClip(id);a.draw(time);return document.getElementById('vue').toDataURL('image/png');
          },{mode,view,id,time});
          fs.writeFileSync(path.join(out,mode+'-'+view+'.png'),Buffer.from(png.split(',')[1],'base64'));
        }
      }
      await page.addStyleTag({content:'#scene{width:96px!important;height:96px!important}'});
      const course=await page.evaluate(()=>{
        const a=controleCarmine,canvas=document.getElementById('vue');
        const atlas=document.createElement('canvas');atlas.width=atlas.height=768;
        const ink=atlas.getContext('2d');a.setMode('anime');a.gameScale();a.setClip('run');a.setWind('est');
        a.transparent(true);
        for(let direction=0;direction<8;direction++){
          a.state.yaw=direction*45;
          for(let frame=0;frame<8;frame++){
            a.draw(frame*.6/8,1.4);
            ink.drawImage(canvas,frame*96,direction*96,96,96);
          }
        }
        a.transparent(false);return atlas.toDataURL('image/png');
      });
      fs.writeFileSync(path.join(out,'course.png'),Buffer.from(course.split(',')[1],'base64'));
    }
    await page.setViewportSize({width:390,height:844});await page.goto(new URL('?comparaison=detail-anime&prise=bow',base).href);await ready();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Débordement sur petit écran');
    assert.deepEqual(await page.locator('#noms span').allTextContents(),['Prototype détaillé','Carmine animé']);
    assert.deepEqual(errors,[]);console.log(JSON.stringify(report,null,2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

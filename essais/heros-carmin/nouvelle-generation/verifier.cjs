// NODE_PATH et CHROME_BIN peuvent désigner un Playwright et un navigateur déjà installés.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');

const base=process.argv[2]||'http://localhost:8507/essais/heros-carmin/nouvelle-generation/';
const dossier=process.argv[3];
if(dossier)fs.mkdirSync(dossier,{recursive:true});
function png(name,data){fs.writeFileSync(path.join(dossier,name),Buffer.from(data.split(',')[1],'base64'));}
(async()=>{
  const browser=process.env.ALDORIA_WEBKIT==='1'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:850},deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(new URL('?verification=1',base).href);
    await p.locator('body[data-ready=true]').waitFor({timeout:90000});
    const result=await p.evaluate(()=>{
      const a=window.controleCarmine;
      return {clips:[...a.clips.keys()],joints:a.frame().os};
    });
    assert.equal(result.clips.length,8);assert(result.joints>40);
    for(const view of ['face','dos','profil','trois','visage','habit','mains','dessus']){
      await p.locator('[data-view='+view+']').click();assert.equal(await p.locator('[data-view='+view+']').getAttribute('aria-pressed'),'true');
    }
    await p.locator('[data-mode=duo]').click();
    await p.locator('#paire').selectOption('origine-detail');
    await p.locator('#jeu').click();
    const clips=await p.locator('#prise option:not(:disabled)').evaluateAll(os=>os.map(o=>o.value));
    for(const id of clips){
      await p.locator('#prise').selectOption(id);
      const poses=await p.evaluate(id=>{
        const a=controleCarmine;a.state.playing=false;
        const frames=[],skeleton=[];
        for(const f of [.18,.61]){
          a.state.clock=f*a.clips.get(id).duration;a.draw();
          frames.push(document.querySelector('#vue').toDataURL());
          a.model.updateMatrixWorld(true);
          skeleton.push(a.model.getObjectsByProperty('isBone',true).flatMap(b=>b.matrixWorld.toArray()));
        }
        return {changed:frames[0]!==frames[1],animated:skeleton[0].some((v,i)=>Math.abs(v-skeleton[1][i])>1e-4),report:a.frame()};
      },id);
      assert(poses.changed&&poses.animated,id+' figé');assert(poses.report.pointsDuTemoin>100);
      const visibles=poses.report.armes.filter(([,visible])=>visible).map(([tag])=>tag);
      assert.equal(visibles.includes('sword'),!['roll','bow'].includes(id));
      assert.equal(visibles.includes('bow'),id==='bow');
    }
    await p.locator('#tour').click();const a=await p.locator('#azimut').inputValue();
    await p.waitForFunction(v=>document.querySelector('#azimut').value!==v,a);
    await p.locator('#tour').click();await p.locator('#lecture').click();
    const elapsed=await p.locator('#horloge').textContent();
    await p.waitForFunction(v=>document.querySelector('#horloge').textContent!==v,elapsed);await p.locator('#lecture').click();
    const checks=await p.evaluate(async()=>{
      let a=controleCarmine;
      a.setMode('duo');a.setClip('idle');a.gameScale();a.draw(0);
      const canvas=document.querySelector('#vue'),image=new Image();image.src=canvas.toDataURL();await image.decode();
      const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;
      const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
      const pixel=ctx.getImageData(0,0,c.width,c.height).data;
      const bg=[99,124,148],ink=[0,0],red=[0,0];
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
        const k=4*(y*c.width+x),col=x<c.width/2?0:1;
        if(bg.some((v,i)=>Math.abs(pixel[k+i]-v)>15))ink[col]++;
        if(pixel[k]>pixel[k+1]*1.25&&pixel[k]>pixel[k+2]*1.15)red[col]++;
      }
      return {ink,red};
    });
    assert(checks.ink.every(v=>v>140),'Silhouette absente au zoom jeu');
    assert(checks.red.every(v=>v>3),'Cape carmin invisible dans une colonne');
    if(dossier){
      await p.locator('[data-mode=nouveau]').click();await p.locator('[data-view=trois]').click();
      await p.screenshot({path:path.join(dossier,'atelier.png'),fullPage:true});
      const plateStyle=await p.addStyleTag({content:'#scene{width:640px!important;height:640px!important}.atelier{display:block}aside{display:none}'});
      for(const v of ['face','dos','profil','trois','visage','habit','mains','dessus']){
        const img=await p.evaluate(v=>{const a=controleCarmine;a.setView(v);a.setClip('idle');a.draw(v==='mains'?.05:.18);return document.querySelector('#vue').toDataURL();},v);
        png(v+'.png',img);
      }
      const bow=await p.evaluate(()=>{const a=controleCarmine;a.setView('trois');a.setClip('bow');a.draw(.80);return document.querySelector('#vue').toDataURL();});
      png('arc.png',bow);
      const duo=await p.evaluate(()=>{const a=controleCarmine;a.setMode('duo');a.gameScale();a.setClip('run');a.draw(.15);return document.querySelector('#vue').toDataURL();});
      png('duo.png',duo);
      // Atlas à alpha : même modèle, même éclairage et mêmes appuis que le lecteur.
      const spriteStyle=await p.addStyleTag({content:'#scene{width:96px!important;height:96px!important}'});
      const atlas=await p.evaluate(()=>{
        const a=controleCarmine,cv=document.querySelector('#vue'),sheet=document.createElement('canvas');
        sheet.width=sheet.height=768;const c=sheet.getContext('2d');
        a.setMode('nouveau');a.gameScale();a.setClip('run');a.transparent(true);
        for(let dir=0;dir<8;dir++)for(let f=0;f<8;f++){
          a.state.yaw=dir*45;a.draw(f*.6/8);c.drawImage(cv,96*f,96*dir,96,96);
        }
        a.transparent(false);return sheet.toDataURL();
      });
      png('course.png',atlas);
      for(const style of [spriteStyle,plateStyle])await style.evaluate(el=>el.remove());
    }
    await p.setViewportSize({width:390,height:844});await p.locator('#prise').selectOption('bow');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'Débordement horizontal');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({result,checks},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

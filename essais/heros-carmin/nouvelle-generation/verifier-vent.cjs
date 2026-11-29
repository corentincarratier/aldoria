// Avec un deuxième argument, encoder le film de l’atelier à 24 images/s avec ffmpeg.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { chromium, webkit } = require('playwright');
const url = new URL(process.argv[2] || 'http://localhost:8517/essais/heros-carmin/nouvelle-generation/');
url.search = '?verification=1&mode=anime&vue=drape&prise=idle';

async function enregistrer(page, fichier) {
  const encodeur = spawn(process.env.FFMPEG_BIN || 'ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe',
    '-framerate', '24', '-c:v', 'png', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'medium',
    '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', fichier], {stdio:['pipe','ignore','inherit']});
  const fin = once(encodeur, 'close');
  try {
    await page.addStyleTag({content:'#scene{width:704px!important;height:480px!important}'});
    for(let i=0;i<288;i++){
      const png = await page.evaluate(i => {
        const a = controleCarmine;
        const t = i / 24;
        const vueJeu = t < 4;
        const repos = t >= 4 && t < 7;
        const id = vueJeu ? 'cape' : repos ? 'idle' : 'cape';
        // Le dernier plan prend le héros en course, puis traverse le pivot et le freinage de sa prise.
        const instant = vueJeu ? t + .65 : repos ? (t-4)%2.65 : 2.7+t-7;
        if(i===0){ a.setWind('variable'); a.setMode('anime'); }
        if(i===0 || i===96 || i===168){
          if(vueJeu) a.gameScale(); else a.setView('drape');
          a.setClip(id);
        }
        a.draw(instant,t);
        const vue = document.getElementById('vue');
        const sortie = document.createElement('canvas');
        sortie.width=704; sortie.height=480;
        const c=sortie.getContext('2d');
        c.drawImage(vue,0,0,704,480);
        if(vueJeu){
          // Les deux vues sont tirées de la même image verticale à taille native.
          c.fillStyle='#637c94';c.fillRect(0,0,704,480);
          c.fillStyle='#ffffff40';c.fillRect(296,95,1,292);
          c.imageSmoothingEnabled=false;
          c.drawImage(vue,302,187,102,106,109,187,102,106);
          c.drawImage(vue,302,187,102,106,345,90,306,318);
          c.font='16px system-ui';c.fillStyle='#fff';c.textAlign='center';
          c.fillText('Taille du jeu',160,392);c.fillText('Agrandie ×3',498,417);c.textAlign='left';
        }
        c.fillStyle='#233444dc';c.fillRect(16,16,vueJeu?294:repos?214:304,37);
        c.fillStyle='#fff';c.font='17px system-ui';
        c.fillText(vueJeu?'Vue de jeu · 90° · vitesse normale':repos?'Brise au repos · de dos':'Virage et freinage · caméra fixe',27,40);
        return sortie.toDataURL('image/png').split(',')[1];
      },i);
      if(!encodeur.stdin.write(Buffer.from(png, 'base64'))) await once(encodeur.stdin, 'drain');
    }
  } finally { encodeur.stdin.end(); }
  const [code] = await fin;
  assert.equal(code,0);
}

(async()=>{
  const browser = process.env.ALDORIA_WEBKIT==='1' ? await webkit.launch() :
    await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try{
    const page = await browser.newPage({viewport:{width:1280,height:820},deviceScaleFactor:1,reducedMotion:'reduce'});
    await page.goto(url.href);
    await page.locator('body[data-ready="true"]').waitFor({timeout:90000});
    const mesures = await page.evaluate(async()=>{
      const a=controleCarmine, h=a.models.get('anime'), T=await import('../../../assets/carmine-3d/web/moteur.js');
      function relever(vent,t){
        a.setWind(vent);a.draw(.45,t);
        const points=[];
        for(const {mesh} of h.pans){
          for(let k=0; k<mesh.geometry.attributes.position.count; k+=3){
            const p=mesh.getVertexPosition(k,new T.Vector3()).applyMatrix4(mesh.matrixWorld);
            points.push(p);
          }
        }
        return points;
      }
      const distance=(g,d)=>Math.max(...g.map((p,k)=>p.distanceTo(d[k])));
      const est=relever('est',1.0),ouest=relever('ouest',1.0);
      const brise0=relever('variable',.1),brise1=relever('variable',1.3);
      const sens=distance(est,ouest),souffle=distance(brise0,brise1),retour=distance(est,relever('est',1.0));
      a.setClip('roll'); a.draw(.3,1.0);
      const enRoulade=h.pans.every(({mesh,indices})=>indices.every(k=>mesh.morphTargetInfluences[k]===0));
      return {primitives:h.pans.length,inversionMetres:sens,briseSurPoseFixeMetres:souffle,retourMetres:retour,enRoulade};
    });
    assert(mesures.primitives>=2 && mesures.inversionMetres>.06 && mesures.briseSurPoseFixeMetres>.025,JSON.stringify(mesures));
    assert(mesures.retourMetres<1e-6 && mesures.enRoulade);
    await page.locator('#vent').selectOption('ouest');
    assert.equal(await page.evaluate(()=>controleCarmine.state.vent),'ouest');
    await page.locator('[data-mode=nouveau]').click();
    assert(await page.locator('#reglage-vent').isHidden());
    await page.locator('[data-mode=anime]').click();
    if(process.argv[3])await enregistrer(page,process.argv[3]);
    console.log(JSON.stringify(mesures,null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

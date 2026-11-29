// Exécuter avec Playwright et, au besoin, CHROME=/chemin/vers/Chrome.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const {join} = require('node:path');

const root = new URL(process.argv[2] || 'http://127.0.0.1:8785/');
const url = new URL('essais/brune-carmine/?controle-camera',root);
const type = process.env.WEBKIT ? webkit : chromium;
const out = process.env.ALDORIA_CAPTURES;
const title = 'Version test nº 5 — Cour de Brune : caméra 3D rotative';
const tau = 2*Math.PI;
const close = (a,b,tolerance=.035) => assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b} (±${tolerance})`);

async function test(){
  const browser = await type.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/ERROR|WebGL|SCRIPT/.test(m.text()))errors.push(m.text())});
    await page.addInitScript(()=>{
      const key='aldoria-godot/essais/godot-v1/user://aldoria_officielle.json/aldoria-v2';
      if(localStorage.getItem(key)===null)localStorage.setItem(key,'temoin');
    });
    await page.goto(url.href);
    await page.waitForFunction(()=>window.bruneCameraGodot?.animation,
      null,{timeout:90000}).catch(async error=>{
        console.error(await page.locator('#etat').textContent(),errors);
        throw error;
      });
    const frame=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    const cv=frame.locator('#cv');
    const snap=name=>out&&page.screenshot({path:join(out,name+'.png')});
    const inspect=()=>frame.evaluate(()=>{
      const {G,S}=__aldoria;
      return {...bruneCamera.inspecter(),x:G.p.x,y:G.p.y,t:G.t,swings:G.p.swing||0,
        slots:G.slots,weapon:S.weapon,test:S.test,aim:G.skillAim?.id||null,
        dummies:G.E.filter(e=>e.dummy).length};
    });
    async function angle(value){
      await frame.getByRole('button',{name:'Pause',exact:true}).click();
      await frame.getByText('Caméra orthographique',{exact:true}).click();
      await frame.getByRole('radio',{name:value+'°',exact:true}).check();
      await page.waitForFunction(v=>window.bruneCameraGodot.angle===v,value);
      await frame.getByRole('button',{name:'Reprendre',exact:true}).click();
      await cv.focus();
    }
    async function reset(){
      await frame.getByRole('button',{name:'Pause',exact:true}).click();
      await frame.getByText('Caméra orthographique',{exact:true}).click();
      await frame.getByRole('button',{name:'Réinitialiser la caméra',exact:true}).click();
      await frame.getByRole('button',{name:'Reprendre',exact:true}).click();
      await cv.focus();
    }
    async function projection(){
      await frame.evaluate(()=>{
        const g=__aldoria.G;
        const p=bruneCamera.ecran(g.p.x,g.p.y);
        const back=bruneCamera.sol(p.x,p.y);
        if(Math.hypot(back.x-g.p.x,back.y-g.p.y)>1e-6)throw Error('Intersections sol/écran incohérentes');
        const gd=parent.bruneCameraGodot.projection;
        if(Math.hypot(p.x/g.vw-gd[0],p.y/g.vh-gd[1])>.02)throw Error('Projection Godot et visée divergentes');
      });
    }
    const initial=await inspect();
    assert.deepEqual([initial.angle,initial.lacet,initial.slots,initial.weapon,initial.test,initial.dummies],
      [70,0,['TE8','FE2','AI8',null],'C',true,3]);
    await projection();
    const menuBloque=await cv.evaluate(el=>!el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})));
    assert.equal(menuBloque,true);
    await frame.waitForFunction(()=>__aldoria.G.t>3.2);
    await snap('cour-70');

    // Un hertz élevé n’empêche pas le squelette de reculer au raccord d’une prise.
    async function verifierRaccordAnimation(animation, tours){
      const resultat=await page.evaluate(async ({animation,tours})=>{
        const deadline=performance.now()+5000;
        let phase=null, raccords=0, ecart=0;
        while(raccords<tours && performance.now()<deadline){
          await new Promise(requestAnimationFrame);
          const pose=window.bruneCameraGodot;
          if(pose?.animation!==animation)continue;
          if(phase!==null && pose.phase<phase)raccords++;
          phase=pose.phase;
          ecart=Math.max(ecart,pose.ecartRacine);
        }
        return {raccords,ecart};
      },{animation,tours});
      assert.equal(resultat.raccords,tours,animation);
      assert.ok(resultat.ecart<.001,`${animation} : l’os Root s’est décalé de ${resultat.ecart} m`);
    }
    await cv.focus();
    await page.keyboard.down('d');
    await verifierRaccordAnimation('run',2);
    await page.keyboard.up('d');
    await page.keyboard.down('Shift');
    await page.keyboard.down('q');
    await verifierRaccordAnimation('walk',1);
    await page.keyboard.up('q');
    await page.keyboard.up('Shift');
    await frame.evaluate(({x,y})=>Object.assign(__aldoria.G.p,{x,y}),initial);
    console.log('Raccords de marche et de course sans translation du squelette au rendu.');

    // Comparateur et sensibilité dans le vrai menu Pause.
    for(const value of [90,80,70,60]){
      await angle(value);await projection();
    }
    await reset();
    await frame.getByRole('button',{name:'Pause',exact:true}).click();
    await frame.getByText('Caméra orthographique',{exact:true}).click();
    await frame.getByRole('slider',{name:'Sensibilité de rotation'}).focus();
    await page.keyboard.press('End');
    await frame.getByRole('button',{name:'Reprendre',exact:true}).click();
    const sens=(await inspect()).sensibilite;
    assert.equal(sens,2.5);
    await page.mouse.move(330,390);
    await page.mouse.down({button:'right'});
    assert.equal((await inspect()).drag,true);
    assert.equal((await inspect()).lacet,0);
    const shift=470;
    let prev=0,total=0;
    for(let i=1;i<=10;i++){
      await page.mouse.move(330+shift*i/10,390);
      const current=(await inspect()).lacet;
      total+=((current-prev+tau+Math.PI)%tau)-Math.PI;
      prev=current;
    }
    assert.ok(total>tau);
    close(total,shift*.006*sens);
    await page.mouse.up({button:'right'});
    await page.mouse.move(480,430);
    const after=await inspect();
    assert.equal(after.lacet,prev);
    assert.equal(after.drag,false);
    assert.equal(after.swings,0);
    assert.equal(after.aim,null);
    await projection();
    await reset();
    console.log("Inclinaisons, sensibilité et tour complet vérifiés.");

    // Simultanéité, ZQSD relatif à la vue et normalisation de la diagonale.
    await page.mouse.move(440,410);
    await page.mouse.down({button:'right'});
    await page.keyboard.down('z');
    await page.mouse.move(700,410,{steps:12});
    await page.waitForFunction(()=>window.bruneCameraGodot.animation==='run');
    await frame.waitForFunction(y=>Math.abs(__aldoria.G.p.y-y)>22,initial.y);
    await page.keyboard.up('z');
    await page.mouse.up({button:'right'});
    assert.ok((await inspect()).lacet>1.45);
    await frame.evaluate(()=>Object.assign(__aldoria.G.p,{x:840,y:560}));
    async function marche(keys){
      const a=await inspect();
      for(const k of keys)await page.keyboard.down(k);
      await frame.waitForFunction(t=>__aldoria.G.t>t+.27,a.t);
      for(const k of keys)await page.keyboard.up(k);
      const b=await inspect();
      const [dx,dy]=[b.x-a.x,b.y-a.y],c=Math.cos(b.lacet),s=Math.sin(b.lacet);
      return {x:dx*c-dy*s,y:dx*s+dy*c,speed:Math.hypot(dx,dy)/(b.t-a.t)};
    }
    const haut=await marche(['z']);
    assert.ok(haut.y < -40 && Math.abs(haut.x)<2);
    const gauche=await marche(['q']);
    assert.ok(gauche.x < -40 && Math.abs(gauche.y)<2);
    const diagonale=await marche(['s','d']);
    assert.ok(diagonale.x>20&&diagonale.y>20,JSON.stringify(diagonale));
    close(diagonale.speed,haut.speed,haut.speed*.2);
    await page.keyboard.down('Shift');
    await page.keyboard.down('d');
    await page.waitForFunction(()=>window.bruneCameraGodot.animation==='walk');
    await page.keyboard.up('Shift');
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>window.bruneCameraGodot.animation==='roll');
    await page.keyboard.up('d');
    await frame.waitForFunction(()=>!__aldoria.G.p.roll);
    await projection();
    console.log("Déplacement relatif à la caméra et vitesse diagonale vérifiés.");

    // Visée sur trois azimuts, clic droit durant le maintien et gel de la trajectoire.
    await reset();
    await frame.evaluate(()=>Object.assign(__aldoria.G.p,{x:840,y:560}));
    const vise=async (x,y)=>{
      const p=await frame.evaluate(([x,y])=>bruneCamera.ecran(x,y),[x,y]);
      await page.mouse.move(p.x,p.y);
    };
    await vise(915,568);
    await page.mouse.down({button:'left'});
    await frame.waitForFunction(()=>__aldoria.G.E[0].dummyHits>0);
    await page.mouse.up({button:'left'});
    assert.ok((await inspect()).swings>0);
    await page.keyboard.down('1');
    await frame.waitForFunction(()=>__aldoria.G.skillAim?.id==='TE8');
    await page.mouse.down({button:'right'});
    await page.mouse.move(650,365,{steps:8});
    assert.equal((await inspect()).aim,'TE8');
    await page.keyboard.up('1');
    await frame.waitForFunction(()=>__aldoria.G.F.some(f=>f.type==='seisme'));
    await page.mouse.move(731,365,{steps:10});
    await snap('seisme');
    await page.mouse.up({button:'right'});

    await frame.evaluate(()=>Object.assign(__aldoria.G.p,{x:660,y:680}));
    await frame.waitForFunction(()=>{
      const {centre}=bruneCamera.inspecter();
      return Math.hypot(centre.x-660,centre.y-680)<1;
    });
    await page.keyboard.down('2');
    await frame.waitForFunction(()=>__aldoria.G.skillAim?.id==='FE2');
    await page.mouse.down({button:'right'});
    await page.mouse.move(600,405,{steps:5});
    await page.mouse.up({button:'right'});
    assert.equal((await inspect()).aim,'FE2');
    await vise(1160,755);
    await page.keyboard.up('2');
    const projectile=await frame.waitForFunction(()=>{
      const b=__aldoria.G.P.find(p=>p.spell==='FE2');
      return b&&[b.vx,b.vy];
    }).then(h=>h.jsonValue());
    close(Math.atan2(projectile[1],projectile[0]),Math.atan2(75,500),.04);
    await page.mouse.down({button:'right'});
    await page.mouse.move(490,390);
    const encore=await frame.evaluate(()=>__aldoria.G.P.find(p=>p.spell==='FE2'));
    assert.ok(encore);
    close(encore.vx,projectile[0]);close(encore.vy,projectile[1]);
    await snap('boule-de-feu');
    await page.mouse.up({button:'right'});
    await frame.waitForFunction(()=>__aldoria.G.E.find(e=>e.idx===503).dummyHits>0);

    const slot=frame.getByRole('button',{name:'3 Tornade'});
    await slot.hover();
    await page.mouse.down({button:'left'});
    await frame.waitForFunction(()=>__aldoria.G.skillAim?.id==='AI8');
    await vise(1160,755);
    const avantTornade=await inspect();
    await page.mouse.down({button:'right'});
    await page.mouse.move(780,440,{steps:5});
    const pendantTornade=await inspect();
    assert.equal(pendantTornade.aim,'AI8');
    assert.notEqual(pendantTornade.lacet,avantTornade.lacet);
    await page.mouse.up({button:'right'});
    await vise(1160,755);
    await page.mouse.up({button:'left'});
    await frame.waitForFunction(()=>__aldoria.G.Z.some(z=>z.tornado));
    const origine=await frame.evaluate(()=>__aldoria.G.Z.find(z=>z.tornado));
    await page.mouse.down({button:'right'});
    await page.mouse.move(660,410,{steps:16});
    await page.mouse.up({button:'right'});
    const avance=await frame.evaluate(()=>__aldoria.G.Z.find(z=>z.tornado));
    assert.ok(avance.x>origine.x && avance.vx===origine.vx && avance.vy===origine.vy);
    await snap('tornade');

    await reset();
    await angle(60);
    await frame.evaluate(()=>Object.assign(__aldoria.G.p,{x:490,y:172}));
    await page.waitForFunction(()=>parent.bruneCameraGodot.opacites[5]<.5);
    await snap('occultation-60');
    await page.keyboard.down('s');
    await frame.waitForFunction(()=>__aldoria.G.p.y>=174.5);
    await page.keyboard.up('s');
    const limite=(await inspect()).y;
    close(limite,175,1);
    await page.mouse.move(580,430);
    await page.mouse.down({button:'right'});
    await page.mouse.move(840,430,{steps:15});
    await page.mouse.up({button:'right'});
    close((await inspect()).y,limite,1);
    await reset();
    await frame.evaluate(()=>Object.assign(__aldoria.G.p,{x:840,y:560}));
    await page.waitForFunction(()=>window.bruneCameraGodot.opacites[5]>.95);
    await projection();
    console.log('Rotation complète, angles, ZQSD, épée, trois sorts, collisions et occultation vérifiés.');

    // Mesurer les images du jeu, indépendamment du rafraîchissement du navigateur.
    const mesure=()=>frame.evaluate(async()=>{
      const a=bruneCamera.inspecter().images,t=performance.now();
      await new Promise(resolve=>setTimeout(resolve,2000));
      return +(1000*(bruneCamera.inspecter().images-a)/(performance.now()-t)).toFixed(1);
    });
    await reset();
    await frame.evaluate(()=>Object.assign(__aldoria.G.p,{x:840,y:560}));
    const repos=await mesure();
    await page.mouse.move(500,432);
    await page.mouse.down({button:'right'});
    const [rotation]=await Promise.all([mesure(),page.mouse.move(1010,432,{steps:100})]);
    await page.mouse.up({button:'right'});
    await reset();
    await page.keyboard.down('z');
    const deplacement=await mesure();
    await page.keyboard.up('z');
    await frame.evaluate(()=>{
      const g=__aldoria.G;
      Object.assign(g.p,{x:840,y:560});
      g.cds=[0,0,0,0];
    });
    await vise(1160,755);
    await page.keyboard.press('3');
    await page.keyboard.press('1');
    const combat=await mesure();
    console.log('FPS',JSON.stringify({repos,rotation,deplacement,combat}));
    const avantSauvegarde=await inspect();
    await frame.getByRole('button',{name:'Pause',exact:true}).click();
    await page.reload();
    await page.waitForFunction(()=>window.bruneCameraGodot?.animation,null,{timeout:90000});
    const reprise=await page.evaluate(()=>document.getElementById('aldoria-interface')
      .contentWindow.__aldoria.G.p);
    close(reprise.x,avantSauvegarde.x,1);
    close(reprise.y,avantSauvegarde.y,1);
    const saved=await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.includes('brune-carmine')));
    assert.ok(saved.some(key=>key.endsWith('/user://aldoria_brune_camera_3d.json/aldoria-test')));
    assert.equal(await page.evaluate(()=>localStorage.getItem('aldoria-godot/essais/godot-v1/user://aldoria_officielle.json/aldoria-v2')),'temoin');
    await page.goto(new URL('essais/',root).href);
    assert.equal(await page.getByRole('link',{name:title,exact:true}).getAttribute('href'),'brune-carmine/');
    await page.goto(new URL('ateliers/?atelier=graphique&etude=brune-bibliotheque',root).href);
    const etude=page.frameLocator('iframe[title="'+title+'"]').frameLocator('#aldoria-interface');
    await etude.getByRole('button',{name:'Pause',exact:true}).click({timeout:90000});
    await etude.getByRole('button',{name:'Sauvegarder et quitter',exact:true}).click();
    await page.waitForURL('**/ateliers/?atelier=graphique');
    assert.deepEqual(errors,[]);
    console.log('Sauvegarde indépendante, redémarrage et publication dans les deux catalogues vérifiés.');
  } finally {await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});

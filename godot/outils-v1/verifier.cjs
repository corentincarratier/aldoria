const {chromium} = require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url=process.env.ALDORIA_URL || 'http://127.0.0.1:8090/essais/godot-v1/';
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:700}});
    const errors=[];
    page.on('pageerror', e=>{errors.push(e.message);console.error(e.message)});
    page.on('console', m=>{if(m.type()==='error')console.error('Chrome',m.text());if(/SCRIPT ERROR|Parse Error|Invalid call|Invalid get index|ERROR:/.test(m.text())){console.error(m.text());errors.push(m.text())}});
    page.on('requestfailed', req=>console.error('Requête interrompue',req.url(),req.failure()));
    page.on('response', res=>{if(res.status()>=400)console.error(res.status(),res.url())});
    await page.goto(new URL('../../',url).href);
    const adresseOfficielle=new URL('../../godot-v1/',url).href;
    await page.waitForURL(adresseOfficielle);
    await page.goto(url+'?partie=officielle');
    await page.waitForURL(adresseOfficielle);
    const moteur=page.frameLocator('#jeu');
    const official=moteur.frameLocator('#aldoria-interface');
    await official.locator('#hNew').waitFor({timeout:90000}).catch(async error=>{
      console.error('État du lancement',await page.locator('body').innerText(),page.frames().map(f=>f.url()));
      throw error;
    });
    await page.waitForFunction(()=>typeof document.querySelector('#jeu')?.contentDocument?.querySelector('#aldoria-interface')?.contentWindow?.aldoriaHost?.moderator==='boolean',{},{timeout:30000});
    assert.equal(await official.locator('#hNew').evaluate(el=>el.ownerDocument.defaultView.aldoriaHost.moderator),false);
    console.log('Menu joueur officiel ouvert depuis la racine');
    await page.goto(url);
    const getGame=async()=>{
      await page.waitForFunction(()=>document.getElementById('aldoria-interface')?.contentWindow?.__aldoria?.G?.t>0,{},{timeout:90000});
      const frame=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
      return frame;
    };
    let game=await getGame();
    assert.equal(await game.evaluate(()=>__aldoria.S.test), true);
    const impact=await game.evaluate(()=>{
      const a=window.__aldoria,g=a.G;
      const depart={x:g.p.x,y:g.p.y},zone=g.zid;
      a.enterZone('1,6',{x:795,y:600});
      g.dlg=null;g.paused=false;
      const cible=g.E.find(e=>!e.d.boss&&!e.d.parry);
      g.E=[cible];g.A=[];cible.stun=2;cible.shield=0;cible.guard=0;
      cible.x=g.p.x+45;cible.y=g.p.y;cible.hp=cible.hpMax=10000;
      cible.guard=1;cible.face=Math.PI;
      g.atkCd=0;g.mdown=true;
      window.aldoriaHost.advance(1/60);
      const parade=cible.hp===10000 && !(cible.exposedUntil>g.t) && g.p.swingT>0;
      cible.guard=0;
      g.atkCd=0;g.mdown=true;
      a.keys.add('ArrowRight');
      const pas=1/60;
      window.aldoriaHost.advance(pas);
      g.mdown=false;
      const touche=cible.hp<10000 && g.p.swingT>0;
      const avance=[];
      for(let i=0;i<5;i++){
        const temps=g.t,x=g.p.x;
        window.aldoriaHost.advance(pas);
        avance.push(g.t>temps && g.p.x>x);
      }
      a.keys.delete('ArrowRight');
      a.enterZone(zone,depart);
      return {parade,touche,avance};
    });
    assert.ok(impact.parade,'une parade frontale doit bloquer le coup sans exposer le monstre');
    assert.ok(impact.touche,'le coup à l’épée doit toucher la cible');
    assert.ok(impact.avance.every(Boolean),'la marche et le temps doivent avancer à chaque image après le contact');
    const terrainCombat=await game.evaluate(()=>{
      const a=window.__aldoria,g=a.G,p=g.p;
      const depart={x:p.x,y:p.y},zone=g.zid;
      a.enterZone('1,6',{x:795,y:600});g.dlg=null;g.paused=false;
      const t=a.terrain(g.l),sol=g.l._ter;
      g.l._ter={...t,rivers:[],bridges:[],marsh:[],rocks:[],standingWater:[]};
      const terrain=g.l._ter,point={x:795,y:600};
      const slot=g.slots[0],cd=g.cds[0],resultats=[];
      const refuse=id=>{
        p.x=point.x;p.y=point.y;g.slots[0]=id;g.cds[0]=0;
        a.cast(0,{x:p.x+120,y:p.y});
        return p.x===point.x&&p.y===point.y&&g.cds[0]===0;
      };
      terrain.rivers=[{w:80,pts:[{...point,a:0}]}];
      resultats.push(refuse('FO7'),refuse('V2'),refuse('SP'));
      terrain.bridges=[{...point,w:800,len:120,ang:0}];
      resultats.push(!refuse('FO7')&&p.x>point.x+300);
      terrain.bridges=[];point.x-=80;
      resultats.push(refuse('SP'));
      terrain.rivers=[];
      g.Z.push({softGround:true,...point,r:90,t:1,delay:0,dur:5});
      resultats.push(refuse('FO7'),refuse('SP'),refuse('V2'));
      g.Z.pop();terrain.marsh=[{x:800,y:600,r:2000}];
      for(let x=300;x<1400;x+=60){point.x=x;if(a.inMarsh(g.l,point))break}
      resultats.push(a.inMarsh(g.l,point)&&refuse('FO7')&&refuse('SP'));
      g.l._ter=sol;g.slots[0]=slot;g.cds[0]=cd;a.enterZone(zone,depart);
      return resultats;
    });
    assert.ok(terrainCombat.every(Boolean),'mobilité dans l’eau, sur le pont, en marais et dans les sables mouvants : '+terrainCombat);
    const art=await game.evaluate(async()=>{
      const b=window.aldoriaIllustrations;
      await b.ready;
      const absent=Object.keys(__aldoria.ET).filter(id=>!b.creatures[id]);
      const models=new Set(Object.keys(__aldoria.ET).map(id=>b.creatures[id]?.join('/')));
      return {absent,types:Object.keys(__aldoria.ET).length,modeles:models.size,planches:b.sheets.size};
    });
    assert.equal(art.planches,7);
    assert.deepEqual(art.absent,[],'dessin du bestiaire');
    console.log('Illustrations en jeu',art);
    // Comparer directement avec le jeu principal livré dans la même révision.
    const original=fs.readFileSync('aldoria.html','utf8');
    const files=['regles.js','rendu-combat.js'];
    const sources=files.map(file=>fs.readFileSync('godot/aldoria/v1/'+file,'utf8')).join('\n');
    const signals=await game.evaluate(()=>AldoriaVisual.profile.signals);
    const {Script}=require('node:vm');
    function declaration(source,name){
      const start=source.indexOf('function '+name+'(');
      assert.ok(start>=0,name+' introuvable');
      // Les déclarations imbriquées sont indentées. Compiler jusqu’à la fermeture de la fonction.
      let fragment='';
      for(const line of source.slice(start).split('\n')){
        fragment+=line+'\n';
        if(!line.trimEnd().endsWith('}'))continue;
        try{new Script(fragment);return fragment.trimEnd()}catch(error){
          if(!(error instanceof SyntaxError))throw error;
        }
      }
      throw Error(name+' incomplète');
    }
    for(const name of ['pickMove','startAct','runAct','goAct','meleeHit','hitE','drawSkillMotion','drawSkillAim','drawSkillTree']){
      const reference=declaration(original,name);
      const expected=name==='drawSkillMotion'?reference.replace('||a.col||','||skillColors[f.id]||'):reference;
      const actual=declaration(sources,name).replace(/signals\.(\w+)/g,(_,role)=>"'"+signals[role]+"'");
      assert.equal(actual,expected,name+' diffère dans le jeu de référence');
    }
    const refStart=original.indexOf('function heroStats(');
    const refStats=original.slice(refStart,original.indexOf('\n/*',refStart));
    const heroStatPairs=await game.evaluate(source=>{
      const {S,has,heroStats}=__aldoria;
      const reference=new Function('S','B','has',source+'\nreturn heroStats();');
      const tree=Object.fromEntries(N.map(n=>[n.id,n]));
      const owned=S.owned;
      try {
        return [[],['C1','C3'],['R1','R3'],['M1','FE1']].map(build=>{
          S.owned=new Set(['root',...build]);
          return [heroStats(),reference(S,tree,has)];
        });
      } finally {S.owned=owned}
    },refStats);
    for(const [actual,expected] of heroStatPairs)assert.deepEqual(actual,expected,'statistiques historiques du héros');
    const skillSource=fs.readFileSync('godot/aldoria/v1/competences.js','utf8');
    const skillStart=original.indexOf(skillSource.split(/\r?\n/)[0]);
    const skillEnd=original.indexOf('\n',original.indexOf('const N=RAW.map(',skillStart));
    assert.ok(skillStart>=0&&skillEnd>skillStart,'source des compétences de référence');
    const skillData=source=>new Script(source+'\nJSON.stringify({COL,CLS,TYP,N,RETIRED:[...RETIRED],SKILL_CHOICES,EXCL})')
      .runInNewContext({window:{aldoriaSettings:{alchemy:false}}});
    assert.equal(skillData(skillSource),skillData(original.slice(skillStart,skillEnd)),'compétences de référence');
    await game.locator('#cv').click({position:{x:400,y:360}});
    const startX=await game.evaluate(()=>__aldoria.G.p.x);
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(350);await page.keyboard.up('ArrowRight');
    assert.ok((await game.evaluate(()=>__aldoria.G.p.x))>startX+2,'marche');
    await page.keyboard.press('m');await game.waitForFunction(()=>__aldoria.G.mapOpen);
    await page.keyboard.press('m');await page.keyboard.press('e');
    await game.waitForFunction(()=>__aldoria.G.journal==='Profil');
    await game.getByRole('button',{name:'Arbre',exact:true}).click();
    await game.locator('#sv [data-id="VI1"]').waitFor();
    assert.equal(await game.locator('#sv [data-id="SA1"]').count(),0,'branche de sang sans indice');
    assert.equal(await game.locator('#sv [data-id="M2"]').count(),0,'attaque magique acquise avec Magicien');
    await page.keyboard.press('Escape');
    await page.screenshot({path:process.env.RUNNER_TEMP+'/aldoria-monde.png'});
    await require('./vues-brune.cjs')(game);
    const catalogue=await game.evaluate(()=>Object.keys(__aldoria.ZD));
    assert.equal(catalogue.length,38);
    for(const id of catalogue){
      await game.evaluate(id=>{const a=__aldoria;a.G.dlg=null;a.G.paused=false;a.enterZone(id,{x:800,y:600});},id);
      await game.waitForFunction(id=>__aldoria.G.zid===id&&__aldoria.G.zoneT>0,id);
    }
    const ids=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
    const resultats=await game.evaluate(ids=>{
      const a=__aldoria;
      a.enterZone('1,6',{x:795,y:600});a.G.god=true;a.G.paused=false;a.G.dlg=null;
      const done=[],adversaire=a.G.E.find(e=>!e.d.boss&&!e.d.parry);
      if(!adversaire)throw Error('Aucune cible de contrôle');
      for(const id of ids){
        const g=a.G;g.p.stun=0;g.p.root=0;g.p.inMarsh=false;g.p.inForest=false;g.p.chan=null;
        g.slots[0]=id;g.cds[0]=0;g.p.x=795;g.p.y=600;
        g.E=[adversaire];g.A=[];const target=adversaire;
        if(target){target.x=820;target.y=600;target.hp=target.hpMax;target.guard=0;target.shield=0;target.stun=0;target.freeze=0;target.dot=[];target.act=null;}
        // Le sol meuble du sort précédent immobiliserait volontairement une ruée.
        // Chaque essai commence sur le même terrain, sans les zones posées auparavant.
        g.F=[];g.Z=[];g.P=[];g.TG=[];g.tmp=[];g.p.buffs={};g.p.roll=null;
        g.global={freeze:0,slow:0,slowT:0};g.castEffects=[];
        a.cast(0,{x:820,y:600});
        if(id==='GL6'){
          const prison=g.Z.find(z=>z.prison);
          if(!prison || !target || prison.caught.size || prison.done)throw Error('Le front de glace doit partir du bord');
          for(let t=0;t<24;t++)a.update(.035);
          if(!(target.freeze>0))throw Error('Le gel ne se déclenche pas en dehors de la cour');
        }
        if(!(g.cds[0]>0&&(id==='GL6'||g.F.some(f=>f.type==='skillMotion'&&f.id===id))))throw Error('Compétence sans déclenchement : '+id);
        done.push(id);
      }
      const g=a.G,target=adversaire;
      g.E=[target];
      g.p.x=795;g.p.y=600;g.p.stun=0;g.p.chan=null;g.p.buffs={};
      g.global={freeze:0,slow:0,slowT:0};g.castEffects=[];g.P=[];g.F=[];
      Object.assign(target,{x:820,y:600,hp:1200,hpMax:1200,shield:0,guard:0,act:null,stun:0,freeze:0,recoil:null});
      const cast=(id)=>{g.slots[0]=id;g.cds[0]=0;a.cast(0,{x:target.x,y:target.y})};
      cast('EW1');
      const wave=!!target.recoil?.launch;
      target.recoil=null;
      cast('EW2');
      const laser=g.castEffects.some(e=>e.count===8);
      g.castEffects=[];
      cast('FO10');
      const storm=g.castEffects.some(e=>e.count===6);
      g.P.push({x:840,y:675,vx:300,vy:0,r:4,life:2,dmg:0,from:'p',col:'#fff',hit:new Set()});
      const projectile=g.P.at(-1);
      cast('TM4');
      a.update(.02);
      const freeze=projectile.x===840&&projectile.life===2;
      g.global={freeze:0,slow:0,slowT:0};g.P=[];g.castEffects=[];
      g.slots=[null,null,null,null];g.cds=[0,0,0,0];
      return {done,refonte:{wave,laser,storm,freeze}};
    },ids);
    assert.deepEqual(resultats.done,ids);
    assert.deepEqual(resultats.refonte,{wave:true,laser:true,storm:true,freeze:true});
    console.log('ARBRE_REFONTE_JOUABLE');
    // Former le dernier état de rencontre, puis faire résoudre le coup fatal par le combat V1.
    const final=await game.evaluate(()=>{
      const a=__aldoria;const z=Object.values(a.ZD).find(z=>z.final);
      a.enterZone(z.id,{x:800,y:730});a.G.dlg=null;a.G.paused=false;a.G.god=true;
      for(const foe of a.G.E){foe.hp=1;foe.dot=[{t:1,dps:5000,el:'feu'}];}
      a.update(0.04);
      return {zone:z.id,done:a.S.done};
    });
    await game.waitForFunction(()=>__aldoria.S.done,{}, {timeout:10000});
    console.log('Régions parcourues', catalogue.length, 'capacités exercées',resultats.done.length,'fin',final);
    await game.evaluate(()=>{const a=__aldoria;a.G.dlg=null;a.G.paused=false;a.G.over=false;a.enterZone('g11',{x:740,y:500});});
    await game.waitForFunction(()=>__aldoria.S.zone==='g11'&&JSON.parse(window.aldoriaHost.storage.getItem('aldoria-test')).zone==='g11');
    await page.reload();game=await getGame();
    assert.equal(await game.evaluate(()=>__aldoria.S.zone),'g11','reprise de la copie');
    assert.equal(await page.evaluate(()=>localStorage.getItem('aldoria-v2')),null,'sauvegarde principale');
    assert.equal(await page.evaluate(()=>localStorage.getItem('aldoria-test')),null,'sauvegarde modérateur HTML');
    await game.locator('#pauseBtn').click();
    await game.locator('[data-m=home]').click();
    await game.locator('#hNew').click();
    await game.locator('[data-m=new-difficile]').click();
    await game.waitForFunction(()=>document.querySelector('[data-m=tuto-skip]'));
    await game.locator('[data-m=tuto-skip]').click();
    assert.equal(await game.evaluate(()=>__aldoria.S.test),false);
    assert.equal(await game.evaluate(()=>__aldoria.S.mode),'difficile');
    assert.deepEqual(errors,[]);
    console.log('V1_JOUABLE');
    await page.close();

    const editorErrors=[];
    const editor=await browser.newPage({viewport:{width:1280,height:800}});
    editor.on('console',m=>{if(/ERROR|Godot Engine|editor|Aldoria/.test(m.text()))console.log('Editeur:',m.text().slice(0,240))});
    editor.on('pageerror',e=>editorErrors.push(e.message));
    editor.on('console',m=>{if(/SCRIPT ERROR|Failed to load script|Failed to load resource/.test(m.text()))editorErrors.push(m.text())});
    await editor.goto(url+'editeur/');
    await editor.waitForURL('**/godot.html',{timeout:60000});
    await editor.waitForFunction(()=>crossOriginIsolated&&document.querySelector('#tab-editor')?.style.display!=='none'&&document.querySelector('#tab-editor')?.offsetWidth>0,{},{timeout:150000});
    await editor.locator('#editor-canvas').click({position:{x:550,y:180}});
    // F5 n’est disponible qu’après l’import des ressources et l’initialisation de l’éditeur.
    let playing=false;
    for(let i=0;i<18&&!playing;i++){
      await editor.waitForTimeout(3500);await editor.keyboard.press('F5');
      playing=await editor.evaluate(()=>!!document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria?.G);
    }
    if(!playing){
      await editor.screenshot({path:process.env.RUNNER_TEMP+'/aldoria-editeur-erreur.png'});
      throw Error('L’éditeur préchargé n’a pas lancé Aldoria avec F5.');
    }
    const editorGame=await (await editor.locator('#aldoria-interface').elementHandle()).contentFrame();
    await editorGame.evaluate(()=>{const a=__aldoria;a.S.owned.add('R1');a.S.weapon='R';a.G.prof=a.heroProfile();a.G.dlg=null;a.G.paused=false;});
    await editorGame.waitForFunction(()=>{
      if(!window.aldoriaHost.archerReady)return false;
      const data=aldoriaHost.archer.getContext('2d').getImageData(0,0,96,96).data;
      return data.some((alpha,i)=>i%4===3 && alpha>200);
    },{},{timeout:40000});
    assert.deepEqual(editorErrors,[]);
    console.log('EDITEUR_F5_OK · archer Godot visible');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

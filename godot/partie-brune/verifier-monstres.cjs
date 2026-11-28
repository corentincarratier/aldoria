const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL(process.env.ALDORIA_BRUNE_URL||'http://127.0.0.1:8090/essais/godot-brune/');
url.searchParams.set('monstres','1');

(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:760}});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await page.goto(url.href);
    const ui=page.frameLocator('#aldoria-interface'),form=ui.locator('#balance-form');
    await form.waitFor({timeout:90000});
    assert.equal(await ui.locator('#mbox').evaluate(box=>box.scrollTop),0);
    const edit=cmd=>form.locator('[data-edit="'+cmd+'"]').click();
    const editor=form.locator('#monster-editor');
    await edit('add');
    await form.locator('[data-base]').selectOption('brute');
    await form.locator('[data-field=name]').fill('Troll du pont');
    await form.locator('[data-field=skin]').selectOption('loup');
    await edit('duplicate');
    await form.locator('[data-base]').selectOption('archere');
    await edit('save');
    await edit('delete');
    assert.equal(await form.locator('[data-actor] option').count(),2);
    await edit('load');
    assert.equal(await form.locator('[data-actor] option').count(),3);
    await editor.getByText('Transférer la configuration JSON').click();
    await edit('export');
    const saved=JSON.parse(await editor.locator('textarea').inputValue());
    assert.deepEqual(saved.monsters.map(p=>p.base),['loup','brute','archere']);
    assert.equal(saved.monsters[1].skin,'loup');
    await editor.locator('textarea').fill('{"version":0}');
    await edit('import');
    assert.match(await editor.locator('output').innerText(),/Format attendu/);
    saved.monsters[1].phaseAt=85;
    await editor.locator('textarea').fill(JSON.stringify(saved));
    await edit('import');
    await form.locator('[name=role]').selectOption('C');
    await form.locator('button[type=submit]').click();
    const game=await (await page.locator('#aldoria-interface').elementHandle()).contentFrame();
    await page.waitForFunction(()=>document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria?.G?.t>0,null,{timeout:15000});
    const result=await game.evaluate(()=>{
      const {G:g,S,update}=__aldoria;
      const [wolf,troll,archer]=g.E;
      const spawned=g.E.map(e=>[e.t,e.hpMax,e.profile.skin,e.team]);
      const initialArmor=troll.d.armor;
      troll.hp=troll.hpMax*.8;
      g.god=true;
      g.mdown=true;
      let maximum=0;
      for(let i=0;i<180;i++){
        update(1/60);
        maximum=Math.max(maximum,g.E.filter(e=>e.act&&['tell','go'].includes(e.act.ph)&&!['guard','hop'].includes(e.act.m)).length);
      }
      g.mdown=false;
      return {zone:g.zid,banner:g.banner.tag,moderator:S.test,spawned,initialArmor,maximum,phase:troll.phase,
        exposed:troll.exposedUntil>0,observed:wolf.observations?.some(v=>v.kind==='melee'),
        distinct:wolf.profile!==archer.profile};
    });
    assert.equal(result.zone,'cour-brune');
    assert.equal(result.banner,'Loup · Troll du pont · Archer');
    assert.equal(result.moderator,true);
    assert.deepEqual(result.spawned.map(e=>e[0]),['loup','brute','archere']);
    assert.equal(result.spawned[1][2],'loup');
    assert.equal(result.phase,2);
    assert.ok(result.exposed&&result.observed&&result.distinct&&result.maximum<=2);
    await page.keyboard.press('Escape');
    await ui.getByRole('button',{name:'Atelier des monstres'}).click();
    await editor.getByText('Observer les décisions en pause').click();
    assert.match(await editor.innerText(),/Troll du pont/);
    const beforeStep=await game.evaluate(()=>__aldoria.G.t);
    await form.locator('[data-step]').click();
    assert.ok(Math.abs(await game.evaluate(()=>__aldoria.G.t)-beforeStep-1/30)<1e-6);
    const terrains=await game.evaluate(()=>{
      const outcomes=[];
      for(const name of ['rock','forest','fire','bridge','river','marsh','sand','fog']){
        const form=document.querySelector('#balance-form');
        form.elements.arena.value=name;
        form.requestSubmit();
        const {G:g,update}=__aldoria;
        const start=g.t;
        for(let i=0;i<12;i++)update(1/30);
        outcomes.push([name,g.zid,g.duel?.actors.length,g.t>start,
          name==='fire'?g.fires.length>0:name==='fog'?g.totalFog>0:true]);
        document.querySelector('#pauseBtn').click();
        document.querySelector('[data-m=workshop]').click();
      }
      return outcomes;
    });
    assert.deepEqual(terrains.map(t=>t[1]),['cour-brune','1,6','1,6','1,5','1,6','0,6','4,6','cour-brune']);
    assert.ok(terrains.every(t=>t[2]===3&&t[3]&&t[4]),JSON.stringify(terrains));
    const formations=await game.evaluate(()=>{
      const rounds=[];
      const designs=JSON.parse(localStorage.getItem('aldoria/atelier-monstres/v1')).monsters;
      for(const [role,indices] of [['R',[0]],['C',[0]],['R',[0,0]],['C',[0,0,0]],['C',[2,2]],['R',[1,2]]]){
        let form=document.querySelector('#balance-form');
        const roster=indices.map((idx,i)=>({...designs[idx],id:'essai-'+i}));
        const json=form.querySelector('textarea');
        json.value=JSON.stringify({version:1,monsters:roster});
        form.querySelector('[data-edit=import]').click();
        form.elements.arena.value='court';
        form.elements.role.value=role;
        form.elements.role.dispatchEvent(new Event('change',{bubbles:true}));
        form.requestSubmit();
        const {G:g,update}=__aldoria;
        g.god=true;
        const members=g.E;
        for(const actor of members){actor.root=100;actor.hp=actor.hpMax=10000}
        const begin=performance.now();
        let maxAttacks=0;
        for(let frame=0;frame<240;frame++){
          g.mdown=role==='C'||frame%40<25;
          update(1/60);
          maxAttacks=Math.max(maxAttacks,g.E.filter(e=>['go','tell'].includes(e.act?.ph)&&!['guard','hop'].includes(e.act.m)).length);
        }
        const observations=members.flatMap(a=>(a.observations||[]).map(o=>o.kind));
        g.mdown=false;
        const elapsed=performance.now()-begin;
        const actor=members[0],before=actor.observations?.length||0;
        g.p.buffs.invis=3;
        for(let i=0;i<60;i++){g.mdown=true;update(1/60)}
        g.mdown=false;
        rounds.push({role,roles:members.map(e=>e.t),observed:observations.includes(role==='C'?'melee':'shot'),
          hiddenUnseen:before===(actor.observations?.length||0),maxAttacks,msPerStep:elapsed/240});
        document.querySelector('#pauseBtn').click();
        document.querySelector('[data-m=workshop]').click();
      }
      return rounds;
    });
    for(const trial of formations){
      assert.ok(trial.maxAttacks<=2&&trial.hiddenUnseen,JSON.stringify(trial));
      assert.ok(trial.observed,JSON.stringify(trial));
    }
    console.log('FORMATIONS_WEB',JSON.stringify(formations));
    const attacks=await game.evaluate(()=>{
      const original=JSON.parse(localStorage.getItem('aldoria/atelier-monstres/v1')).monsters[2];
      const result=[];
      for(const move of ['quickShot','aimedShot','shove']){
        const form=document.querySelector('#balance-form');
        const data={...original,moves:[move],modules:[],reaction:100,damage:10};
        data.rules={[move]:{weight:10,when:'always',cooldown:1,windup:1,power:1.5,reach:1,recovery:1}};
        form.querySelector('textarea').value=JSON.stringify({version:1,monsters:[data]});
        form.querySelector('[data-edit=import]').click();
        form.requestSubmit();
        const {G:g,update}=__aldoria,e=g.E[0];
        g.god=true;e.root=100;e.cd[move]=0;
        e.x=g.p.x+(move==='shove'?60:180);e.y=g.p.y;
        const observed=new Set();
        let power=null,shoved=false;
        for(let n=0;n<240;n++){
          update(1/60);
          if(e.act?.m===move)observed.add(e.act.ph);
          const arrow=g.P.find(p=>p.owner===e);
          if(arrow)power=arrow.dmg;
          if(g.p.recoil)shoved=true;
        }
        result.push({move,phases:[...observed],power,shoved});
        document.querySelector('#pauseBtn').click();
        document.querySelector('[data-m=workshop]').click();
      }
      return result;
    });
    for(const a of attacks)assert.ok(a.phases.includes('tell')&&a.phases.includes('rec'),JSON.stringify(a));
    assert.equal(attacks[0].power,8.25);
    assert.equal(attacks[1].power,22.5);
    assert.ok(attacks[2].shoved);
    const patrol=await game.evaluate(()=>{
      const form=document.querySelector('#balance-form');
      const profile=JSON.parse(localStorage.getItem('aldoria/atelier-monstres/v1')).monsters[0];
      profile.routine='patrol';
      form.querySelector('textarea').value=JSON.stringify({version:1,monsters:[profile]});
      form.querySelector('[data-edit=import]').click();
      form.elements.observeIdle.checked=true;
      form.requestSubmit();
      const g=__aldoria.G,e=g.E[0],x=e.x;
      g.totalFog=4;e.sleeping=false;
      for(let i=0;i<75;i++)__aldoria.update(1/30);
      return [e.idle,e.state,e.x>x+10];
    });
    assert.deepEqual(patrol,['patrol','idle',true]);
    const keys=await page.evaluate(()=>Object.keys(localStorage));
    assert.ok(keys.includes('aldoria/atelier-monstres/v1'));
    assert.ok(!keys.some(k=>/aldoria-test$|aldoria-v2$/.test(k)));
    assert.deepEqual(errors,[]);
    console.log('BRUNE_MONSTRES_CREATION_GROUPE_MEMOIRE_PHASE_SAUVEGARDE_OK',result);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

// Les deux profils passent par les mêmes commandes de lancement et la même horloge Godot.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function replay(browser,base,profile,id){
  const page=await browser.newPage({viewport:{width:960,height:640}});
  try{
    const url=new URL(base);url.searchParams.set('habillage',profile);
    await page.goto(url.href);
    await page.waitForFunction(()=>!!document.querySelector('#aldoria-interface')?.contentWindow?.__aldoria||
      !!document.querySelector('#jeu')?.contentDocument?.querySelector('#aldoria-interface')?.contentWindow?.__aldoria,undefined,{timeout:90000});
    const frame=page.frames().find(f=>f.name()==='aldoria-interface')||
      page.frames().find(f=>f.url()==='about:srcdoc');
    return await frame.evaluate(id=>{
      const a=window.__aldoria,host=window.aldoriaHost;
      let seed=1105,clock=1000;
      performance.now=()=>clock;
      Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
      a.newGame('facile');
      a.enterZone('1,6',{x:770,y:600});
      const g=a.G,p=g.p;
      g.afterTuto=null;g.dlg=null;g.paused=false;g.god=true;g.A=[];
      p.face=0;a.S.owned.add(id);a.S.slots[0]=g.slots[0]=id;
      const [near,far]=g.E;g.E=[near,far];
      for(const [i,e] of g.E.entries()){
        Object.assign(e,{x:p.x+72,y:p.y+i*390,hp:3000,hpMax:3000,shield:0,guard:0,root:10});
        e.d={...e.d,spd:0,parry:0};
      }
      // Relever les traits caractéristiques tracés sur le canevas du monde.
      const ctx=document.querySelector('#cv').getContext('2d'),stroke=ctx.stroke.bind(ctx);
      ctx.save();ctx.strokeStyle='#c9f6ffc9';const shellColor=ctx.strokeStyle;ctx.restore();
      const marks=new Set();
      ctx.stroke=function(...args){
        if(ctx.strokeStyle==='#d5f6ff'&&ctx.lineWidth===2)marks.add('AI8');
        if(ctx.strokeStyle==='#b08a5a'&&ctx.lineWidth===4)marks.add('TE8');
        if(ctx.strokeStyle===shellColor&&ctx.lineWidth===1.5)marks.add('GL6');
        return stroke(...args);
      };
      a.cast(0);
      const channel=p.chan?.dur||0, states=[],frames=[];
      for(let tick=0;tick<180;tick++){
        clock+=1000/30;host.tick(1/30);
        states.push([p.x,p.y,p.hp,p.chan?.t,g.cds[0],g.Z.map(z=>[z.x,z.y,z.r,z.t,z.dur,z.done]),
          g.E.map(e=>[e.x,e.y,e.hp,e.freeze,e.stun,e.slow.t,e.slow.v,e.act?.m])]);
        if([3,16,22,48].includes(tick))frames.push(document.querySelector('#cv').toDataURL());
      }
      window.dispatchEvent(new Event('pagehide'));
      const storage=host.storage;
      return {states,seed,channel,frames,marks:[...marks],near:near.hp,far:far.hp,
        save:storage.getItem('aldoria-test')||storage.getItem('aldoria-v2')};
    },id);
  }finally{await page.close()}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const id of ['AI8','TE8','GL6']){
      const base=process.env.ALDORIA_URL||'http://127.0.0.1:8090/';
      const classic=await replay(browser,base,'classique',id);
      const first=await replay(browser,base,'premier-atelier',id);
      assert.ok(first.frames.some((f,i)=>f!==classic.frames[i]),'Dessin distinct pour '+id);
      assert.ok(first.marks.includes(id)&&!classic.marks.includes(id),'Motif du premier atelier '+id);
      const status={AI8:5,TE8:4,GL6:3}[id];
      assert.ok(first.states.some(state=>state[6][0][status]>0),id+' statut appliqué');
      assert.ok(first.states.every(state=>!(state[6][1][status]>0)),id+' cible hors zone');
      for(const k of ['states','seed','channel','save'])assert.deepEqual(first[k],classic[k],id+' '+k);
      assert.ok(first.save&&first.near<3000&&first.far===3000,id+' impact et portée');
      assert.equal(first.channel,{AI8:0,TE8:.5,GL6:.4}[id]);
      console.log(id,'180 ticks identiques, canalisation',first.channel,'PV',first.near,first.far);
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

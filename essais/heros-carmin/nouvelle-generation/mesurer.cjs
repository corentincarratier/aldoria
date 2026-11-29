// Comparaison du même échantillon à 60 Hz. La clôture WebGL lit un pixel pour inclure la fin du dessin.
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const p=await b.newPage({viewport:{width:1200,height:800},deviceScaleFactor:1,reducedMotion:'reduce'});
    await p.goto(new URL('?verification=1',process.argv[2]||'http://localhost:8507/essais/heros-carmin/nouvelle-generation/').href);
    await p.locator('body[data-ready=true]').waitFor({timeout:90000});
    const stats=await p.evaluate(async()=>{
      const a=controleCarmine;
      const el=document.getElementById('scene');el.style.width='800px';el.style.height='480px';
      a.gameScale();a.setClip('run');a.state.playing=false;
      const gl=a.renderer.getContext(),pixel=new Uint8Array(4),debug=gl.getExtension('WEBGL_debug_renderer_info');
      const {makeVolumeRenderer}=await import('../../../assets/heros-carmin/volume.js');
      const canvas=document.createElement('canvas');canvas.width=800;canvas.height=480;
      const c=canvas.getContext('2d',{willReadFrequently:true}),native=makeVolumeRenderer(a.reference.pieces);
      let sprite=new Image();sprite.src='../../../assets/carmine-3d/course.png';await sprite.decode();
      const data={};
      const methods=['actuel','nouveau','studio2d','atlas'];
      const samples=Object.fromEntries(methods.map(m=>[m,[]]));
      for(let pass=0;pass<4;pass++){
        const order=pass%2?[...methods].reverse():methods;
        for(const mode of order){
          if(['actuel','nouveau'].includes(mode))a.setMode(mode);
          for(let i=0;i<48;i++){
            const t=(i%36)/60,start=performance.now();
            if(['actuel','nouveau'].includes(mode)){
              a.draw(t);gl.readPixels(400,240,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            }else{
              c.fillStyle='#637c94';c.fillRect(0,0,800,480);
              if(mode==='studio2d')native.render(c,{id:'run',time:t,refined:true,centered:true,foldedCollar:true,scale:1,x:400,y:240,weapon:'sword'});
              else c.drawImage(sprite,96*Math.floor(t/.6*8)%768,0,96,96,352,192,96,96);
              c.getImageData(400,240,1,1);
            }
            const dt=performance.now()-start;
            if(pass>0&&i>=6)samples[mode].push(dt);
          }
        }
      }
      for(const m of methods){const s=samples[m].sort((a,b)=>a-b);data[m]={n:s.length,median:s[Math.floor(s.length*.5)],p95:s[Math.floor(s.length*.95)]};}
      return {trianglesTemoin:a.reference.triangles(),canvas:'800 × 480',dpr:devicePixelRatio,gpu:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),ua:navigator.userAgent,data};
    });console.log(JSON.stringify(stats,null,2));
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

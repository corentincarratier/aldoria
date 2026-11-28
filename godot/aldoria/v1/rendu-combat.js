// Scène, carte et sorts. Les minuteries et les zones de contact proviennent du jeu.
const {signals}=AldoriaVisual.profile;
const GOLD=signals.guard;
const {skillColors,rainColors}=AldoriaVisual.profile;
const combatPalette={feu:'#ffa272',eau:'#80cfff',glace:'#bbecff',foudre:'#ffdf69',terre:'#dbb180',plante:'#95d988',air:'#b8ebc8',poison:'#9cda73'};
const {elements,effectColors,enemyColors,allyColors}=AldoriaVisual.profile;
function elCol(element){return elements[element]||elements.mel}
// Les événements transportent la clé visuelle. Les anciens effets acceptent encore une couleur CSS.
function effectColor(key){
  if(!key||key[0]==='#')return key;
  return skillColors[key]||elements[key]||effectColors[key]||mageProjectileColors[key]||enemyColors[key]||allyColors[key]||key;
}

// Premier atelier publié (b8bf70e, essais/sortileges.html). Coordonnées en unités du monde.
const firstWorkshopSpells=AldoriaVisual.profile.firstWorkshopSpells===true;
function atelierRing(c,x,y,r,age,color){
  if(age<0||age>=.4)return;
  const k=age/.4;
  c.save();c.globalAlpha=1-k;c.beginPath();c.arc(x,y,r*(.6+.4*k),0,7);
  c.strokeStyle=color;c.lineWidth=4;c.stroke();c.restore();
}
function atelierZone(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=color+'44';c.fill();
  c.lineWidth=2;c.strokeStyle=color+'88';c.stroke();
}
function atelierTornado(c,x,y,r,t){
  c.save();c.strokeStyle='#d5f6ff';c.lineWidth=2;
  for(let j=0;j<5;j++){
    const angle=t*7+j;c.beginPath();c.ellipse(x,y-j*6,12+j*9,4+j*3,-.12,angle,angle+4.8);c.stroke();
  }
  atelierZone(c,x,y,r,elCol('air'));c.restore();
}
function atelierPrison(c,z){
  if(z.t<0||z.t>=z.dur)return;
  c.save();
  if(z.t<IcePrison.travel)atelierZone(c,z.x,z.y,IcePrison.radius(z,z.t/IcePrison.travel),elCol('glace'));
  atelierRing(c,z.x,z.y,z.r,z.t,elCol('glace'));
  if(z.t<.42)drawSkillMotion(c,{id:'GL6',x:z.x,y:z.y},z.t/.42,z);
  c.restore();
}
function atelierIceShell(c,x,y,r,remaining){
  c.save();c.translate(x,y);c.lineCap='round';
  c.fillStyle='#a9eafa48';c.strokeStyle='#c9f6ffc9';c.lineWidth=1.5;
  c.beginPath();c.moveTo(-r*1.2,3);c.lineTo(-r*.8,-r);c.lineTo(-r*.2,-r*1.42);
  c.lineTo(r*.64,-r);c.lineTo(r*1.18,1);c.lineTo(r*.8,r);c.lineTo(-r*.62,r*1.1);
  c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(-r*.8,-r);c.lineTo(-r*.48,1);c.lineTo(-r*.62,r*1.1);c.stroke();
  if(remaining<.48){c.beginPath();c.moveTo(0,-r);c.lineTo(-4,-3);c.lineTo(3,1);c.lineTo(-2,r*.8);c.stroke()}
  c.restore();
}
function atelierSpellStatus(c,e,x,y){
  if(e.freeze>0){atelierIceShell(c,x,y,e.r,e.freeze);return}
  if(e.stun>0&&G.F.some(f=>f.type==='seisme'&&Math.hypot(x-f.x,y-f.y)<f.a+e.r)){
    c.save();c.fillStyle='#ffe89f';
    for(let i=0;i<2;i++){
      const angle=G.t*8+i*Math.PI,sx=x+Math.cos(angle)*e.r*.8,sy=y-e.r*1.45+Math.sin(angle)*3;
      c.beginPath();c.moveTo(sx,sy-4);c.lineTo(sx+2,sy-1);c.lineTo(sx+5,sy);c.lineTo(sx+1,sy+2);
      c.lineTo(sx,sy+5);c.lineTo(sx-2,sy+1);c.lineTo(sx-4,sy);c.closePath();c.fill();
    }
    c.restore();
  }else if(e.slow.t>0&&G.Z.some(z=>z.tornado&&Math.hypot(x-z.x,y-z.y)<z.r+e.r)){
    c.save();c.translate(x,y);c.rotate(e.face);c.lineCap='round';c.strokeStyle='#a1ceec99';
    for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(-e.r*.6,j*5);c.lineTo(-e.r*(1.4+.25*Math.sin(G.t*5+j)),j*5);c.stroke()}
    c.restore();
  }
}
function atelierCastLight(c,p,angle,age,element){
  if(age>=.22)return;
  const k=age/.22,fade=1-k,x=15+k*17;
  c.save();c.translate(p.x,p.y);c.rotate(angle);c.globalAlpha=fade;
  c.fillStyle=c.shadowColor=elCol(element);c.shadowBlur=12;
  c.beginPath();c.arc(x,-5,3+4*fade,0,7);c.fill();c.shadowBlur=0;c.strokeStyle='#ffffd9';
  for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(x,-5);c.lineTo(x+8+k*8,-5+i*5);c.stroke()}
  c.restore();
}
function showcase(id){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),a=abil(id);
  canvas.width=480;canvas.height=210;canvas.style.cssText='display:block;width:100%;margin:10px 0;background:radial-gradient(ellipse,#2b414c,#101c29);border-radius:8px';
  canvas.setAttribute('aria-label','Démonstration de '+B[id].name);
  const card=$('#det');card.querySelector('h3').after(canvas);
  const start=performance.now(),color=skillColors[id]||elCol(a.el);
  function draw(now){
    if(!canvas.isConnected||!canvas.getClientRects().length)return;
    const phase=((now-start)%2700)/1800,k=Math.min(1,Math.max(0,(phase-.15)/.8));
    const travel=['dash','behind','blink','charge'].includes(a.k);
    const hero={x:100+(travel?185*Math.min(1,k*2):a.k==='recoil'?-42*k:0),y:110};
    const target={x:a.k==='arc'||a.k==='spin'?180:285,y:110};
    c.clearRect(0,0,480,210);
    if(id==='GL6'){
      const age=(now-start)/1000%(a.chan+IcePrison.travel+a.freeze+.65)-a.chan;
      const distance=Math.min(99,IcePrison.radius({r:a.r},age/IcePrison.travel));
      const frozen=age>=IcePrison.travel&&age<IcePrison.travel+a.freeze;
      if(firstWorkshopSpells){
        c.save();c.translate(285,118);c.scale(.52,.52);
        atelierPrison(c,{x:0,y:0,r:a.r,t:age,dur:IcePrison.travel+a.freeze});c.restore();
      }else IceWake.preview(c,age,a,false);
      ART.humanoid(c,285+distance*.52,118,18,Math.PI,{col:frozen?'#bfefff':'#805950',main:'sword',head:'helm',edge:'#201d24'});
      ART.humanoid(c,hero.x,hero.y,18,0,heroLook(heroProfile(),{}));
      if(firstWorkshopSpells){
        if(frozen)atelierIceShell(c,285+distance*.52,118,18,IcePrison.travel+a.freeze-age);
      }else IceWake.preview(c,age,a,true);
      requestAnimationFrame(draw);return;
    }
    ART.humanoid(c,target.x,target.y,18,Math.PI,{paintBody:paintedCostume('garde'),col:'#805950',main:'sword',head:'helm',edge:'#201d24'});
    heroPortrait(c,hero.x,hero.y,18,0,heroLook(heroProfile(),{swing:Math.sin(k*Math.PI)}));
    if(phase>.15&&phase<1.14){
      const center=a.k==='zone'?target:hero;
      c.save();c.translate(center.x,center.y);
      const scale=Math.min(1,83/(a.r||78));c.scale(scale,scale);
      if(firstWorkshopSpells&&id==='TE8')atelierRing(c,0,0,a.r,k*.42,elCol(a.el));
      if(firstWorkshopSpells&&id==='AI8')atelierTornado(c,85*k,0,a.r,k);
      drawSkillMotion(c,{id,x:travel?(100-hero.x)/scale:0,y:0,endX:0,endY:0,angle:0},k,{x:0,y:0});c.restore();
      if(a.k==='arc')combatSweep(c,{x:hero.x,y:hero.y,a:80,col:color,full:a.full,half:a.half},k);
      if(a.k==='chain'){stormBolt(c,{x:100,y:110,x2:285,y2:110,col:'#d4b4ff'},k);stormBolt(c,{x:285,y:110,x2:368,y2:66,col:'#d4b4ff'},k)}
      if(a.k==='proj'||a.k==='recoil'){
        const x=100+Math.min(1,k*1.45)*185;
        if(k<.69){if(a.arrow||a.k==='recoil'){c.strokeStyle='#ffdc93';c.lineWidth=3;c.beginPath();c.moveTo(x-23,110);c.lineTo(x,110);c.lineTo(x-6,106);c.stroke()}
          else spellFlight(c,{x,y:110,r:7,el:a.el,fire:a.el==='feu',col:color},0)}
        else{c.strokeStyle=color;c.beginPath();c.arc(285,110,2+(k-.69)*(a.boom?116:36),0,Math.PI*2);c.stroke()}
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
/* obstacles temporaires : cercle du duel, murs de glace, étoiles fichées */
function drawTmp(c){for(const o of G.tmp){const k=Math.min(1,o.t/Math.max(o.grow,0.01)),a=Math.min(1,(o.dur-o.t)/0.6),solid=o.t>=o.grow;c.save();c.globalAlpha=Math.max(0,a)*(solid?1:0.35+0.4*k);
  if(o.kind==='ice'){const r=o.r*(solid?1:0.4+0.6*k);c.beginPath();c.moveTo(o.x,o.y-r*1.5);c.lineTo(o.x+r*0.8,o.y-r*0.2);c.lineTo(o.x+r*0.5,o.y+r*0.8);c.lineTo(o.x-r*0.6,o.y+r*0.8);c.lineTo(o.x-r*0.85,o.y-r*0.3);c.closePath();c.fillStyle='#bfe9ffdd';c.fill();c.strokeStyle='#ffffff';c.lineWidth=2;c.stroke()}
  else if(o.kind==='arena'){c.beginPath();c.arc(o.x,o.y,o.r*(solid?1:k),0,7);c.fillStyle='#3a1a1e';c.fill();c.strokeStyle='#e5534b';c.lineWidth=3;c.stroke();c.strokeStyle='#ffb0a0';c.lineWidth=2;c.beginPath();c.moveTo(o.x,o.y-o.r*1.4*k);c.lineTo(o.x,o.y+o.r*0.3);c.stroke()}
  else{c.beginPath();c.arc(o.x,o.y,o.r,0,7);c.fillStyle='#5a4a2a';c.fill();c.beginPath();c.arc(o.x,o.y,o.r*0.55,0,7);c.fillStyle='#fff3c0';c.shadowColor='#f2c14e';c.shadowBlur=16;c.fill()}
  c.restore()}}
function drawFires(c){
  for(const f of G.burnt||[]){if(G.fires.some(x=>x.ref===f))continue;c.globalAlpha=0.35;if(f.kind==='house'){c.fillStyle='#120c0a';c.fillRect(f.x-f.r*0.8,f.y-f.r*1.1,f.r*1.6,f.r*1.7)}c.globalAlpha=1}
  for(const F of G.fires){const k=F.t/F.dur,pulse=0.75+0.25*Math.sin(G.t*9+F.x),fade=k<0.1?k/0.1:k>0.8?(1-k)/0.2:1,rr=F.kind==='forest'?Math.min(F.ref.r,40+F.t*WALK*0.8):F.ref.r*1.4;
    const g=c.createRadialGradient(F.x,F.y,rr*0.1,F.x,F.y,rr*1.1);g.addColorStop(0,`rgba(255,170,60,${0.55*pulse*fade})`);g.addColorStop(0.7,`rgba(255,80,20,${0.35*pulse*fade})`);g.addColorStop(1,'rgba(255,60,10,0)');
    c.beginPath();c.arc(F.x,F.y,rr*1.1,0,7);c.fillStyle=g;c.fill();
    if(F.kind==='house'){c.globalAlpha=0.5*fade;c.beginPath();c.arc(F.x,F.y,F.r,0,7);c.strokeStyle='#ff7a2a';c.setLineDash([6,8]);c.lineWidth=2;c.stroke();c.setLineDash([]);c.globalAlpha=1}}}
function drawSkillAim(c){
  const aim=G.skillAim;
  if(!aim)return;
  const p=G.p,a=abil(aim.id),point=aimPoint();
  const {angle,range,x,y}=spellEndpoint(p,point,a);
  c.save();c.lineWidth=2;c.strokeStyle='#a4efff';c.fillStyle='rgba(126,226,255,0.20)';
  function circle(cx,cy,r,filled=true){
    c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);if(filled)c.fill();c.stroke();
  }
  function corridor(length,radius){
    c.save();c.translate(p.x,p.y);c.rotate(angle);
    c.beginPath();c.moveTo(0,-radius);c.lineTo(length,-radius);
    c.arc(length,0,radius,-Math.PI/2,Math.PI/2);c.lineTo(0,radius);
    c.arc(0,0,radius,Math.PI/2,Math.PI*1.5);c.closePath();c.fill();c.stroke();c.restore();
  }
  if(a.k==='arc'||a.k==='lava'||a.k==='rootSweep'){
    const half=a.full?Math.PI:(a.half||1.1);
    c.beginPath();c.moveTo(p.x,p.y);c.arc(p.x,p.y,a.r,angle-half,angle+half);c.closePath();c.fill();c.stroke();
  }else if(a.k==='proj'||a.k==='recoil'){
    const shape=projectileShape(a,G.st.range);
    corridor(a.spd*shape.life,shape.r);
  }else if(a.k==='tornado')corridor(110*a.dur,a.r);
  else if(a.k==='dash')corridor(a.dist,a.trail?30:p.r);
  else if(a.k==='zone'){circle(p.x,p.y,range,false);circle(x,y,a.r)}
  else if(a.k==='blink'){
    const landing={...(mouse.on&&!touchMode?point:{x,y}),r:p.r};clampW(landing);
    c.strokeRect(p.r,p.r,WW-2*p.r,WH-2*p.r);circle(landing.x,landing.y,a.r);
  }else if(['chain','charge','behind'].includes(a.k)){
    const chain=a.k==='chain',search=chain?350:300,fallback=chain?450:a.dist||600;
    circle(p.x,p.y,Math.max(range+search,fallback),false);
    const target=nearestE(x,y,search)||nearestE(p.x,p.y,fallback);
    if(target)circle(target.x,target.y,target.r+4);
  }else if(a.k==='target'){
    circle(p.x,p.y,range,false);
    const target=spellTarget(point,a);
    if(target)circle(target.x,target.y,target.r+5);
  }else if(a.k==='global')c.fillRect(0,0,WW,WH);
  else circle(p.x,p.y,a.r||p.r);
  c.restore();
}
function drawTele(c){for(const g of G.TG){const k=Math.min(1,g.t/g.delay),col=g.col||'#ff7a3a';c.save();
  const path=s=>{c.beginPath();if(g.k==='circle')c.arc(g.x,g.y,g.r*s,0,7);else if(g.k==='cone'){c.moveTo(g.x,g.y);c.arc(g.x,g.y,g.r*s,g.a-g.half,g.a+g.half);c.closePath()}else{const ca=Math.cos(g.a),sa=Math.sin(g.a),nx=-sa*g.w/2,ny=ca*g.w/2,L=g.len;c.moveTo(g.x+nx,g.y+ny);c.lineTo(g.x+ca*L+nx,g.y+sa*L+ny);c.lineTo(g.x+ca*L-nx,g.y+sa*L-ny);c.lineTo(g.x-nx,g.y-ny);c.closePath()}};
  if(!g.done){
    if(g.vis==='shadow'){c.beginPath();c.ellipse(g.x,g.y,g.r*(0.35+0.65*k),g.r*(0.35+0.65*k)*0.8,0,0,7);c.fillStyle=`rgba(0,0,0,${0.15+0.4*k})`;c.fill();const fy=g.y-(1-k)*260;c.beginPath();c.arc(g.x,fy,6+g.r*0.08,0,7);c.fillStyle=g.col||'#ff9a3a';c.fill();c.beginPath();c.arc(g.x,fy-8,4,0,7);c.fillStyle='#ffd27a';c.fill()}
    else if(g.vis==='rock'){c.beginPath();c.ellipse(g.x,g.y,g.r*(0.3+0.7*k),g.r*(0.3+0.7*k)*0.8,0,0,7);c.fillStyle=`rgba(0,0,0,${0.15+0.4*k})`;c.fill();const fy=g.y-(1-k)*300;c.beginPath();c.arc(g.x,fy,14,0,7);c.fillStyle=g.col||'#8a8278';c.fill();c.strokeStyle='#0008';c.lineWidth=2;c.stroke()}
    else if(g.vis==='crack'){c.strokeStyle=g.col||'#9fe8ff';c.globalAlpha=0.3+0.6*k;c.lineWidth=2;for(let q=0;q<4;q++){const aa=q*1.57+g.x*0.01;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.x+Math.cos(aa)*g.r*k,g.y+Math.sin(aa)*g.r*k*0.7);c.stroke()}}
    else if(g.vis==='rift'){c.globalAlpha=0.2+0.55*k;const ca=Math.cos(g.a),sa=Math.sin(g.a);c.strokeStyle=col;c.lineWidth=2+3*k;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.x+ca*g.len,g.y+sa*g.len);c.stroke()}
  }else{
    const q=Math.max(0,1-(g.t-g.delay)/g.show);c.globalAlpha=q;
    if(g.fx==='spike'){c.fillStyle=g.col||'#9fe8ff';for(let q=0;q<3;q++){const ox=(q-1)*12;c.beginPath();c.moveTo(g.x+ox-8,g.y+8);c.lineTo(g.x+ox,g.y-g.r-6+q%2*10);c.lineTo(g.x+ox+8,g.y+8);c.closePath();c.fill()}}
    else if(g.fx==='shock'){c.beginPath();c.arc(g.x,g.y,g.r*(0.7+0.3*(1-q)),0,7);c.lineWidth=10;c.strokeStyle='#ffe2b0';c.stroke()}
    else if(g.fx==='streak'){path(1);c.fillStyle='#ffffff55';c.fill()}
    else if(g.fx==='cone'){path(1);c.fillStyle=col+'aa';c.fill()}
    else{path(1);c.fillStyle=g.vis==='rift'?'#c9a7ff':'#ffb347';c.fill()}
  }
  c.restore()}}
/* ---------- projectiles : ennemis en rouge sombre, alliés en clair, sorts bien plus visibles ---------- */
// Effets de combat dessinés dans le repère local du projectile.
function drawSkillMotion(c,f,k,actor=G.p){
  const a=AB[f.id],turn=Math.PI*2,fade=Math.sin(Math.PI*Math.min(1,k*4))*.12+1-k;
  const follow=a.k==='buff'||a.k==='spin',x=follow?actor.x:f.x,y=follow?actor.y:f.y;
  const r=a.r||36,color=({rage:'#ff6848',hot:'#9cf1ab',inv:'#ffe38c',flower:'#eb97cd',shadow:'#ad85da',heavy:'#ffad68'})[a.b]||skillColors[f.id]||(a.k==='global'&&!a.el?'#a9baff':elCol(a.el));
  c.save();c.translate(x,y);c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;c.globalAlpha=Math.min(1,fade)*.85;c.lineCap='round';
  if(a.k==='global'){
    const rad=36+165*k;
    c.beginPath();c.arc(0,0,rad,0,turn);c.stroke();
    for(let j=0;j<12;j++){const angle=j*turn/12;c.save();c.rotate(angle);c.beginPath();c.moveTo(rad-8,0);c.lineTo(rad,0);c.stroke();c.restore();}
    if(a.el==='feu'){for(let j=0;j<14;j++){const angle=j*turn/14;c.save();c.rotate(angle);c.beginPath();c.moveTo(rad-16,-3);c.lineTo(rad+10,0);c.lineTo(rad-12,4);c.fill();c.restore();}c.restore();return;}
    c.rotate((a.freeze?Math.min(k,.2):k)*5);c.beginPath();c.moveTo(0,-rad*.65);c.lineTo(0,0);c.lineTo(rad*.42,0);c.stroke();
  }else if(a.k==='buff'||a.k==='spin'){
    const count=a.b==='inv'?6:a.b==='heavy'?3:8;
    for(let j=0;j<count;j++){
      const angle=j*turn/count+k*(a.k==='spin'?15:4),radius=a.k==='spin'?r:25;
      c.save();c.rotate(angle);c.translate(radius,0);c.beginPath();
      if(a.b==='inv'){c.moveTo(-5,-8);c.lineTo(4,-6);c.lineTo(7,0);c.lineTo(3,7);c.lineTo(-5,8);c.closePath();c.stroke();}
      else if(a.b==='flower'||a.b==='hot'){c.ellipse(0,0,6,2.6,.55,0,turn);c.fill();}
      else{c.moveTo(-3,-9);c.quadraticCurveTo(9,-3,0,8);c.lineTo(-2,2);c.fill();}
      c.restore();
    }
  }else if(['charge','behind','blink','dash'].includes(a.k)){
    const dx=f.endX-x,dy=f.endY-y;
    for(let j=0;j<4;j++){let u=(k+j*.14)%1;c.beginPath();c.ellipse(dx*u,dy*u,5+6*u,12*(1-u)+2,f.angle,0,turn);c.stroke();}
  }else if(a.k==='zone'||a.k==='nova'||a.k==='tornado'||a.k==='lava'){
    for(let j=0;j<10;j++){
      const angle=a.k==='lava'?f.angle+(j/9-.5)*a.half*2:j*turn/10;
      const radial=r*(.18+.78*k)*(j%2?.85:1),px=Math.cos(angle)*radial,py=Math.sin(angle)*radial;
      c.beginPath();c.moveTo(px*.65,py*.65);
      if(a.el==='terre'){c.lineTo(px*.8+5,py*.8-3);c.lineTo(px,py);if(a.root)c.quadraticCurveTo(px+6,py-9,px-2,py-15);c.stroke();}
      else if(a.el==='glace'){c.moveTo(px-4,py);c.lineTo(px+1,py-20*Math.sin(k*Math.PI));c.lineTo(px+5,py);c.fill();}
      else if(a.el==='feu'){c.moveTo(px-4,py);c.quadraticCurveTo(px+9,py-6,px-3,py-18*(1-k));c.lineTo(px+3,py);c.fill();}
      else{c.beginPath();c.arc(0,0,Math.max(1,radial),angle+k,angle+k+.4);c.stroke();}
    }
  }else{
    c.rotate(f.angle);
    for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(12+k*20,j*4);c.quadraticCurveTo(22+k*20,j*9,38+k*24,j*12);c.stroke();}
  }
  c.restore();
}
function spellFlight(c,b,angle){
  const inkColor=effectColor(b.col);
  const r=b.r,t=G.t,ice=b.el==='glace',fire=b.fire;
  const color=fire?'#ff7128':ice?'#90e2ff':inkColor;
  c.save();c.translate(b.x,b.y);c.rotate(angle);c.scale(r,r);
  const halo=c.createRadialGradient(0,0,0,0,0,3.4);
  halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
  c.globalAlpha=.45;c.fillStyle=halo;c.fillRect(-3.4,-3.4,6.8,6.8);c.globalAlpha=1;
  for(let j=0;j<3;j++){
    const wave=Math.sin(t*19+j*2+b.y*.011),length=3.8+j*.85;
    const tail=c.createLinearGradient(-length,0,.7,0);
    tail.addColorStop(0,'transparent');tail.addColorStop(.68,color);tail.addColorStop(1,'#fff9d7');
    c.fillStyle=tail;c.beginPath();c.moveTo(.9,0);
    c.bezierCurveTo(.6,-1,-2,-.85+wave*.35,-length,wave+j*.22-.2);
    c.quadraticCurveTo(-2,.4+wave*.4,.9,0);c.fill();
  }
  if(ice){
    for(const [side,tint] of [[-1,'#68bdeb'],[1,'#e7fbff']]){
      c.fillStyle=tint;c.beginPath();c.moveTo(1.9,0);c.lineTo(-.45,side*.86);c.lineTo(-1.65,0);c.fill();
    }
  }else{
    c.fillStyle=fire?'#fff2ab':'#faf7ff';c.beginPath();c.ellipse(.15,0,.78,.48,0,0,7);c.fill();
    for(let j=0;j<6;j++){
      const u=(t*1.7+j/6)%1;c.globalAlpha=1-u;c.fillStyle=color;
      c.beginPath();c.arc(-1-u*6,Math.sin(j*7+u*4)*u*1.65,.16*(1-u)+.035,0,7);c.fill();
    }
  }
  c.restore();
}
function combatSweep(c,f,k){
  const progress=1-(1-k)**3,span=f.full?Math.PI*2:(f.half||1.1)*2;
  const tip=(f.ang||0)-span/2+span*progress;
  c.save();c.translate(f.x,f.y);
  for(let j=0;j<8;j++){
    const end=tip-j*.13,start=end-.19,r=f.a*(.98-j*.012);
    c.globalAlpha=(1-k)*(1-j/8);c.strokeStyle=j===0?'#fffaf1':effectColor(f.col);
    c.lineWidth=(j===0?2:5)*(1-.6*k);c.beginPath();c.arc(0,0,r,start,end);c.stroke();
  }
  c.restore();
}
function stormBolt(c,f,k){
  const dx=f.x2-f.x,dy=f.y2-f.y,length=Math.hypot(dx,dy);
  if(length<1)return;
  c.save();c.translate(f.x,f.y);c.rotate(Math.atan2(dy,dx));
  const segments=Math.min(22,Math.max(4,Math.ceil(length/17)));
  const offset=i=>i===0||i===segments?0:Math.sin(i*17.3+f.x*.1+Math.floor(k*3)*.7)*Math.min(11,length*.09);
  for(const [width,color] of [[7,effectColor(f.col)],[1.6,'#fffbe9']]){
    c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=(width>2?.28:1)*(1-k);c.beginPath();c.moveTo(0,0);
    for(let j=1;j<=segments;j++)c.lineTo(length*j/segments,offset(j));c.stroke();
  }
  c.lineWidth=1;c.strokeStyle=effectColor(f.col);
  for(let j=2;j<segments-1;j+=4){
    const x=length*j/segments,y=offset(j),side=j%3?1:-1;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+side*9);c.lineTo(x+11,y+side*8);c.lineTo(x+16,y+side*16);c.stroke();
  }
  c.restore();
}
function elementalBurst(c,f,k){
  const ice=f.element==='glace',fire=f.element==='feu',col=elCol(f.element);
  c.save();c.translate(f.x,f.y);
  for(let i=0;i<9;i++){
    const a=i*2.4+f.x*.09,r=f.a*(.2+(1-(1-k)**2)*(1+i%3*.42));
    c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r+(ice||fire?14*k*k:0));c.rotate(a+k*(i%3-1));
    c.fillStyle=i%3?col:'#fff7db';c.beginPath();c.moveTo(5*(1-k),0);c.lineTo(0,-1.8);c.lineTo(ice?-5:-2,0);c.lineTo(0,1.8);c.fill();c.restore();
  }
  c.restore();
}
function drawShot(c,b){
  const inkColor=effectColor(b.col);
  if(b.from==='p'&&!b.arrow&&!b.boomer&&(b.spell||b.fire||b.basic&&['glace','air','foudre','eau'].includes(b.el))){
    spellFlight(c,b,Math.atan2(b.vy,b.vx));return;
  }
  const an=Math.atan2(b.vy,b.vx),ca=Math.cos(an),sa=Math.sin(an),foe=b.from==='e',spell=b.spell&&!foe,t=G.t;
  c.save();
  // traînée
  if(spell){const L=b.arrow?90:60,g=c.createLinearGradient(b.x,b.y,b.x-ca*L,b.y-sa*L);g.addColorStop(0,inkColor+'cc');g.addColorStop(1,inkColor+'00');c.strokeStyle=g;c.lineWidth=b.r*1.8;c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-ca*L,b.y-sa*L);c.stroke();}
  else if(foe){c.strokeStyle='#ff2a2a55';c.lineWidth=b.r*1.4;c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-ca*18,b.y-sa*18);c.stroke()}
  // halo de camp : rouge pulsé pour l'ennemi, doré pour les sorts du héros
  if(foe){const pu=1+0.15*Math.sin(t*14+b.x*0.05);c.beginPath();c.arc(b.x,b.y,(b.r+5)*pu,0,7);c.fillStyle='#ff1e1e33';c.fill();c.strokeStyle='#ff3a3acc';c.lineWidth=1.6;c.stroke()}
  else if(spell){c.beginPath();c.arc(b.x,b.y,b.r*2.4,0,7);const g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r*2.4);g.addColorStop(0,inkColor+'aa');g.addColorStop(1,inkColor+'00');c.fillStyle=g;c.fill();
    c.save();c.translate(b.x,b.y);c.rotate(t*6);c.strokeStyle='#ffe9a0';c.lineWidth=1.5;c.setLineDash([4,5]);c.beginPath();c.arc(0,0,b.r*1.75,0,7);c.stroke();c.setLineDash([]);c.restore()}
  if(b.arrow){
    const big=b.r>8,L=big?b.r*4.5:b.r*3+8;
    c.strokeStyle=foe?'#3a2a20':spell?'#fff3c0':'#d9c7a0';c.lineWidth=big?5:2.5;c.lineCap='round';c.beginPath();c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x,b.y);c.stroke();
    if(spell){c.strokeStyle=inkColor;c.lineWidth=1.5;c.beginPath();c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x,b.y);c.stroke()}
    const hw=big?b.r*0.9:4.5,hl=big?b.r+6:7;c.fillStyle=foe?'#ff4a3a':spell?'#ffffff':AldoriaVisual.profile.arrowTip;c.beginPath();c.moveTo(b.x+ca*hl,b.y+sa*hl);c.lineTo(b.x-sa*hw,b.y+ca*hw);c.lineTo(b.x+sa*hw,b.y-ca*hw);c.closePath();c.fill();c.strokeStyle=foe?'#600':'#0006';c.lineWidth=1;c.stroke();
    c.strokeStyle=foe?'#c0201a':spell?'#ffd24a':'#ec8f3a';c.lineWidth=big?3:2;c.beginPath();const fw=big?6:4;c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x-ca*(L-7)-sa*fw,b.y-sa*(L-7)+ca*fw);c.moveTo(b.x-ca*L,b.y-sa*L);c.lineTo(b.x-ca*(L-7)+sa*fw,b.y-sa*(L-7)-ca*fw);c.stroke();
    c.restore();return}
  if(b.boomer){const a=t*14;c.strokeStyle=inkColor;c.lineWidth=5;c.beginPath();c.arc(b.x,b.y,b.r,a,a+3.6);c.stroke();c.strokeStyle='#2a0a3a';c.lineWidth=1.5;c.stroke();c.restore();return}
  if(spell&&b.fire){// boule de feu : goutte de flammes orientée
    c.translate(b.x,b.y);c.rotate(an);const R=b.r*1.45,fl=Math.sin(t*30)*R*0.15;
    c.beginPath();c.moveTo(R,0);c.quadraticCurveTo(R*0.6,-R*1.1,-R*1.4,-R*0.35+fl);c.quadraticCurveTo(-R*2.6,0,-R*1.4,R*0.35-fl);c.quadraticCurveTo(R*0.6,R*1.1,R,0);c.fillStyle='#ff5a1a';c.fill();
    c.beginPath();c.moveTo(R*0.8,0);c.quadraticCurveTo(R*0.4,-R*0.75,-R*0.9,-R*0.2);c.quadraticCurveTo(-R*1.6,0,-R*0.9,R*0.2);c.quadraticCurveTo(R*0.4,R*0.75,R*0.8,0);c.fillStyle='#ffb347';c.fill();
    c.beginPath();c.arc(R*0.2,0,R*0.45,0,7);c.fillStyle='#fff6d0';c.fill();c.restore();return}
  if(spell){c.beginPath();c.arc(b.x,b.y,b.r*1.15,0,7);c.fillStyle=inkColor;c.fill();c.lineWidth=2;c.strokeStyle='#ffffffdd';c.stroke();c.beginPath();c.arc(b.x-b.r*0.3,b.y-b.r*0.3,b.r*0.4,0,7);c.fillStyle='#ffffffcc';c.fill();c.restore();return}
  if(foe){// orbe ennemi : cœur sombre, bord rouge
    c.beginPath();c.arc(b.x,b.y,b.r,0,7);c.fillStyle=inkColor;c.fill();c.lineWidth=2.2;c.strokeStyle='#3a0000';c.stroke();c.beginPath();c.arc(b.x,b.y,b.r*0.45,0,7);c.fillStyle='#1a0505';c.fill();c.restore();return}
  // attaque de base alliée : petite bille claire, sans halo
  c.beginPath();c.arc(b.x,b.y,b.r*0.8,0,7);c.fillStyle=inkColor;c.fill();c.lineWidth=1.5;c.strokeStyle=b.from==='a'?'#57b36a':'#fff8';c.stroke();if(b.fire){c.beginPath();c.arc(b.x,b.y,b.r*0.35,0,7);c.fillStyle='#fff3c0';c.fill()}
  c.restore()}
function drawCharge(c){
  const ci=chargeInfo();if(!ci)return;const p=G.p,ap=aimPoint(),a=Math.atan2(ap.y-p.y,ap.x-p.x);
  c.save();
  const R=shotRange(ci.k,ci.o);
  if(ci.h>0.01){const L=R;c.beginPath();c.moveTo(p.x,p.y);c.arc(p.x,p.y,L,a-ci.h,a+ci.h);c.closePath();const g=c.createRadialGradient(p.x,p.y,20,p.x,p.y,L);g.addColorStop(0,'rgba(242,193,78,0.35)');g.addColorStop(1,'rgba(242,193,78,0)');c.fillStyle=g;c.fill();c.strokeStyle='rgba(242,193,78,0.6)';c.lineWidth=1.5;c.stroke()}
  const L=R,w=1.5+ci.o*5,pu=ci.o>=1?0.6+0.4*Math.sin(G.t*20):1;
  c.strokeStyle=ci.o>=1?`rgba(255,243,192,${pu})`:ci.o>0?'#ffb347':'rgba(255,243,192,0.8)';c.lineWidth=w;c.setLineDash(ci.fo<1?[6,8]:[]);c.beginPath();c.moveTo(p.x+Math.cos(a)*22,p.y+Math.sin(a)*22);c.lineTo(p.x+Math.cos(a)*L,p.y+Math.sin(a)*L);c.stroke();c.setLineDash([]);
  if(ci.o>0){c.beginPath();c.arc(p.x,p.y,30,-Math.PI/2,-Math.PI/2+ci.o*TAU);c.strokeStyle='#ffb347';c.lineWidth=4;c.stroke()}
  c.restore()}
/* petit œil barré au-dessus du héros : tu es caché (forêt, discrétion ou invisibilité) */
function eyeOff(c,x,y){c.save();c.translate(x,y);c.fillStyle='#15131bcc';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.strokeStyle='#d8c8ff';c.lineWidth=1.8;
  c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(0,-7,8,0);c.quadraticCurveTo(0,7,-8,0);c.stroke();c.beginPath();c.arc(0,0,2.6,0,TAU);c.fillStyle='#d8c8ff';c.fill();
  c.strokeStyle='#15131b';c.lineWidth=4;c.beginPath();c.moveTo(-8,-7);c.lineTo(8,7);c.stroke();c.strokeStyle='#d8c8ff';c.lineWidth=1.8;c.beginPath();c.moveTo(-8,-7);c.lineTo(8,7);c.stroke();c.restore()}
function drawCone(c,e){
  const D=e.d,R=(D.vis||300)*(G.p.inForest?0.6:1)*(e.state==='search'?1.2:1),h=(D.fov||0.8)*(e.state==='search'?1.3:1);
  const k=Math.min(1,e.sus/0.55),col=e.state==='search'?'255,190,80':k>0?`255,${Math.round(220-150*k)},${Math.round(120-90*k)}`:'255,236,170';
  c.beginPath();c.moveTo(e.x,e.y);c.arc(e.x,e.y,R,e.face-h,e.face+h);c.closePath();
  const g=c.createRadialGradient(e.x,e.y,10,e.x,e.y,R);g.addColorStop(0,`rgba(${col},${0.16+0.18*k})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fill();
  c.strokeStyle=`rgba(${col},${0.22+0.3*k})`;c.lineWidth=1.5;c.setLineDash([6,6]);c.stroke();c.setLineDash([])}
function drawWorldExtras(c){
  const z=G.l,t=G.t;
  // passages : dalles claires ; porte scellée : barrière violette
  for(const pa of passages(z)){const v=pa.dir==='w'||pa.dir==='e',x=pa.dir==='w'?0:pa.dir==='e'?WW:pa.pos,y=pa.dir==='n'?0:pa.dir==='s'?WH:pa.pos;
    if(pa.gate&&!pa.open){c.save();c.globalAlpha=0.6+0.3*Math.sin(t*3);c.strokeStyle='#c99bff';c.lineWidth=6;c.beginPath();if(v){c.moveTo(x,y-GAP);c.lineTo(x,y+GAP)}else{c.moveTo(x-GAP,y);c.lineTo(x+GAP,y)}c.stroke();c.restore()}}
  // source
  if(z.fountain){const f=z.fountain;if(!BRUNE.draw(c,'architecture',12,f.x,f.y-10,111)){c.beginPath();c.ellipse(f.x,f.y+6,58,26,0,0,7);c.fillStyle='#0005';c.fill();c.beginPath();c.ellipse(f.x,f.y,52,24,0,0,7);c.fillStyle='#7d7466';c.fill();c.beginPath();c.ellipse(f.x,f.y-2,42,18,0,0,7);c.fillStyle='#2b7aa3';c.fill()}
    for(let i=0;i<5;i++){const a=t*1.5+i*1.26;c.beginPath();c.arc(f.x+Math.cos(a)*24,f.y-2+Math.sin(a)*9,2.5,0,7);c.fillStyle='#fff3c0';c.fill()}
    c.beginPath();c.arc(f.x,f.y-26-Math.sin(t*2)*4,7,0,7);c.fillStyle='#f2c14e';c.shadowColor='#f2c14e';c.shadowBlur=18;c.fill();c.shadowBlur=0}
  // coffre caché : on ne le voit que de près
  if(z.chest&&!S.opened[z.chest.id]){const ch=z.chest,d=dist(G.p,ch),vis=los(G.p,ch);
    if(vis&&d<260&&Math.sin(t*2.3)>0.92){c.beginPath();c.arc(ch.x+Math.sin(t*7)*8,ch.y-10,2.5,0,7);c.fillStyle='#fff3c0';c.fill()}
    const a=vis?Math.max(0,Math.min(1,(150-d)/60)):0;if(a>0){c.save();c.globalAlpha=a;if(!BRUNE.draw(c,'architecture',13,ch.x,ch.y-3,40)){c.fillStyle='#5a3a1a';c.fillRect(ch.x-16,ch.y-10,32,22);c.fillStyle='#7a5228';c.fillRect(ch.x-16,ch.y-16,32,8);c.fillStyle=GOLD;c.fillRect(ch.x-3,ch.y-8,6,7);c.strokeStyle='#2a1a0a';c.lineWidth=2;c.strokeRect(ch.x-16,ch.y-16,32,28)}c.restore()}}
}
function drawTotalFog(c){
  const x=G.ox+G.p.x*G.sc,y=G.oy+G.p.y*G.sc,r=64*G.sc;
  const haze=c.createRadialGradient(x,y,7,x,y,Math.max(8,r));
  haze.addColorStop(0,'rgba(114,138,145,0.35)');
  haze.addColorStop(1,'rgb(100,123,132)');
  c.fillStyle=haze;c.fillRect(0,0,G.vw,G.vh);
}
function drawSpellActors(c){
  const clone=G.illusion,portal=G.portal;
  if(clone){
    c.save();c.globalAlpha=0.68;
    ART.humanoid(c,clone.x,clone.y,19,clone.face,heroLook(G.prof,{glow:0.8,edge:'#9ee9e3'}));
    c.restore();
  }
  if(portal&&portal.until>G.t){
    c.save();c.translate(portal.x,portal.y);c.rotate(portal.angle);
    c.beginPath();c.ellipse(0,0,12,portal.r,0,0,TAU);c.fillStyle='#35265b';c.fill();
    c.strokeStyle='#c3a4ff';c.lineWidth=3;c.stroke();c.restore();
  }
}
let darknessCanvas;
function drawDark(){
  const off=darknessCanvas||(darknessCanvas=document.createElement('canvas'));if(off.width!==cv.width||off.height!==cv.height){off.width=cv.width;off.height=cv.height}
  const o=off.getContext('2d'),dpr=cv.width/G.vw;o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-over';o.fillStyle=G.l.dark?'rgba(3,2,8,0.965)':`rgba(196,212,208,${Math.min(1,G.fogT)*0.9})`;o.fillRect(0,0,off.width,off.height);
  o.globalCompositeOperation='destination-out';o.setTransform(dpr*G.sc,0,0,dpr*G.sc,dpr*G.ox,dpr*G.oy);
  const hole=(x,y,r,a=1)=>{const g=o.createRadialGradient(x,y,r*0.2,x,y,r);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(0.65,`rgba(0,0,0,${a*0.7})`);g.addColorStop(1,'rgba(0,0,0,0)');o.fillStyle=g;o.beginPath();o.arc(x,y,r,0,7);o.fill()};
  hole(G.p.x,G.p.y,lightR());
  for(const k of terrain(G.l).rocks)if(k.kind==='crystal')hole(k.x,k.y,k.r*2.2,0.45);
  for(const b of G.P)if(b.fire||b.mag||b.spell)hole(b.x,b.y,60,0.8);
  for(const f of G.fires)hole(f.x,f.y,f.kind==='forest'?Math.min(f.r*1.3,90+f.t*WALK):f.r*1.3,0.9);
  for(const g of G.TG)if(g.emitsLight&&g.t>g.delay*0.5)hole(g.x,g.y,50,0.7);
  cx.drawImage(off,0,0,G.vw,G.vh);
  // des yeux brillent juste au-delà de la lumière
  const R=lightR();cx.save();cx.translate(G.ox,G.oy);cx.scale(G.sc,G.sc);
  for(const e of G.E){const d=dist(e,G.p);if(!G.l.dark||d<R*0.8||d>R*2.2||e.d.ghost)continue;const a=e.face,ex=e.x+Math.cos(a)*e.r*0.5,ey=e.y+Math.sin(a)*e.r*0.5,px=-Math.sin(a)*4,py=Math.cos(a)*4;cx.fillStyle=e.state==='hunt'?'#ff5a3a':'#ffe9a0';for(const s of [1,-1]){cx.beginPath();cx.arc(ex+px*s,ey+py*s,2.2,0,7);cx.fill()}}
  cx.restore();
  if(G.l.dark&&(S.items.torch||fireMage())){const g=cx.createRadialGradient(G.ox+G.p.x*G.sc,G.oy+G.p.y*G.sc,10,G.ox+G.p.x*G.sc,G.oy+G.p.y*G.sc,R*G.sc);g.addColorStop(0,'rgba(255,170,80,0.12)');g.addColorStop(1,'rgba(255,120,40,0)');cx.fillStyle=g;cx.fillRect(0,0,G.vw,G.vh)}}
function draw(){
  const l=G.l,p=G.p;
  const c=cx;
  c.clearRect(0,0,G.vw,G.vh);
  c.save();c.translate(G.ox,G.oy);c.scale(G.sc,G.sc);
  const courDessinee=essai?.dessinerCour(c,l,G.t);
  if(!courDessinee){
    c.fillStyle=l.theme[0];c.fillRect(0,0,WW,WH);
    // Le fond de région est déjà composé dans la scène. Le premier tick doit
    // rendre la main à Godot pour qu'il puisse livrer cette texture.
    window.aldoriaHost.dessinerSol(c,l);
    drawMarsh(c);if(l.k==='swamp')marshPaths(c,l);drawTerrain(c,l);
  }
  drawFires(c);if(!courDessinee)drawWorldExtras(c);essai?.panneauRetour(c,l);drawSkillAim(c);
  for(const f of G.F)if(f.type==='seisme'&&!firstWorkshopSpells)AldoriaEffects.quake(c,f.x,f.y,f.a,f.t,f.dur);
  for(const z of G.Z)if(z.tornado){
    if(firstWorkshopSpells)atelierTornado(c,z.x,z.y,z.r,z.t);
    else AldoriaEffects.tornado(c,z.x,z.y,z.r,z.t,z.dur,z.vx);
  }
  for(const z of G.Z)if(z.rain&&z.t<z.dur){for(let q=0;q<AldoriaVisual.profile.rainStrokes;q++){const aa=AldoriaVisual.random()*6.28,rr2=Math.sqrt(AldoriaVisual.random())*z.r,lx=z.x+Math.cos(aa)*rr2,ly=z.y+Math.sin(aa)*rr2;c.strokeStyle=rainColors[z.spell]||'#d6f5ff';c.lineWidth=2;c.beginPath();c.moveTo(lx-6,ly-18);c.lineTo(lx,ly);c.stroke()}}
  for(const z of G.Z)if(z.lava){const k=z.t/z.dur,al=k>0.75?(1-k)/0.25:1,a0=z.cone.a-z.cone.half,a1=z.cone.a+z.cone.half;c.save();c.globalAlpha=al;c.beginPath();c.moveTo(z.x,z.y);c.arc(z.x,z.y,z.r,a0,a1);c.closePath();const g=c.createRadialGradient(z.x,z.y,10,z.x,z.y,z.r);g.addColorStop(0,'#ffd27acc');g.addColorStop(0.45,'#ff6a1acc');g.addColorStop(1,'#7a1a0a99');c.fillStyle=g;c.fill();c.restore()}
  for(const z of G.Z){if(z.prison){if(firstWorkshopSpells)atelierPrison(c,z);else IceWake.draw(c,z,false);continue}if(z.lava||z.tornado)continue;const pend=z.t<z.delay;c.beginPath();c.arc(z.x,z.y,z.r,0,7);c.fillStyle=(z.col||elCol(z.el))+(pend?'22':'44');c.fill();c.lineWidth=2;c.strokeStyle=(z.col||elCol(z.el))+(pend?'cc':'88');c.setLineDash(pend?[8,6]:[]);c.stroke();c.setLineDash([])}
  drawTmp(c);
  for(const v of G.V)drawVillager(c,v);
  drawTele(c);
  for(const w of G.W){c.beginPath();c.arc(w.x,w.y,w.r,0,7);c.strokeStyle=w.col;c.globalAlpha=Math.max(0,1-w.r/w.max)*0.8+0.2;c.lineWidth=w.w*0.6;c.stroke();c.globalAlpha=1}
  if(has('FE5')){c.beginPath();c.arc(p.x,p.y,has('FE7')?95:75,0,7);c.fillStyle='#ff7a3a1c';c.fill()}
  if(has('AI7')){c.beginPath();c.arc(p.x,p.y,130,0,7);c.strokeStyle='#d6f5ff55';c.lineWidth=2;c.stroke()}
  for(const e of G.E)if(!forestMasked(e))drawEnemy(c,e);
  for(const a of G.A){if(a.dead>0)continue;drawAlly(c,a)}
  drawCharge(c);drawHero(c,p);
  for(const z of G.Z)if(z.prison){
    if(!firstWorkshopSpells)IceWake.draw(c,z,true);
    else atelierCastLight(c,p,p.face,z.t,'glace');
  }
  if(p.inForest||p.sneak||p.buffs.shadow||p.buffs.invis)eyeOff(c,p.x,p.y-44);
  drawSpellActors(c);
  for(const b of G.P)drawShot(c,b);
  for(const f of G.F){const k=f.t/f.dur;c.globalAlpha=Math.max(0,1-k);
    if(f.type==='skillMotion'){
      drawSkillMotion(c,f,k);
      if(firstWorkshopSpells&&(f.id==='TE8'||f.id==='AI8'))atelierCastLight(c,p,f.angle,f.t,AB[f.id].el);
    }else if(firstWorkshopSpells&&f.type==='seisme')atelierRing(c,f.x,f.y,f.a,f.t,elCol('terre'));
    else if(f.type==='impact'&&f.element)elementalBurst(c,f,k);
    else if(f.type==='impact'){
      c.save();c.globalAlpha=1-k;c.strokeStyle=effectColor(f.col);c.lineWidth=2.8*(1-k)+0.6;
      for(let ray=0;ray<6;ray++){
        const angle=ray*Math.PI/3+0.22,inner=f.a*(0.45+k),outer=inner+f.a*(0.55-0.32*k);
        c.beginPath();c.moveTo(f.x+Math.cos(angle)*inner,f.y+Math.sin(angle)*inner);
        c.lineTo(f.x+Math.cos(angle)*outer,f.y+Math.sin(angle)*outer);c.stroke();
      }
      c.restore();
    }else if(f.type==='txt'){c.fillStyle=effectColor(f.col);c.font='700 15px Alegreya Sans';c.textAlign='center';c.fillText(String(f.a),f.x,f.y-k*24)}
    else if(f.type==='ring'){c.beginPath();c.arc(f.x,f.y,f.a*(0.6+0.4*k),0,7);c.strokeStyle=effectColor(f.col);c.lineWidth=4;c.stroke()}
    else if(f.type==='arc'||f.type==='slash')combatSweep(c,f,k);
    else if(f.type==='bolt')stormBolt(c,f,k);
    else if(f.type==='spellLine'||f.type==='rootLine'){
      c.strokeStyle=effectColor(f.col);c.lineWidth=f.type==='rootLine'?Math.sin(k*Math.PI)*13+2:6*(1-k)+2;
      c.beginPath();c.moveTo(f.x,f.y);
      if(f.type==='rootLine')c.quadraticCurveTo((f.x+f.x2)/2,(f.y+f.y2)/2-28,f.x2,f.y2);
      else c.lineTo(f.x2,f.y2);
      c.stroke();
    }
    else if(f.type==='boom'){c.beginPath();c.arc(f.x,f.y,f.a*(0.5+0.5*k),0,7);c.fillStyle=effectColor(f.col)+'66';c.fill();c.lineWidth=4;c.strokeStyle=effectColor(f.col);c.stroke()}
    else if(f.type==='pt'){c.fillStyle=effectColor(f.col);c.fillRect(f.x-3,f.y-3,6,6)}
    else if(f.type==='fl'){c.beginPath();c.arc(f.x,f.y,f.s*(1-k*0.6),0,7);c.fillStyle=effectColor(f.col);c.fill()}
    else if(f.type==='smk'){c.globalAlpha=Math.max(0,0.45*(1-k));c.beginPath();c.arc(f.x,f.y,f.s*(0.6+k),0,7);c.fillStyle=effectColor(f.col);c.fill()}
    else if(f.type==='die'){c.beginPath();c.arc(f.x,f.y,f.a*(1+k),0,7);c.fillStyle=effectColor(f.col)+'55';c.fill()}
    c.globalAlpha=1}
  for(const b of G.bub){const a=b.t<0.2?b.t/0.2:b.t>2.7?(3.2-b.t)/0.5:1;c.save();c.globalAlpha=a;c.font='700 14px Alegreya Sans';const w=c.measureText(b.txt).width+18,x=b.e.x,y=b.e.y-b.e.r-(b.e.d&&b.e.d.boss?64:44);c.fillStyle='#efe7d8';c.beginPath();c.roundRect(x-w/2,y-16,w,26,8);c.fill();c.beginPath();c.moveTo(x-6,y+10);c.lineTo(x,y+18);c.lineTo(x+6,y+10);c.fill();c.fillStyle='#1e1b26';c.textAlign='center';c.fillText(b.txt,x,y+2);c.restore()}
  c.restore();
  if(G.totalFog>0)drawTotalFog(c);else if(l.dark||G.fogT>0)drawDark();
  if(G.global.slowT>0||G.global.freeze>0){c.fillStyle=G.global.freeze>0?'#9fe8ff22':'#a371f71a';c.fillRect(0,0,G.vw,G.vh)}
  if(l.cold){c.fillStyle='#ffffff10';c.fillRect(0,0,G.vw,G.vh)}
  if(p.buffs.shadow||p.buffs.invis){c.fillStyle='#2a1f3a33';c.fillRect(0,0,G.vw,G.vh)}
  edgeArrows(c);
  if(G.banner&&G.banner.t<4&&!G.mapOpen){const b=G.banner,a=b.t<0.4?b.t/0.4:b.t>3.2?(4-b.t)/0.8:1;c.save();c.globalAlpha=a;c.textAlign='center';c.fillStyle='#000a';c.fillRect(G.vw/2-260,G.vh*0.2-40,520,b.tag?84:56);c.fillStyle=GOLD;c.font='700 30px Cinzel';c.fillText(b.n,G.vw/2,G.vh*0.2);if(b.tag){c.fillStyle='#efe7d8';c.font='17px Alegreya Sans';c.fillText(b.tag,G.vw/2,G.vh*0.2+30)}c.restore()}
  if(joy){c.beginPath();c.arc(joy.x-cv.getBoundingClientRect().left,joy.y-cv.getBoundingClientRect().top,50,0,7);c.strokeStyle='#ffffff55';c.lineWidth=3;c.stroke()}
  if(G.mapOpen)drawMap(c);
}
function edgeArrows(c){
  for(const e of G.E){if(e.state!=='hunt')continue;const sx=G.ox+e.x*G.sc,sy=G.oy+e.y*G.sc;if(sx>0&&sy>0&&sx<G.vw&&sy<G.vh)continue;
    const cxs=G.vw/2,cys=G.vh/2,a=Math.atan2(sy-cys,sx-cxs),m=34,kx=Math.cos(a),ky=Math.sin(a);const t=Math.min((G.vw/2-m)/Math.abs(kx||1e-6),(G.vh/2-m)/Math.abs(ky||1e-6));
    const x=cxs+kx*t,y=cys+ky*t,s=e.d.boss?16:10;c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(s,0);c.lineTo(-s,-s*0.7);c.lineTo(-s*0.5,0);c.lineTo(-s,s*0.7);c.closePath();c.fillStyle=e.d.boss?'#ff3a3a':'#ff8a3a';c.fill();c.restore()}}
/* carte du monde (M) : une carte sur parchemin, dessinée à la main ; ta position en temps réel */
const regionIcons=new WeakMap();
function mapIcons(z){if(regionIcons.has(z))return regionIcons.get(z);const T=terrain(z),rnd=seeded(hashS(z.id)+41),out=[],E=z.edges||{},MT=['mountain','snowcliff','volcanic'];
  for(const dir of ['n','s','w','e']){let ks=E[dir];if(!ks)continue;if(!Array.isArray(ks))ks=[ks];const m=ks.some(k=>MT.includes(k)),wd=ks.some(k=>/woods/.test(k));
    for(let i=0;i<3;i++){const t=0.2+i*0.3+(rnd()-0.5)*0.08,d=0.1+rnd()*0.05,x=dir==='w'?d:dir==='e'?1-d:t,y=dir==='n'?d:dir==='s'?1-d:t;
      if(m)out.push({t:ks.includes('snowcliff')?'smount':'mount',x,y,s:0.7+rnd()*0.35});else if(wd)out.push({t:ks.includes('deadwoods')?'dtree':ks.includes('snowwoods')?'stree':'tree',x,y,s:0.8+rnd()*0.4})}}
  for(const f of T.forests){if(f.hide)continue;const n=Math.max(2,Math.round(f.r/38));for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*f.r*0.8;out.push({t:f.style==='snow'?'stree':f.style==='dead'?'dtree':'tree',x:(f.x+Math.cos(a)*d)/WW,y:(f.y+Math.sin(a)*d)/WH,s:0.8+rnd()*0.4})}}
  for(const h of z.houses||[])out.push({t:h.v==='hut'?'hut':'house',x:h.x/WW,y:h.y/WH,s:1});
  if(z.k==='castle')out.push({t:'castle',x:0.5,y:0.45,s:2.4});
  if(z.k==='desert'||z.k==='coast')for(let i=0;i<5;i++)out.push({t:'dune',x:0.15+rnd()*0.7,y:0.15+rnd()*0.7,s:1});
  if(z.k==='mont'||z.k==='volcano')for(let i=0;i<3;i++)out.push({t:z.cold?'smount':'mount',x:0.25+rnd()*0.5,y:0.3+rnd()*0.4,s:1+rnd()*0.4});
  if(z.camp)out.push({t:'tent',x:z.camp.x/WW,y:z.camp.y/WH,s:1.2});
  regionIcons.set(z,out);return out}
function mapIcon(c,it,x,y,u){const s=it.s*u;
  switch(it.t){
   case 'mount':c.beginPath();c.moveTo(x-13*s,y+9*s);c.lineTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.closePath();c.fillStyle='#7a5232';c.fill();c.beginPath();c.moveTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.lineTo(x+2*s,y+9*s);c.closePath();c.fillStyle='#5a3a22';c.fill();c.strokeStyle='#3a2414';c.lineWidth=1;c.stroke();break;
   case 'smount':c.beginPath();c.moveTo(x-13*s,y+9*s);c.lineTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.closePath();c.fillStyle='#8a6a52';c.fill();c.beginPath();c.moveTo(x,y-12*s);c.lineTo(x-5*s,y-3*s);c.lineTo(x,y-5*s);c.lineTo(x+5*s,y-3*s);c.closePath();c.fillStyle='#f4f8fb';c.fill();c.strokeStyle='#3a2414';c.lineWidth=1;c.beginPath();c.moveTo(x-13*s,y+9*s);c.lineTo(x,y-12*s);c.lineTo(x+13*s,y+9*s);c.stroke();break;
   case 'tree':c.fillStyle='#4a3420';c.fillRect(x-1*s,y+3*s,2*s,4*s);c.beginPath();c.moveTo(x-6*s,y+4*s);c.lineTo(x,y-9*s);c.lineTo(x+6*s,y+4*s);c.closePath();c.fillStyle='#2f7a6a';c.fill();c.strokeStyle='#1a4a3e';c.lineWidth=0.8;c.stroke();break;
   case 'stree':c.beginPath();c.moveTo(x-6*s,y+4*s);c.lineTo(x,y-9*s);c.lineTo(x+6*s,y+4*s);c.closePath();c.fillStyle='#3a6a5a';c.fill();c.beginPath();c.moveTo(x-3*s,y-2*s);c.lineTo(x,y-9*s);c.lineTo(x+3*s,y-2*s);c.closePath();c.fillStyle='#f4f8fb';c.fill();break;
   case 'dtree':c.strokeStyle='#4a3a28';c.lineWidth=1.3;c.beginPath();c.moveTo(x,y+5*s);c.lineTo(x,y-7*s);c.moveTo(x,y-1*s);c.lineTo(x-5*s,y-6*s);c.moveTo(x,y-3*s);c.lineTo(x+5*s,y-8*s);c.stroke();break;
   case 'house':c.fillStyle='#8a8478';c.fillRect(x-6*s,y-3*s,12*s,8*s);c.beginPath();c.moveTo(x-8*s,y-3*s);c.lineTo(x,y-10*s);c.lineTo(x+8*s,y-3*s);c.closePath();c.fillStyle='#5a4a40';c.fill();c.strokeStyle='#2a2018';c.lineWidth=0.8;c.strokeRect(x-6*s,y-3*s,12*s,8*s);break;
   case 'hut':c.fillStyle='#5a4630';c.fillRect(x-6*s,y-2*s,12*s,7*s);c.beginPath();c.moveTo(x-9*s,y-2*s);c.lineTo(x,y-11*s);c.lineTo(x+9*s,y-2*s);c.closePath();c.fillStyle='#6a5a2a';c.fill();c.fillStyle='#9fe8a0';c.fillRect(x+2*s,y,2*s,2*s);break;
   case 'tent':c.beginPath();c.moveTo(x-8*s,y+5*s);c.lineTo(x,y-8*s);c.lineTo(x+8*s,y+5*s);c.closePath();c.fillStyle='#a8432f';c.fill();c.strokeStyle='#3a1a10';c.lineWidth=0.8;c.stroke();break;
   case 'dune':c.strokeStyle='#a8854a';c.lineWidth=1.2;c.beginPath();c.arc(x,y+6*s,10*s,Math.PI*1.1,Math.PI*1.9);c.stroke();break;
   case 'castle':c.fillStyle='#9a9488';c.fillRect(x-9*s,y-2*s,18*s,10*s);for(const dx of[-9,-3,3]){c.fillRect(x+dx*s,y-6*s,5*s,5*s)}c.fillRect(x-12*s,y-8*s,5*s,16*s);c.fillRect(x+7*s,y-8*s,5*s,16*s);c.fillStyle='#4a2a2a';c.beginPath();c.moveTo(x-13*s,y-8*s);c.lineTo(x-9.5*s,y-14*s);c.lineTo(x-6*s,y-8*s);c.fill();c.beginPath();c.moveTo(x+6*s,y-8*s);c.lineTo(x+9.5*s,y-14*s);c.lineTo(x+13*s,y-8*s);c.fill();c.fillStyle='#2a2018';c.fillRect(x-2*s,y+2*s,4*s,6*s);c.strokeStyle='#2a2018';c.lineWidth=1;c.strokeRect(x-9*s,y-2*s,18*s,10*s);break;
  }}
function drawMap(c){
  const vw=G.vw,vh=G.vh;c.fillStyle='#07060bdd';c.fillRect(0,0,vw,vh);
  const {cw,ch,ox,oy}=worldMapLayout(vw,vh),u=cw/150;
  // parchemin aux bords déchirés
  {const rnd=seeded(77),x0=ox-30,y0=oy-34,x1=ox+cw*COLS+30,y1=oy+ch*ROWS+38,pts=[];
    for(let t=0;t<=1;t+=0.02)pts.push([x0+(x1-x0)*t,y0+(rnd()-0.5)*12]);for(let t=0;t<=1;t+=0.03)pts.push([x1+(rnd()-0.5)*12,y0+(y1-y0)*t]);
    for(let t=1;t>=0;t-=0.02)pts.push([x0+(x1-x0)*t,y1+(rnd()-0.5)*12]);for(let t=1;t>=0;t-=0.03)pts.push([x0+(rnd()-0.5)*12,y0+(y1-y0)*t]);
    c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();
    const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#d8b57c');g.addColorStop(0.5,'#c9a266');g.addColorStop(1,'#b88b50');c.fillStyle=g;c.fill();
    c.save();c.clip();const vg=c.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*0.25,vw/2,vh/2,Math.max(x1-x0,y1-y0)*0.62);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#3a1f0a66');c.fillStyle=vg;c.fillRect(x0-20,y0-20,x1-x0+40,y1-y0+40);c.restore();
    c.strokeStyle='#4a3320';c.lineWidth=3;c.stroke()}
  c.textAlign='center';c.fillStyle='#2a1a0a';c.font=`700 ${Math.max(16,Math.round(cw*0.17))}px Cinzel`;c.fillText('Aldoria',vw/2,oy-8);
  const cx={},cy={},nm={};
  for(const k in ZD){const z=ZD[k];if(z.hidden)continue;const x=ox+z.c*cw,y=oy+z.r*ch,seen=S.visited[k]||S.test;
    c.save();c.beginPath();c.rect(x+1,y+1,cw-2,ch-2);c.clip();
    if(seen){const T=terrain(z),sc=cw/WW;
      c.globalAlpha=0.34;c.fillStyle=z.theme[0];c.fillRect(x,y,cw,ch);c.globalAlpha=1;
      for(const m of T.marsh){c.beginPath();c.arc(x+m.x*sc,y+m.y*sc,Math.min(m.r,500)*sc,0,7);c.fillStyle='#6a7a3a30';c.fill()}
      for(const sd of T.sand){c.beginPath();c.arc(x+sd.x*sc,y+sd.y*sc,Math.min(sd.r,700)*sc,0,7);c.fillStyle='#e8d09a40';c.fill()}
      if(z.lake){const L=z.lake;c.fillStyle='#b8341866';c.fillRect(x+L.x0*sc,y+L.y0*sc,(L.x1-L.x0)*sc,(L.y1-L.y0)*sc)}
      for(const b of z.border||[]){if(b.kind!=='sea')continue;c.fillStyle='#5a9ec0aa';const d=Math.max(5,cw*0.09);if(b.dir==='s')c.fillRect(x,y+ch-d,cw,d);else if(b.dir==='e')c.fillRect(x+cw-d,y,d,ch);else if(b.dir==='w')c.fillRect(x,y,d,ch);else c.fillRect(x,y,cw,d)}
      for(const R of T.rivers){c.beginPath();R.pts.forEach((q,i)=>i?c.lineTo(x+q.x*sc,y+q.y*sc):c.moveTo(x+q.x*sc,y+q.y*sc));c.lineJoin='round';c.strokeStyle='#3a7a9a';c.lineWidth=Math.max(2.5,R.w*sc*0.7);c.stroke();c.strokeStyle='#7fc0dc';c.lineWidth=Math.max(1,R.w*sc*0.3);c.stroke()}
      if(z.roads&&!z.fade){c.setLineDash([3,3]);c.strokeStyle='#6a4a2a';c.lineWidth=1.2;for(const R of z.roads){c.beginPath();R.forEach((q,i)=>i?c.lineTo(x+q[0]*sc,y+q[1]*sc):c.moveTo(x+q[0]*sc,y+q[1]*sc));c.stroke()}c.setLineDash([])}
      else if(z.roads){c.setLineDash([3,4]);c.strokeStyle='#6a4a2a';c.lineWidth=1.2;for(const R of z.roads){c.beginPath();R.forEach((q,i)=>i?c.lineTo(x+q[0]*sc,y+q[1]*sc):c.moveTo(x+q[0]*sc,y+q[1]*sc));c.stroke()}c.setLineDash([])}
      for(const it of mapIcons(z))mapIcon(c,it,x+it.x*cw,y+it.y*ch,u);
      if(z.dark){c.fillStyle='#0006';c.fillRect(x,y,cw,ch)}
      if(z.fountain){c.beginPath();c.arc(x+z.fountain.x*sc,y+z.fountain.y*sc,Math.max(3,cw*0.03),0,7);c.fillStyle='#4fa3c9';c.fill();c.strokeStyle='#2a1a0a';c.lineWidth=1;c.stroke()}
    }else{c.fillStyle='#7a5c3488';c.fillRect(x,y,cw,ch);c.fillStyle='#4a331e99';c.font=`700 ${Math.round(ch*0.34)}px Cinzel`;c.fillText('?',x+cw/2,y+ch*0.62)}
    c.restore();
    c.strokeStyle=k===G.zid?'#8a1a22':'#4a332033';c.lineWidth=k===G.zid?3:1;c.setLineDash(k===G.zid?[]:[2,5]);c.strokeRect(x+1,y+1,cw-2,ch-2);c.setLineDash([]);
    if(seen){const nn=z.n;cx[nn]=(cx[nn]||0)+x+cw/2;cy[nn]=(cy[nn]||0)+y+ch/2;nm[nn]=(nm[nn]||0)+1;
      const gap=(z.lvl||1)-S.lvl,lc=gap<=0?'#1f6b1a':gap<=2?'#8a5a00':'#9a1a10',fs=Math.max(9,Math.round(cw*0.08));c.font=`700 ${fs}px Alegreya Sans`;c.lineWidth=3;c.strokeStyle='#f3e6c8';c.textAlign='right';const t2=`Niv. ${z.lvl}`;c.strokeText(t2,x+cw-5,y+ch-5);c.fillStyle=lc;c.fillText(t2,x+cw-5,y+ch-5);c.textAlign='center';
      const ic=[];if(z.boss&&!S.cleared[k])ic.push(['☠','#9a1a10']);if(S.cleared[k])ic.push(['✓','#1f6b1a']);
      ic.forEach(([t,col],i)=>{c.fillStyle=col;c.font=`700 ${Math.max(12,Math.round(cw*0.11))}px Alegreya Sans`;c.textAlign='left';c.fillText(t,x+6+i*18,y+ch*0.2);c.textAlign='center'})}}
  // noms des lieux (un seul nom par lieu, même s'il couvre plusieurs zones)
  for(const nn in nm){const fs=Math.max(8,Math.round(cw*0.085));c.font=`700 ${fs}px Cinzel`;c.lineWidth=3.5;c.strokeStyle='#f3e6c8';c.lineJoin='round';const X=cx[nn]/nm[nn],Y=cy[nn]/nm[nn]+ch*0.12;
    let lines=[nn];if(c.measureText(nn).width>cw*0.92&&nn.includes(' ')){const w=nn.split(' ');let best=1,bd=1e9;for(let i=1;i<w.length;i++){const d=Math.abs(w.slice(0,i).join(' ').length-w.slice(i).join(' ').length);if(d<bd){bd=d;best=i}}lines=[w.slice(0,best).join(' '),w.slice(best).join(' ')]}
    lines.forEach((t,i)=>{const yy=Y+(i-(lines.length-1)/2)*(fs+1);c.strokeText(t,X,yy);c.fillStyle='#1a0e04';c.fillText(t,X,yy)})}
  // le héros : un écu, comme sur la carte d'origine
  {const zz=G.l.hidden?ZD[(G.l.portals&&G.l.portals[0]&&G.l.portals[0].to)||G.zid]:G.l,hx=ox+(zz.c+(G.l.hidden?0.5:G.p.x/WW))*cw,hy=oy+(zz.r+(G.l.hidden?0.5:G.p.y/WH))*ch,pu=1+0.12*Math.sin(G.t*6);
    c.save();c.translate(hx,hy);c.scale(pu,pu);c.beginPath();c.moveTo(-9,-11);c.lineTo(9,-11);c.lineTo(9,2);c.quadraticCurveTo(9,10,0,14);c.quadraticCurveTo(-9,10,-9,2);c.closePath();c.fillStyle='#14141c';c.fill();c.strokeStyle='#f3e6c8';c.lineWidth=2;c.stroke();
    c.beginPath();c.moveTo(-5,-7);c.lineTo(5,-7);c.lineTo(5,1);c.quadraticCurveTo(5,6,0,9);c.quadraticCurveTo(-5,6,-5,1);c.closePath();c.strokeStyle='#f2c14e';c.lineWidth=1.5;c.stroke();c.restore()}
  c.fillStyle='#2a1a0a';c.font=`${Math.max(12,Math.round(cw*0.09))}px Alegreya Sans`;c.textAlign='center';
  c.fillText(`${S.test?'Clic : se téléporter · M : fermer':'● M ou clic pour fermer'} · Niveau ${S.lvl} · ${S.pts} étoiles gagnées · ${Object.keys(S.visited).filter(k=>!ZD[k]?.hidden).length}/${COLS*ROWS} zones découvertes`,vw/2,oy+ch*ROWS+26)}

function shape(n,fill,stroke,sw){
  const r=R[n.t],x=n.x,y=n.y;
  if(n.t==='a')return `<polygon points="${x},${y-r*1.25} ${x+r*1.25},${y} ${x},${y+r*1.25} ${x-r*1.25},${y}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  if(n.t==='m')return `<rect x="${x-r}" y="${y-r}" width="${r*2}" height="${r*2}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  if(n.t==='l'){let p='';for(let i=0;i<16;i++){const rr=i%2?r*0.55:r*1.25,an=i*Math.PI/8-Math.PI/2;p+=`${x+rr*Math.cos(an)},${y+rr*Math.sin(an)} `}return `<polygon points="${p}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`}
  if(n.t==='o')return `<rect x="${x-6}" y="${y-r-9}" width="12" height="12" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  if(n.t==='k')return `<circle cx="${x}" cy="${y}" r="${r+8}" fill="none" stroke="${stroke}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}

function drawSkillTree(){
  let ed='',nd='',lb='';
  const nodes=visibleSkills();
  for(const n of nodes)for(const q of n.req){const p=B[q];if(n.far.includes(q)||isHidden(p))continue;const on=has(n.id)&&has(q);const col=on?COL[n.c]:(n.t==='m'?'#af9160':n.all?'#2cc6b27a':'#4a4456');ed+=`<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${col}" stroke-width="${on?5:3}" ${n.all||n.t==='m'?'stroke-dasharray="10 8"':''} stroke-linecap="round"/>`}
  for(const n of nodes){
    const o=has(n.id),av=canBuy(n),lg=n.t==='l',col=lg?GOLD:COL[n.c];
    const fill=o?col:(av?'#1e1b26':'#211e29'),stroke=o?'#f6efe2':(av?col:(lg?'#7a6532':'#4a4456')),sw=o?2.5:(av?4:2.5);
    const r=R[n.t]*(n.t==='a'||n.t==='l'?1.25:1)+(n.t==='k'?8:0);
    nd+=`<g class="nd${av?' av':''}" data-id="${n.id}">${n.id===sel?`<circle cx="${n.x}" cy="${n.y}" r="${r+9}" fill="none" stroke="#f6efe2" stroke-width="2.5" stroke-dasharray="4 5"/>`:''}${shape(n,fill,stroke,sw)}<circle cx="${n.x}" cy="${n.y}" r="${r+10}" fill="transparent"/></g>`;
    lb+=`<text class="lbl${n.t==='e'||n.t==='r'?' e':''}" x="${n.x}" y="${n.y+r+21}" fill="${o?'#f6efe2':(av?col:(lg?'#b89a4e':'#8d8597'))}">${n.name}</text>`;
  }
  const route=selectedRoute(sel);
  const links=[...(route?.edges||[])].map(edge=>{
    const [p,q]=edge.split('>').map(k=>B[k]);
    if(isHidden(p)||isHidden(q))return '';
    return '<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+'" stroke="#ffe39a" stroke-width="7" '+(q.t==='m'?'stroke-dasharray="10 8" ':'')+'stroke-linecap="round"/>';
  }).join('');
  sv.innerHTML=`<g>${ed}</g><g pointer-events="none">${links}</g><g>${nd}</g><g>${lb}</g>`;
}

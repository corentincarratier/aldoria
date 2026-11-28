// Décor et fonds de région. Les obstacles et les passages sont fournis par le monde.
function drawTerrain(ctx,l){
  const t=terrain(l),brules=(S.burnt?.[l.id]||[]).length;
  const personnalise=t.rocks.some(o=>o.h?.apparenceGodot);
  if(G.fires?.length||personnalise||BRUNE.sheets.size<7){peindreTerrain(ctx,l);return}
  if(!decorEnMemoire||decorEnMemoire.terrain!==t||decorEnMemoire.brules!==brules){
    const canvas=decorEnMemoire?.canvas||document.createElement('canvas');
    canvas.width=WW;canvas.height=WH;
    peindreTerrain(canvas.getContext('2d'),l,true);
    decorEnMemoire={terrain:t,brules,canvas,feux:t.deco.filter(d=>d.kind==='fire')};
  }
  ctx.drawImage(decorEnMemoire.canvas,0,0);
  for(const d of decorEnMemoire.feux)drawDeco(ctx,d);
}
function peindreTerrain(ctx,l,fixe=false){
  const T=terrain(l),rnd=seeded(7);
  BRUNE.alentours(ctx,l);
  for(const d of T.deco||[])if(!fixe||d.kind!=='fire')drawDeco(ctx,d);
  for(const f of T.forests){const dead=isBurnt(l,f),F=!dead&&G&&G.fires&&G.fires.find(x=>x.ref===f);ctx.beginPath();for(let k=0;k<64;k++){const a=k*Math.PI/32,r=groveRadius(f,a),x=f.x+r*Math.cos(a),y=f.y+r*Math.sin(a);if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle=dead?'#14100d99':(FORESTFILL[f.style]||'#1f4a2a99');ctx.fill();
    const n=Math.round(f.r*f.r/350);for(let i=0;i<n;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*groveRadius(f,a)*0.94,x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d;
      if(dead||(F&&Math.hypot(x-F.ox,y-F.oy)<F.t*WALK)){if(BRUNE.tree(ctx,'dead',x,y,i))continue;ctx.fillStyle=i%2?'#241b17':'#1b1411';ctx.fillRect(x-1.5,y-12,3,18);ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x-7,y-1);ctx.moveTo(x,y-9);ctx.lineTo(x+6,y-4);ctx.strokeStyle='#241b17';ctx.lineWidth=1.5;ctx.stroke();continue}
      drawTree(ctx,f.style==='mixed'?['pine','oak','pine','birch'][i%4]:(f.style||'pine'),x,y,i)}}
  for(const b of T.bridges||[]){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.ang);if(BRUNE.bridge(ctx,b.w+9,b.len+6)){ctx.restore();continue}ctx.fillStyle='#00000030';ctx.fillRect(-b.w/2+4,-b.len/2+6,b.w,b.len);ctx.fillStyle='#7a6648';ctx.fillRect(-b.w/2,-b.len/2,b.w,b.len);ctx.strokeStyle='#4a3a28';ctx.lineWidth=2.5;for(let q=-b.len/2+8;q<b.len/2;q+=14){ctx.beginPath();ctx.moveTo(-b.w/2,q);ctx.lineTo(b.w/2,q);ctx.stroke()}ctx.fillStyle='#5a4630';ctx.fillRect(-b.w/2-4,-b.len/2,6,b.len);ctx.fillRect(b.w/2-2,-b.len/2,6,b.len);
    for(const side of [-1,1])for(const end of [-1,1]){
      const px=side*b.w/2,py=end*(b.len/2-4);
      ctx.fillStyle='#41382c';ctx.fillRect(px-4,py-4,8,8);
      ctx.fillStyle='#bc9c70';ctx.fillRect(px-3,py-4,6,3);
    }
    ctx.restore()}
  drawBorders(ctx,l);drawGates(ctx,l);
  for(const k of T.rocks){
    if(k.inv)continue;
    if(BRUNE.rock(ctx,k,l)){
      if(k.kind==='thouse'&&k.h?.cls){
        ctx.save();ctx.fillStyle=COL[k.h.cls[0]]||GOLD;ctx.strokeStyle='#433527';
        ctx.fillRect(k.x-6,k.y+2,12,12);ctx.strokeRect(k.x-6,k.y+2,12,12);ctx.restore();
      }
      continue;
    }
    if(k.kind==='house'&&!k.v&&BRUNE.house(ctx,{...k,v:'cottage'},l))continue;
    if(k.kind==='cactus'){drawCactus(ctx,k);continue}
    if(k.kind==='deadtree'){ctx.save();ctx.translate(k.x,k.y+8);ctx.scale(1.8,1.8);drawTree(ctx,'dead',0,0,0);ctx.restore();continue}
    if(k.kind==='tent'){drawTent(ctx,k);continue}
    if(k.kind==='barrel'||k.kind==='crate'){drawBarrel(ctx,k);continue}
    if(k.kind==='house'&&k.v){drawHouse(ctx,k,l);continue}
    if(k.kind==='spike'){drawSpike(ctx,k);continue}
    if(k.kind==='water'){blobPath(ctx,k.x,k.y,k.r+6,k.x*3+k.y,7,0.2);ctx.fillStyle='#2d6d8f';ctx.fill();blobPath(ctx,k.x-k.r*0.1,k.y-k.r*0.1,k.r*0.6,k.x+k.y,6,0.2);ctx.fillStyle='#3a86a8';ctx.fill();continue}
    ctx.beginPath();ctx.ellipse(k.x+4,k.y+k.r*0.7,k.r,k.r*0.35,0,0,7);ctx.fillStyle='#0006';ctx.fill();
    if(k.kind==='hedge'){blobPath(ctx,k.x,k.y,k.r,k.x+k.y*2,7,0.25);ctx.fillStyle='#24452b';ctx.fill();blobPath(ctx,k.x-k.r*0.25,k.y-k.r*0.25,k.r*0.6,k.x*2+k.y,6,0.25);ctx.fillStyle='#2f5a36';ctx.fill();continue}
    if(k.kind==='crystal'){ctx.beginPath();ctx.moveTo(k.x,k.y-k.r*1.3);ctx.lineTo(k.x+k.r*0.7,k.y-k.r*0.1);ctx.lineTo(k.x+k.r*0.35,k.y+k.r*0.7);ctx.lineTo(k.x-k.r*0.45,k.y+k.r*0.7);ctx.lineTo(k.x-k.r*0.75,k.y-k.r*0.2);ctx.closePath();ctx.fillStyle='#3f8fa8';ctx.fill();ctx.strokeStyle='#9fe8ff';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(k.x,k.y-k.r*1.3);ctx.lineTo(k.x+k.r*0.15,k.y+k.r*0.6);ctx.strokeStyle='#c8f6ff88';ctx.stroke();continue}
    if(k.kind==='gate'){ctx.beginPath();ctx.arc(k.x,k.y,k.r*0.8,0,7);ctx.fillStyle='#3a2050';ctx.fill();ctx.strokeStyle='#c99bff';ctx.lineWidth=3;ctx.stroke();continue}
    if(k.kind==='house'||k.kind==='thouse'){ctx.fillStyle='#5a4d3e';ctx.fillRect(k.x-k.r*0.8,k.y-k.r*0.5,k.r*1.6,k.r*1.1);ctx.beginPath();ctx.moveTo(k.x-k.r,k.y-k.r*0.45);ctx.lineTo(k.x,k.y-k.r*1.15);ctx.lineTo(k.x+k.r,k.y-k.r*0.45);ctx.closePath();ctx.fillStyle=k.h&&k.h.cls?ART.shade(COL[k.h.cls[0]],-0.45):'#3b2f28';ctx.fill();if(k.h&&k.h.cls){ctx.fillStyle='#1e1a16';ctx.fillRect(k.x-7,k.y+k.r*0.15,14,k.r*0.45);ctx.fillStyle='#ffd27a';ctx.fillRect(k.x-k.r*0.6,k.y-k.r*0.25,10,9);ctx.fillRect(k.x+k.r*0.6-10,k.y-k.r*0.25,10,9)}continue}
    if(k.kind==='pillar'){ctx.beginPath();ctx.arc(k.x,k.y,k.r*0.8,0,7);ctx.fillStyle='#6e6a74';ctx.fill();ctx.beginPath();ctx.arc(k.x,k.y,k.r*0.55,0,7);ctx.fillStyle='#8a8692';ctx.fill();continue}
    const col={cliff:'#2a2630',wall:'#7d7466',ice:'#b9dcef',lava:'#3a2520',rock:'#6b675f'}[k.kind]||'#6b675f';
    ctx.beginPath();ctx.moveTo(k.x-k.r,k.y+k.r*0.3);ctx.lineTo(k.x-k.r*0.6,k.y-k.r*0.7);ctx.lineTo(k.x+k.r*0.3,k.y-k.r);ctx.lineTo(k.x+k.r,k.y-k.r*0.1);ctx.lineTo(k.x+k.r*0.7,k.y+k.r*0.6);ctx.lineTo(k.x-k.r*0.5,k.y+k.r*0.7);ctx.closePath();ctx.fillStyle=col;ctx.fill();
    ctx.beginPath();ctx.moveTo(k.x-k.r*0.6,k.y-k.r*0.7);ctx.lineTo(k.x+k.r*0.3,k.y-k.r);ctx.lineTo(k.x+k.r*0.1,k.y-k.r*0.3);ctx.closePath();ctx.fillStyle='#ffffff22';ctx.fill();
    if(k.kind==='lava'){ctx.strokeStyle='#ff7a3a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(k.x-k.r*0.4,k.y);ctx.lineTo(k.x,k.y-k.r*0.4);ctx.lineTo(k.x+k.r*0.3,k.y+k.r*0.2);ctx.stroke()}}
}
function drawTree(c,sty,x,y,i){
  if(BRUNE.tree(c,sty,x,y,i))return;
  if(sty==='oak'){c.beginPath();c.ellipse(x+3,y+8,11,4,0,0,7);c.fillStyle='#0003';c.fill();c.fillStyle='#4a3a28';c.fillRect(x-2,y-2,4,10);for(const [dx,dy,r] of [[-6,-6,7],[6,-7,7],[0,-12,8],[0,-5,8]]){c.beginPath();c.arc(x+dx,y+dy,r,0,7);c.fillStyle=i%2?'#3f7a3a':'#356b33';c.fill()}c.beginPath();c.arc(x-3,y-13,5,0,7);c.fillStyle='#ffffff16';c.fill();return}
  if(sty==='birch'){c.fillStyle='#d8d4c8';c.fillRect(x-1.5,y-12,3,20);c.fillStyle='#2a2a2a';for(let k=0;k<3;k++)c.fillRect(x-1.5,y-9+k*6,3,1.2);c.beginPath();c.ellipse(x,y-14,8,10,0,0,7);c.fillStyle=i%2?'#6a9a3a':'#7aaa44';c.fill();return}
  if(sty==='dead'){c.strokeStyle='#2a241c';c.lineWidth=2.2;c.beginPath();c.moveTo(x,y+7);c.lineTo(x,y-10);c.moveTo(x,y-3);c.lineTo(x-8,y-9);c.moveTo(x,y-6);c.lineTo(x+7,y-13);c.moveTo(x-8,y-9);c.lineTo(x-11,y-8);c.stroke();return}
  if(sty==='snow'||sty==='pine'){
    c.fillStyle='#554936';c.fillRect(x-1.5,y+1,3,8);
    for(let j=0;j<3;j++){
      const w=10-j*2,base=y+5-j*5;
      c.beginPath();c.moveTo(x,base-11);c.lineTo(x+w,base-1);c.lineTo(x+2,base+1);c.lineTo(x-w,base);c.closePath();
      c.fillStyle=['#284e3d','#356346','#487453'][j];c.fill();
      if(sty==='snow'){
        c.beginPath();c.moveTo(x,base-11);c.lineTo(x+w*.66,base-4);
        c.lineTo(x+1,base-5);c.lineTo(x-w*.66,base-3);c.closePath();
        c.fillStyle='#d8e7e5';c.fill();
      }
    }
    return;
  }
  c.beginPath();c.ellipse(x+3,y+7,8,3,0,0,7);c.fillStyle='#0003';c.fill();c.fillStyle='#4a3626';c.fillRect(x-1.5,y+3,3,5);
  for(let k=0;k<3;k++){const w=10-k*2.2,yy=y+4-k*7;c.beginPath();c.moveTo(x-w,yy);c.lineTo(x,yy-11);c.lineTo(x+w,yy);c.closePath();c.fillStyle=k===0?(i%2?'#2a6034':'#245230'):k===1?(i%2?'#2f6b3a':'#285c32'):(i%2?'#37783f':'#2f6b3a');c.fill()}
  c.beginPath();c.moveTo(x,y-14);c.lineTo(x+3,y-8);c.lineTo(x,y-9);c.closePath();c.fillStyle='#ffffff14';c.fill()}
function drawCactus(c,k){const x=k.x,y=k.y,s=k.v>0.5?1:0.85;c.beginPath();c.ellipse(x+4,y+10,12,5,0,0,7);c.fillStyle='#0004';c.fill();c.fillStyle='#4a8a4a';c.beginPath();c.roundRect(x-5*s,y-26*s,10*s,38*s,5);c.fill();c.beginPath();c.roundRect(x-16*s,y-14*s,6*s,16*s,3);c.fill();c.fillRect(x-16*s,y-4*s,12*s,5*s);c.beginPath();c.roundRect(x+10*s,y-20*s,6*s,18*s,3);c.fill();c.fillRect(x+4*s,y-8*s,12*s,5*s);c.strokeStyle='#d8e8b0';c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(x-3,y-22*s+i*7);c.lineTo(x-6,y-24*s+i*7);c.moveTo(x+3,y-22*s+i*7);c.lineTo(x+6,y-24*s+i*7);c.stroke()}}
function drawTent(c,k){const x=k.x,y=k.y,r=k.r,col=['#a8432f','#c9a24a','#3a6a8a'][Math.floor(k.v||0)%3];c.beginPath();c.ellipse(x+5,y+r*0.5,r*1.1,r*0.3,0,0,7);c.fillStyle='#0004';c.fill();c.beginPath();c.moveTo(x-r,y+r*0.5);c.lineTo(x,y-r*1.1);c.lineTo(x+r,y+r*0.5);c.closePath();c.fillStyle=col;c.fill();c.beginPath();c.moveTo(x,y-r*1.1);c.lineTo(x+r,y+r*0.5);c.lineTo(x+r*0.1,y+r*0.5);c.closePath();c.fillStyle='#0003';c.fill();c.fillStyle='#1e1a16';c.beginPath();c.moveTo(x-r*0.22,y+r*0.5);c.lineTo(x,y-r*0.15);c.lineTo(x+r*0.22,y+r*0.5);c.fill();c.strokeStyle='#e8dcc0';c.lineWidth=2;c.beginPath();c.moveTo(x,y-r*1.1);c.lineTo(x,y-r*1.4);c.stroke();c.fillStyle='#111';c.fillRect(x,y-r*1.4,14,8)}
function drawBarrel(c,k){const x=k.x,y=k.y,r=k.r;c.beginPath();c.ellipse(x+3,y+r*0.9,r,r*0.4,0,0,7);c.fillStyle='#0004';c.fill();if(k.kind==='crate'){c.fillStyle='#8a6a3a';c.fillRect(x-r,y-r,r*2,r*2);c.strokeStyle='#5a4220';c.lineWidth=2;c.strokeRect(x-r,y-r,r*2,r*2);c.beginPath();c.moveTo(x-r,y-r);c.lineTo(x+r,y+r);c.moveTo(x+r,y-r);c.lineTo(x-r,y+r);c.stroke();return}c.fillStyle='#7a5530';c.beginPath();c.roundRect(x-r*0.8,y-r,r*1.6,r*2,5);c.fill();c.strokeStyle='#3a2a18';c.lineWidth=2;for(const dy of[-0.45,0.45]){c.beginPath();c.moveTo(x-r*0.8,y+dy*r);c.lineTo(x+r*0.8,y+dy*r);c.stroke()}c.fillStyle='#9a7040';c.beginPath();c.ellipse(x,y-r,r*0.8,r*0.3,0,0,7);c.fill()}
function drawDeco(c,d){const x=d.x,y=d.y,v=d.v||0,t=G?G.t:0;
  if(BRUNE.prop(c,d,t))return;
  switch(d.kind){
   case 'tuft':c.strokeStyle='#5f8a46aa';c.lineWidth=1.6;c.beginPath();for(let i=-1;i<=1;i++){c.moveTo(x+i*3,y+3);c.lineTo(x+i*4-2+v*3,y-6+Math.abs(i)*2)}c.stroke();break;
   case 'reeds':c.strokeStyle='#6a7a3a';c.lineWidth=1.8;c.beginPath();for(let i=-2;i<=2;i++){c.moveTo(x+i*3,y+4);c.lineTo(x+i*3+v*4-2,y-14+Math.abs(i)*2)}c.stroke();c.fillStyle='#5a4a2a';c.fillRect(x+v*3-1,y-18,3,6);break;
   case 'bones':c.strokeStyle='#e8e0cc';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(x-9,y-2);c.lineTo(x+8,y+3);c.moveTo(x-6,y+5);c.lineTo(x+7,y-5);c.stroke();c.beginPath();c.arc(x+11*(v>0.5?1:-1),y-2,4,0,7);c.fillStyle='#e8e0cc';c.fill();break;
   case 'dune':c.fillStyle='#00000018';c.beginPath();c.ellipse(x+8,y+6,60+v*30,12,0,0,7);c.fill();c.fillStyle='#ffffff22';c.beginPath();c.ellipse(x,y,56+v*30,14,0,Math.PI,TAU);c.fill();break;
   case 'shell':c.fillStyle='#f4e8d0';c.beginPath();c.ellipse(x,y,4,3,v*3,0,7);c.fill();c.strokeStyle='#c8a888';c.lineWidth=1;c.stroke();break;
   case 'driftwood':c.strokeStyle='#8a7a62';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x-22,y+2);c.lineTo(x+20,y-4+v*6);c.stroke();break;
   case 'stump':c.fillStyle='#5a4630';c.beginPath();c.ellipse(x,y,9,6,0,0,7);c.fill();c.fillStyle='#a88a5a';c.beginPath();c.ellipse(x,y-2,7,4,0,0,7);c.fill();break;
   case 'mushroom':c.fillStyle='#e8dcc8';c.fillRect(x-1,y-2,3,6);c.fillStyle=v>0.5?'#c8483a':'#d8a85a';c.beginPath();c.ellipse(x,y-3,6,4,0,Math.PI,TAU);c.fill();break;
   case 'snowtuft':c.fillStyle='#ffffffcc';c.beginPath();c.ellipse(x,y,7+v*5,4,0,0,7);c.fill();c.fillStyle='#b8cad866';c.beginPath();c.ellipse(x+2,y+2,5,2.5,0,0,7);c.fill();break;
   case 'crack':c.strokeStyle='#120a08';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+12+v*14,y+8);c.lineTo(x+22+v*10,y+2);c.lineTo(x+34,y+14);c.stroke();c.strokeStyle='#ff7a2a66';c.lineWidth=1.3;c.stroke();break;
   case 'banner':c.fillStyle='#4a3830';c.fillRect(x-1,y-26,3,36);c.fillStyle='#8a1a22';c.beginPath();c.moveTo(x+2,y-26);c.lineTo(x+22,y-22);c.lineTo(x+16,y-14);c.lineTo(x+22,y-6);c.lineTo(x+2,y-10);c.closePath();c.fill();break;
   case 'fire':{const fl=0.7+0.3*Math.sin(t*9+x);c.fillStyle='#00000030';c.beginPath();c.ellipse(x,y+6,16,6,0,0,7);c.fill();c.fillStyle='#3a2a20';for(let i=0;i<5;i++){const a=i*1.26;c.fillRect(x+Math.cos(a)*10-3,y+Math.sin(a)*5,6,4)}c.fillStyle='#ff7a2a';c.beginPath();c.moveTo(x-7,y+3);c.quadraticCurveTo(x,y-22*fl,x+7,y+3);c.fill();c.fillStyle='#ffd27a';c.beginPath();c.moveTo(x-3,y+3);c.quadraticCurveTo(x,y-11*fl,x+3,y+3);c.fill();c.globalAlpha=0.16;c.beginPath();c.arc(x,y,70,0,7);c.fillStyle='#ff9a3a';c.fill();c.globalAlpha=1;break}
   case 'throne':{c.fillStyle='#00000040';c.beginPath();c.ellipse(x,y+30,60,14,0,0,7);c.fill();c.fillStyle='#3a1218';c.fillRect(x-54,y-6,108,34);c.fillStyle='#6a2030';c.fillRect(x-38,y-70,76,80);c.fillStyle='#8a2a3a';c.fillRect(x-30,y-62,60,62);c.fillStyle='#d8b24a';c.fillRect(x-42,y-76,12,26);c.fillRect(x+30,y-76,12,26);c.beginPath();c.moveTo(x-12,y-78);c.lineTo(x,y-96);c.lineTo(x+12,y-78);c.fill();break}
   case 'hole':{c.fillStyle='#00000050';c.beginPath();c.ellipse(x,y+6,34,18,0,0,7);c.fill();c.fillStyle='#050305';c.beginPath();c.ellipse(x,y,28,15,0,0,7);c.fill();c.strokeStyle='#4a3a34';c.lineWidth=4;c.stroke();break}
   case 'stairs':{c.fillStyle='#1a1216';c.fillRect(x-30,y-24,60,48);c.fillStyle='#3a3036';for(let i=0;i<4;i++)c.fillRect(x-26+i*3,y-20+i*10,52-i*6,6);break}
   case 'cave':{c.fillStyle='#00000040';c.beginPath();c.ellipse(x,y+12,50,16,0,0,7);c.fill();c.fillStyle='#4a4640';c.beginPath();c.ellipse(x,y,48,34,0,Math.PI,TAU);c.lineTo(x+48,y+14);c.lineTo(x-48,y+14);c.fill();c.fillStyle='#050408';c.beginPath();c.ellipse(x,y+4,30,22,0,Math.PI,TAU);c.lineTo(x+30,y+14);c.lineTo(x-30,y+14);c.fill();break}
  }}
const imagesEditeur=new Map();
function dessinerApparence(c,element,x,y){
  const skin=element?.apparenceGodot;
  if(!skin)return false;
  if(!imagesEditeur.has(skin.src)){
    const image=new Image();image.src=skin.src;imagesEditeur.set(skin.src,image);
  }
  const image=imagesEditeur.get(skin.src);
  if(!image.complete||!image.naturalWidth)return false;
  c.save();c.translate(x+skin.x,y+skin.y);c.scale(skin.sx,skin.sy);
  c.drawImage(image,-image.naturalWidth/2,-image.naturalHeight/2);c.restore();return true;
}
function drawHouse(c,k,zone){if(dessinerApparence(c,k.h,k.x,k.y+(k.dy||0)))return;const x=k.x,y=k.y+(k.dy||0),r=k.v==='forge'?50:k.r,v=k.v,t=G?G.t:0;
  if(BRUNE.house(c,k,zone))return;
  c.beginPath();c.ellipse(x+6,y+r*0.62,r*0.95,r*0.22,0,0,7);c.fillStyle='#00000038';c.fill();
  const win=(wx,wy,w=10,h=9)=>{c.fillStyle='#2a2018';c.fillRect(wx-1,wy-1,w+2,h+2);c.fillStyle='#ffd27a';c.fillRect(wx,wy,w,h);c.fillStyle='#2a2018';c.fillRect(wx+w/2-1,wy,2,h)};
  const door=(dx,dy,w,h,col='#3a2616')=>{c.fillStyle=col;c.fillRect(dx-w/2,dy,w,h);c.fillStyle='#c9a24a';c.fillRect(dx+w/4,dy+h/2,2,2)};
  const chimney=(cx0,cy0,smoke)=>{c.fillStyle='#6a5a50';c.fillRect(cx0-5,cy0-16,10,18);c.fillStyle='#3a302a';c.fillRect(cx0-6,cy0-18,12,4);if(smoke){for(let i=0;i<3;i++){const k2=((t*0.4+i/3)%1);c.globalAlpha=0.35*(1-k2);c.beginPath();c.arc(cx0+Math.sin(t+i)*4+k2*10,cy0-22-k2*34,4+k2*8,0,7);c.fillStyle='#bdb6ae';c.fill()}c.globalAlpha=1}};
  if(v==='cottage'||v==='cottage2'){const W=r*1.5,H=r*1.0,roof=v==='cottage'?'#8a3a2a':'#3e5a6a';
    c.fillStyle=v==='cottage'?'#d8c8a8':'#c8b89a';c.fillRect(x-W/2,y-H*0.45,W,H);chimney(x+W*0.28,y-r*0.75,1);
    c.beginPath();c.moveTo(x-W/2-8,y-H*0.4);c.lineTo(x,y-r*1.15);c.lineTo(x+W/2+8,y-H*0.4);c.closePath();c.fillStyle=roof;c.fill();
    c.strokeStyle='#0003';c.lineWidth=2;for(let i=1;i<4;i++){c.beginPath();c.moveTo(x-W/2*(1-i*0.22),y-H*0.4-(r*0.75-H*0.4+H*0.4)*i*0.22);c.lineTo(x+W/2*(1-i*0.22),y-H*0.4-(r*0.75-H*0.4+H*0.4)*i*0.22);c.stroke()}
    // Colombages, rive de toit et jardinières.
    c.fillStyle='#594438';for(const side of [-1,1])c.fillRect(x+side*(W/2-3)-2,y-H*.39,4,H*.92);
    c.fillRect(x-W/2-5,y-H*.41,W+10,3);
    for(let row=1;row<=3;row++){
      const yy=y-r*1.15+row*r*.18,span=(W/2+8)*row*.18/.75;
      c.strokeStyle='#e4c6a14d';c.beginPath();c.moveTo(x-span,yy);c.lineTo(x+span,yy);c.stroke();
      for(let dx=-span+5;dx<span-2;dx+=9){c.fillStyle='#241e252e';c.fillRect(x+dx,yy-3,1,3)}
    }
    for(const wx of [x-W*.38,x+W*.38-10]){const wy=y-H*.15+10;c.fillStyle='#754939';c.fillRect(wx-1,wy,12,3);
      for(let j=0;j<4;j++){c.fillStyle=j%2?'#b7836d':'#768753';c.fillRect(wx+j*3,wy-2-j%2,3,3)}}
    door(x,y+H*0.1,12,H*0.45);win(x-W*0.38,y-H*0.15);win(x+W*0.38-10,y-H*0.15);return}
  if(v==='long'){const W=r*2.1,H=r*0.85;c.fillStyle='#b8a890';c.fillRect(x-W/2,y-H*0.4,W,H);
    c.beginPath();c.moveTo(x-W/2-6,y-H*0.35);c.lineTo(x-W/2+16,y-r*0.95);c.lineTo(x+W/2-16,y-r*0.95);c.lineTo(x+W/2+6,y-H*0.35);c.closePath();c.fillStyle='#4a5260';c.fill();
    c.strokeStyle='#ffffff18';c.lineWidth=1.5;for(let i=-W/2+12;i<W/2-8;i+=12){c.beginPath();c.moveTo(x+i,y-r*0.92);c.lineTo(x+i-4,y-H*0.38);c.stroke()}
    door(x-W*0.12,y+H*0.05,12,H*0.5);win(x-W*0.38,y-H*0.18);win(x+W*0.1,y-H*0.18);win(x+W*0.3,y-H*0.18);return}
  if(v==='tower'){const W=r*1.1,H=r*1.5;c.fillStyle='#8a8478';c.fillRect(x-W/2,y-H*0.55,W,H);c.strokeStyle='#0002';c.lineWidth=1;for(let yy=y-H*0.5;yy<y+H*0.45;yy+=9){c.beginPath();c.moveTo(x-W/2,yy);c.lineTo(x+W/2,yy);c.stroke()}
    c.beginPath();c.moveTo(x-W/2-6,y-H*0.52);c.lineTo(x,y-r*1.75);c.lineTo(x+W/2+6,y-H*0.52);c.closePath();c.fillStyle='#2e3a5a';c.fill();
    c.beginPath();c.arc(x,y-H*0.22,5,0,7);c.fillStyle='#ffd27a';c.fill();door(x,y+H*0.12,12,H*0.33);return}
  if(v==='thatch'){c.beginPath();c.ellipse(x,y+r*0.05,r*0.85,r*0.55,0,0,7);c.fillStyle='#a89070';c.fill();
    c.beginPath();c.ellipse(x,y-r*0.35,r*0.98,r*0.62,0,Math.PI,TAU);c.lineTo(x+r*0.98,y-r*0.2);c.lineTo(x-r*0.98,y-r*0.2);c.closePath();c.fillStyle='#c9a24a';c.fill();
    c.strokeStyle='#8a6a2a';c.lineWidth=1.4;for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(x+i*r*0.2,y-r*0.2);c.lineTo(x+i*r*0.12,y-r*0.9);c.stroke()}
    door(x,y+r*0.02,12,r*0.42,'#4a3020');return}
  if(v==='big'){const W=r*1.7,H=r*1.25;c.fillStyle='#e2d4b4';c.fillRect(x-W/2,y-H*0.5,W,H);c.strokeStyle='#5a3a22';c.lineWidth=3;c.strokeRect(x-W/2,y-H*0.5,W,H);
    c.beginPath();c.moveTo(x-W/2,y);c.lineTo(x+W/2,y);c.moveTo(x-W*0.2,y-H*0.5);c.lineTo(x-W*0.2,y+H*0.5);c.moveTo(x+W*0.2,y-H*0.5);c.lineTo(x+W*0.2,y+H*0.5);c.moveTo(x-W/2,y-H*0.5);c.lineTo(x-W*0.2,y);c.moveTo(x+W/2,y-H*0.5);c.lineTo(x+W*0.2,y);c.stroke();
    chimney(x-W*0.3,y-r*0.95,1);c.beginPath();c.moveTo(x-W/2-10,y-H*0.45);c.lineTo(x-W*0.25,y-r*1.3);c.lineTo(x+W*0.25,y-r*1.3);c.lineTo(x+W/2+10,y-H*0.45);c.closePath();c.fillStyle='#6a2a22';c.fill();
    win(x-W*0.38,y-H*0.38);win(x+W*0.3,y-H*0.38);win(x-W*0.38,y+H*0.12);win(x+W*0.3,y+H*0.12);door(x,y+H*0.08,14,H*0.42);return}
  if(v==='hut'){// Cabane de sorcière sur un soubassement de pierre.
    const W=r*1.5,base=y+r*.66;
    const stilts=zone.k==='swamp',deck=y+r*.35;
    if(stilts){
      c.fillStyle='#48392a';c.fillRect(x-W/2-3,deck-1,W+6,5);
      for(const offset of [-.44,-.19,.21,.44]){
        const px=x+offset*W;
        c.fillStyle='#44392c';c.fillRect(px-3,deck+2,6,base-deck);
        c.fillStyle='#856b4c';c.fillRect(px-2,deck+3,2,base-deck-5);
        c.beginPath();c.ellipse(px,base+2,7,2,0,0,7);c.fillStyle='#51614a';c.fill();
      }
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(x+side*7,deck);c.lineTo(x+side*11,base+5);
        c.lineWidth=3;c.strokeStyle='#50402f';c.stroke();
      }
      for(let j=0;j<4;j++){
        c.fillStyle=j%2?'#9a8057':'#86704f';c.fillRect(x-8-j,deck+2+j*(base-deck)/3,16+j*2,3);
      }
    }else{
    c.fillStyle='#4c493b';c.fillRect(x-W/2-1,y+r*.30,W+2,base-(y+r*.30));
    c.fillStyle='#77715a';for(let i=0;i<5;i++)c.fillRect(x-W/2+i*W/5,y+r*.37,W/5-2,r*.17);
    c.fillStyle='#88806a';c.fillRect(x-12,base-5,24,5);
    c.fillStyle='#696452';c.fillRect(x-15,base,30,4);
    }
    c.fillStyle='#5a4630';c.fillRect(x-W/2,y-r*0.4,W,r*0.75);c.strokeStyle='#2a1c10';c.lineWidth=2;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x+i*W/7,y-r*0.4);c.lineTo(x+i*W/7,y+r*0.35);c.stroke()}
    c.beginPath();c.moveTo(x-W/2-12,y-r*0.35);c.quadraticCurveTo(x-W*0.2,y-r*1.1,x+6,y-r*1.45);c.quadraticCurveTo(x+W*0.3,y-r*1.0,x+W/2+12,y-r*0.35);c.closePath();c.fillStyle='#6a5a2a';c.fill();c.strokeStyle='#3a300f';c.lineWidth=2;c.stroke();
    door(x,y-r*0.05,14,stilts?r*.4:r*.71-5,'#2a1a0e');c.fillStyle='#9fe8a0';c.beginPath();c.arc(x+W*0.36,y-r*0.1,5,0,7);c.fill();c.globalAlpha=0.2;c.beginPath();c.arc(x+W*0.36,y-r*0.1,22,0,7);c.fill();c.globalAlpha=1;
    c.strokeStyle='#d8d0b0';c.lineWidth=2;c.beginPath();c.moveTo(x-W/2-20,y+r*0.6);c.lineTo(x-W/2-20,y-r*0.2);c.stroke();c.fillStyle='#d8d0b0';c.beginPath();c.arc(x-W/2-20,y-r*0.28,6,0,7);c.fill();return}
  if(v==='forge'){// forge ouverte : un fond en pierre avec le foyer, deux poteaux et un auvent ; Brom travaille dessous
    const W=r*2.2,top=y-62,base=y+34;
    c.fillStyle='#8a7a62';c.beginPath();c.ellipse(x,base-4,W*0.55,16,0,0,7);c.fill();
    c.fillStyle='#5e5a55';c.fillRect(x-W*0.42,top,W*0.84,58);c.fillStyle='#4a4642';for(let i=0;i<6;i++)c.fillRect(x-W*0.42+((i*37)%(W*0.8)),top+6+(i*13)%44,18,9);
    const gl=0.6+0.4*Math.sin(t*5);c.fillStyle='#1a1210';c.beginPath();c.roundRect(x-W*0.34,top+18,40,34,[14,14,2,2]);c.fill();c.fillStyle=`rgba(255,${120+Math.round(60*gl)},40,${0.6+0.3*gl})`;c.beginPath();c.roundRect(x-W*0.34+6,top+30,28,20,[10,10,2,2]);c.fill();
    chimney(x-W*0.34+20,top-16,1);
    c.fillStyle='#3a3a40';c.fillRect(x+W*0.1,y+6,26,9);c.fillRect(x+W*0.1+8,y+15,10,12);
    c.fillStyle='#6a4a2a';c.fillRect(x-W*0.5,top-4,8,base-top);c.fillRect(x+W*0.5-8,top-4,8,base-top);
    c.beginPath();c.moveTo(x-W*0.6,top+2);c.lineTo(x-W*0.45,top-30);c.lineTo(x+W*0.45,top-30);c.lineTo(x+W*0.6,top+2);c.closePath();c.fillStyle='#4a3830';c.fill();
    c.fillStyle='#5a463a';for(let i=0;i<7;i++){const xx=x-W*0.55+i*W*0.18;c.beginPath();c.moveTo(xx,top+2);c.lineTo(xx+W*0.09,top-28);c.lineTo(xx+W*0.12,top-28);c.lineTo(xx+W*0.04,top+2);c.fill()}
    return}}
function drawSpike(c,k){const x=k.x,y=k.y,r=k.r,rnd=seeded(Math.round(x*7+y*13));
  c.beginPath();c.ellipse(x+4,y+r*0.55,r*1.05,r*0.35,0,0,7);c.fillStyle='#0005';c.fill();
  const n=2+Math.floor(rnd()*2);for(let i=0;i<n;i++){const ox=(i-(n-1)/2)*r*0.55+(rnd()-0.5)*6,h=r*(1.3+rnd()*0.9)*(i===Math.floor(n/2)?1.15:0.8),w=r*(0.42+rnd()*0.18),lean=(rnd()-0.5)*r*0.5;
    c.beginPath();c.moveTo(x+ox-w,y+r*0.45);c.lineTo(x+ox+lean,y+r*0.45-h);c.lineTo(x+ox+w,y+r*0.45);c.closePath();c.fillStyle=i%2?'#6f6a63':'#827c73';c.fill();
    c.beginPath();c.moveTo(x+ox+lean,y+r*0.45-h);c.lineTo(x+ox+w,y+r*0.45);c.lineTo(x+ox+w*0.25,y+r*0.45);c.closePath();c.fillStyle='#0002';c.fill();
    c.strokeStyle='#ffffff26';c.lineWidth=1.5;c.beginPath();c.moveTo(x+ox+lean,y+r*0.45-h);c.lineTo(x+ox-w*0.55,y+r*0.3);c.stroke()}}
function drawGates(c,z){for(const dir of z.gates||[]){const pa=passage(z,dir);if(!pa)continue;const horiz=dir==='n'||dir==='s';
  for(const sgn of[-1,1]){const t=pa.pos+sgn*(pa.half+36),d=58,x=horiz?t:(dir==='w'?d:WW-d),y=horiz?(dir==='n'?d:WH-d):t;
    if(BRUNE.draw(c,'architecture',8,x,y-14,108))continue;
    c.beginPath();c.ellipse(x+5,y+30,44,14,0,0,7);c.fillStyle='#0005';c.fill();
    c.fillStyle='#6a645a';c.fillRect(x-30,y-52,60,84);c.fillStyle='#7d766a';c.fillRect(x-30,y-52,60,18);c.fillStyle='#4a453e';for(let i=-30;i<30;i+=20)c.fillRect(x+i,y-62,12,12);
    c.fillStyle='#1a1612';c.fillRect(x-7,y-14,14,24);c.fillStyle='#8a1a22';c.fillRect(x-4,y-40,8,16)}}}
function drawBorders(c,z){
  if(!z.border)return;const t=G?G.t:0;
  for(const sg of z.border){if(sg.kind==='boulders')continue;const horiz=sg.dir==='n'||sg.dir==='s',pf=borderProf(z,sg),rnd=seeded(hashS(z.id+sg.dir+sg.a)+11);
    const P=(tt,d)=>{tt+=Math.min(30,Math.max(0,d))*.52*Math.sin(d/37+sg.dir.charCodeAt(0));return horiz?[tt,sg.dir==='n'?d:WH-d]:[sg.dir==='w'?d:WW-d,tt]};
    const band=(fn,fill)=>{c.beginPath();let q=P(sg.a,-4);c.moveTo(q[0],q[1]);for(let tt=sg.a;tt<=sg.b;tt+=8){q=P(tt,fn(tt));c.lineTo(q[0],q[1])}q=P(sg.b,fn(sg.b));c.lineTo(q[0],q[1]);q=P(sg.b,-4);c.lineTo(q[0],q[1]);c.closePath();c.fillStyle=fill;c.fill()};
    if(CLIFFPAL[sg.kind]){const CP=CLIFFPAL[sg.kind];
      band(tt=>pf(tt)+12,CP[0]);band(pf,CP[1]);band(tt=>pf(tt)*0.78,CP[2]);band(tt=>pf(tt)*0.45,CP[3]);
      const stone=BRUNE.texture(c,sg.kind==='volcanic'?11:sg.kind==='snowcliff'?8:sg.kind==='dunes'?4:sg.kind==='canyon'?13:9);if(stone){c.save();c.globalAlpha*=.52;band(pf,stone);c.restore()}
      for(let t=sg.a+3;t<sg.b-18;){
        const span=12+rnd()*22,end=Math.min(t+span,sg.b),mid=(t+end)/2,d=pf(mid);
        const crown=P(mid,d*(.38+.16*rnd())),foot=P(end,pf(end)*.9),ridge=P(t,pf(t)*.72);
        c.beginPath();c.moveTo(...ridge);c.lineTo(...crown);c.lineTo(...foot);c.closePath();
        c.fillStyle=rnd()<.5?CP[4]:CP[5];c.fill();
        c.beginPath();c.moveTo(...crown);c.lineTo(...foot);c.strokeStyle=CP[6];c.lineWidth=1.3;c.stroke();t=end;
      }
      if(sg.kind==='volcanic'){c.strokeStyle='#ff7a2a';c.lineWidth=2;for(let tt=sg.a+20;tt<sg.b;tt+=34+rnd()*40){const d=pf(tt);if(d<24)continue;const q=P(tt,d*(0.2+rnd()*0.5)),q2=P(tt+(rnd()-0.5)*26,d*(0.2+rnd()*0.5)+10);c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q2[0],q2[1]);c.stroke()}}
      if(sg.kind==='snowcliff'){c.fillStyle='#ffffffcc';for(let tt=sg.a+12;tt<sg.b;tt+=22+rnd()*26){const d=pf(tt);if(d<24)continue;const q=P(tt,d*0.3*(0.6+rnd()*0.5));c.beginPath();c.ellipse(q[0],q[1],7+rnd()*8,5+rnd()*4,rnd()*3,0,7);c.fill()}}}
    else if(sg.kind==='rampart'){band(tt=>pf(tt)+6,'#00000044');band(pf,'#5e584e');band(tt=>pf(tt)*0.7,'#7a7366');const masonry=BRUNE.texture(c,14);if(masonry){c.save();c.globalAlpha*=.7;band(pf,masonry);c.restore()}c.fillStyle='#8f887a';for(let tt=sg.a+8;tt<sg.b;tt+=30){const d=pf(tt);if(d<20)continue;const q=P(tt,d-4);c.fillRect(q[0]-8,q[1]-8,16,16)}c.strokeStyle='#3a362f';c.lineWidth=2;c.beginPath();for(let tt=sg.a;tt<=sg.b;tt+=10){const q=P(tt,pf(tt)*0.7);tt===sg.a?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}c.stroke()}
    else if(sg.kind==='river'){band(tt=>pf(tt)+8,'#7a6a4c');band(pf,'#2f7596');band(tt=>pf(tt)*0.55,'#276484');const water=BRUNE.texture(c,15);if(water){c.save();c.globalAlpha*=.4;band(pf,water);c.restore()}c.strokeStyle='#d8eef855';c.lineWidth=2;for(let tt=sg.a+20;tt<sg.b;tt+=60+rnd()*50){const q=P(tt,pf(tt)*(0.3+rnd()*0.4));c.beginPath();c.arc(q[0],q[1],7,Math.PI*1.1,Math.PI*1.9);c.stroke()}}
    else if(WOODPAL[sg.kind]){const WP=WOODPAL[sg.kind];
      if(!sg._needles){
      const crowns=[new Path2D(),new Path2D()];
      for(let tt=sg.a-8;tt<=sg.b+8;tt+=13){
        const depth=pf(tt);
        for(let row=0;row<depth;row+=17){
          const q=P(tt+rnd()*10,row+rnd()*12),size=12+rnd()*10;
          const crown=crowns[Math.floor(rnd()*2)];
          crown.moveTo(q[0],q[1]-size*1.45);
          for(const [dx,dy] of [[.65,-.32],[.38,-.41],[.88,.1],[.48,0],[1,.52],[0,.42],[-.91,.55],[-.55,.05],[-.8,.15],[-.42,-.38],[-.59,-.3]])crown.lineTo(q[0]+dx*size,q[1]+dy*size);
          crown.closePath();
        }
      }
      sg._needles=crowns}
      sg._needles.forEach((p,i)=>{c.fillStyle=WP[1+i];c.fill(p)})}
    else if(sg.kind==='sea'){
      const wet=tt=>pf(tt)-SAND,foam=0.5+0.5*Math.sin(t*1.3);
      band(tt=>pf(tt)+6,'#b8a27a');band(pf,'#d6c49a');band(tt=>wet(tt)+12,'#b9a57c');
      band(tt=>wet(tt)+3*Math.sin(t*1.3+tt/60),'#3a86a8');band(tt=>wet(tt)*0.6,'#2f7596');band(tt=>wet(tt)*0.3,'#276484');
      c.strokeStyle=`rgba(240,250,255,${0.45+0.3*foam})`;c.lineWidth=3;c.beginPath();for(let tt=sg.a;tt<=sg.b;tt+=8){const q=P(tt,wet(tt)+3*Math.sin(t*1.3+tt/60)+1);tt===sg.a?c.moveTo(q[0],q[1]):c.lineTo(q[0],q[1])}c.stroke();
      c.strokeStyle='#d8eef855';c.lineWidth=2;for(let tt=sg.a+30;tt<sg.b;tt+=70+rnd()*60){const d=wet(tt)*(0.25+rnd()*0.45),q=P(tt+Math.sin(t*0.6+tt)*10,d);c.beginPath();if(horiz)c.arc(q[0],q[1]+6,9,Math.PI*1.15,Math.PI*1.85);else c.arc(q[0]+6,q[1],9,Math.PI*0.65,Math.PI*1.35);c.stroke()}
      for(let tt=sg.a+20;tt<sg.b;tt+=40+rnd()*50){const q=P(tt,pf(tt)-SAND*(0.2+rnd()*0.6));c.beginPath();c.ellipse(q[0],q[1],2.5+rnd()*2,1.8,rnd()*3,0,7);c.fillStyle='#efe4c8';c.fill()}}}}
/* routes pavées et place, dessinées une fois sur un calque de la taille de la zone */
const PATCHCOL={grass:['#527a3c','#456a32'],sand:['#d3b97e','#c2a566'],dirt:['#6e5c40','#5e4e36'],rock:['#5f5b53','#504c45'],snow:['#f0f5f9','#dde8ef'],swamp:['#2f3d2b','#273423'],ash:['#3c3430','#2f2926'],lava:['#b02a10','#7a1a08']};
// Dessin en pixels de deux unités. Les branches d'un même matériau partagent leur surface.
function paintPaths(ctx,z,lines,width,material,plaza=null,fade=false){
  if(!lines.length&&!plaza)return;
  const step=2,cols=Math.ceil(WW/step),rows=Math.ceil(WH/step);
  const depth=new Float32Array(cols*rows);depth.fill(-999);
  const seed=hashS(z.id+material);
  function grain(x,y){
    let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;
    h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
  }
  function noise(x,y,size){
    const u=x/size,v=y/size,i=Math.floor(u),j=Math.floor(v);
    let a=u-i,b=v-j;a*=a*(3-2*a);b*=b*(3-2*b);
    const top=grain(i,j)*(1-a)+grain(i+1,j)*a;
    return top*(1-b)+(grain(i,j+1)*(1-a)+grain(i+1,j+1)*a)*b;
  }
  function segment(a,b,r,remaining){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),pad=r+14;
    const minX=Math.max(0,Math.floor((Math.min(a[0],b[0])-pad)/step)),maxX=Math.min(cols-1,Math.ceil((Math.max(a[0],b[0])+pad)/step));
    const minY=Math.max(0,Math.floor((Math.min(a[1],b[1])-pad)/step)),maxY=Math.min(rows-1,Math.ceil((Math.max(a[1],b[1])+pad)/step));
    for(let j=minY;j<=maxY;j++)for(let i=minX;i<=maxX;i++){
      const x=i*step-a[0],y=j*step-a[1],t=len?Math.max(0,Math.min(1,(x*dx+y*dy)/(len*len))):0;
      let d=r-Math.hypot(x-t*dx,y-t*dy);
      if(typeof remaining==='number'&&remaining<160){const worn=Math.max(0,1-(remaining+(1-t)*len)/160);
        d-=worn*(r*.55+(1-noise(x+a[0],y+a[1],26))*r*1.15);
      }
      const k=j*cols+i;if(d>depth[k])depth[k]=d;
    }
  }
  for(const line of lines){
    let remaining=0;
    for(let i=line.length-1;i>0;i--){const a=line[i-1],b=line[i];segment(a,b,width/2,fade?remaining:null);remaining+=Math.hypot(b[0]-a[0],b[1]-a[1])}
  }
  if(fade)for(const line of lines){
    const end=line.at(-1),previous=line.at(-2),dx=end[0]-previous[0],dy=end[1]-previous[1],len=Math.hypot(dx,dy);
    if(!len)continue;
    for(const [distance,side,radius] of [[13,-.14,.17],[34,.12,.12],[59,-.05,.075]]){
      const x=end[0]+dx/len*distance-dy/len*width*side,y=end[1]+dy/len*distance+dx/len*width*side;
      segment([x,y],[x+dx/len*radius*width,y+dy/len*radius*width],width*radius,false);
    }
  }
  const canvas=document.createElement('canvas');canvas.width=cols;canvas.height=rows;
  const pen=canvas.getContext('2d'),img=pen.createImageData(cols,rows);
  const basalt=material==='basalte',paved=material==='pave',stone=basalt||paved,mud=material==='marais';
  const masonry=z.k==='city'||z.k==='castle',village=z.k==='village';
  const soilEdges=z.blend||[];
  const base=basalt?[83,72,70]:masonry?[151,143,131]:village?[165,149,124]:[154,145,119];
  const soil=basalt?[73,57,57]:mud?[111,102,75]:z.cold?[153,110,73]:z.k==='coast'?[183,158,111]:[141,116,83];
  const sx=basalt?31:masonry?24:21,sy=basalt?22:masonry?17:15;
  const sites=new Map();
  function site(i,j){
    const key=i+j*256;
    if(!sites.has(key))sites.set(key,[(i+.12+.76*grain(i,j))*sx,(j+.12+.76*grain(j+19,i))*sy,grain(i-13,j+5)]);
    return sites.get(key);
  }
  // Les rangs concentriques de la place accompagnent la source et débouchent sur les rues.
  function ringStone(x,y,r){
    const a=Math.atan2(y,x),radius=Math.hypot(x,y);
    const run=radius+Math.min(1,radius/45)*(1.7*Math.sin(a*3)+1.1*Math.sin(a*5+.4));
    const row=Math.floor(run/13),across=run%13;
    const count=Math.max(5,Math.round(2*Math.PI*(row+.5)*13/22));
    const angle=Math.atan2(y,x)/(2*Math.PI)+1;
    const along=(angle*count+(row%2)*.5)%1;
    const joint=Math.min(across,13-across,along*22,(1-along)*22);
    const tone=grain(Math.floor(angle*count+(row%2)*.5)%count,row);
    const band=row===Math.floor((r-22)/13)||row===3;
    return (tone-.5)*24+(band?12:0)+(joint<.9?-23:across<2.8?10:across>11?-7:0);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*cols+i,x=i*step,y=j*step;
    const plazaDist=plaza?Math.hypot(x-plaza.x,y-plaza.y):Infinity;
    const square=plaza?plaza.r-plazaDist:-999;
    // Une transition concave de chaque rue vers le parvis.
    const delta=Math.max(0,1-Math.abs(depth[k]-square)/70);
    const surface=Math.max(square,depth[k])+(plaza?17.5*delta*delta:0);
    if(surface< -13)continue;
    const large=noise(x,y,68),detail=noise(x,y,16),fine=grain(i,j);
    const verge=large*.65+detail*.35;
    const edge=surface+(large-.5)*(masonry?5:15)+(detail-.5)*(stone?4:7);
    const shoulder=basalt||z.cold?2:masonry?2:2+verge*7;
    if(edge< -shoulder)continue;
    const center=Math.max(0,width/2-depth[k]);
    const rut=Math.exp(-(((center/width-.22)*12)**2));
    let light=(large-.5)*20+(detail-.5)*9+(fine-.5)*5;
    let cover=0;
    if(stone){
      // Les pierres s'enfoncent dans la terre par groupes sur les accotements.
      const lip=masonry||basalt?1:1+9*noise(x+410,y,33);
      cover=Math.max(0,Math.min(1,(edge-lip+5)/8));
      if(paved&&soilEdges.length){
        const distance=Math.min(...soilEdges.map(dir=>dir==='n'?y:dir==='s'?WH-y:dir==='e'?WW-x:x));
        cover*=Math.max(0,Math.min(1,(distance+(large-.5)*76)/250));
      }
      if(cover>0){
        const gx=Math.floor(x/sx),gy=Math.floor(y/sy);let first=Infinity,second=Infinity,tone=0,near;
        for(let v=gy-1;v<=gy+1;v++)for(let u=gx-1;u<=gx+1;u++){
          const p=site(u,v),d=((p[0]-x)/sx)**2+((p[1]-y)/sy)**2;
          if(d<first){second=first;first=d;tone=p[2];near=p}else if(d<second)second=d;
        }
        if(!masonry&&!basalt&&edge<width*.26&&tone<.26)cover*=.18;
        const joint=Math.sqrt(second)-Math.sqrt(first);
        const bevel=(near[0]-x)/sx+(near[1]-y)/sy;
        let relief=(tone-.5)*33+(joint<.10?-30:joint<.28?Math.max(-11,Math.min(14,bevel*26)):bevel*5);
        if(plaza&&square>2){
          const blend=Math.min(1,square/12);
          relief=relief*(1-blend)+ringStone(x-plaza.x,y-plaza.y,plaza.r)*blend;
        }
        light+=cover*relief;
      }
    }else{
      // Deux bandes de passage discontinues dans la terre, presque effacées au marais.
      const wear=width>34?rut:Math.exp(-(center*center)/80);
      light+=wear*(large*13+3)+(mud?(noise(x*.6,y*1.7,16)-.5)*16:0);
      if(edge>0&&detail>.63&&fine>.94)light+=18;
    }
    const p=k*4;
    for(let c=0;c<3;c++)img.data[p+c]=soil[c]+(base[c]-soil[c])*cover+light;
    const fringe=stone&&!z.cold&&!masonry&&!basalt?detail*6+fine*3:detail*2;
    const alpha=Math.max(0,Math.min(1,(edge+shoulder-fringe)/(masonry?2:4)));
    img.data[p+3]=Math.round(255*alpha*alpha);
  }
  pen.putImageData(img,0,0);
  pen.save();pen.globalCompositeOperation='source-atop';BRUNE.material(pen,basalt?11:paved?3:mud?6:2,stone?.27:.34,0,0,cols,rows,.55);pen.restore();
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,0,0,WW,WH);ctx.restore();
}
// contour organique (pas un cercle) : lobes irréguliers lissés
function blobPath(c,x,y,r,seed,lobes=7,wob=0.22){const rnd=seeded(Math.abs(Math.round(seed))+11),n=lobes+Math.floor(rnd()*3),pts=[],ph=rnd()*6.28;
  for(let i=0;i<n;i++){const a=ph+i/n*6.283,k=1+(rnd()-0.5)*2*wob;pts.push([x+Math.cos(a)*r*k,y+Math.sin(a)*r*k*0.94])}
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],m0=mid(pts[n-1],pts[0]);c.beginPath();c.moveTo(m0[0],m0[1]);
  for(let i=0;i<n;i++){const p=pts[i],q=mid(p,pts[(i+1)%n]);c.quadraticCurveTo(p[0],p[1],q[0],q[1])}c.closePath()}
const groundLayers=new WeakMap(),marshLayers=new WeakMap();
function groundLayer(z){if(!(z.trails||z.roads||z.plaza||z.patches||z.rivers||z.lake||z.sand||z.paved))return null;if(groundLayers.has(z))return groundLayers.get(z);
  const T=terrain(z),cv2=document.createElement('canvas');cv2.width=WW;cv2.height=WH;const c0=cv2.getContext('2d'),rnd=seeded(hashS(z.id)+99);
  const blob=(k,x,y,rx,ry,rot)=>{const col=PATCHCOL[k]||PATCHCOL.grass;c0.save();c0.translate(x,y);c0.rotate(rot||0);c0.scale(1,ry/rx);const g=c0.createRadialGradient(0,0,rx*0.55,0,0,rx);g.addColorStop(0,col[0]);g.addColorStop(0.7,col[0]+'cc');g.addColorStop(1,col[0]+'00');c0.fillStyle=g;c0.beginPath();c0.arc(0,0,rx,0,7);c0.fill();c0.restore();
    BRUNE.patch(c0,k,x,y,rx,ry,rot,z);
    c0.save();c0.beginPath();c0.ellipse(x,y,rx*0.85,ry*0.85,rot||0,0,7);c0.clip();const n=Math.round(rx*ry/1800);for(let i=0;i<n;i++){const px=x+(rnd()-0.5)*rx*1.8,py=y+(rnd()-0.5)*ry*1.8;c0.fillStyle=col[1]+'88';c0.beginPath();c0.ellipse(px,py,3+rnd()*6,2+rnd()*3,rnd()*3,0,7);c0.fill()}
    if(k==='sand'){c0.strokeStyle='#ffffff26';c0.lineWidth=2;for(let i=0;i<n/3;i++){const px=x+(rnd()-0.5)*rx*1.7,py=y+(rnd()-0.5)*ry*1.7;c0.beginPath();c0.arc(px,py,10+rnd()*16,Math.PI*1.1,Math.PI*1.9);c0.stroke()}}
    c0.restore()};
  if(z.paved&&!BRUNE.pavement(c0,z,WW,WH)){c0.fillStyle='#6d665b';c0.fillRect(0,0,WW,WH);for(let y=0;y<WH;y+=22)for(let x=(y/22%2)*15;x<WW;x+=30){const sh=rnd();c0.fillStyle=sh<0.33?'#797266':sh<0.66?'#6a6358':'#82796c';c0.beginPath();c0.roundRect(x+1,y+1,27,19,3);c0.fill();if(sh<.18){c0.strokeStyle='#504d454f';c0.lineWidth=1;c0.beginPath();c0.moveTo(x+7,y+1);c0.lineTo(x+11,y+7);c0.lineTo(x+9,y+11);c0.stroke()}}}
  for(const p of z.patches||[])blob(p.k,p.x,p.y,p.rx,p.ry,p.rot);
  for(const s0 of z.sand||[])blob('sand',s0.x,s0.y,s0.r,s0.r*0.82,0);
  if(z.coastal&&SHORES[z.id]){const shs=SHORES[z.id]; // une seule mer : sable, eau claire, eau plus sombre, puis eau profonde
    for(const [offset,color] of [[-25,'#cabb8d'],[0,'#83afa9'],[32,'#528c97'],[86,'#346c83']])for(const sh of shs){
      c0.beginPath();
      if(sh.d==='e'){c0.moveTo(WW,0);for(let y=0;y<=WH;y+=10)c0.lineTo(sh.f(y)+offset+5*Math.sin(y/35),y);c0.lineTo(WW,WH)}
      else{c0.moveTo(0,WH);for(let x=0;x<=WW;x+=10)c0.lineTo(x,sh.f(x)+offset+5*Math.sin(x/35));c0.lineTo(WW,WH)}
      c0.closePath();c0.fillStyle=color;c0.fill();c0.save();c0.clip();BRUNE.material(c0,offset<0?5:15,offset<0?.33:.23,0,0,WW,WH);c0.restore()}}
  // fleuves
  c0.lineCap='round';c0.lineJoin='round';
  const stroke=(river,w,col)=>{const pts=river.pts;
    if(river.fade){c0.strokeStyle=col;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];c0.lineWidth=w*(a.wf+b.wf)/2;c0.beginPath();c0.moveTo(a.x,a.y);c0.lineTo(b.x,b.y);c0.stroke()}return}
    c0.beginPath();pts.forEach((q,i)=>i?c0.lineTo(q.x,q.y):c0.moveTo(q.x,q.y));c0.strokeStyle=col;c0.lineWidth=w;c0.stroke()};
  const rivs=T.rivers||[];
  for(const R of rivs)stroke(R,R.w+26,'#6b5c40aa');
  for(const R of rivs)stroke(R,R.w+8,'#82aba0');
  for(const R of rivs)stroke(R,R.w,'#528785');
  for(const R of rivs)stroke(R,R.w*0.55,'#437979');
  const eau=BRUNE.texture(c0,15,1.4);if(eau){c0.save();c0.globalAlpha=.42;for(const R of rivs)stroke(R,R.w-4,eau);c0.restore()}
  for(const R of rivs){c0.strokeStyle='#e0f2f877';c0.lineWidth=2;
    for(let i=3;i<R.pts.length-3;i+=4){const q=R.pts[i],a=q.a,ox=Math.cos(a+1.6)*R.w*0.2,oy=Math.sin(a+1.6)*R.w*0.2;c0.beginPath();c0.moveTo(q.x+ox,q.y+oy);c0.lineTo(q.x+Math.cos(a)*14+ox,q.y+Math.sin(a)*14+oy);c0.stroke()}}
  // Galets, joncs et rides d'eau le long de la tangente à chaque berge.
  for(const river of rivs){
    for(const q of river.pts){
      for(const side of [-1,1]){
        if(rnd()<0.52)continue;
        const d=side*(river.w*(q.wf??1)/2+2+rnd()*8);
        const x=q.x-Math.sin(q.a)*d,y=q.y+Math.cos(q.a)*d;
        c0.fillStyle='#9e9a7e';c0.beginPath();c0.ellipse(x,y,4+rnd()*5,2+rnd()*2,q.a,0,7);c0.fill();
        if(rnd()<0.45){c0.strokeStyle='#64734c';c0.lineWidth=2;c0.beginPath();
          for(let j=-1;j<=1;j++){c0.moveTo(x+j,y);c0.lineTo(x+j*4,y-5-rnd()*7)}c0.stroke()}
      }
    }
  }
  // lac de lave : un tout petit chemin de pierre mène à l'île
  if(z.lake){const L=z.lake;
    c0.fillStyle='#2a1612';c0.beginPath();c0.roundRect(L.x0-26,L.y0-26,L.x1-L.x0+52,L.y1-L.y0+52,150);c0.fill();
    const g=c0.createLinearGradient(0,L.y0,0,L.y1);g.addColorStop(0,'#d4400f');g.addColorStop(0.5,'#c0310c');g.addColorStop(1,'#a8260e');c0.fillStyle=g;c0.beginPath();c0.roundRect(L.x0,L.y0,L.x1-L.x0,L.y1-L.y0,130);c0.fill();c0.save();c0.clip();BRUNE.material(c0,11,.28,L.x0,L.y0,L.x1-L.x0,L.y1-L.y0,1.6);c0.restore();
    for(let i=0;i<70;i++){const x=L.x0+rnd()*(L.x1-L.x0),y=L.y0+rnd()*(L.y1-L.y0);c0.fillStyle=rnd()<0.5?'#ff8a2a66':'#ffcf5a44';c0.beginPath();c0.ellipse(x,y,10+rnd()*28,5+rnd()*10,rnd()*3,0,7);c0.fill()}
    paintPaths(c0,z,[L.path],66,'basalte');
    if(L.island){const I=L.island;c0.fillStyle='#2a1c18';c0.beginPath();c0.arc(I.x,I.y,I.r+14,0,7);c0.fill();c0.fillStyle='#4a3a34';c0.beginPath();c0.arc(I.x,I.y,I.r,0,7);c0.fill();c0.strokeStyle='#1a0e0a';c0.lineWidth=3;for(let i=0;i<7;i++){const a=i*0.9;c0.beginPath();c0.moveTo(I.x+Math.cos(a)*I.r*0.2,I.y+Math.sin(a)*I.r*0.2);c0.lineTo(I.x+Math.cos(a+0.2)*I.r*0.7,I.y+Math.sin(a+0.2)*I.r*0.7);c0.stroke()}}}
  if(z.k!=='swamp')paintPaths(c0,z,z.trails||[],trailWidth(z),'terre');
  paintPaths(c0,z,z.roads||[],z.rw||96,z.rk==='dirt'?'terre':'pave',z.plaza,!!z.fade?.end);
  groundLayers.set(z,cv2);return cv2}
// Le fond courant est peint une fois ; les personnages et les effets restent animés.
let reliefZone, reliefCanvas;
function relief(z){
  if(reliefZone===z)return reliefCanvas;
  const tile=reliefCanvas||document.createElement('canvas');
  tile.width=WW;tile.height=WH;
  const c=tile.getContext('2d'),rand=seeded(hashS(z.id));
  BRUNE.material(c,BRUNE.materialOf(z),.79,0,0,WW,WH,1.25);
  const stone=['mont','cave','volcano','city','castle'].includes(z.k);
  const sand=z.k==='desert'||z.k==='coast';
  for(let i=0;i<55;i++){
    const x=rand()*WW,y=rand()*WH,r=50+rand()*140;
    c.save();c.translate(x,y);c.scale(1,.42);
    const wash=c.createRadialGradient(0,0,0,0,0,r);
    wash.addColorStop(0,z.theme[1]+'bd');wash.addColorStop(1,z.theme[1]+'00');
    c.fillStyle=wash;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  for(let i=0;i<330;i++){
    const x=rand()*WW,y=rand()*WH,w=4+rand()*14;
    c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);
    if(z.cold||sand){
      c.strokeStyle=z.cold?'#f0f7fa65':'#d7bb814a';
      c.quadraticCurveTo(x+w,y-4,x+w*2,y-2);
    }else if(stone){
      c.strokeStyle=z.k==='volcano'?'#945f4c66':'#a39ba042';
      c.lineTo(x+w*.45,y-3);c.lineTo(x+w,y-2);c.lineTo(x+w*1.3,y-5);
    }else if(z.k==='swamp'){
      c.strokeStyle='#9bb99a4d';c.quadraticCurveTo(x+w,y+3,x+w*2,y);
    }else{
      c.strokeStyle=z.k==='forest'?'#a59a594a':'#8eaa634d';
      c.lineTo(x-3,y-4);c.moveTo(x+2,y);c.lineTo(x+5,y-5);
      c.moveTo(x+6,y+1);c.lineTo(x+9,y-2);
    }
    c.stroke();
  }
  reliefZone=z;reliefCanvas=tile;return tile;
}
function decor(ctx,l,k,ox,oy){
  ctx.drawImage(relief(l),-ox*k,-oy*k,WW*k,WH*k);
  const gl=groundLayer(l);if(gl)ctx.drawImage(gl,-ox*k,-oy*k,WW*k,WH*k);
}
const CLIFFPAL={cliff:['#00000040','#575049','#6c645a','#7a7266','#857c6f','#665e54','#8f8678'],
 canyon:['#00000040','#8a4a2a','#a85a32','#c26e3c','#b0603a','#7a3e22','#d28a54'],
 snowcliff:['#00000030','#8fa4b4','#b4c6d4','#dbe7ef','#e8f0f6','#9fb2c2','#f4f8fb'],
 volcanic:['#00000050','#2a1c18','#3a2620','#4a302a','#523630','#2a1a16','#6a4036'],
 mountain:['#00000040','#4a4750','#5e5b66','#726f7a','#7a7782','#58555f','#8a8794'],
 dunes:['#00000022','#bfa56e','#d0b87f','#dcc790','#e3d1a0','#c0a770','#eee0b4']};
const WOODPAL={woods:['#16291b','#1f3f28','#27502f','#2e5a34'],deadwoods:['#1b1d14','#2a2a1c','#33321f','#3d3b27'],snowwoods:['#27463a','#2f5646','#e0ecf2','#bcd0da']};
const FORESTFILL={dead:'#2a2a1c88',snow:'#3a5a4a66',oak:'#2a5a2899',birch:'#3a6a3299'};
function marshPaths(c,z){
  if(!z.trails?.length)return;
  if(!marshLayers.has(z)){
    const layer=document.createElement('canvas');layer.width=WW;layer.height=WH;
    paintPaths(layer.getContext('2d'),z,z.trails,trailWidth(z),'marais');marshLayers.set(z,layer);
  }
  c.drawImage(marshLayers.get(z),0,0);
}
function drawMarsh(c){const T=terrain(G.l);for(const m of T.marsh){const g=c.createRadialGradient(m.x,m.y,m.r*0.2,m.x,m.y,m.r);g.addColorStop(0,'#2a3a247a');g.addColorStop(0.8,'#33422a70');g.addColorStop(1,'#33422a00');c.fillStyle=g;c.beginPath();c.ellipse(m.x,m.y,m.r,m.r*0.82,0,0,7);c.fill();
  const rnd=seeded(Math.round(m.x*7+m.y));for(let i=0;i<Math.round(m.r/12);i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*m.r*0.85,x=m.x+Math.cos(a)*d,y=m.y+Math.sin(a)*d*0.82;if(rnd()<0.55){c.strokeStyle='#6a7a3a';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y-11);c.moveTo(x+3,y);c.lineTo(x+4,y-9);c.stroke()}else{c.beginPath();c.ellipse(x,y,5+rnd()*5,2.5,0,0,7);c.fillStyle='#5a6a4a88';c.fill()}}
  AldoriaEffects.marsh(c,m.x,m.y,m.r,G.t)}}

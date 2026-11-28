// node exporter-mains-nues.cjs URL_DU_STUDIO [DOSSIER_DE_SORTIE]
// Dépendances de fabrication : Playwright, Chromium et FFmpeg avec libx264.
const fs = require('node:fs/promises');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {chromium} = require('playwright');

const duration = 8.6;
const fps = 60;
const face = 75 * Math.PI / 180;
const walks = [
  'Contact gauche', 'Prise de poids', 'Passage du pied droit', 'Poussée gauche',
  'Contact droit', 'Prise de poids', 'Passage du pied gauche', 'Poussée droite',
].map((label, index) => ({label, time: index * .12}));
const rolls = [
  [.085, 'Préparation'], [.155, 'Impulsion'], [.215, 'Enroulement'], [.278, 'Appui sur l’épaule'],
  [.353, 'Bascule'], [.455, 'Sortie sur la hanche'], [.55, 'Réception'], [.70, 'Redressement'],
].map(([time, label]) => ({time, label}));
const cues = [
  [0, 'Repos'], [.82, 'Transfert du poids'], [1.13, 'Marche'], [3.05, 'Accélération'],
  [3.48, 'Course'], [4.30, 'Prise d’appui'], [4.54, 'Demi-tour'], [4.96, 'Reprise de course'],
  [5.78, 'Freinage'], [6.16, 'Retombée de la cape'], [6.55, 'Roulade'], [7.25, 'Retour au repos'],
];

function prepareCanvas({duration, face, walks, rolls, cues}) {
  const paper = '#f8f7f5', stage = '#faf9f7', ink = '#332d32', wine = '#82384b', muted = '#686469';
  const rule = '#d6d1ce';
  const makeCanvas = (w, h) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  };
  const french = time => time.toFixed(2).replace('.', ',') + ' s';

  function text(ctx, message, x, y, style, color = ink, align = 'left') {
    ctx.font = style;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(message, x, y);
  }
  function line(ctx, x, y, endX, endY, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  // La croix est à 12 unités à gauche et 16 en bas du départ, sur toute la prise.
  function register(ctx, x, y, scale) {
    const px = x - 12 * scale, py = y + 16 * scale, size = Math.max(4, scale * 2.5);
    line(ctx, px - size, py, px + size, py, '#b9b3af');
    line(ctx, px, py - size, px, py + size, '#b9b3af');
  }
  function hero(ctx, id, time, x, y, scale) {
    ctx.save();
    window.carminStudy.render(ctx, {id, time, x, y, scale, face, travel:0, cape:true, shadow:true, ground:false});
    ctx.restore();
  }

  // Centrer une fois l’enveloppe de toute la trajectoire. La caméra conserve cette
  // origine dans chaque image. La même enveloppe sert aux deux planches.
  function bounds(samples) {
    const size = 768, origin = size / 2;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    for (const {id,time} of samples) hero(ctx, id, time, origin, origin, 1);
    const rgba = ctx.getImageData(0, 0, size, size).data;
    let left = -15, right = -9, top = 13, bottom = 19;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (rgba[(y * size + x) * 4 + 3] < 12) continue;
        left = Math.min(x-origin, left); right = Math.max(x-origin, right);
        top = Math.min(y-origin, top); bottom = Math.max(y-origin, bottom);
      }
    }
    if (left <= -origin || right >= origin-1 || top <= -origin || bottom >= origin-1) {
      throw new Error('Étendre la surface de mesure de la trajectoire.');
    }
    return {width:right-left+1, height:bottom-top+1, midX:(left+right)/2, midY:(top+bottom)/2};
  }
  const plateBounds = bounds([
    ...walks.map(p => ({...p,id:'walk'})), ...rolls.map(p => ({...p,id:'roll'})),
  ]);
  const movieBounds = bounds(Array.from({length: Math.ceil(duration * 30) + 1}, (_, i) => ({
    id:'take', time:Math.min(i/30,duration),
  })));

  function plate(id, samples, title) {
    const scale = 3, side = 28, gutter = 12;
    const tileW = Math.max(304, Math.ceil(plateBounds.width * scale + 36));
    const tileH = Math.max(185, Math.ceil(plateBounds.height * scale + 32));
    const caption = 46, head = 92;
    const width = 2*side + 4*tileW + 3*gutter;
    const height = head + 2*(tileH+caption) + gutter + side;
    const canvas = makeCanvas(width, height), ctx = canvas.getContext('2d');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height);
    text(ctx, 'ALDORIA   /   ATELIER DU PERSONNAGE', side, 29, '600 13px system-ui', wine);
    text(ctx, title, side, 66, '33px Georgia');
    text(ctx, 'Vue zénithale   ·   Échelle ×3   ·   Repère au sol fixe', width-side, 64, '16px system-ui', muted, 'right');
    samples.forEach(({time,label}, index) => {
      const x = side + (index % 4) * (tileW + gutter);
      const y = head + Math.floor(index/4) * (tileH + caption + gutter);
      ctx.fillStyle = '#fff'; ctx.fillRect(x,y,tileW,tileH+caption);
      ctx.save();
      ctx.beginPath(); ctx.rect(x,y,tileW,tileH); ctx.clip();
      ctx.fillStyle = stage; ctx.fillRect(x,y,tileW,tileH);
      const startX = x + tileW/2 - scale * plateBounds.midX;
      const startY = y + tileH/2 - scale * plateBounds.midY;
      register(ctx, startX, startY, scale);
      hero(ctx, id, time, startX, startY, scale);
      ctx.restore();
      line(ctx,x,y+tileH+.5,x+tileW,y+tileH+.5,rule);
      text(ctx,label,x+12,y+tileH+29,'600 16px system-ui');
      text(ctx,french(time),x+tileW-12,y+tileH+29,'14px system-ui',muted,'right');
    });
    return canvas.toDataURL('image/png').split(',')[1];
  }

  const width = Math.max(960, Math.ceil((movieBounds.width*3+80)/2)*2);
  const height = Math.max(540, Math.ceil((movieBounds.height*3+190)/2)*2);
  const canvas = makeCanvas(width,height), ctx = canvas.getContext('2d');
  const pad = 32, stageTop = 81, stageBottom = height-66;
  function frame(time, slow) {
    const scale = slow ? 3 : 1;
    ctx.fillStyle = stage; ctx.fillRect(0,0,width,height);
    ctx.fillStyle = '#fff'; ctx.fillRect(0,0,width,stageTop); ctx.fillRect(0,stageBottom,width,height-stageBottom);
    text(ctx,'ALDORIA   /   ATELIER DU PERSONNAGE',pad,25,'600 12px system-ui',wine);
    text(ctx,'L’aventurier à mains nues',pad,61,'30px Georgia');
    text(ctx,slow?'Agrandissement ×3   ·   Vitesse ×0,5':'Taille de jeu ×1   ·   Vitesse réelle',width-pad,59,'16px system-ui',muted,'right');
    line(ctx,0,stageTop+.5,width,stageTop+.5,rule);
    const x = width/2 - scale*movieBounds.midX, y = (stageTop+stageBottom)/2 - scale*movieBounds.midY;
    register(ctx,x,y,scale);
    hero(ctx,'take',time,x,y,scale);
    line(ctx,0,stageBottom+.5,width,stageBottom+.5,rule);
    const cue = cues.findLast(([start]) => time >= start);
    text(ctx,cue[1],pad,stageBottom+37,'600 18px system-ui');
    text(ctx,french(time),width-pad,stageBottom+37,'15px system-ui',muted,'right');
    ctx.fillStyle = '#e6e0df'; ctx.fillRect(pad,height-14,width-2*pad,2);
    ctx.fillStyle = wine; ctx.fillRect(pad,height-14,(width-2*pad)*time/duration,2);
    return canvas.toDataURL('image/png').split(',')[1];
  }
  window.carminCapture = {frame};
  return {
    walk:plate('walk',walks,'Cycle de marche'),
    roll:plate('roll',rolls,'Roulade sur l’épaule'),
    dimensions:[width,height], movieBounds, plateBounds,
  };
}

async function exportMovie(page, filename) {
  const encoder = spawn(process.env.FFMPEG || 'ffmpeg', [
    '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
    '-vcodec','png','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16',
    '-pix_fmt','yuv420p','-movflags','+faststart', filename,
  ], {stdio:['pipe','inherit','inherit']});
  const exited = once(encoder,'close');
  exited.catch(() => {}); // Ce rejet éventuel est propagé par la boucle ou après la fermeture du flux.
  encoder.stdin.on('error', () => {});
  try {
    for (const speed of [1,.5]) {
      const frames = Math.round(duration * fps / speed);
      for (let i=0; i<frames; i++) {
        const png = await page.evaluate(({time,slow}) => window.carminCapture.frame(time,slow),
          {time:i*speed/fps,slow:speed===.5});
        if (encoder.stdin.destroyed) throw new Error('Le flux FFmpeg s’est fermé avant la dernière image.');
        if (!encoder.stdin.write(Buffer.from(png,'base64'))) await once(encoder.stdin,'drain');
      }
    }
    encoder.stdin.end();
    const [status] = await exited;
    if (status !== 0) throw new Error('FFmpeg a quitté avec le code ' + status);
  } finally {
    if (encoder.exitCode == null) encoder.kill();
  }
}

async function main() {
  const url = process.argv[2], out = process.argv[3] || path.join(__dirname,'apercus');
  if (!url) throw new Error('Fournir l’URL HTTP du studio.');
  await fs.mkdir(out,{recursive:true});
  const temp = await fs.mkdtemp(path.join(out,'.prise-'));
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    const page = await browser.newPage({reducedMotion:'reduce',deviceScaleFactor:1});
    page.on('pageerror', error => console.error(error.message));
    await page.goto(url);
    await page.waitForFunction(() => typeof window.carminStudy?.render === 'function');
    const data = await page.evaluate(prepareCanvas, {duration,face,walks,rolls,cues});
    const files = ['marche-mains-nues.png', 'roulade-mains-nues.png', 'prise-mains-nues.mp4'];
    await fs.writeFile(path.join(temp,files[0]), Buffer.from(data.walk,'base64'));
    await fs.writeFile(path.join(temp,files[1]), Buffer.from(data.roll,'base64'));
    console.log(JSON.stringify({dimensions:data.dimensions, film:data.movieBounds,planches:data.plateBounds}));
    await exportMovie(page, path.join(temp,files[2]));
    for (const name of files) await fs.rename(path.join(temp,name),path.join(out,name));
  } finally {
    await browser.close();
    await fs.rm(temp,{recursive:true,force:true});
  }
}
main().catch(error => {console.error(error);process.exitCode=1;});

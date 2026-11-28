// Usage : node exporter-godot.cjs URL_DU_STUDIO DOSSIER_DE_SORTIE
// Le serveur doit servir le dépôt. Playwright est un outil de production hors jeu.
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

async function main() {
  const [, , studio, directory] = process.argv;
  if (!studio || !directory) throw new Error('Fournir l’URL du studio et un dossier de sortie.');
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined});
  try {
    const page = await browser.newPage();
    await page.goto(studio);
    await page.waitForSelector('body[data-ready="true"]');
    const result = await page.evaluate(async () => {
      const {solvePose} = await import('../../assets/heros-carmin/pose.js');
      const {preparePieces,drawHero} = await import('../../assets/heros-carmin/rendu.js');
      const {clips,motionSample} = await import('./sequences.js');
      const response = await fetch('../../assets/heros-carmin/pieces.svg');
      const parts = await preparePieces(await response.text());
      const entries = Object.entries(clips), count = 12, cell = 128;
      const sheet = document.createElement('canvas');
      sheet.width=count*cell; sheet.height=entries.length*cell;
      const c=sheet.getContext('2d');
      for (const [row,[id,clip]] of entries.entries()) {
        const gear = {main:clip.weapon||'sword',off:clip.off||(id==='dagger'?'dagger':'')};
        const heading = id==='strafe'?0:-Math.PI/2;
        for (let i=0;i<count;i++) {
          const time=clip.duration*i/count;
          const pose=solvePose(motionSample(id,time,-Math.PI/2,heading,gear,time));
          c.setTransform(1,0,0,1,(i+.5)*cell,(row+.5)*cell);
          drawHero(c,parts,pose,false);
        }
      }
      return {count,cell,clips:entries.map(([id,c])=>[id,c.duration]),png:sheet.toDataURL().split(',')[1]};
    });
    const {count,cell,clips}=result;
    const lines=['[gd_resource type="SpriteFrames" load_steps="'+(2+clips.length*count)+'" format=3]','',
      '[ext_resource type="Texture2D" path="atlas.png" id="1"]',''];
    const anim=[];
    for (const [row,[id,duration]] of clips.entries()) {
      const frames=[];
      for (let i=0;i<count;i++) {
        const key=id+'_'+i;
        lines.push('[sub_resource type="AtlasTexture" id="'+key+'"]','atlas = ExtResource("1")',
          'region = Rect2('+[i*cell,row*cell,cell,cell].join(', ')+')','');
        frames.push('{"duration":1.0,"texture":SubResource("'+key+'")}');
      }
      const loop=['idle','walk','run','turn','strafe'].includes(id);
      anim.push('{"frames":['+frames.join(',')+'],"loop":'+loop+',"name":&"'+id+'","speed":'+(count/duration).toFixed(6)+'}');
    }
    lines.push('[resource]','animations = ['+anim.join(',\n')+']','');
    await fs.mkdir(directory,{recursive:true});
    await fs.writeFile(path.join(directory,'atlas.png'),Buffer.from(result.png,'base64'));
    await fs.writeFile(path.join(directory,'carmin.tres'),lines.join('\n'));
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});

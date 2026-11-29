// Un seul contour pour la texture et la zone de terrain meuble de la V1.
const formeBoue = [
  {x:0, y:-13, r:48}, {x:-41, y:-5, r:30}, {x:36, y:-17, r:39},
  {x:-21, y:-45, r:27}, {x:37, y:17, r:26}, {x:9, y:25, r:23},
  {x:-37, y:21, r:21}
];
const xBoueSentiers = 600;
const yBoueSentiers = piste => piste.y - 3;
let plaqueBoue;

function terrainBoueSentier(piste) {
  return formeBoue.map(({x,y,r}) => ({x:x+xBoueSentiers,y:y+yBoueSentiers(piste),r}));
}

function dessinerBoueSentier(c,piste) {
  plaqueBoue ||= composerPlaqueBoue();
  const {image,left,top,width,height} = plaqueBoue;
  c.drawImage(image,xBoueSentiers+left,yBoueSentiers(piste)+top,width,height);
}

function composerPlaqueBoue() {
  const left = Math.min(...formeBoue.map(p => p.x-p.r))-1;
  const top = Math.min(...formeBoue.map(p => p.y-p.r))-1;
  const width = Math.max(...formeBoue.map(p => p.x+p.r))-left+1;
  const height = Math.max(...formeBoue.map(p => p.y+p.r))-top+1;
  const resolution = 3;
  const image = document.createElement('canvas');
  image.width = width*resolution;
  image.height = height*resolution;
  const c = image.getContext('2d');
  c.setTransform(resolution,0,0,resolution,-left*resolution,-top*resolution);

  const contour = new Path2D();
  for (const {x,y,r} of formeBoue) {
    contour.moveTo(x+r,y);
    contour.arc(x,y,r,0,Math.PI*2);
  }
  c.clip(contour);
  const terreHumide = c.createLinearGradient(-46,-62,47,44);
  terreHumide.addColorStop(0,'#71523a');
  terreHumide.addColorStop(.44,'#604230');
  terreHumide.addColorStop(1,'#664b36');
  c.fillStyle = terreHumide;
  c.fillRect(left,top,width,height);

  const rand = seeded(26567);
  for (let i=0; i<185; i++) {
    const x=left+rand()*width,y=top+rand()*height,r=3+rand()*13;
    const tache=c.createRadialGradient(x,y,0,x,y,r);
    tache.addColorStop(0,i%2===0?'#a0805438':'#35241a38');
    tache.addColorStop(1,'#64483300');
    c.fillStyle=tache;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  for (let i=0; i<520; i++) {
    const x=left+rand()*width,y=top+rand()*height;
    const taille=.18+rand()*1.2;
    c.fillStyle=i%2===0?'#b3966a30':'#38251a46';
    c.beginPath();
    c.ellipse(x,y,taille,taille*.48,-.32,0,Math.PI*2);
    c.fill();
  }

  // Reflets assourdis dans les creux, sur la même matière à chaque endroit.
  for (const [x,y,sx,sy,rotation] of [[-28,-28,24,9,-.34],[10,-19,34,12,-.29],[30,-18,20,6,-.56],
    [35,13,21,7,-.2],[-15,15,25,8,-.3],[-43,4,14,5,-.39]]) {
    c.save();
    c.translate(x,y); c.rotate(rotation); c.scale(sx,sy);
    const reflet=c.createRadialGradient(-.2,-.3,0,0,0,1);
    reflet.addColorStop(0,'#c1ab8d73');
    reflet.addColorStop(.38,'#9f896454');
    reflet.addColorStop(1,'#9f896400');
    c.fillStyle=reflet;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  c.strokeStyle = '#cfbc9d46';
  c.lineWidth = .65;
  for (const [x,y,l] of [[-47,-28,13],[-21,-22,9],[-8,-15,12],[24,-27,15],
    [17,11,13],[42,9,9],[-24,16,11],[-49,4,7]]) {
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+l*.34,y-2.4,x+l,y-3.1); c.stroke();
  }
  return {image,left,top,width,height};
}

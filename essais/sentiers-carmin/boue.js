// La texture, les appuis et la détection partagent l’empreinte du sol meuble.
function creerBoueSentiers(pistes,placement,region) {
  const resolution = 4;
  const largeur = pistes[0].detrempe.naturalWidth;
  const hauteur = pistes[0].detrempe.naturalHeight;
  const w = largeur/resolution, h = hauteur/resolution;
  const support = document.createElement('canvas');
  support.width = largeur; support.height = hauteur;
  const ink = support.getContext('2d');
  const empreintes = pistes.map(piste => {
    ink.clearRect(0,0,largeur,hauteur);
    ink.drawImage(piste.detrempe,0,0);
    return {x:placement.x-w/2,y:piste.y+placement.decalageY-h/2,image:piste.detrempe,
      pixels:ink.getImageData(0,0,largeur,hauteur).data,traces:[]};
  });

  function texel({x,y}, px,py) {
    const u = Math.floor((px-x)*resolution);
    const v = Math.floor((py-y)*resolution);
    return u>=0 && v>=0 && u<largeur && v<hauteur ? (v*largeur+u)*4 : -1;
  }
  function estDetrempe(sol,x,y) {
    const i=texel(sol,x,y);
    return i>=0 && sol.pixels[i+3]>=128;
  }

  const terrainMeubleV1 = inMarsh;
  inMarsh = (zone,acteur) => terrainMeubleV1(zone,acteur) ||
    (zone.id===region && !(acteur.fly || acteur.d?.fly || acteur.c?.fly) &&
      empreintes.some(sol => estDetrempe(sol,acteur.x,acteur.y)));

  const pieds = [null,null];
  let dernierTemps = -Infinity;
  const maintien = 12, effacement = 7;
  const charge = (origine,temps) => easeBoue((temps-origine)/.18);

  function poserPied(index,jambe,temps,vitesse) {
    if (temps < dernierTemps) {
      pieds.fill(null);
      for (const sol of empreintes) sol.traces.length=0;
    }
    dernierTemps=temps;
    if (!jambe.contact) {
      const pied=pieds[index];
      if (!pied?.trace) {
        pieds[index]=null;
        return 0;
      }
      pied.levee ??= temps;
      const reste=1-easeBoue((temps-pied.levee)/.09);
      if (!reste) pieds[index]=null;
      return 3.1 * charge(pied.trace.temps,pied.levee) * reste;
    }
    if (!pieds[index] || pieds[index].levee!==undefined) {
      pieds[index]={trace:null};
      if (vitesse>.65) {
        const talon=jambe.bootPoint(0,2.8,-2.7), pointe=jambe.bootPoint(0,-7.45,-2.7);
        const x=(talon[0]+pointe[0])/2, y=(talon[1]+pointe[1])/2;
        const sol=empreintes.find(item => estDetrempe(item,x,y));
        if (sol) {
          const angle=Math.atan2(pointe[1]-talon[1],pointe[0]-talon[0]);
          const trace={x,y,temps,image:sculpterAppui((px,py) => {
            const i=texel(sol,px,py);
            return i<0 || sol.pixels[i+3]<128 ? null : sol.pixels.subarray(i,i+3);
          },x,y,angle)};
          sol.traces.push(trace);
          if (sol.traces.length>48) sol.traces.shift();
          pieds[index].trace=trace;
        }
      }
    }
    const {trace}=pieds[index];
    return trace ? 3.1 * charge(trace.temps,temps) : 0;
  }

  function dessiner(c,index,temps) {
    const {x,y,image,traces} = empreintes[index];
    c.drawImage(image,x,y,w,h);
    while (traces.length && temps-traces[0].temps>=maintien+effacement) traces.shift();
    c.save();
    for (const trace of traces) {
      const age=temps-trace.temps;
      if (age<0) continue;
      const pression=charge(trace.temps,temps);
      const rayon=10+2*pression;
      c.globalAlpha=pression*(1-easeBoue((age-maintien)/effacement));
      c.drawImage(trace.image,trace.x-rayon,trace.y-rayon,2*rayon,2*rayon);
    }
    c.restore();
  }
  return {dessiner,poserPied};
}

function easeBoue(t) {
  const u=Math.min(1,Math.max(0,t));
  return u*u*(3-2*u);
}

// Le creux et son bourrelet modifient la lumière sur les pigments pris sous la botte.
function sculpterAppui(prelever,x,y,angle) {
  const surface=document.createElement('canvas');
  const echelle=3;
  surface.width=surface.height=24*echelle;
  const c=surface.getContext('2d');
  const pixels=c.createImageData(surface.width,surface.height);
  const co=Math.cos(angle), si=Math.sin(angle);

  function forme(dx,dy) {
    const u=co*dx+si*dy, v=-si*dx+co*dy;
    const carre=u<0 ? 3.45 : 4.1;
    return Math.hypot((u-.35)/7.3,v/carre)+.046*Math.sin(1.48*u+.87*v);
  }
  function hauteur(dx,dy) {
    const r=forme(dx,dy), u=co*dx+si*dy, v=-si*dx+co*dy;
    // Les bords latéraux reçoivent plus de matière que la pointe et le talon.
    const pressionLaterale=easeBoue((Math.abs(v)-1.45)/2.85);
    const bourrelet=(.29+.84*pressionLaterale)*(.81+.19*Math.sin(.66*u+.43*v));
    return -1.85*easeBoue((1.06-r)/.47) + bourrelet*Math.exp(-((r-1.02)**2)/.062);
  }
  for (let j=0;j<surface.height;j++) for (let i=0;i<surface.width;i++) {
    const dx=(i+.5)/echelle-12, dy=(j+.5)/echelle-12;
    const r=forme(dx,dy);
    if (r>=1.58) continue;
    const terre=prelever(x+dx,y+dy);
    if (!terre) continue;
    const hx=hauteur(dx+.35,dy)-hauteur(dx-.35,dy);
    const hy=hauteur(dx,dy+.35)-hauteur(dx,dy-.35);
    const creux=easeBoue((1.10-r)/.51);
    const pente=.42*hx+.48*hy;
    const lumiere=Math.max(-.25,Math.min(.20,pente));
    const humidite=9*easeBoue((pente-.02)/.26)*easeBoue((r-.52)/.45);
    const k=(j*surface.width+i)*4;
    for (let p=0;p<3;p++) pixels.data[k+p]=terre[p]*(1.01-.32*creux+lumiere)+humidite;
    pixels.data[k+3]=255*easeBoue((1.58-r)/.44);
  }
  c.putImageData(pixels,0,0);
  return surface;
}

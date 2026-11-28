const AldoriaEffects = (() => {
  // Les fissures restent fixées au point d'impact pendant que le joueur se déplace.
  function quake(c,x,y,radius,ageSeconds,duration){
    const age=ageSeconds/duration, propagation=Math.min(1,age/.32), fade=Math.min(1,(1-age)/.48);
    c.save();c.translate(x,y);c.globalAlpha=fade;c.lineJoin='round';c.lineCap='round';
    const tau=2*Math.PI;
    for(let i=0;i<11;i++){
      const angle=i*tau/11+.16*Math.sin(i*2.9),extent=radius*(.76+.22*Math.cos(i*2.1));
      const section=extent/6;
      c.save();c.rotate(angle);
      for(let j=0;j<6;j++){
        const fraction=Math.max(0,Math.min(1,propagation*6-j));if(!fraction)continue;
        const x=section*j+6,y=j?Math.sin(i*1.8+j*2.7)*section*.23:0;
        const dy=Math.sin(i*1.8+(j+1)*2.7)*section*.23-y;
        const ex=x+section*fraction,ey=y+dy*fraction;
        c.beginPath();c.moveTo(x,y+1.6);c.lineTo(ex,ey+1.6);c.strokeStyle='#d4b48a';c.lineWidth=3.8;c.stroke();
        c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.strokeStyle='#403329';c.lineWidth=4.6-.49*j;c.stroke();
        if(j===2||j===4){
          const side=(i+j)%2?1:-1;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex+section*.27,ey+side*fraction*section*.43);c.stroke();
          const loft=Math.max(0,1-Math.abs(age-.29-j*.038)/.23)*fraction;
          if(loft>0){c.fillStyle='#ac9679';c.beginPath();c.moveTo(ex-3,ey-6*loft);c.lineTo(ex,ey-10*loft);c.lineTo(ex+4,ey-7*loft);c.lineTo(ex+1,ey-4*loft);c.closePath();c.fill();}
        }
      }
      c.restore();
    }
    c.restore();
  }
  // Rubans interrompus et poussière suivent la zone de dégâts pendant toute sa traversée.
  function tornado(c,x,y,radius,t,duration,vx){
    const tau=2*Math.PI,fade=Math.min(1,t/.12,(duration-t)/.4);
    const lean=vx/110*9;
    c.save();c.translate(x,y);c.globalAlpha=Math.max(0,fade);
    c.fillStyle='rgba(50,70,64,.25)';c.beginPath();c.ellipse(2,3,radius*.7,radius*.22,0,0,tau);c.fill();
    c.lineCap='round';
    for(let j=0;j<7;j++){
      const h=j/6,rx=radius*(.12+.73*h),ry=3+rx*.24;
      const cx=lean*h+Math.sin(t*3+h*5)*4*h,cy=1-58*h;
      const phase=t*(7-h)+j*1.33;
      c.beginPath();c.ellipse(cx,cy,rx,ry,-.11,phase,phase+4.75);
      c.lineWidth=3+h*3;c.strokeStyle='rgba(71,107,111,.74)';c.stroke();
      c.beginPath();c.ellipse(cx,cy-2,rx,ry,-.11,phase+.12,phase+4.12);
      c.lineWidth=1.7+h*1.85;c.strokeStyle=j%2?'#e6eece':'#c8e6e0';c.stroke();
    }
    for(let j=0;j<10;j++){
      const u=(t*.48+j*.107)%1,a=t*5+j*2.4;
      const x=Math.cos(a)*radius*(.25+.58*u),y=Math.sin(a)*radius*.22-52*u;
      c.fillStyle=j%3?'#867656':'#a2a77b';c.beginPath();c.ellipse(x,y,2.8,1.4,a,0,tau);c.fill();
    }
    c.restore();
  }
  function marsh(c,x,y,radius,time){
    const b=(time*0.7+x)%1;c.beginPath();c.arc(x+Math.sin(y)*radius*0.4,y+Math.cos(x)*radius*0.3,2+b*4,0,7);c.strokeStyle=`rgba(180,200,150,${1-b})`;c.lineWidth=1.2;c.stroke()
  }
  return Object.freeze({quake,tornado,marsh});
})();

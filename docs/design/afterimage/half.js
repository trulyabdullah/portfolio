'use strict';
// Both strokes of the headline belong to the scroll track. No clocks to
// restart when the visitor backs up in the middle of a correction.
function HalfSecond(root,pen,pointer){
  const [roman,italic]=root.children;
  const letters=Array.from(italic.textContent,(ch,i)=>{
    const el=document.createElement('span');
    el.textContent=ch;
    el.style.maskPosition=(-23*i)+'px '+(13*i)+'px';
    return el;
  });
  italic.replaceChildren(...letters);
  const smooth=(a,b,x)=>{
    const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  let view,line,type,em,sorts;
  function resize(box){
    view=box;
    root.hidden=false;
    roman.style.clipPath='';
    for(const letter of letters)letter.style.transform='';
    line=roman.getBoundingClientRect();
    type=italic.getBoundingClientRect();
    em=type.height/1.04;
    sorts=letters.map((el,i)=>{
      const r=el.getBoundingClientRect();
      return {el,x:r.left+r.width*.5,y:type.top+.79*em,
        high:'.onasec'.includes(el.textContent)?.4:.64,
        tilt:Math.sin(i*14)*.13,offset:Math.cos(i*9.9)*.105};
    });
    root.hidden=true;
  }
  function draw(p){
    root.hidden=p<=.434||p>=.479;
    if(root.hidden)return;
    const phase=(p-.438)/.018;
    const exit=smooth(.461,.474,p);
    const {mobile,dpr}=view;
    const tip=mobile?10:Math.min(17,em*.26);
    const start=smooth(-.21,.05,phase),width=smooth(.014,.27,phase);
    root.style.opacity=1-exit;
    roman.style.clipPath='inset(0 '+(100-width*100)+'% 0 -2px)';
    pen.save();
    function rule(x,y,u,v,color,alpha){
      pen.setTransform(dpr,0,0,dpr,0,0);
      pen.lineWidth=1;pen.strokeStyle=color;pen.globalAlpha=alpha;
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.stroke();
    }
    const grip=start*(1-smooth(.26,.36,phase));
    const x=line.left+width*line.width,y=line.top+line.height*.88;
    if(grip){
      rule(line.left,y+3,x,y+3,'#70bcff',grip*.76);
      rule(x,y+3,x,line.top,'#70bcff',grip);
      pen.globalAlpha=grip;
      pointer(line.left-(1-grip)*em,y+3,tip,1.47);
      pointer(x+(1-grip)*em,line.top,tip,-1.98);
    }
    // The four words arrive from below in loose sorts, then each group
    // takes its own baseline. The f is left a few pixels out of register.
    const fix=smooth(.835,.928,phase);
    const teams=[0,3,8,10];
    for(let i=0;i<sorts.length;i++){
      const {el,x,y,tilt,offset,high}=sorts[i];
      if(el.textContent===' ')continue;
      const beat=.13+i*.016;
      const lift=smooth(beat,beat+.166,phase);
      const adjust=smooth(beat+.176,beat+.306,phase);
      const lost=1-adjust;
      const nudge=i===6?(1-fix)*em*.064:0;
      const dx=em*lost*tilt*.52+nudge*.58;
      const dy=em*((1-lift)*(.75+offset)+offset*lost)-nudge;
      const a=tilt*lost;
      el.style.opacity=lift;
      el.style.transform='translate('+dx+'px,'+dy+'px) rotate('+a+'rad)';
      const held=smooth(beat-.055,beat+.03,phase)*(1-smooth(beat+.297,beat+.4,phase));
      if(held){
        const lead=teams.includes(i);
        const above=i%3===0;
        const v=above?-high*em:0;
        pen.globalAlpha=held*(lead?1:.78);
        pointer(x+dx-v*Math.sin(a),y+dy+v*Math.cos(a)+(above?-1:1)*(1-held)*.38*em,
          tip*(lead?.93:.6),above?-2.12:.23);
      }
    }
    const touch=smooth(.704,.82,phase),release=smooth(.938,1.018,phase);
    if(touch>0&&release<1){
      const f=sorts[6],dx=(1-fix)*.064*em;
      const x=f.x+dx*.58+.035*em,y=f.y-dx-.61*em;
      const ink=touch*(1-release);
      rule(x-.075*em,y-.055*em,x+.115*em,y-.055*em,'#ff4221',ink);
      pen.globalAlpha=ink;
      pointer(x+em*(.085+.69*(1-touch)+.38*release),y-em*(.055+.47*(1-touch)+.29*release),tip*1.08,-1.93,true);
    }
    pen.restore();
  }
  return {resize,draw};
}

export function catcher(game:HTMLElement) {
  const canvas=game.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
  const start=game.querySelector<HTMLButtonElement>('[data-start]')!;
  const pause=game.querySelector<HTMLButtonElement>('[data-pause]')!;
  const label=game.querySelector('[data-score]')!,report=game.querySelector('small')!;
  const stars:{x:number;y:number;speed:number}[]=[];
  let x=320,direction=0,frame=0,last=0,elapsed=0,spawn=0,score=0;
  function draw() {
    ctx.fillStyle='#172541';
    ctx.fillRect(0,0,640,288);
    ctx.fillStyle='#829cc6';
    for (let i=0;i<62;i++) ctx.fillRect((i*97)%640,(i*i*77)%288,2,2);
    for (const s of stars) {
      ctx.fillStyle='#ffda76';
      ctx.beginPath();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI/2,r=i%2?6:15;
        ctx.lineTo(s.x+r*Math.cos(a),s.y+r*Math.sin(a));
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle='#f7efe1';
    ctx.fillRect(x-35,232,70,48);
    ctx.fillRect(x-41,280,82,6);
    ctx.fillStyle='#efa845';
    for (const dx of [-30,3]) for (const y of [236,258]) ctx.fillRect(x+dx,y,27,18);
    label.textContent=score+' caught · '+Math.ceil(Math.max(0,20-elapsed))+' s';
  }
  const move=(next:number)=>{ x=Math.max(41,Math.min(599,next)); };
  function stop() {
    cancelAnimationFrame(frame);
    frame=direction=0;
    pause.textContent='Resume';
  }
  function tick(now:number) {
    const dt=Math.min((now-last)/1000,20-elapsed);
    last=now;
    elapsed+=dt;
    move(x+direction*410*dt);
    if (elapsed>=spawn) {
      stars.push({x:40+Math.random()*560,y:-16,speed:113+Math.random()*48});
      spawn=elapsed+.65;
    }
    for (let i=stars.length-1;i>=0;i--) {
      const star=stars[i]!,prev=star.y;
      star.y+=star.speed*dt;
      if (prev<232 && star.y>=232 && Math.abs(star.x-x)<=43) { score++; stars.splice(i,1); }
      else if (star.y>305) stars.splice(i,1);
    }
    draw();
    if (elapsed<20) frame=requestAnimationFrame(tick);
    else {
      stop();
      pause.disabled=true;
      pause.textContent='Pause';
      report.textContent='Time up! You caught '+score+' stars.';
    }
  }
  function run() {
    pause.disabled=false;
    pause.textContent='Pause';
    last=performance.now();
    frame=requestAnimationFrame(tick);
    canvas.focus({preventScroll:true});
  }
  start.onclick=()=>{
    stop();
    report.textContent='';
    stars.length=0;
    x=320;
    elapsed=spawn=score=0;
    start.textContent='Restart';
    run();
  };
  pause.onclick=()=>frame?stop():run();
  canvas.onkeydown=e=>{
    if (!frame||!['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    direction=e.key==='ArrowRight'?1:-1;
    if (!e.repeat) move(x+25*direction);
  };
  canvas.onkeyup=canvas.onblur=()=>{ direction=0; };
  function point(e:PointerEvent) {
    if (!frame) return;
    const rect=canvas.getBoundingClientRect();
    move((e.clientX-rect.left)*640/rect.width);
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e);};
  canvas.onpointermove=e=>{ if (canvas.hasPointerCapture(e.pointerId)) point(e); };
  draw();
  return ()=>{ if (frame) stop(); };
}

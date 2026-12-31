import { random } from './random.ts';
import { acceleration } from './algorithms.ts';
import { shell } from './shell.ts';

export function mount(container:HTMLElement,options:URLSearchParams) {
  const ui=shell(container,options),{canvas,signal}=ui,ctx=canvas.getContext('2d')!;
  const buffer=document.createElement('canvas');
  buffer.width=600;
  buffer.height=330;
  const ink=buffer.getContext('2d')!;
  let x=300,y=165;
  const next=random(17);
  const initial=Array.from({length:360},()=>({x:next()*600,y:next()*330,vx:0,vy:0}));
  let cloud=initial.map(p=>({...p}));
  function draw() {
    ctx.drawImage(buffer,0,0);
    ctx.strokeStyle='#fffbdf';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.arc(x,y,13,0,2*Math.PI);
    ctx.stroke();
    ui.result.textContent=`${ui.number('density')} sparks · ${ui.value('force')==='pull'?'Attract':'Repel'} (${Math.round(x)}, ${Math.round(y)})`;
  }
  function paint(dt:number) {
    ink.fillStyle=`rgba(27,35,72,${dt?1-ui.number('trails')/100:1})`;
    ink.fillRect(0,0,600,330);
    const n=ui.number('density'),pull=ui.value('force')==='pull';
    for (let i=0;i<n;i++) {
      const p=cloud[i]!,[ax,ay]=acceleration(x-p.x,y-p.y,pull);
      if (dt) {
        const damping=Math.exp(-dt*1.6);
        p.vx=(p.vx+ax*dt)*damping;
        p.vy=(p.vy+ay*dt)*damping;
        p.x+=p.vx*dt;
        p.y+=p.vy*dt;
        if (p.x<0||p.x>600) { p.x=Math.min(600,Math.max(0,p.x)); p.vx*=-.85; }
        if (p.y<0||p.y>330) { p.y=Math.min(330,Math.max(0,p.y)); p.vy*=-.85; }
      }
      ink.fillStyle=['#8cd2fa','#ffe698','#ef9883'][i%3]!;
      ink.fillRect(p.x-2,p.y-2,4,4);
    }
    draw();
  }
  function move(a:number,b:number) {
    x=Math.max(0,Math.min(600,a));
    y=Math.max(0,Math.min(330,b));
    draw();
  }
  function point(e:PointerEvent) {
    const r=canvas.getBoundingClientRect();
    move((e.clientX-r.left)*600/r.width,(e.clientY-r.top)*330/r.height);
  }
  canvas.addEventListener('pointerdown',e=>{ canvas.setPointerCapture(e.pointerId); point(e); },{signal});
  canvas.addEventListener('pointermove',e=>{ if (e.buttons || e.pointerType==='mouse') point(e); },{signal});
  canvas.addEventListener('keydown',e=>{
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    move(x+(e.key==='ArrowLeft'?-15:e.key==='ArrowRight'?15:0),y+(e.key==='ArrowUp'?-15:e.key==='ArrowDown'?15:0));
  },{signal});
  ui.change=key=>{
    if (key==='reset') { x=300; y=165; cloud=initial.map(p=>({...p})); }
    if (key==='force') cloud.forEach(p=>{ p.vx=p.vy=0; });
    paint(0);
  };
  ui.tick=paint;
  return ui.run();
}

import { shell } from './shell.ts';

export function mount(container:HTMLElement,options:URLSearchParams) {
  const ui=shell(container,options),ctx=ui.canvas.getContext('2d')!;
  ui.change=()=>{
    const guide=ui.number('guide')/100,arrows=ui.value('scene')==='arrows';
    ctx.fillStyle='#fae4db';
    ctx.fillRect(0,0,600,330);
    if (arrows) {
      ctx.lineWidth=8;
      ctx.strokeStyle='#502649';
      for (const [y,d] of [[95,-56],[235,56]] as const) {
        ctx.beginPath();
        ctx.moveTo(145,y);
        ctx.lineTo(455,y);
        ctx.stroke();
        ctx.globalAlpha=1-.87*guide;
        ctx.beginPath();
        for (const [x,offset] of [[145,d],[455,-d]] as const) {
          ctx.moveTo(x+offset,y-44);
          ctx.lineTo(x,y);
          ctx.lineTo(x+offset,y+44);
        }
        ctx.stroke();
        ctx.globalAlpha=1;
      }
      ctx.strokeStyle='#186464';
      ctx.lineWidth=3;
      ctx.beginPath();
      for (const x of [145,455]) {
        ctx.moveTo(x,95);
        ctx.lineTo(x,95+140*guide);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle='#202330';
      ctx.fillRect(0,0,300,330);
      ctx.fillStyle='#f5f4ed';
      ctx.fillRect(300,0,300,330);
      ctx.fillStyle='#888888';
      ctx.fillRect(90,105,120+Math.round(180*guide),120);
      ctx.fillRect(390,105,120,120);
    }
    ui.result.textContent=arrows?'Two 310-unit shafts · Guide '+Math.round(guide*100)+'%':'Both windows · #888888 grey';
    ui.canvas.setAttribute('aria-label',arrows?'Two equally long lines with opposite fins. Vertical guides join their ends.':'Identical grey squares on dark and light backgrounds. Reveal connects them.');
  };
  return ui.run();
}

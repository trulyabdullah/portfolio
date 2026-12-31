import { shell } from './shell.ts';
import { bars, sortPlan } from './algorithms.ts';

export function mount(container:HTMLElement,options:URLSearchParams) {
  const ui=shell(container,options),ctx=ui.canvas.getContext('2d')!;
  let data:number[]=[],plan:ReturnType<typeof sortPlan>=[],count=0,index=0,progress=0;
  function draw() {
    const op=plan[index-1];
    ctx.fillStyle='#ffeed8';
    ctx.fillRect(0,0,600,330);
    ctx.font='17px monospace';
    ctx.textAlign='center';
    data.forEach((n,i)=>{
      const comparing=op && 'compare' in op && op.compare.includes(i);
      const writing=op && 'write' in op && op.write[0]===i;
      ctx.fillStyle=index===plan.length?'#217055':comparing?'#dd572d':writing?'#2e72c2':'#323d75';
      ctx.fillRect(20+i*28,305-n*17,22,n*17);
      ctx.fillText(String(n),31+i*28,297-n*17);
    });
    ui.result.textContent=`${count} ${count===1?'comparison':'comparisons'} · ${index===plan.length?'Sorted':index+' / '+plan.length+' steps'}`;
    ui.canvas.setAttribute('aria-label','Bar heights in order '+data.join(', '));
  }
  function init() {
    data=bars(ui.number('seed'));
    plan=sortPlan(data,ui.value('method'));
    index=count=progress=0;
  }
  ui.change=name=>{ if (name!=='speed') init(); draw(); };
  ui.tick=(dt,single)=>{
    if (index===plan.length) init();
    progress=single?1:progress+dt*ui.number('speed');
    if (progress<1) return;
    while (progress>=1 && index<plan.length) {
      const op=plan[index++]!;
      if ('compare' in op) count++;
      else data[op.write[0]]=op.write[1];
      progress--;
    }
    draw();
    return index<plan.length;
  };
  return ui.run();
}

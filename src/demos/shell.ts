import { reduced } from '../scripts/preferences.ts';

export function playback(root:HTMLElement,signal:AbortSignal,tick:(seconds:number,single:boolean)=>boolean|void) {
  const play=root.querySelector<HTMLButtonElement>('[data-tool=play]');
  let frame=0,previous=0;
  function stop() {
    cancelAnimationFrame(frame);
    frame=0;
    if (play) play.textContent='Play';
  }
  if (!play) return stop;
  function update(now:number) {
    const dt=Math.min(.066,(now-previous)/1000);
    if (dt>=1/32) {
      previous=now;
      if (tick(dt,false)===false) { stop(); return; }
    }
    frame=requestAnimationFrame(update);
  }
  function motion() {
    stop();
    play!.hidden=reduced.matches || !!document.documentElement.dataset.still;
  }
  play.addEventListener('click',()=>{
    if (frame) { stop(); return; }
    if (play.hidden || document.hidden) return;
    play.textContent='Pause';
    previous=performance.now();
    frame=requestAnimationFrame(update);
  },{signal});
  root.querySelector('[data-tool=step]')!.addEventListener('click',()=>{ stop(); tick(1/30,true); },{signal});
  signal.addEventListener('abort',stop);
  document.addEventListener('visibilitychange',stop,{signal});
  addEventListener('pagehide',stop,{signal});
  addEventListener('motionchange',motion,{signal});
  reduced.addEventListener('change',motion,{signal});
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{ if (!entries[0]?.isIntersecting) stop(); });
    observer.observe(root);
    signal.addEventListener('abort',()=>observer.disconnect());
  }
  motion();
  return stop;
}

type Input=HTMLInputElement|HTMLSelectElement;
export function shell(container:HTMLElement,options:URLSearchParams) {
  const controller=new AbortController();
  const {signal}=controller;
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>container.querySelector<T>(s)!;
  const fields=Array.from(container.querySelectorAll<Input>('.variables [name]'));
  const field=(key:string)=>get<Input>('[name="'+key+'"]');
  const value=(key:string)=>field(key).value;
  const number=(key:string)=>Number(value(key));
  const link=get<HTMLAnchorElement>('[data-preset]');
  const defaults=fields.map(input=>input instanceof HTMLSelectElement?input.options[0]!.value:input.defaultValue);
  function restore(params:URLSearchParams) {
    fields.forEach((input,i)=>{
      const raw=params.get(input.name);
      input.value=defaults[i]!;
      if (raw===null || params.getAll(input.name).length!==1) return;
      if (input instanceof HTMLSelectElement) {
        if ([...input.options].some(opt=>opt.value===raw)) input.value=raw;
      } else if (input.type==='range' ? /^\d{1,3}$/.test(raw) && +raw>=+input.min && +raw<=+input.max :
        raw.length<=input.maxLength && /^[\p{L}\p{N} '’-]*$/u.test(raw)) input.value=raw;
    });
  }
  function sync() {
    const params=new URLSearchParams();
    for (const input of fields) {
      params.set(input.name,input.value);
      const output=get('[data-current="'+input.name+'"]');
      if (output) output.textContent=input.value;
    }
    link.href='?'+params;
  }
  restore(options);
  const ui={
    canvas:get<HTMLCanvasElement>('canvas'),result:get('[data-result]'),signal,get,field,value,number,sync,
    stop:()=>{},change:(_name:string)=>{},tick:(_seconds:number,_single:boolean):void|boolean=>{},
    run(){
      ui.stop=playback(container,signal,(seconds,single)=>ui.tick(seconds,single));
      const render=(key:string)=>{
        if (['reset','method','seed'].includes(key)) ui.stop();
        sync();
        ui.change(key);
      };
      for (const input of fields) input.addEventListener('input',()=>render(input.name),{signal});
      get('[data-tool=reset]').addEventListener('click',()=>{
        restore(new URLSearchParams());
        history.replaceState(null,'',location.pathname+location.hash);
        render('reset');
      },{signal});
      render('init');
      get('[data-static]').hidden=true;
      get('[data-live]').hidden=false;
      return ()=>controller.abort();
    },
  };
  return ui;
}

import { saved, save, reduced, setTheme } from './preferences.ts';
import { detector, fall } from './play.ts';

const get=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const root=document.documentElement;
const enabled=get<HTMLInputElement>('#effects');
const lamp=get<HTMLButtonElement>('.s-lamp'), studio=get('.studio');
const pad=get('.play-pad'),result=get('#pad-result'),note=get('#prank-note');
const retro=get<HTMLButtonElement>('[data-retro]'),normal=get<HTMLButtonElement>('#normal-theme');
const gravity=get<HTMLButtonElement>('[data-gravity]'),idle=get<HTMLInputElement>('[data-idle]');
const game=get('.catch-game'),resetPet=get<HTMLButtonElement>('[data-pet-reset]');
const labNames:Record<string,string>={
  sorting:'Sorting',particles:'Particles',terrain:'Terrain',shader:'Tidal light',
  pathfinding:'Pathfinding',illusions:'Optical illusions',search:'Search engine',
  'window-seat':'Window Seat','pocket-remote':'Pocket Remote',
};
const awards:Record<string,string>={room:'Found the room',inspect:'Under the hood',...labNames};
const code=detector();
let earned=new Set<string>();
let pauseGame=()=>{},stopScene=()=>{},petTimer=0,prankTimer=0,idleTimer=0;
const canMove=()=>enabled.checked && !document.hidden && !reduced.matches && !root.dataset.still;
function loadBadges(){
  earned=new Set((saved('badges')??'').split(',').filter(id=>Object.hasOwn(awards,id)));
}
function grant(id:string){
  if (!enabled.checked || !Object.hasOwn(awards,id) || earned.has(id)) return;
  earned.add(id);
  save('badges',[...earned].join(','));
}
function awardVisit(){
  if (studio) grant('room');
  const id=location.pathname.match(/^\/lab\/([a-z-]+)\/?$/)?.[1];
  if (id && Object.hasOwn(labNames,id)) grant(id);
}
addEventListener('inspected',()=>grant('inspect'));

function dialog(name:string) {
  const sheet=document.createElement('dialog');
  sheet.className='sheet secret';
  sheet.setAttribute('aria-label',name);
  const title=document.createElement('h2'),close=document.createElement('button');
  title.textContent=name;
  close.className='dismiss';
  close.setAttribute('aria-label','Close');
  close.textContent='×';
  close.onclick=()=>sheet.close();
  title.append(close);
  sheet.append(title);
  sheet.onclose=()=>sheet.remove();
  document.body.append(sheet);
  return sheet;
}
addEventListener('badges',()=>{
  const sheet=dialog('Badges'),list=document.createElement('ul'),clear=document.createElement('button');
  function render(){
    list.replaceChildren();
    for (const [id,name] of Object.entries(awards)){
      const li=document.createElement('li');
      li.textContent=(earned.has(id)?'✓ ':'Locked · ')+name;
      list.append(li);
    }
  }
  clear.className='btn secondary';
  clear.textContent='Reset badges';
  clear.onclick=()=>{earned.clear();save('badges');render();};
  render();
  sheet.append(list,clear);
  sheet.showModal();
});
addEventListener('terminal',()=>{
  const sheet=dialog('Terminal'),log=document.createElement('div'),form=document.createElement('form');
  const input=document.createElement('input');
  input.setAttribute('aria-label','Command');
  input.autocomplete='off';
  input.maxLength=55;
  input.autofocus=true;
  const run=document.createElement('button');
  run.textContent='Run';
  log.setAttribute('role','log');
  function line(text:string,href?:string){
    const el=document.createElement('p');
    if (href) {
      const link=document.createElement('a');
      link.textContent=text;
      link.href=href;
      link.className='text-link';
      el.append(link);
    } else el.textContent=text;
    log.append(el);
    if (log.children.length>30) log.firstElementChild?.remove();
    log.scrollTop=log.scrollHeight;
  }
  const help='help · about · projects · theme · clear · exit';
  line(help);
  form.append(input,run);
  sheet.append(log,form);
  form.onsubmit=e=>{
    e.preventDefault();
    const command=input.value.trim().toLowerCase();
    input.value='';
    switch(command) {
      case 'help': line(help); break;
      case 'about': line('Abdullah Ansari · Full-stack developer ↗','/about/'); break;
      case 'projects': line('Browse the work ↗','/projects/'); break;
      case 'theme': {
        const mode=get('#theme').hasAttribute('data-dark')?'light':'dark';
        setTheme(mode);
        line('Theme set to '+mode+'.');
        break;
      }
      case 'clear': log.replaceChildren(); break;
      case 'exit': sheet.close(); return;
      default: line('Unknown command. Type help.');
    }
    input.focus();
  };
  sheet.showModal();
  input.focus();
});

function setRetro(on:boolean) {
  root.toggleAttribute('data-retro-theme',on);
  normal.hidden=!on;
  if (retro) {
    retro.hidden=on || saved('retroUnlocked')!=='yes';
    if (!on) result.textContent='';
  }
}
normal.onclick=()=>setRetro(false);
const visitor=document.createElement('aside');
visitor.className='visitor';
const pet=document.createElement('button'),dismiss=document.createElement('button');
pet.setAttribute('aria-label','Greet the visiting cat');
pet.innerHTML='<svg viewBox="0 0 60 44" aria-hidden="true"><path fill="currentColor" d="M8 40v-8H4V18h5v11h6V8h5v4h5v4h14v-4h5V8h5v26h-5v6z"/><path fill="var(--paper)" d="M24 22h5v5h-5zm12 0h5v5h-5z"/><path fill="#f29377" d="M30 29h5v4h-5z"/></svg>';
dismiss.textContent='Dismiss cat';
const greeting=document.createElement('span');
greeting.textContent='A visitor from the window.';
pet.onclick=()=>{greeting.textContent='Prrr… Type “badges” in search.';};
dismiss.onclick=()=>{
  save('catAway','yes');
  visitor.remove();
  resetPet.hidden=false;
};
visitor.append(pet,greeting,dismiss);
function invite() {
  clearTimeout(petTimer);
  const place=get('.bedroom .studio-key')??get('.lab-play')??get('main .page-head');
  if (!place || !canMove() || !earned.has('room') || saved('catAway') ||
      !['/room/','/lab/','/about/','/personal/'].includes(location.pathname) ||
      Date.now()-Number(saved('catVisit'))<15*60*1000) return;
  petTimer=window.setTimeout(()=>{
    if (!canMove() || saved('catAway') || document.querySelector('dialog[open]')) return;
    place.after(visitor);
    save('catVisit',String(Date.now()));
  },1500);
}
resetPet.onclick=()=>{save('catAway');save('catVisit');resetPet.hidden=true;invite();};

function restoreLight(){
  clearTimeout(prankTimer);
  studio?.classList.remove('lights-out');
  if (note) note.textContent='';
}
if (studio) {
  const light=get<HTMLButtonElement>('[data-light]');
  light.hidden=lamp.hidden=false;
  light.onclick=lamp.onclick=()=>{
    restoreLight();
    const night=studio.classList.toggle('evening');
    for (const b of [light,lamp]) b.setAttribute('aria-pressed',String(night));
    lamp.firstElementChild!.textContent=night?'☾':'☼';
    light.textContent=night?'Switch to day':'Switch to night';
  };
  function arrow(key:string) {
    if (!enabled.checked) return;
    const n=code.enter(key,performance.now());
    result.textContent=n+' / 6';
    if (n===6) {
      save('retroUnlocked','yes');
      setRetro(true);
      result.textContent='Retro unlocked! Press Escape to return.';
    }
  }
  pad.onkeydown=e=>{
    if (e.target!==pad || !/^Arrow(Up|Left|Right|Down)$/.test(e.key) || e.isComposing || e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    arrow(e.key);
  };
  pad.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>arrow(b.dataset.arrow!));
  retro.onclick=()=>setRetro(true);
  get('[data-trouble]').onclick=()=>{
    restoreLight();
    note.textContent='“I was asleep.” — the cat, now in charge of the light switch';
    if (canMove()) {
      studio.classList.add('lights-out');
      prankTimer=window.setTimeout(restoreLight,4000);
    }
  };
}

let idleActive=false;
function animate(layer:HTMLElement,update:(dt:number,age:number)=>boolean) {
  stopScene();
  document.body.append(layer);
  let frame=0,last=performance.now();
  const start=last;
  stopScene=()=>{cancelAnimationFrame(frame);layer.remove();idleActive=false;stopScene=()=>{};};
  function tick(now:number){
    if (!canMove() || !update(Math.min(.04,(now-last)/1000),now-start)) { stopScene(); return; }
    last=now;
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
function monogram(){
  if (!idle.checked || !canMove() || document.querySelector('dialog[open],form :focus,:is(input:not([data-idle]),textarea,select,[contenteditable]):focus')) return;
  const logo=document.createElement('div');
  logo.className='idle-logo';
  logo.textContent='AA';
  logo.setAttribute('aria-hidden','true');
  let x=30,y=50,vx=128,vy=84;
  animate(logo,dt=>{
    x+=vx*dt;
    y+=vy*dt;
    const right=Math.max(0,innerWidth-logo.offsetWidth),bottom=Math.max(0,innerHeight-logo.offsetHeight);
    if (x<0||x>right) vx=-vx;
    if (y<0||y>bottom) vy=-vy;
    x=Math.max(0,Math.min(x,right));
    y=Math.max(0,Math.min(y,bottom));
    logo.style.transform=`translate(${x}px,${y}px)`;
    return true;
  });
  idleActive=true;
}
function activity(){
  clearTimeout(idleTimer);
  if (idleActive) stopScene();
  if (idle?.checked && canMove()) idleTimer=window.setTimeout(monogram,90000);
}
if (gravity){
  gravity.onclick=()=>{
    const message=get('.lab-play small');
    if (!canMove()) {message.textContent='Motion is paused. The cards are staying put.';return;}
    message.textContent='';
    const layer=document.createElement('div');
    layer.className='falling';
    layer.setAttribute('aria-hidden','true');
    const pieces=[...document.querySelectorAll('.listing .tile')].slice(0,4).map((tile,i)=>{
      const copy=tile.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      layer.append(copy);
      copy.style.left=5+i*24+'%';
      return {copy,y:-i*96,speed:0};
    });
    animate(layer,(dt,age)=>{
      for(const item of pieces){
        fall(item,innerHeight-item.copy.offsetHeight,dt);
        item.copy.style.transform=`translateY(${item.y}px) rotate(${item.speed/26}deg)`;
      }
      return age<7400;
    });
  };
  idle.onchange=activity;
  for (const event of ['pointerdown','pointermove','wheel','scroll','touchstart','keydown','focusin','focusout','resize','input','blur']) {
    addEventListener(event,activity,{passive:true,capture:true});
  }
}
if (game) void import('./catcher.ts').then(({catcher})=>{ pauseGame=catcher(game);game.hidden=!enabled.checked; });
function stop(){
  stopScene();
  clearTimeout(petTimer);
  clearTimeout(idleTimer);
  visitor.remove();
  pauseGame();
  restoreLight();
  code.reset();
  setRetro(false);
}
function reflect(on=saved('effects')!=='off'){
  stop();
  enabled.checked=on;
  resetPet.hidden=!saved('catAway');
  for (const group of document.querySelectorAll<HTMLElement>('.room-secrets,.lab-play')) group.hidden=!enabled.checked;
  if (game && game.querySelector('canvas')?.onkeydown) game.hidden=!enabled.checked;
  if (idle) idle.checked=false;
}
enabled.onchange=()=>{
  const on=enabled.checked;
  save('effects',on?'':'off');
  reflect(on);
};
loadBadges();
reflect();
awardVisit();
invite();
addEventListener('keydown',e=>{ if (e.key==='Escape') stop(); });
addEventListener('pagehide',stop);
addEventListener('pageshow',e=>{ if(e.persisted) {loadBadges();reflect();invite();} });
addEventListener('localreset',()=>{loadBadges();reflect();});
document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop();else {invite();activity();} });
function motion(){stop();invite();activity();}
reduced.addEventListener('change',motion);
addEventListener('motionchange',motion);

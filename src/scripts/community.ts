import { actions, palette, type Feed, type Pixel, type Contribution, type Totals } from '../../shared/community.ts';
import { challenge, resetChallenge } from './challenge.ts';
import { save, saved, setTheme, setAccent, toggleMotion } from './preferences.ts';

const root=document.querySelector<HTMLElement>('[data-community]')!;
const find=<T extends HTMLElement=HTMLElement>(selector:string,parent:ParentNode=root)=>parent.querySelector<T>(selector)!;
const button=(selector:string,parent:ParentNode=root)=>find<HTMLButtonElement>(selector,parent);
class Problem extends Error {}
async function api<T>(path:string,data?:object):Promise<T> {
  const response=await fetch('/api/'+path,{
    method:data?'POST':'GET',signal:AbortSignal.timeout(12000),cache:'no-store',redirect:'error',
    ...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}),
  });
  const result=await response.json();
  if (!response.ok) throw new Problem(result.error?.message || 'Please try again later.');
  return result.data;
}
async function send<T>(panel:HTMLElement,kind:keyof typeof actions,data:object,success:(value:T)=>string) {
  if (panel.hasAttribute('aria-busy')) return;
  const status=find('.delivery',panel), box=find('[data-verify]',panel);
  const controls=panel.querySelectorAll<HTMLButtonElement>('button:not(:disabled), input, textarea');
  panel.setAttribute('aria-busy','true');
  controls.forEach(c=>c.disabled=true);
  let sent=false;
  try {
    status.textContent='Checking for spam…';
    const token=await challenge(box,root.dataset.community!,actions[kind]);
    sent=true;
    status.textContent='Sending…';
    const route=['guest','ama','feedback'].includes(kind)?'submissions':kind;
    const response=await api<T>(route,{...data,token});
    status.textContent=success(response);
  } catch(error) {
    status.textContent=error instanceof Problem ? error.message : sent ?
      'Delivery uncertain. Retry only if you’re comfortable sending this twice.' : 'Verification unavailable. Try again.';
  } finally {
    panel.removeAttribute('aria-busy');
    controls.forEach(c=>c.disabled=false);
    resetChallenge(box);
  }
}

for (const form of root.querySelectorAll<HTMLFormElement>('[data-compose]')) {
  const kind=form.dataset.compose as 'guest'|'ama'|'feedback';
  const alias=find<HTMLInputElement>('[data-alias]',form), message=find<HTMLTextAreaElement>('textarea',form);
  function preview() {
    if (!alias) return;
    find('.preview h3',form).textContent=alias.value.trim()||'Anonymous';
    find('.preview p',form).textContent=message.value.trim()||'Your message will appear here.';
  }
  form.oninput=preview;
  button('button',form).disabled=false;
  form.onsubmit=e=>{
    e.preventDefault();
    if (!message.value.trim()) { find('.delivery',form).textContent='Write a message first.'; return; }
    void send<{receipt:string}>(form,kind,{kind,body:message.value.trim(),alias:alias?.value.trim()},({receipt})=>{
      form.reset();
      preview();
      return (kind==='feedback'?'Received privately.':'Awaiting review.')+' Receipt '+receipt;
    });
  };
}

for (const panel of root.querySelectorAll<HTMLElement>('[data-feed]')) {
  const entries=find('[data-entries]',panel), status=find('[role=status]',panel), more=button('button',panel);
  let cursor:string|null=null;
  async function load() {
    more.hidden=true;
    status.textContent='Loading…';
    try {
      const {items,next}=await api<Feed>(panel.dataset.feed+(cursor?'?cursor='+encodeURIComponent(cursor):''));
      for (const item of items) {
        const note=document.createElement('article');
        note.className='note';
        const title=document.createElement('h3'), text=document.createElement('p'), time=document.createElement('time');
        time.textContent=new Date(item.created_at*1000).toLocaleDateString('en-GB',{dateStyle:'medium'});
        title.textContent=item.answer?item.body:item.alias||'Anonymous';
        text.textContent=item.answer||item.body;
        note.append(time,title,text);
        entries.append(note);
      }
      status.textContent=entries.children.length?'':panel.dataset.feed==='ama'?'No published answers yet.':'No approved notes yet.';
      cursor=next;
      more.hidden=!next;
      more.textContent='Load more ↓';
    } catch {
      status.textContent='Couldn’t load this page.';
      more.textContent='Try again';
      more.hidden=false;
    }
  }
  more.onclick=load;
  void load();
}

function wall(panel:HTMLElement) {
  const canvas=find<HTMLCanvasElement>('canvas',panel), ctx=canvas.getContext('2d')!;
  const place=button('[data-place]'), refresh=button('[data-refresh]'), zoom=button('[data-zoom]');
  const swatches=panel.querySelectorAll<HTMLButtonElement>('.swatches button');
  let x=15,y=15,color=1,pixels:Pixel[]=[],version=0,ready=false;
  function draw() {
    ctx.fillStyle='#e7ebef';
    ctx.fillRect(0,0,768,768);
    ctx.fillStyle='#fcfcf9';
    for (let i=0;i<1024;i++) ctx.fillRect(i%32*24,Math.floor(i/32)*24,23,23);
    for (const p of pixels) {
      ctx.fillStyle=palette[p.color]![1];
      ctx.fillRect(p.x*24,p.y*24,24,24);
    }
    ctx.strokeStyle='#112339';
    ctx.lineWidth=4;
    ctx.strokeRect(x*24+2,y*24+2,20,20);
    ctx.strokeStyle='#fff';
    ctx.lineWidth=2;
    ctx.strokeRect(x*24+5,y*24+5,14,14);
    ctx.fillStyle=palette[color]![1];
    ctx.fillRect(x*24+6,y*24+6,12,12);
    const current=pixels.find(p=>p.x===x && p.y===y);
    find('[data-selection]').textContent=`(${x}, ${y}) · ${ready?current?palette[current.color]![0]:'Empty':'Unknown'} → ${palette[color]![0]}`;
  }
  function center() {
    const frame=canvas.parentElement!;
    frame.scrollLeft=(x+.5)*canvas.clientWidth/32-frame.clientWidth/2;
    frame.scrollTop=(y+.5)*canvas.clientHeight/32-frame.clientHeight/2;
  }
  swatches.forEach((b,i)=>b.onclick=()=>{
    color=i;
    swatches.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    draw();
  });
  zoom.onclick=()=>{
    const on=canvas.classList.toggle('zoomed');
    zoom.setAttribute('aria-pressed',String(on));
    center();
  };
  const clamp=(n:number)=>Math.min(31,Math.max(0,Math.floor(n)));
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    x=clamp((e.clientX-rect.left)*32/rect.width);
    y=clamp((e.clientY-rect.top)*32/rect.height);
    draw();
  };
  canvas.onkeydown=e=>{
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    x=clamp(x+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'));
    y=clamp(y+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'));
    center();
    draw();
  };
  const status=find('[data-board-status]');
  async function load() {
    const id=++version;
    status.textContent='Refreshing…';
    try {
      const cells=await api<Pixel[]>('pixels');
      if (id!==version) return;
      pixels=cells;
      ready=true;
      draw();
      status.textContent=cells.length+' / 1,024 squares filled';
    } catch {
      if (id===version) status.textContent='Wall unavailable. Refresh to try again.';
    }
    if (!panel.hasAttribute('aria-busy')) place.disabled=!ready;
  }
  place.onclick=()=>send<Pixel>(panel,'pixels',{x,y,color},cell=>{
    pixels=pixels.filter(p=>p.x!==cell.x||p.y!==cell.y).concat(cell);
    draw();
    void load();
    return `Saved ${palette[cell.color]![0]} at (${cell.x}, ${cell.y}).`;
  });
  refresh.disabled=false;
  refresh.onclick=load;
  const resume=()=>{ if (!document.hidden && !panel.hasAttribute('aria-busy')) void load(); };
  window.addEventListener('focus',resume);
  document.addEventListener('visibilitychange',resume);
  draw();
  void load();
}
function atlas(panel:HTMLElement) {
  const form=find<HTMLFormElement>('form',panel), list=find('ol',panel);
  const status=find('[data-map-status]'), retry=button('[data-retry]',panel);
  async function load() {
    retry.hidden=true;
    status.textContent='Loading…';
    try {
      const rows=await api<Contribution[]>('map');
      const names=new Intl.DisplayNames(['en'],{type:'region'});
      list.replaceChildren();
      for (const el of panel.querySelectorAll('.contributed')) el.classList.remove('contributed');
      for (const {code,total} of rows) {
        const item=document.createElement('li');
        item.textContent=names.of(code)+' · '+total;
        list.append(item);
        panel.querySelectorAll('[data-country="'+CSS.escape(code)+'"]').forEach(n=>n.classList.add('contributed'));
      }
      status.textContent=rows.length?'':'No countries above the privacy threshold yet';
    } catch {
      status.textContent='Country totals unavailable.';
      retry.hidden=false;
    }
  }
  retry.onclick=load;
  void load();
  let last=Number(saved('countryTime'))||0;
  button('button',form).disabled=false;
  form.onsubmit=e=>{
    e.preventDefault();
    if (Date.now()-last<60000) { find('.delivery',form).textContent='Please wait a minute before adding another.'; return; }
    void send(form,'map',{consent:true},()=>{
      last=Date.now();
      save('countryTime',String(last));
      form.reset();
      void load();
      return 'Contribution added. Thank you!';
    });
  };
}
function reactionBar(project:string) {
  const buttons=root.querySelectorAll<HTMLButtonElement>('[data-vote]');
  const retry=button('[data-retry]'), status=find('.delivery');
  function display(counts:Totals) {
    for (const b of buttons) {
      find('span',b).textContent=String(counts[b.dataset.vote as keyof Totals]);
      b.disabled=false;
    }
  }
  let memory='';
  function nonce() {
    const day=new Date().toISOString().slice(0,10);
    const value=saved('reactionDay')||memory;
    if (!value.startsWith(day+':')||value.length!==47) {
      memory=day+':'+crypto.randomUUID();
      save('reactionDay',memory);
      return memory.slice(11);
    }
    return value.slice(11);
  }
  for (const b of buttons) b.onclick=()=>send<{added:boolean;totals:Totals}>(root,'reactions',
    {project,reaction:b.dataset.vote,nonce:nonce()},result=>{
      display(result.totals);
      return result.added?'Reaction recorded. Thanks!':'Already counted a reaction here today.';
    });
  async function load() {
    retry.hidden=true;
    try {
      display(await api<Totals>('reactions?project='+encodeURIComponent(project)));
      status.textContent='';
    } catch {
      status.textContent='Reactions unavailable.';
      retry.hidden=false;
    }
  }
  retry.onclick=load;
  void load();
}

if (find('#wall')) wall(find('#wall'));
if (find('#map')) atlas(find('#map'));
if (root.dataset.reactionProject) reactionBar(root.dataset.reactionProject);
const clear=button('[data-clear-local]');
if (clear) {
  clear.disabled=false;
  clear.onclick=()=>{
    setTheme('system');
    setAccent('blue');
    if (document.documentElement.dataset.still) toggleMotion();
    const keys=['appearance','accent','still','recent','singleKeys','reactionDay','countryTime','badges','catVisit','catAway','retroUnlocked','effects'];
    keys.forEach(key=>save(key));
    dispatchEvent(new Event('localreset'));
    find('[role=status]').textContent=keys.some(key=>saved(key))?'Some settings could not be cleared.':'Local data cleared.';
  };
}

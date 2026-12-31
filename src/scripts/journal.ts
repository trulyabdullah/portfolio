export {};
const buttons = (scope:ParentNode,match:string)=>[...scope.querySelectorAll<HTMLButtonElement>(match)];
for(const button of buttons(document,'[data-share]')) {
  button.hidden=false;
  let timer:number;
  button.addEventListener('click',async()=>{
    const url=new URL(button.dataset.share!,location.href).href;
    const status=button.nextElementSibling!;
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(url);
      button.textContent='Copied!';
      status.textContent='Link copied';
    } catch {
      window.prompt('Copy this link',url);
    }
    timer=window.setTimeout(()=>{button.textContent='Copy link';status.textContent='';},2100);
  });
}

const album=document.querySelector('.album');
if(album) {
  const prints=album.querySelectorAll('figure');
  const shuffle=album.querySelector<HTMLButtonElement>('button');
  let current=0;
  if(shuffle){
    shuffle.hidden=false;
    shuffle.onclick=()=>{
      prints[current]!.hidden=true;
      current=(current+1)%prints.length;
      prints[current]!.hidden=false;
    };
  }
}

const filters=document.querySelector<HTMLElement>('#shelf-filters');
if(filters) {
  const options=buttons(filters,'button');
  const items=[...document.querySelectorAll<HTMLElement>('[data-category]')];
  const select=()=>{
    const id=location.hash.slice(1);
    const category=options.find(b=>b.dataset.shelf===id)?.dataset.shelf??'all';
    options.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shelf===category)));
    for(const el of items) el.hidden=!(category==='all' || el.dataset.category===category ||
      (category==='favourites' && el.hasAttribute('data-favourite')));
    const count=items.filter(el=>!el.hidden).length;
    document.querySelector('#shelf-count')!.textContent=count+(count===1?' item':' items');
  };
  filters.hidden=false;
  options.forEach(b=>b.onclick=()=>{location.hash=b.dataset.shelf!;});
  addEventListener('hashchange',select);
  select();
}

function navigation(root:HTMLElement,isActive:()=>boolean,move:(step:number)=>void) {
  root.querySelector<HTMLButtonElement>('[data-prev]')!.onclick=()=>move(-1);
  root.querySelector<HTMLButtonElement>('[data-next]')!.onclick=()=>move(1);
  addEventListener('keydown',e=>{
    if(!isActive()||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable], .sheet, #inspector')) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      move(e.key==='ArrowLeft'?-1:1);
    }
  });
  let start:Touch|undefined;
  root.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:undefined;},{passive:true});
  root.addEventListener('touchend',e=>{
    const end=e.changedTouches[0];
    if(!start||!end||!isActive()) return;
    const dx=end.clientX-start.clientX, dy=end.clientY-start.clientY;
    start=undefined;
    if(Math.abs(dx)>54 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1);
  },{passive:true});
}

const prose = document.querySelector<HTMLElement>('[data-prose]');
if (prose) {
  const progress = document.createElement('progress');
  progress.id = 'reading-progress';
  progress.setAttribute('aria-label','Reading progress');
  progress.max = 100;
  document.body.append(progress);
  function measure() {
    const { top, height } = prose!.getBoundingClientRect();
    const distance = height - innerHeight;
    progress.hidden = distance <= 0;
    progress.value = distance <= 0 ? 0 : Math.max(0, Math.min(100, -top / distance * 100));
  }
  measure();
  addEventListener('scroll', measure, { passive:true });
  addEventListener('resize', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(prose);
}

const viewer=document.querySelector<HTMLDialogElement>('#lightbox');
if(viewer && viewer.showModal) {
  const photos=buttons(document,'[data-photo]');
  let current=0;
  let trigger:HTMLButtonElement;
  function show(index:number){
    current=(index+photos.length)%photos.length;
    const original=photos[current]!.closest('figure')!;
    const frame=viewer!.querySelector('figure')!;
    frame.replaceChildren(original.querySelector('div')!.cloneNode(true),original.querySelector('figcaption')!.cloneNode(true));
    frame.setAttribute('aria-live','polite');
  }
  photos.forEach((b,i)=>{
    b.hidden=false;
    b.onclick=()=>{trigger=b;show(i);viewer.showModal();};
  });
  navigation(viewer,()=>viewer.open,step=>show(current+step));
  viewer.querySelector<HTMLButtonElement>('[data-close]')!.onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>trigger.focus({preventScroll:true}));
}

const story=document.querySelector<HTMLElement>('.wrapped');
if(story) {
  const slides=[...story.querySelectorAll<HTMLElement>('.slide')];
  const mode=story.querySelector<HTMLButtonElement>('#view-mode')!;
  const share=story.querySelector<HTMLButtonElement>('[data-share]')!;
  const pager=story.querySelector<HTMLElement>('.pager')!;
  const prev=pager.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next=pager.querySelector<HTMLButtonElement>('[data-next]')!;
  let list=false;
  let index=0;
  const show=(n:number)=>{
    index=Math.max(0,Math.min(n,slides.length-1));
    const slide=slides[index]!;
    story.classList.toggle('play',!list);
    mode.textContent=list?'View story':'Read as list';
    pager.hidden=list;
    slides.forEach((s,i)=>s.hidden=!list && i!==index);
    prev.disabled=index===0;
    next.disabled=index===slides.length-1;
    pager.querySelector('progress')!.value=index+1;
    const status=pager.querySelector('[role=status]')!;
    status.textContent=(index+1)+' / '+slides.length;
    const topic=document.createElement('span');
    topic.className='sr-only';
    topic.textContent=' · '+slide.querySelector('h2')!.textContent+' · '+slide.querySelector('strong')!.textContent;
    status.append(topic);
    share.dataset.share=location.pathname+'#'+slide.id;
    share.textContent='Copy link';
  };
  const restore=()=>show(slides.findIndex(s=>'#'+s.id===location.hash));
  mode.hidden=false;
  mode.onclick=()=>{list=!list;show(index);};
  restore();
  addEventListener('hashchange',restore);
  navigation(story,()=>!list,step=>{
    show(index+step);
    history.replaceState(null,'',share.dataset.share!);
  });
}

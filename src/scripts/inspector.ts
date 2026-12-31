import { inspections } from '../data/inspections.ts';
import '../styles/inspector.css';

type Target = HTMLElement & { dataset:{ inspect:keyof typeof inspections } };
export function mount(initial:HTMLElement|undefined, close:()=>void) {
  const controller = new AbortController();
  const { signal } = controller;
  const targets = [...document.querySelectorAll<Target>('[data-inspect]')];
  const panel = document.createElement('aside');
  panel.id = 'inspector';
  panel.setAttribute('aria-label','Component inspector');
  panel.innerHTML = `<div class="panel-bar">
      <span class="window-icon" aria-hidden="true"></span><strong>Under the hood</strong>
      <button aria-label="Close inspector">×</button>
    </div>
    <select aria-label="Inspect component"></select>
    <div class="measure"><b></b><span></span></div>
    <code></code><p></p><pre tabindex="0" aria-label="Source excerpt"></pre>
    <small></small>
    <div class="preview">
      <label>Ink · --blue<select id="ink"><option value="">Inherit</option><option>Blue</option><option>Forest</option><option>Plum</option></select></label>
      <label>Easing · --ease<select id="curve"><option value="">Default</option><option value="linear">Linear</option><option value="ease-in-out">Ease in/out</option></select></label>
    </div>
    <div class="track" aria-hidden="true"><span><svg viewBox="0 0 24 24" class="icon"><path d="M2 2 22 12 2 22 6 12zM6 12h16"/></svg></span></div>
    <div class="panel-actions"><button id="try-curve">Try easing</button><button id="reset-preview">Reset preview</button></div>`;
  document.body.append(panel);
  const list = panel.querySelector('select')!;
  const ink = panel.querySelector<HTMLSelectElement>('#ink')!;
  const curve = panel.querySelector<HTMLSelectElement>('#curve')!;
  const track = panel.querySelector<HTMLElement>('.track')!;
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  panel.querySelector('.measure span')!.textContent = 'Local DOM ready · ' +
    (nav?.domContentLoadedEventEnd ? Math.round(nav.domContentLoadedEventEnd)+' ms' : 'unavailable');
  const added = targets.filter(t=>!t.hasAttribute('tabindex'));
  added.forEach(t=>t.tabIndex=0);
  targets.forEach((node,i) => {
    const title = node.querySelector('h3')?.textContent;
    const name = inspections[node.dataset.inspect].name;
    list.add(new Option(node.dataset.inspect === 'card' && title ? name+' · '+title : name,String(i)));
  });

  let active:Target;
  function measure() {
    const box = active.getBoundingClientRect();
    panel.querySelector('.measure b')!.textContent = Math.round(box.width)+' × '+Math.round(box.height)+' px';
  }
  const observer = 'ResizeObserver' in window ? new ResizeObserver(measure) : undefined;
  function preview() {
    const color = ink.value.toLowerCase();
    const ease = curve.value;
    for (const node of [active,track]) {
      if (color) node.dataset.ink = color;
      else delete node.dataset.ink;
      if (ease) node.style.setProperty('--ease',ease);
      else node.style.removeProperty('--ease');
    }
    track.classList.toggle('go-right');
  }
  function reset() {
    ink.value = curve.value = '';
    preview();
    track.classList.remove('go-right');
  }
  function unselect() {
    if (!active) return;
    observer?.disconnect();
    reset();
    active.removeAttribute('data-inspecting');
  }
  function select(target:Target, reveal = false) {
    if (active === target && !reveal) return;
    unselect();
    active = target;
    list.selectedIndex = targets.indexOf(target);
    const info = inspections[target.dataset.inspect];
    panel.querySelector('code')!.textContent = info.source;
    panel.querySelector('p')!.textContent = info.note;
    panel.querySelector('pre')!.textContent = info.snippet;
    panel.querySelector('small')!.textContent = info.tokens.join('   ·   ');
    panel.classList.toggle('on-left', target.getBoundingClientRect().left > innerWidth * .42);
    target.setAttribute('data-inspecting', info.name);
    observer?.observe(target);
    measure();
    if (reveal) {
      const box = target.getBoundingClientRect();
      const space = innerWidth <= 740 ? innerHeight - panel.offsetHeight : innerHeight;
      const top = Math.max(32,(space-box.height)/2);
      window.scrollBy({ top:box.top - top, behavior:'instant' });
    }
  }
  list.onchange = () => select(targets[list.selectedIndex]!, true);
  panel.querySelector('button')!.onclick = close;
  ink.onchange = curve.onchange = preview;
  panel.querySelector<HTMLButtonElement>('#try-curve')!.onclick = () => track.classList.toggle('go-right');
  panel.querySelector<HTMLButtonElement>('#reset-preview')!.onclick = reset;
  const primary = targets.find(t=>t === initial) || targets.find(t=>t.dataset.inspect!=='header') || targets[0]!;
  select(primary,true);
  list.focus({preventScroll:true});
  function inspect(e:Event) {
    if (!(e.target instanceof Element) || e.target.closest('dialog,[data-inspector]')) return;
    const target = e.target.closest<Target>('[data-inspect]');
    if (target && targets.includes(target)) select(target);
  }
  document.addEventListener('focusin',inspect,{signal});
  document.addEventListener('click',inspect,{signal});
  addEventListener('resize',measure,{signal});
  addEventListener('keydown',e=>{
    if (e.key === 'Escape' && !e.isComposing && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      close();
    }
  },{signal});
  return () => {
    controller.abort();
    unselect();
    added.forEach(t=>t.removeAttribute('tabindex'));
    panel.remove();
  };
}

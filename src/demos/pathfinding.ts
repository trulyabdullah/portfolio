import { columns, rows, goal, start, initialWalls, preset, solve } from './routes.ts';
import { playback } from './shell.ts';

export function mount(container:HTMLElement, options:URLSearchParams) {
  const controller = new AbortController();
  const { signal } = controller;
  const grid = container.querySelector<HTMLElement>('.route-grid')!;
  const summary = container.querySelector<HTMLElement>('.route-summary')!;
  const presetLink = container.querySelector<HTMLAnchorElement>('[data-preset]')!;
  const button = (id:string) => container.querySelector<HTMLButtonElement>('[data-tool="'+id+'"]')!;
  const cells = [...grid.querySelectorAll<HTMLButtonElement>('button')];
  let walls = preset(options.get('walls'));
  let routes = { bfs:solve(walls,'bfs'), astar:solve(walls,'astar') };
  let method:'bfs'|'astar' = options.get('method') === 'bfs' ? 'bfs' : 'astar';
  let step = routes[method].visited.length;
  let elapsed=0;
  const stop=playback(container,signal,(seconds,single)=>{
    elapsed+=seconds;
    if (single || elapsed>=.135) {
      elapsed=0;
      advance();
      return step<routes[method].visited.length;
    }
  });
  function draw() {
    const {visited,path} = routes[method];
    const finished = step >= visited.length;
    const seen = new Set(visited.slice(0,step));
    cells.forEach((cell,n) => {
      let state = 'open';
      if (n === start) state = 'cat';
      else if (n === goal) state = 'plane';
      else if (walls.has(n)) state = 'wall';
      else if (finished && path.includes(n)) state = 'path';
      else if (seen.has(n)) state = 'visited';
      cell.dataset.cell = state;
      cell.setAttribute('aria-label', `Row ${Math.floor(n/columns)+1}, column ${n%columns+1}, ${state}`);
      if (n !== start && n !== goal) cell.setAttribute('aria-pressed',String(walls.has(n)));
    });
    const progress = container.querySelector<HTMLElement>('[data-steps]')!;
    progress.textContent = finished ? (path.length ? path.length-1+' steps' : 'No path') : step+' / '+visited.length+' visited';
  }
  function results() {
    stop();
    routes = { bfs:solve(walls,'bfs'), astar:solve(walls,'astar') };
    for (const key of ['bfs','astar'] as const) {
      const choice = button(key);
      choice.setAttribute('aria-pressed',String(method===key));
      choice.querySelector('span')!.textContent = routes[key].visited.length+' visited';
    }
    step = routes[method].visited.length;
    const path = routes[method].path;
    summary.textContent = (path.length ? `Both routes take ${path.length-1} steps.` : 'No path. Remove a wall to reconnect the route.') +
      ` Breadth-first visited ${routes.bfs.visited.length} cells. A* visited ${routes.astar.visited.length}.`;
    presetLink.href = '?method='+method+'&walls='+[...walls].sort((a,b)=>a-b).join(',');
    draw();
  }
  function advance() {
    const count = routes[method].visited.length;
    step = step >= count ? 1 : step+1;
    draw();
    if (step === count) stop();
  }
  function click(id:string, fn:()=>void) { button(id).addEventListener('click',fn,{signal}); }
  click('reset', () => {
    walls = new Set(initialWalls);
    method = 'astar';
    results();
    const url = new URL(location.href);
    url.searchParams.delete('method');
    url.searchParams.delete('walls');
    history.replaceState(null,'',url);
  });
  click('clear', () => { walls.clear(); results(); });
  for (const key of ['bfs','astar'] as const) click(key, () => { method = key; results(); });
  cells.forEach((cell,n) => {
    cell.disabled = false;
    cell.addEventListener('focus', () => {
      for (const other of cells) other.tabIndex = other === cell ? 0 : -1;
    },{signal});
    cell.addEventListener('click', () => {
      if (n === start || n === goal) return;
      if (walls.has(n)) walls.delete(n);
      else walls.add(n);
      results();
    },{signal});
    cell.addEventListener('keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
      let next = n;
      switch(e.key) {
        case 'ArrowRight': if (n%columns < columns-1) next++; break;
        case 'ArrowLeft': if (n%columns) next--; break;
        case 'ArrowDown': if (n < (rows-1)*columns) next += columns; break;
        case 'ArrowUp': if (n >= columns) next -= columns; break;
        default: return;
      }
      e.preventDefault();
      cells[next]!.focus();
    },{signal});
  });
  results();
  container.querySelector('.instructions')!.textContent = 'Tap a square to add or remove a wall. Use arrow keys and Space on a keyboard.';
  container.querySelectorAll<HTMLElement>('[data-controls]').forEach(el=>el.hidden = false);
  return () => { stop(); controller.abort(); };
}

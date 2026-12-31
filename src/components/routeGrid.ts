import { columns, rows, goal, start, initialWalls, solve } from '../demos/routes.ts';

const cat = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 3h3v2h3v2h8V5h3V3h3v15h-3v3H5v-3H2z"/><path fill="var(--paper)" d="M6 11h3v4H6zm9 0h3v4h-3z"/></svg>';
const plane = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 11 20-9-6 19-5-5-4 3v-6zM7 13 22 2 11 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
export function routeGrid() {
  const route = solve(new Set(initialWalls),'astar');
  const cells = Array.from({length:columns*rows},(_,n)=>{
    const fixed = n === start || n === goal;
    const state = n === start ? 'cat' : n === goal ? 'plane' : initialWalls.includes(n) ? 'wall' :
      route.path.includes(n) ? 'path' : route.visited.includes(n) ? 'visited' : 'open';
    return `<button disabled tabindex="${n===start+1?0:-1}" data-cell="${state}" aria-label="${state}" ${fixed?'aria-disabled="true"':''}>${n===start?cat:n===goal?plane:''}</button>`;
  });
  return `<section data-demo="pathfinding" data-inspect="grid" class="route-demo" aria-label="Pathfinding demo">
    <p class="instructions">The dotted line shows a shortest route around the walls. A* visits ${route.visited.length} squares to find it.</p>
    <div class="methods" data-controls hidden>
      <button data-tool="bfs">Breadth-first <span></span></button>
      <button data-tool="astar">A* <span></span></button>
    </div>
    <div class="route-grid" role="group" aria-label="Route from the cat to the paper plane">${cells.join('')}</div>
    <div class="route-key"><span>Wall</span><span>Visited</span><span>Route</span><b data-steps>${route.path.length-1} steps</b></div>
    <div class="route-tools" data-controls hidden>
      <button data-tool="play">Play</button><button data-tool="step">Step</button>
      <button data-tool="clear">Clear walls</button><button data-tool="reset">Reset</button>
      <a data-preset>Link to grid ↗</a>
    </div>
    <p class="route-summary sr-only" role="status"></p>
  </section>`;
}

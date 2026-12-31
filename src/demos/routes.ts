export const columns = 9, rows = 7;
export const start = 3 * columns, goal = start + columns - 1;
export const initialWalls = [3,12,21,30,24,33,42,51,60];

export function preset(value:string|null) {
  if (value === '') return new Set<number>();
  if (value && /^\d{1,2}(,\d{1,2}){0,60}$/.test(value)) {
    const cells = value.split(',').map(Number);
    if (cells.every(n => n < columns * rows && n !== start && n !== goal)) return new Set(cells);
  }
  return new Set(initialWalls);
}

export function neighbours(cell:number) {
  const adjacent:number[] = [];
  if (cell % columns < columns-1) adjacent.push(cell+1);
  if (cell >= columns) adjacent.push(cell-columns);
  if (cell < columns*(rows-1)) adjacent.push(cell+columns);
  if (cell % columns) adjacent.push(cell-1);
  return adjacent;
}

const remaining = (cell:number) => Math.abs(cell % columns - goal % columns) +
  Math.abs(Math.floor(cell / columns) - Math.floor(goal / columns));

export function solve(walls:ReadonlySet<number>, method:'bfs'|'astar') {
  const queue = [start];
  const cost = new Map([[start,0]]);
  const parent = new Map<number,number>();
  const visited:number[] = [];
  const closed = new Set<number>();
  const rank = (n:number) => cost.get(n)! + remaining(n);
  while (queue.length) {
    // A small stable queue keeps equal-cost ties deterministic on this 63-cell board.
    if (method === 'astar') queue.sort((a,b) => rank(a)-rank(b) || remaining(a)-remaining(b));
    const cell = queue.shift()!;
    closed.add(cell);
    visited.push(cell);
    if (cell === goal) {
      const path = [goal];
      while (path[0] !== start) path.unshift(parent.get(path[0]!)!);
      return { path, visited };
    }
    for (const next of neighbours(cell)) {
      if (closed.has(next) || walls.has(next)) continue;
      const distance = cost.get(cell)! + 1;
      if (distance >= (cost.get(next) ?? Infinity)) continue;
      if (!cost.has(next)) queue.push(next);
      parent.set(next,cell);
      cost.set(next,distance);
    }
  }
  return { path:[], visited };
}

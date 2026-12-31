import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspections } from '../src/data/inspections.ts';
import { searchIndex } from '../src/data/search.ts';
import { pages, pagePath } from '../src/data/navigation.ts';
import { search, termsFor, excerpt } from '../src/scripts/search.ts';
import { columns, goal, initialWalls, neighbours, preset, rows, solve, start } from '../src/demos/routes.ts';

test('D8 uses published routes, ranks title before tag before body and finds matched text',()=>{
  const urls = new Set(pages.filter(p=>!p.private).map(pagePath));
  for (const entry of searchIndex) {
    if (entry.url !== '/resume.pdf') assert.ok(urls.has(entry.url.split('#')[0]!));
  }
  assert.equal(new Set(searchIndex.map(e=>e.url)).size, searchIndex.length);
  for (const url of ['/404.html','/remote/','/search/']) assert.ok(!urls.has(url));
  const docs = [
    { title:'One',url:'/1',tags:[],body:'Test',kind:'Page' },
    { title:'Two',url:'/2',tags:['test'],body:'',kind:'Page' },
    { title:'A test',url:'/3',tags:[],body:'',kind:'Page' },
  ];
  assert.deepEqual(search(docs,termsFor(' TeSt test ')).map(e=>e.url),['/3','/2','/1']);
  assert.deepEqual(search(docs,termsFor('unknown test')),[]);
  assert.equal(search(searchIndex,termsFor('pathfinding'))[0]?.url, '/lab/pathfinding/');
  assert.match(excerpt('word '.repeat(100)+'needle', ['needle']),/needle/);
});

test('B1 published excerpts match their repository paths',()=>{
  for (const entry of Object.values(inspections))
    assert.ok(readFileSync(entry.source,'utf8').includes(entry.snippet),entry.name);
});

test('A6/L5 preset validation, equal shortest routes and blocked goals',()=>{
  for(const bad of [null,'x','-1','63','27','35','0,1,100']) assert.deepEqual([...preset(bad)],initialWalls);
  assert.equal(preset('').size,0);
  assert.equal(solve(new Set(),'astar').path.length-1,8);
  const blocked = new Set(neighbours(goal));
  const walls = new Set(initialWalls);
  assert.equal(solve(walls,'bfs').path.length-1,14);
  assert.ok(solve(walls,'astar').visited.length < solve(walls,'bfs').visited.length);
  for (const algo of ['bfs','astar'] as const) assert.deepEqual(solve(blocked,algo).path,[]);
  for(let seed=0;seed<80;seed++) {
    const cells = new Set<number>();
    for(let i=0;i<columns*rows;i++) {
      if (i!==start && i!==goal && ((seed+7)*(i+13)*41)%97<32) cells.add(i);
    }
    const bfs = solve(cells,'bfs'), astar = solve(cells,'astar');
    assert.equal(bfs.path.length,astar.path.length);
    for (const {path,visited} of [bfs,astar]) {
      assert.equal(new Set(visited).size,visited.length);
      assert.ok(visited.every(n=>!cells.has(n)));
      if (!path.length) continue;
      assert.equal(path[0],start);
      assert.equal(path.at(-1),goal);
      path.slice(1).forEach((cell,i)=>assert.ok(neighbours(path[i]!).includes(cell)));
    }
  }
});

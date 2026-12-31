import test from 'node:test';
import assert from 'node:assert/strict';
import { bars, sortPlan, heights, acceleration } from '../src/demos/algorithms.ts';
import { rank } from '../src/demos/rank.ts';

test('L1 reproduce the bars and replay both plans including duplicate heights',()=>{
  for (let seed=1;seed<=50;seed++) {
    const original=bars(seed);
    assert.deepEqual(original,bars(seed));
    for (const method of ['insertion','merge']) {
      const result=original.slice();
      for (const op of sortPlan(original,method)) {
        if ('write' in op) result[op.write[0]]=op.write[1];
      }
      assert.deepEqual(result,original.toSorted((a,b)=>a-b));
    }
  }
});
test('L2 & L3 reverse acceleration, reproduce an island and flood it',()=>{
  assert.deepEqual(acceleration(81,-19,true),acceleration(81,-19,false).map(n=>-n));
  const grid=heights(42);
  assert.deepEqual(grid,heights(42));
  assert.notDeepEqual(grid,heights(43));
  assert.ok(grid.every(n=>n>=0 && n<=1));
  assert.ok(grid.filter(h=>h>.35).length>grid.filter(h=>h>.65).length);
});
test('L7 postings, exact tokens, score explanation and title weighting',()=>{
  const query=rank('ORBIT orbit',1);
  assert.deepEqual(query.postings,['orbit → #1, #2']);
  assert.equal(query.results[0]!.id,0);
  assert.equal(query.results[0]!.score,2);
  assert.equal(rank('orbit',5).results[0]!.id,1);
  assert.equal(rank('orb',5).results.length,0);
  assert.equal(rank('',1).results.length,0);
});

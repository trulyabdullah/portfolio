import test from 'node:test';
import assert from 'node:assert/strict';
import { detector, sequence, fall } from '../src/scripts/play.ts';

test('Room code times out, drops wrong sequences and unlocks only on completion',()=>{
  const d=detector();
  d.enter('ArrowUp',0);
  assert.equal(d.enter('ArrowUp',8010),1);
  assert.equal(d.enter('ArrowLeft',8500),0);
  assert.deepEqual(sequence.map((s,i)=>d.enter(s,9000+i*100)),[1,2,3,4,5,6]);
  assert.equal(d.enter('ArrowUp',9900),1);
});
test('Falling cards rebound and settle inside the floor',()=>{
  const item={y:0,speed:0};
  let bounced=false;
  for(let i=0;i<400;i++){
    fall(item,410,1/60);
    assert.ok(item.y<=410);
    if(item.speed<0)bounced=true;
  }
  assert.equal(bounced,true);
  assert.deepEqual(item,{y:410,speed:0});
});

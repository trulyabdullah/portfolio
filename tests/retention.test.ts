import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

// Exercise the Worker entry point against the migration in memory. Keep its
// Cloudflare-specific global types in the separate Worker TypeScript project.
test('Hourly retention removes private data in bounded batches and preserves totals',async()=>{
  const modulePath='../worker/index.ts';
  const { default:worker }=await import(modulePath);
  const db=new DatabaseSync(':memory:');
  try {
    db.exec(readFileSync('migrations/0001_initial.sql','utf8'));
    const insert=db.prepare("INSERT INTO submissions(id,kind,status,body,created_at) VALUES (?,?,?,'sample',unixepoch()-86400*?)");
    insert.run('approved','guest','approved',45);
    insert.run('new','feedback','pending',29);
    insert.run('old','feedback','pending',31);
    insert.run('rejected','ama','rejected',8);
    insert.run('recent','ama','rejected',6);
    for (let i=0;i<502;i++) insert.run(String(i),'guest','pending',32);
    db.exec(`INSERT INTO reaction_votes VALUES ('sorting','first','useful',unixepoch()-172801),
      ('sorting','second','useful',unixepoch()-3600)`);
    const DB={
      prepare(sql:string) {
        const stmt=db.prepare(sql);
        return {run:()=>stmt.run(),bind:(...args:(number|string)[])=>({run:()=>stmt.run(...args)})};
      },
      batch:(statements:{run:()=>unknown}[])=>statements.map(s=>s.run()),
    };
    await worker.scheduled({},{DB});
    assert.equal(db.prepare('SELECT count(*) AS n FROM submissions').get()!.n,6);
    await worker.scheduled({},{DB});
    assert.deepEqual(db.prepare('SELECT id FROM submissions ORDER BY id').all().map(r=>r.id),['approved','new','recent']);
    assert.deepEqual(db.prepare('SELECT voter_day FROM reaction_votes').all().map(r=>r.voter_day),['second']);
    assert.equal(db.prepare('SELECT total FROM reaction_totals').get()!.total,2);
  } finally { db.close(); }
});

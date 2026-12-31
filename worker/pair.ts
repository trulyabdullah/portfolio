import { lifetime, pairId, secret, selection, type PairState } from '../shared/pair.ts';
import { addressLimit, ApiError, body, digest, forbidden, hex, invalid, json, limit, unavailable, verifyChallenge, type Env } from './guards.ts';

type Row = {
  state:PairState['state']; phone_hash:string|null; selected:string; details:number; seq:number; expires_at:number;
};
const columns = 'state, phone_hash, selected, details, seq, expires_at';
const expired = () => new ApiError(410,'ended','The session has ended or the invitation is no longer valid.');
const conflict = () => new ApiError(409,'conflict','This action is no longer current.');
const credential = () => hex(crypto.getRandomValues(new Uint8Array(32)));

function state(row:Row):PairState {
  const result:PairState = {state:row.state, selected:row.selected, details:!!row.details, seq:row.seq, expires:row.expires_at};
  if (row.state === 'waiting' && row.phone_hash)
    result.code = String(parseInt(row.phone_hash.slice(0,8),16) % 1000000).padStart(6,'0');
  return result;
}

export async function requireProject(env:Env,slug:unknown):Promise<string> {
  if (typeof slug !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw invalid();
  const response = await env.ASSETS.fetch(env.SITE_ORIGIN+'/project-deck.json');
  if (!response.ok) throw unavailable();
  const manifest = await response.json<{target:string;slugs:string[]}>();
  if (manifest.target !== env.APP_ENV || !Array.isArray(manifest.slugs)) throw unavailable();
  if (!manifest.slugs.includes(slug)) throw invalid();
  return slug;
}

export async function pair(request:Request,env:Env,action:string,send:typeof fetch) {
  const db = env.DB;
  if (action === 'create' || action === 'claim') await addressLimit(request,env,'pair/'+action);
  if (action === 'create') {
    const input = await body(request,['selected','details','token']);
    if (input.details !== undefined && typeof input.details !== 'boolean') throw invalid();
    const selected = await requireProject(env,input.selected);
    await verifyChallenge(input.token,env,send);
    const id = crypto.randomUUID(), host = credential(), invite = credential();
    const row = await db.prepare(`INSERT INTO pairs(id,host_hash,invite_hash,state,selected,details,expires_at)
      VALUES (?,?,?,'open',?,?,unixepoch()+?) RETURNING ${columns}`)
      .bind(id,await digest(host),await digest(invite),selected,input.details?1:0,lifetime).first<Row>();
    if (!row) throw unavailable();
    return json({...state(row),id,host,invite,serverTime:Date.now()},201);
  }
  const id = request.headers.get('X-Pair-ID');
  const key = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]+)$/)?.[1];
  if (!id || !pairId.test(id) || !key || !secret.test(key)) throw forbidden();
  const hash = await digest(key);
  if (action === 'claim') {
    await body(request,[]);
    const phone = credential();
    const row = await db.prepare(`UPDATE pairs SET state='waiting',invite_hash=NULL,phone_hash=?
      WHERE id=? AND state='open' AND invite_hash=? AND expires_at>unixepoch() RETURNING ${columns}`)
      .bind(await digest(phone),id,hash).first<Row>();
    if (!row) throw expired();
    return json({...state(row),phone,serverTime:Date.now()});
  }

  const row = await db.prepare(`SELECT ${columns}, CASE WHEN host_hash=? THEN 'host' ELSE 'phone' END AS role
    FROM pairs WHERE id=? AND state!='closed' AND (host_hash=? OR phone_hash=?) AND expires_at>unixepoch()`)
    .bind(hash,id,hash,hash).first<Row & {role:'host'|'phone'}>();
  if (!row) throw expired();
  await limit(env.PAIR_LIMIT,id+'/'+row.role);
  if (action === 'state') return json(state(row));
  if (action === 'close') {
    await body(request,[]);
    const result = await db.prepare('DELETE FROM pairs WHERE id=? AND (host_hash=? OR phone_hash=?) AND expires_at>unixepoch()')
      .bind(id,hash,hash).run();
    if (!result.meta.changes) throw expired();
    return json({closed:true});
  }
  if (action === 'approve') {
    if (row.role !== 'host') throw forbidden();
    const input = await body(request,['approve']);
    if (typeof input.approve !== 'boolean') throw invalid();
    if (row.state !== 'waiting') throw conflict();
    const update = input.approve ? "UPDATE pairs SET state='active'" : 'DELETE FROM pairs';
    const changed = await db.prepare(`${update} WHERE id=? AND host_hash=? AND state='waiting'
      AND expires_at>unixepoch() RETURNING ${columns}`).bind(id,hash).first<Row>();
    if (!changed) throw expired();
    return json(input.approve ? state(changed) : {closed:true});
  }
  if (row.role !== 'phone' || row.state !== 'active') throw forbidden();
  const input = await body(request,['selected','details','seq']);
  if (!selection(input)) throw invalid();
  await requireProject(env,input.selected);
  const updated = await db.prepare(`UPDATE pairs SET selected=?,details=?,seq=?
    WHERE id=? AND phone_hash=? AND state='active' AND seq<? AND expires_at>unixepoch() RETURNING ${columns}`)
    .bind(input.selected,input.details?1:0,input.seq,id,hash,input.seq).first<Row>();
  if (!updated) {
    if (row.expires_at <= Math.floor(Date.now()/1000)) throw expired();
    throw conflict();
  }
  return json(state(updated));
}

export async function cleanupPairs(db:D1Database) {
  await db.prepare('DELETE FROM pairs WHERE id IN (SELECT id FROM pairs WHERE expires_at<=unixepoch() ORDER BY expires_at LIMIT 500)').run();
}

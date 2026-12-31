import { expect, type APIRequestContext } from '@playwright/test';
import { getPlatformProxy } from 'wrangler';
import type { D1Database } from '@cloudflare/workers-types';
import type { Host, Phone } from '../shared/pair.ts';
import { test } from './pair-fixture.ts';

const token = 'XXXX.DUMMY.TOKEN.XXXX';
const selection = { selected:'portfolio', details:false, seq:1 };
const auth = (id:string,key:string) => ({'X-Pair-ID':id,Authorization:'Bearer '+key});

function client(request:APIRequestContext,origin:string) {
  const post = (op:string,headers:Record<string,string>,data:object={}) =>
    request.post('/api/pair/'+op,{headers:{origin,...headers},data});
  const read = (headers:Record<string,string>) => request.get('/api/pair/state',{headers});
  const create = async () => {
    const response = await post('create',{},{token,selected:'portfolio'});
    expect(response.status()).toBe(201);
    expect(response.headers()['cache-control']).toBe('no-store');
    const pair:Host = (await response.json()).data;
    expect(pair.state).toBe('open');
    expect(pair.expires-Math.floor(Date.now()/1000)).toBeGreaterThan(115);
    expect(pair.expires-Math.floor(Date.now()/1000)).toBeLessThanOrEqual(120);
    expect(new Set([pair.host,pair.invite]).size).toBe(2);
    return {pair,host:auth(pair.id,pair.host),invite:auth(pair.id,pair.invite)};
  };
  return {post,read,create};
}

test('B2 one claimant wins, host approval gates writes, stale and unauthorized actions fail',async({request,baseURL})=>{
  const {create,read,post} = client(request,baseURL!);
  const {pair,host,invite} = await create();
  expect((await read(invite)).status()).toBe(410);
  expect((await read(auth(pair.id,'0'.repeat(64)))).status()).toBe(410);
  expect((await post('approve',host,{approve:true})).status()).toBe(409);
  const claims = await Promise.all([post('claim',invite),post('claim',invite)]);
  expect(claims.map(c=>c.status()).sort()).toEqual([200,410]);
  const data:Phone = (await claims.find(c=>c.ok())!.json()).data;
  const phone = auth(pair.id,data.phone);
  const waiting = await (await read(host)).json();
  expect(waiting.data.code === data.code && /^\d{6}$/.test(data.code!)).toBe(true);
  expect(Object.keys(waiting.data).sort()).toEqual(['code','details','expires','selected','seq','state']);
  expect((await post('select',phone,selection)).status()).toBe(403);
  expect((await post('approve',phone,{approve:true})).status()).toBe(403);
  expect((await post('approve',host,{approve:true})).status()).toBe(200);
  expect((await post('select',host,selection)).status()).toBe(403);
  for (const bad of [{selected:'unknown'}, {selected:'/hire/'}, {seq:1.2}, {seq:0}, {details:1}, {action:'next'}]) {
    expect((await post('select',phone,{...selection,...bad})).status()).toBe(400);
  }
  const newer = {...selection,selected:'pathfinding',details:true,seq:2};
  expect((await post('select',phone,newer)).status()).toBe(200);
  expect((await post('select',phone,newer)).status()).toBe(409);
  expect((await post('select',phone,selection)).status()).toBe(409);
  const current = (await (await read(host)).json()).data;
  expect(current).toEqual({...newer,state:'active',expires:pair.expires});
  const other = await create();
  expect((await read(auth(other.pair.id,pair.host))).status()).toBe(410);
  expect((await post('close',auth(other.pair.id,data.phone))).status()).toBe(410);
  expect((await post('close',other.host)).status()).toBe(200);
  expect((await post('close',phone)).status()).toBe(200);
  expect((await read(host)).status()).toBe(410);
  expect((await post('select',phone,{...selection,seq:3})).status()).toBe(410);
});

test('B2 D1 holds only digests, consumes invites and enforces expiry before cleanup',async({request,baseURL})=>{
  const {create,read,post} = client(request,baseURL!);
  const {pair,host,invite} = await create();
  const other = await create();
  const claimed:Phone = (await (await post('claim',invite)).json()).data;
  const phone = auth(pair.id,claimed.phone);
  expect((await post('approve',host,{approve:true})).status()).toBe(200);
  const proxy = await getPlatformProxy<{DB:D1Database}>({
    configPath:'wrangler.jsonc',persist:{path:'.wrangler/test/v3'},remoteBindings:false,
  });
  try {
    const db = proxy.env.DB;
    const row = await db.prepare('SELECT * FROM pairs WHERE id=?').bind(pair.id).first();
    expect(Boolean(row)).toBe(true);
    expect(row!.invite_hash === null).toBe(true);
    for (const value of [pair.host,pair.invite,claimed.phone]) expect(JSON.stringify(row).includes(value)).toBe(false);
    await db.prepare('UPDATE pairs SET expires_at=unixepoch()-1 WHERE id IN (?,?)').bind(pair.id,other.pair.id).run();
    expect((await read(host)).status()).toBe(410);
    expect((await read(phone)).status()).toBe(410);
    expect((await post('claim',other.invite)).status()).toBe(410);
    expect((await post('select',phone,selection)).status()).toBe(410);
    expect((await post('close',host)).status()).toBe(410);
  } finally {await proxy.dispose();}
});

test('B2 enforces method, origin, content type, length, allowed fields, slugs and verification',async({request,baseURL})=>{
  const {post} = client(request,baseURL!);
  const url = '/api/pair/create';
  const data = {token,selected:'portfolio'};
  expect((await request.post(url,{data})).status()).toBe(403);
  expect((await post('create',{origin:'https://example.org'},data)).status()).toBe(403);
  expect((await request.get(url)).status()).toBe(405);
  expect((await post('create',{'Content-Type':'text/plain'},data)).status()).toBe(400);
  expect((await post('create',{}, {...data,token:'x'.repeat(8193)})).status()).toBe(413);
  expect((await post('create',{}, {...data,state:'active'})).status()).toBe(400);
  expect((await post('create',{}, {...data,selected:'draft-slug'})).status()).toBe(400);
  expect((await post('create',{}, {...data,token:''})).status()).toBe(400);
  expect((await post('create',{}, {selected:'portfolio'})).status()).toBe(400);
});

test('B2 rejects failed verification, mismatched hostname or action, and limits repeated attempts',async({request,baseURL})=>{
  const {post} = client(request,baseURL!);
  for(const bad of ['wrong-host','wrong-action','denied','invalid','rejected','other']) {
    const result = await post('create',{}, {token:bad,selected:'portfolio'});
    expect(result.status()).toBe(403);
    expect((await result.json()).error.code).toBe('verification');
  }
  const limited = await post('create',{}, {token,selected:'portfolio'});
  expect(limited.status()).toBe(429);
  expect(limited.headers()['retry-after']).toBe('60');
  const invalid = auth(crypto.randomUUID(),'1'.repeat(64));
  for(let i=0;i<6;i++) expect((await post('claim',invalid)).status()).toBe(410);
  expect((await post('claim',invalid)).status()).toBe(429);
});
